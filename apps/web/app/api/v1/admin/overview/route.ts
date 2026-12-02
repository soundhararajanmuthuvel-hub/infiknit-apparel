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
      totalProducts,
      recentOrders,
      recentBusinesses
    ] = await Promise.all([
      prisma.business.count({ where: { verificationStatus: 'PENDING_APPROVAL' } }),
      prisma.business.count({ where: { verificationStatus: 'APPROVED' } }),
      prisma.order.count({
        where: { orderStatus: { notIn: ['DELIVERED', 'CANCELLED'] } }
      }),
      prisma.quotation.count({ where: { status: 'DRAFT' } }),
      prisma.payment.count({ where: { status: 'PENDING_VERIFICATION' } }),
      prisma.product.count({ where: { isPublished: true } }),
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
          pendingPayments,
          totalProducts,
          registeredBusinesses: pendingBusinesses + approvedBusinesses,
          newEnquiries: pendingQuotations
        },
        recentOrders,
        recentBusinesses
      }
    });
  } catch (err: any) {
    console.error('Failed to aggregate overview stats:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to aggregate overview statistics.' },
      { status: 500 }
    );
  }
}
