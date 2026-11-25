import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'orders:view');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { searchParams } = new URL(req.url);
  const catalogueType = searchParams.get('catalogueType');
  const status = searchParams.get('status');
  const search = searchParams.get('search');
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
  const skip = (page - 1) * limit;

  const where: any = {};
  if (catalogueType && catalogueType !== 'ALL') {
    where.catalogueType = catalogueType;
  }
  if (status && status !== 'ALL') {
    where.orderStatus = status;
  }
  if (search) {
    where.OR = [
      { orderNumber: { contains: search } },
      { business: { companyName: { contains: search } } }
    ];
  }

  try {
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          business: { select: { id: true, companyName: true, city: true, state: true } },
          items: true,
          _count: { select: { items: true, statusHistory: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.order.count({ where })
    ]);

    return NextResponse.json({
      success: true,
      data: orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error: any) {
    console.error('Error fetching admin orders:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error fetching admin orders.' },
      { status: 500 }
    );
  }
}
