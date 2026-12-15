import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'orders:view');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const status = req.nextUrl.searchParams.get('status') || undefined;
  const search = req.nextUrl.searchParams.get('search')?.trim() || '';

  const where: any = {};
  if (status && status !== 'ALL') {
    where.status = status;
  }
  if (search) {
    where.OR = [
      { poNumber: { contains: search } },
      { business: { companyName: { contains: search } } },
      { quotation: { quotationNumber: { contains: search } } }
    ];
  }

  const pos = await prisma.purchaseOrder.findMany({
    where,
    include: {
      business: { select: { id: true, companyName: true } },
      quotation: { select: { id: true, quotationNumber: true, grandTotal: true } },
      submittedBy: { select: { id: true, fullName: true, email: true } },
      reviewer: { select: { id: true, fullName: true } }
    },
    orderBy: { createdAt: 'desc' },
    take: 100
  });

  return NextResponse.json({ success: true, data: pos });
}
