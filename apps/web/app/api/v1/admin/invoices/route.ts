import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'invoices:create');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const status = req.nextUrl.searchParams.get('status') || undefined;
  const type = req.nextUrl.searchParams.get('type') || undefined;
  const search = req.nextUrl.searchParams.get('search')?.trim() || '';
  const page = Math.max(1, Number(req.nextUrl.searchParams.get('page') || 1));
  const limit = Math.min(100, Math.max(1, Number(req.nextUrl.searchParams.get('limit') || 50)));

  if (type && type !== 'PROFORMA' && type !== 'FINAL_TAX') {
    return NextResponse.json(
      { success: false, error: 'Invalid invoice type. Must be PROFORMA or FINAL_TAX.' },
      { status: 400 }
    );
  }

  const where: any = {};
  if (status && status !== 'ALL') where.status = status;
  if (type) where.invoiceType = type;
  if (search) {
    where.OR = [
      { invoiceNumber: { contains: search } },
      { business: { companyName: { contains: search } } },
      { order: { orderNumber: { contains: search } } }
    ];
  }

  const [totalCount, invoices] = await Promise.all([
    prisma.invoice.count({ where }),
    prisma.invoice.findMany({
      where,
      include: {
        business: { select: { id: true, companyName: true } },
        order: { select: { id: true, orderNumber: true } },
        payments: {
          where: { status: 'VERIFIED' },
          select: { verifiedAmount: true }
        }
      },
      orderBy: { issuedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit
    })
  ]);

  const data = invoices.map((inv) => {
    const verifiedPaid = inv.payments.reduce((sum, p) => sum + Number(p.verifiedAmount || 0), 0);
    const totalAmount = Number(inv.totalAmount);
    const outstanding = Math.max(0, totalAmount - verifiedPaid);
    return {
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      invoiceType: inv.invoiceType,
      status: inv.status,
      issuedAt: inv.issuedAt,
      totalAmount,
      verifiedPaid,
      outstanding,
      business: inv.business,
      order: inv.order
    };
  });

  return NextResponse.json({
    success: true,
    data,
    pagination: { page, limit, totalCount }
  });
}
