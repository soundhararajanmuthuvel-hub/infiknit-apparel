import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';
import { isInternalStaff } from '@infiknit/shared';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  if (!isInternalStaff(auth.session.role)) {
    return NextResponse.json(
      { success: false, error: 'Forbidden. Admin privileges required.' },
      { status: 403 }
    );
  }

  try {
    const [
      pendingBusinesses,
      approvedBusinesses,
      activeOrders,
      pendingQuotations,
      pendingPayments,
      recentOrders,
      recentBusinesses
    ] = await Promise.all([
      prisma.business.count({ where: { verificationStatus: 'PENDING_APPROVAL' } }),
      prisma.business.count({ where: { verificationStatus: 'APPROVED' } }),
      prisma.order.count({
        where: { orderStatus: { notIn: ['DELIVERED', 'CANCELLED'] } }
      }),
      prisma.quotation.count({ where: { status: 'DRAFT' } }),
      // Real database query for Addendum A: count of PENDING_VERIFICATION payments
      prisma.payment.count({ where: { status: 'PENDING_VERIFICATION' } }),
      prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { business: { select: { companyName: true } } }
      }),
      prisma.business.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' }
      })
    ]);

    return NextResponse.json({
      success: true,
      data: {
        stats: {
          pendingBusinesses,
          approvedBusinesses,
          activeOrders,
          pendingQuotations,
          pendingPayments
        },
        recentOrders,
        recentBusinesses
      }
    });
  } catch (error: any) {
    console.error('Error fetching admin overview:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error fetching operations overview.' },
      { status: 500 }
    );
  }
}
