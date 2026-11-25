import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';
import { isInternalStaff } from '@infiknit/shared';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { session } = auth;
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
  const skip = (page - 1) * limit;

  const isStaff = isInternalStaff(session.role);
  const where: any = {};
  if (!isStaff) {
    where.businessId = session.businessId;
  } else if (searchParams.get('businessId')) {
    where.businessId = searchParams.get('businessId');
  }

  if (status) where.status = status;

  try {
    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: {
          business: { select: { id: true, companyName: true } },
          order: { select: { id: true, orderNumber: true, catalogueType: true, totalQuantity: true } },
          payments: { select: { id: true, status: true, enteredAmount: true, verifiedAmount: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.invoice.count({ where })
    ]);

    return NextResponse.json({
      success: true,
      data: {
        invoices,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      },
      invoices
    });
  } catch (error: any) {
    console.error('Error fetching invoices:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error fetching invoices.' },
      { status: 500 }
    );
  }
}
