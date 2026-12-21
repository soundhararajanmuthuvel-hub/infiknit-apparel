import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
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
        { success: false, error: 'User account not found or deactivated.' },
        { status: 404 }
      );
    }

    const primaryRole = user.userRoles[0]?.role.name || 'CUSTOMER_BUYER';
    const permissions = user.userRoles.flatMap(ur =>
      ur.role.permissions.map(rp => rp.permission.slug)
    );

    return NextResponse.json({
      success: true,
      data: {
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        role: primaryRole,
        permissions,
        business: user.business
          ? {
              id: user.business.id,
              companyName: user.business.companyName,
              businessType: user.business.businessType,
              gstin: user.business.gstin,
              city: user.business.city,
              state: user.business.state,
              verificationStatus: user.business.verificationStatus,
              rejectionReason: user.business.rejectionReason,
              verifiedAt: user.business.verifiedAt
            }
          : null
      }
    });
  } catch (error) {
    console.error('Error fetching current user profile:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve profile.' },
      { status: 500 }
    );
  }
}

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[0-9\s-]{8,16}$/, 'Please enter a valid phone number')
});

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation failed',
          errors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const { fullName, phone } = parsed.data;

    const existingPhone = await prisma.user.findFirst({
      where: {
        phone,
        id: { not: session.userId }
      },
      select: { id: true }
    });
    if (existingPhone) {
      return NextResponse.json(
        { success: false, error: 'This phone number is already registered to another account.' },
        { status: 409 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id: session.userId },
        data: { fullName, phone },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'UPDATE_PROFILE',
          module: 'auth',
          recordId: session.userId,
          details: JSON.stringify({ fullName, phone })
        }
      });

      return u;
    });

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
      data: updated
    });
  } catch (error) {
    console.error('PATCH /api/v1/auth/me error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update profile.' },
      { status: 500 }
    );
  }
}
