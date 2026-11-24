import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { getSession } from '@/lib/auth/server';
import { clearAuthCookies, REFRESH_TOKEN_COOKIE } from '@/lib/auth/cookies';
import { verifyRefreshToken } from '@infiknit/shared';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    let userId = session?.userId;

    if (!userId) {
      const refreshToken = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
      if (refreshToken) {
        const payload = await verifyRefreshToken(refreshToken);
        if (payload?.userId) {
          userId = payload.userId;
        }
      }
    }

    if (userId) {
      await prisma.user.update({
        where: { id: userId },
        data: { refreshTokenHash: null }
      });
    }

    const response = NextResponse.json({
      success: true,
      message: 'Logged out successfully.'
    });

    clearAuthCookies(response);
    return response;
  } catch (error) {
    console.error('Logout error:', error);
    const response = NextResponse.json({
      success: true,
      message: 'Logged out.'
    });
    clearAuthCookies(response);
    return response;
  }
}
