import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@infiknit/database';
import {
  verifyRefreshToken,
  signRefreshToken,
  signAccessToken,
  UserSession
} from '@infiknit/shared';
import {
  REFRESH_TOKEN_COOKIE,
  setAuthCookies,
  clearAuthCookies
} from '@/lib/auth/cookies';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    let token: string | undefined = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

    if (!token) {
      try {
        const body = await req.json();
        token = body.refreshToken;
      } catch {
        // No body provided
      }
    }

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'No refresh token provided.' },
        { status: 401 }
      );
    }

    // Verify cryptographic signature and expiration
    const payload = await verifyRefreshToken(token);
    if (!payload || !payload.userId) {
      const response = NextResponse.json(
        { success: false, error: 'Invalid or expired refresh token.' },
        { status: 401 }
      );
      clearAuthCookies(response);
      return response;
    }

    // Fetch user from database
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: {
        business: true,
        userRoles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true }
                }
              }
            }
          }
        }
      }
    });

    if (!user || !user.isActive) {
      const response = NextResponse.json(
        { success: false, error: 'User account is inactive or not found.' },
        { status: 401 }
      );
      clearAuthCookies(response);
      return response;
    }

    // Hash the presented token and check against stored hash
    const presentedTokenHash = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    if (user.refreshTokenHash !== presentedTokenHash) {
      // Possible token reuse or revoked session! Invalidate all refresh tokens for security
      await prisma.user.update({
        where: { id: user.id },
        data: { refreshTokenHash: null }
      });
      const response = NextResponse.json(
        { success: false, error: 'Session revoked or token compromised. Please sign in again.' },
        { status: 401 }
      );
      clearAuthCookies(response);
      return response;
    }

    // Token is valid! Rotate refresh token
    const newTokenId = crypto.randomUUID();
    const newRefreshToken = await signRefreshToken(
      { userId: user.id, tokenId: newTokenId },
      undefined,
      '7d'
    );
    const newRefreshTokenHash = crypto
      .createHash('sha256')
      .update(newRefreshToken)
      .digest('hex');

    // Update in database
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: newRefreshTokenHash }
    });

    const primaryRole = (user.userRoles[0]?.role.name || 'CUSTOMER_BUYER') as any;
    const permissions = user.userRoles.flatMap(ur =>
      ur.role.permissions.map(rp => rp.permission.slug)
    );

    const sessionPayload: UserSession = {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: primaryRole,
      permissions,
      businessId: user.business?.id || null,
      businessName: user.business?.companyName || null,
      businessApproved: user.business ? user.business.verificationStatus === 'APPROVED' : true
    };

    const newAccessToken = await signAccessToken(sessionPayload, undefined, '15m');

    const response = NextResponse.json({
      success: true,
      message: 'Tokens rotated and refreshed successfully.',
      data: {
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        role: primaryRole,
        permissions
      }
    });

    setAuthCookies(response, newAccessToken, newRefreshToken);
    return response;
  } catch (error) {
    console.error('Refresh token error:', error);
    return NextResponse.json(
      { success: false, error: 'Token refresh failed due to server error.' },
      { status: 500 }
    );
  }
}
