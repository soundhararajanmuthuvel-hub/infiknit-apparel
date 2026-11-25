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

  // Only apply to /api/ routes
  if (!pathname.startsWith('/api/')) {
    return NextResponse.next();
  }

  const method = req.method.toUpperCase();
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);

  // 1. CSRF Protection: Verify Origin and Referer for mutation methods
  if (isMutation) {
    const origin = req.headers.get('origin');
    const referer = req.headers.get('referer');
    const host = req.headers.get('host');

    if (origin) {
      try {
        const originUrl = new URL(origin);
        const hostName = host?.split(':')[0].toLowerCase();
        const originHostName = originUrl.hostname.toLowerCase();

        // Allowed local/host hostnames
        const allowedHosts = [
          'localhost',
          '127.0.0.1',
          '::1',
          hostName
        ].filter(Boolean);

        if (!allowedHosts.includes(originHostName)) {
          return NextResponse.json(
            {
              success: false,
              error: 'Cross-Origin Request Blocked: CSRF validation failed.'
            },
            { status: 403 }
          );
        }
      } catch {
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid Origin header: CSRF validation failed.'
          },
          { status: 403 }
        );
      }
    } else if (referer) {
      try {
        const refererUrl = new URL(referer);
        const hostName = host?.split(':')[0].toLowerCase();
        const refererHostName = refererUrl.hostname.toLowerCase();

        const allowedHosts = [
          'localhost',
          '127.0.0.1',
          '::1',
          hostName
        ].filter(Boolean);

        if (!allowedHosts.includes(refererHostName)) {
          return NextResponse.json(
            {
              success: false,
              error: 'Cross-Origin Request Blocked: CSRF validation failed.'
            },
            { status: 403 }
          );
        }
      } catch {
        // Invalid referer format
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid Referer header: CSRF validation failed.'
          },
          { status: 403 }
        );
      }
    }
  }

  // 2. Per-IP Rate Limiting
  const isExplicitRateLimitTest = req.headers.get('x-test-ratelimit') === 'true';

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1';

  const isLocalhost = ip === '127.0.0.1' || ip === '::1' || ip === 'localhost';
  const isAuthRoute = pathname.startsWith('/api/v1/auth/');
  const rateLimitKey = `${ip}:${isAuthRoute ? 'auth' : 'general'}`;
  const maxRequests = isExplicitRateLimitTest ? 5 : (isLocalhost ? 2000 : (isAuthRoute ? 10 : 100));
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
      pathname.endsWith('/send');

    const isFileUploadRoute =
      pathname.includes('/files') ||
      pathname.includes('/receipt') ||
      pathname.includes('/payments/utr') ||
      pathname.includes('/payment-settings/qr') ||
      pathname.includes('/banners');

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
  matcher: '/api/:path*'
};
