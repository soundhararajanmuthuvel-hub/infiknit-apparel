import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { loginSchema } from '@infiknit/shared';
import bcrypt from 'bcrypt';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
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

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password.' },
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

    const primaryRole = user.userRoles[0]?.role.name || 'CUSTOMER_BUYER';
    const permissions = user.userRoles.flatMap(ur =>
      ur.role.permissions.map(rp => rp.permission.slug)
    );

    return NextResponse.json({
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
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, error: 'Authentication failed due to server error.' },
      { status: 500 }
    );
  }
}
