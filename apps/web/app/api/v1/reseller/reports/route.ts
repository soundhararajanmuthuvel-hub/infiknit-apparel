import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;

  if (!session.businessId) {
    return NextResponse.json({ success: false, error: 'Reseller business not found.' }, { status: 403 });
  }

  const [totalCustomers, totalEnquiries, acceptedQuotations, orders, commissions, settlements] =
    await Promise.all([
      prisma.resellerCustomer.count({ where: { resellerBusinessId: session.businessId } }),
      prisma.designSubmission.count({
        where: { businessId: session.businessId, resellerCustomerId: { not: null } }
      }),
      prisma.resellerCustomerQuotation.count({
        where: { resellerBusinessId: session.businessId, status: 'ACCEPTED' }
      }),
      prisma.order.findMany({
        where: { businessId: session.businessId },
        select: { orderStatus: true, grandTotal: true }
      }),
      prisma.resellerCommission.findMany({
        where: { resellerBusinessId: session.businessId },
        select: { status: true, commissionAmount: true }
      }),
      prisma.resellerCommissionSettlement.findMany({
        where: { resellerBusinessId: session.businessId },
        select: { amount: true }
      })
    ]);

  const sumCommission = (status: string) =>
    commissions
      .filter((c) => c.status === status)
      .reduce((acc, c) => acc + Number(c.commissionAmount), 0);

  return NextResponse.json({
    success: true,
    data: {
      totalCustomers,
      totalEnquiries,
      acceptedQuotations,
      activeOrders: orders.filter((o) => o.orderStatus !== 'DELIVERED' && o.orderStatus !== 'CANCELLED').length,
      completedOrders: orders.filter((o) => o.orderStatus === 'DELIVERED').length,
      wholesalePurchases: Number(orders.reduce((acc, o) => acc + Number(o.grandTotal), 0).toFixed(2)),
      proposedCommission: Number(sumCommission('PROPOSED').toFixed(2)),
      approvedCommission: Number(sumCommission('APPROVED').toFixed(2)),
      earnedCommission: Number(sumCommission('EARNED').toFixed(2)),
      settledCommission: Number(settlements.reduce((acc, s) => acc + Number(s.amount), 0).toFixed(2))
    }
  });
}
