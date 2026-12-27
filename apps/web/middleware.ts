import { NextRequest, NextResponse } from 'next/server';

// In-memory rate limiting map: ip -> { count, resetTime }
const ipRateLimits = new Map<string, { count: number; resetTime: number }>();

// Clean up stale rate limit entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of ipRateLimits.entries()) {
    if (now > entry.resetTime) {
      ipRateLimits.delete(ip);
    }
  }
}, 5 * 60 * 1000);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Explicit bypass: Exclude static assets, Next internal files, and public assets
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/brand/') ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    !pathname.startsWith('/api/')
  ) {
    return NextResponse.next();
  }

  const method = req.method.toUpperCase();
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);

  // 1. CSRF Protection: Verify Origin and Referer for mutation methods
  if (isMutation) {
    const origin = req.headers.get('origin');
    const referer = req.headers.get('referer');
    const host = req.headers.get('host');
    const hostName = host?.split(':')[0].toLowerCase();

    // Check if request carries an authenticated session cookie
    const hasAuthCookie = Boolean(
      req.cookies.get('infiknit_access_token')?.value ||
      req.cookies.get('infiknit_refresh_token')?.value ||
      req.headers.get('cookie')?.includes('infiknit_access_token')
    );

    // Allowed local/host hostnames
    const allowedHosts = [
      'localhost',
      '127.0.0.1',
      '::1',
      hostName
    ].filter(Boolean) as string[];

    let originHost: string | null = null;
    if (origin) {
      try {
        originHost = new URL(origin).hostname.toLowerCase();
      } catch {
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid Origin header: CSRF validation failed.'
          },
          { status: 403 }
        );
      }
    }

    let refererHost: string | null = null;
    if (referer) {
      try {
        refererHost = new URL(referer).hostname.toLowerCase();
      } catch {
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid Referer header: CSRF validation failed.'
          },
          { status: 403 }
        );
      }
    }

    // A. If Origin is provided, it must match allowed hosts
    if (originHost && !allowedHosts.includes(originHost)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Cross-Origin Request Blocked: CSRF validation failed.'
        },
        { status: 403 }
      );
    }

    // B. If Referer is provided, it must match allowed hosts
    if (refererHost && !allowedHosts.includes(refererHost)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Cross-Origin Request Blocked: CSRF validation failed.'
        },
        { status: 403 }
      );
    }

    // C. Mandatory Guard: Block ANY mutating cookie-authenticated request that lacks a same-site Origin/Referer
    if (hasAuthCookie) {
      const isOriginValid = originHost && allowedHosts.includes(originHost);
      const isRefererValid = refererHost && allowedHosts.includes(refererHost);

      if (!isOriginValid && !isRefererValid) {
        return NextResponse.json(
          {
            success: false,
            error:
              'CSRF validation failed: Cookie-authenticated mutations require a valid same-site Origin or Referer header.'
          },
          { status: 403 }
        );
      }
    }
  }

  // 2. Per-IP Rate Limiting (Ordinary Traffic - Resets on Process Restart)
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1';

  const isLocalhost = ip === '127.0.0.1' || ip === '::1' || ip === 'localhost';
  const isAuthRoute = pathname.startsWith('/api/v1/auth/');
  const rateLimitKey = `${ip}:${isAuthRoute ? 'auth' : 'general'}`;
  const maxRequests = isLocalhost ? 1000 : (isAuthRoute ? 10 : 100);
  const windowMs = 60 * 1000;

  const now = Date.now();
  let rateData = ipRateLimits.get(rateLimitKey);

  if (!rateData || now > rateData.resetTime) {
    rateData = { count: 1, resetTime: now + windowMs };
    ipRateLimits.set(rateLimitKey, rateData);
  } else {
    rateData.count++;
  }

  // Enforce rate limit
  if (rateData.count > maxRequests) {
    const retryAfter = Math.ceil((rateData.resetTime - now) / 1000);
    return NextResponse.json(
      {
        success: false,
        error: 'Too many requests from this IP address. Please slow down.'
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(retryAfter),
          'X-RateLimit-Limit': String(maxRequests),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': String(Math.ceil(rateData.resetTime / 1000))
        }
      }
    );
  }

  // 3. Content-Type check for JSON mutation routes (avoid 500 on form-urlencoded or malformed types)
  if (['POST', 'PUT', 'PATCH'].includes(method)) {
    // Exempt multipart file uploads and bodyless action routes
    const isBodylessRoute =
      pathname.endsWith('/logout') ||
      pathname.endsWith('/refresh') ||
      pathname.endsWith('/send') ||
      pathname.endsWith('/send-email');

    const isFileUploadRoute =
      pathname.includes('/files') ||
      pathname.includes('/receipt') ||
      pathname.includes('/payments/utr') ||
      pathname.includes('/payment-settings/qr') ||
      pathname.includes('/banners') ||
      pathname.includes('/custom-design/upload') ||
      pathname.includes('/products/upload') ||
      pathname.includes('/purchase-orders');

    const contentType = req.headers.get('content-type') || '';

    if (!isFileUploadRoute && !isBodylessRoute) {
      if (!contentType.toLowerCase().includes('application/json')) {
        return NextResponse.json(
          {
            success: false,
            error:
              'Unsupported Media Type: Request Content-Type must be application/json.'
          },
          { status: 415 }
        );
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all requests except:
     * 1. /_next/static (static files)
     * 2. /_next/image (image optimization files)
     * 3. /favicon.ico (favicon)
     * 4. /brand (brand public images and logos)
     * 5. Static file extensions (.svg, .png, .jpg, .jpeg, .gif, .webp, .avif, .ico, .css, .js)
     */
    '/((?!_next/static|_next/image|favicon.ico|brand|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|css|js)$).*)',
  ]
};
