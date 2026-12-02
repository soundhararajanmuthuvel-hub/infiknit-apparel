import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'inventory:view');
    if ('errorResponse' in auth) return auth.errorResponse;

    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '25', 10)));

    const where: any = {};
    if (type) where.type = type;

    const [total, movements] = await Promise.all([
      prisma.stockMovement.count({ where }),
      prisma.stockMovement.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          variant: { include: { product: true } },
          location: true,
          performedBy: { select: { fullName: true, email: true } }
        }
      })
    ]);

    return NextResponse.json({
      success: true,
      data: {
        movements,
        pagination: { total, page, pageSize: limit, totalPages: Math.ceil(total / limit) }
      }
    });
  } catch (error) {
    console.error('Movements history error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load stock movements.' }, { status: 500 });
  }
}
