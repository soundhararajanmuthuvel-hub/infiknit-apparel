import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireBusinessApproved } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireBusinessApproved(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  const businessId = auth.session.businessId!;

  const [quotations, orders, payments] = await Promise.all([
    prisma.quotation.findMany({
      where: { businessId },
      select: { id: true, quotationNumber: true, status: true, grandTotal: true, createdAt: true },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.order.findMany({
      where: { businessId },
      select: { id: true, orderNumber: true, orderStatus: true, grandTotal: true, createdAt: true },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.payment.findMany({
      where: { businessId, status: 'VERIFIED' },
      select: { verifiedAmount: true }
    })
  ]);

  const pendingQuotations = quotations.filter((q) => ['DRAFT', 'SENT'].includes(q.status)).length;
  const confirmedOrders = orders.length;
  const inProductionOrders = orders.filter((o) => ['IN_PRODUCTION', 'PROCESSING_COMPLETED'].includes(o.orderStatus)).length;
  const dispatchedOrders = orders.filter((o) => ['DISPATCHED', 'DELIVERED'].includes(o.orderStatus)).length;
  const totalOrderValue = orders.reduce((s, o) => s + Number(o.grandTotal), 0);
  const verifiedPaymentsTotal = payments.reduce((s, p) => s + Number(p.verifiedAmount || 0), 0);
  const outstandingBalance = Math.max(0, totalOrderValue - verifiedPaymentsTotal);

  return NextResponse.json({
    success: true,
    data: {
      pendingQuotations,
      confirmedOrders,
      inProductionOrders,
      dispatchedOrders,
      verifiedPaymentsTotal,
      outstandingBalance,
      recentQuotations: quotations.slice(0, 5),
      recentOrders: orders.slice(0, 5)
    }
  });
}
