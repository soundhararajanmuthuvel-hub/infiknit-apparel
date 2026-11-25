import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'payments:view');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const search = searchParams.get('search');
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
  const skip = (page - 1) * limit;

  const where: any = {};
  if (status && status !== 'ALL') where.status = status;
  if (search) {
    where.OR = [
      { utrNumber: { contains: search } },
      { business: { companyName: { contains: search } } },
      { invoice: { invoiceNumber: { contains: search } } }
    ];
  }

  try {
    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: {
          business: { select: { id: true, companyName: true, gstin: true } },
          invoice: { select: { id: true, invoiceNumber: true, totalAmount: true, advanceAmount: true } },
          order: { select: { id: true, orderNumber: true, catalogueType: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.payment.count({ where })
    ]);

    return NextResponse.json({
      success: true,
      data: {
        payments,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      },
      payments
    });
  } catch (error: any) {
    console.error('Error fetching admin payments:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error fetching payments.' },
      { status: 500 }
    );
  }
}
