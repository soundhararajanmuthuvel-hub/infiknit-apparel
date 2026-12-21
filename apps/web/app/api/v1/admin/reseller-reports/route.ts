import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'orders:reports');
  if ('errorResponse' in auth) return auth.errorResponse;

  const [
    totalResellers,
    pendingResellers,
    activeResellers,
    totalCustomers,
    totalEnquiries,
    commissions,
    settlements,
    resellerOrders
  ] = await Promise.all([
    prisma.business.count({ where: { businessType: 'RESELLER' } }),
    prisma.business.count({ where: { businessType: 'RESELLER', verificationStatus: 'PENDING' } }),
    prisma.business.count({ where: { businessType: 'RESELLER', verificationStatus: 'APPROVED' } }),
    prisma.resellerCustomer.count(),
    prisma.designSubmission.count({ where: { resellerCustomerId: { not: null } } }),
    prisma.resellerCommission.findMany({ select: { status: true, commissionAmount: true } }),
    prisma.resellerCommissionSettlement.findMany({ select: { amount: true } }),
    prisma.order.findMany({
      where: { business: { businessType: 'RESELLER' } },
      select: { orderStatus: true, grandTotal: true }
    })
  ]);

  const sumCommission = (status: string) =>
    commissions
      .filter((c) => c.status === status)
      .reduce((acc, c) => acc + Number(c.commissionAmount), 0);

  const settledCommission = settlements.reduce((acc, s) => acc + Number(s.amount), 0);
  const totalWholesaleSales = resellerOrders.reduce((acc, o) => acc + Number(o.grandTotal), 0);

  return NextResponse.json({
    success: true,
    data: {
      totalResellers,
      pendingResellers,
      activeResellers,
      totalCustomers,
      totalEnquiries,
      totalWholesaleSales: Number(totalWholesaleSales.toFixed(2)),
      totalOrders: resellerOrders.length,
      proposedCommission: Number(sumCommission('PROPOSED').toFixed(2)),
      approvedCommission: Number(sumCommission('APPROVED').toFixed(2)),
      earnedCommission: Number(sumCommission('EARNED').toFixed(2)),
      settledCommission: Number(settledCommission.toFixed(2))
    }
  });
}
