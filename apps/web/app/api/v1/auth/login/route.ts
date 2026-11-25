import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { prisma } from '@infiknit/database';
import { loginSchema, signAccessToken, signRefreshToken, isAccountLocked, UserSession } from '@infiknit/shared';
import { setAuthCookies } from '@/lib/auth/cookies';

export async function POST(req: NextRequest) {
  try {
    let body: any;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: 'Malformed JSON payload.' },
        { status: 400 }
      );
    }
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid login credentials',
          errors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email },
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
      return NextResponse.json(
        { success: false, error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    // Check account lockout
    if (isAccountLocked(user.lockoutUntil)) {
      const lockMinutesRemaining = Math.max(
        1,
        Math.ceil((new Date(user.lockoutUntil!).getTime() - Date.now()) / (60 * 1000))
      );
      return NextResponse.json(
        {
          success: false,
          locked: true,
          error: `Account is temporarily locked due to multiple failed login attempts. Please try again in ${lockMinutesRemaining} minute(s).`
        },
        { status: 423 }
      );
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      const newAttempts = user.failedLoginAttempts + 1;
      const shouldLock = newAttempts >= 5;
      const lockoutUntil = shouldLock
        ? new Date(Date.now() + 15 * 60 * 1000) // 15 min lock
        : null;

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: newAttempts,
          lockoutUntil
        }
      });

      if (shouldLock) {
        return NextResponse.json(
          {
            success: false,
            error:
              'Too many failed login attempts. Your account has been temporarily locked for 15 minutes.'
          },
          { status: 429 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          error: `Invalid email or password. Attempt ${newAttempts} of 5 before lockout.`
        },
        { status: 401 }
      );
    }

    // Check Business Status if customer
    if (user.business) {
      if (user.business.verificationStatus === 'PENDING_APPROVAL') {
        return NextResponse.json(
          {
            success: false,
            error:
              'Your business registration is currently pending admin verification. Ordering access will be enabled once your account is verified.',
            status: 'PENDING_APPROVAL'
          },
          { status: 403 }
        );
      }

      if (user.business.verificationStatus === 'REJECTED') {
        return NextResponse.json(
          {
            success: false,
            error: `Your business registration was not approved. Reason: ${
              user.business.rejectionReason || 'Verification requirements not met.'
            }`,
            status: 'REJECTED'
          },
          { status: 403 }
        );
      }
    }

    // Reset failed attempts on successful password check
    if (user.failedLoginAttempts > 0 || user.lockoutUntil) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: 0,
          lockoutUntil: null
        }
      });
    }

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

    // Generate JWT access token (15 mins) and refresh token (7 days)
    const accessToken = await signAccessToken(sessionPayload, undefined, '15m');
    const tokenId = crypto.randomUUID();
    const refreshToken = await signRefreshToken({ userId: user.id, tokenId }, undefined, '7d');

    // Store hash of refresh token
    const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash }
    });

    const response = NextResponse.json({
      success: true,
      message: 'Login successful.',
      data: {
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        role: primaryRole,
        permissions,
        business: user.business
          ? {
              id: user.business.id,
              companyName: user.business.companyName,
              verificationStatus: user.business.verificationStatus
            }
          : null
      }
    });

    // Set secure HTTP-only cookies
    setAuthCookies(response, accessToken, refreshToken);

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, error: 'Authentication failed due to server error.' },
      { status: 500 }
    );
  }
}
