import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import {
  verifyAccessToken,
  hasPermission,
  isInternalStaff,
  canAccessBusiness,
  PermissionSlug,
  UserSession
} from '@infiknit/shared';
import { ACCESS_TOKEN_COOKIE } from './cookies';

/**
 * Extracts and verifies the user session from cookies or Bearer Authorization header.
 */
export async function getSession(req: NextRequest): Promise<UserSession | null> {
  let token: string | undefined = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value;

  if (!token) {
    const authHeader = req.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7).trim();
    }
  }

  if (!token) {
    return null;
  }

  return await verifyAccessToken(token);
}

/**
 * Ensures the request is authenticated.
 * Returns the session or an HTTP 401 response.
 */
export async function requireAuth(
  req: NextRequest
): Promise<{ session: UserSession } | { errorResponse: NextResponse }> {
  const session = await getSession(req);
  if (!session) {
    return {
      errorResponse: NextResponse.json(
        { success: false, error: 'Authentication required. Please sign in.' },
        { status: 401 }
      )
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      isActive: true,
      userRoles: {
        include: {
          role: {
            include: {
              permissions: { include: { permission: true } }
            }
          }
        }
      }
    }
  });

  if (!dbUser || !dbUser.isActive) {
    return {
      errorResponse: NextResponse.json(
        { success: false, error: 'Account is deactivated or unavailable.' },
        { status: 401 }
      )
    };
  }

  if (dbUser.userRoles.length > 0) {
    session.role = dbUser.userRoles[0].role.name as any;
    session.permissions = Array.from(
      new Set(
        dbUser.userRoles.flatMap((ur) =>
          ur.role.permissions.map((rp) => rp.permission.slug as PermissionSlug)
        )
      )
    );
  }

  return { session };
}

/**
 * Ensures the user has a specific permission.
 * Returns the session or an HTTP 403 Forbidden response.
 */
export async function requirePermission(
  req: NextRequest,
  permission: PermissionSlug
): Promise<{ session: UserSession } | { errorResponse: NextResponse }> {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) {
    return auth;
  }

  const { session } = auth;
  // Super admin always passes
  if (session.role === 'SUPER_ADMIN') {
    return { session };
  }

  if (!hasPermission(session.permissions, permission)) {
    return {
      errorResponse: NextResponse.json(
        {
          success: false,
          error: `Access denied. Missing required permission: ${permission}`
        },
        { status: 403 }
      )
    };
  }

  return { session };
}

/**
 * Ensures a customer account has an approved business registration before proceeding.
 */
export async function requireBusinessApproved(
  req: NextRequest
): Promise<{ session: UserSession } | { errorResponse: NextResponse }> {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) {
    return auth;
  }

  const { session } = auth;

  // Staff roles don't belong to customer businesses
  if (isInternalStaff(session.role)) {
    return { session };
  }

  if (!session.businessId || !session.businessApproved) {
    return {
      errorResponse: NextResponse.json(
        {
          success: false,
          error:
            'Your business account is pending approval. You cannot perform this action until verified by an administrator.'
        },
        { status: 403 }
      )
    };
  }

  return { session };
}

/**
 * Anti-IDOR check helper:
 * If a customer tries to access another business's entity,
 * returns an HTTP 404 response (never 403) so resource existence is not leaked.
 */
export function checkBusinessScope(
  session: UserSession,
  targetBusinessId: string
): { allowed: boolean; errorResponse?: NextResponse } {
  if (canAccessBusiness(session, targetBusinessId)) {
    return { allowed: true };
  }

  return {
    allowed: false,
    errorResponse: NextResponse.json(
      { success: false, error: 'Resource not found' },
      { status: 404 }
    )
  };
}
