import { NextRequest, NextResponse } from 'next/server';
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
