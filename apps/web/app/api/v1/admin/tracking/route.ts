import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'orders:view');
    if ('errorResponse' in auth) return auth.errorResponse;

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search')?.trim() || '';

    const where: any = {};
    if (search) {
      where.OR = [
        { orderNumber: { contains: search } },
        { trackingNumber: { contains: search } },
        { trackingCourier: { contains: search } },
        { business: { companyName: { contains: search } } }
      ];
    }

    const orders = await prisma.order.findMany({
      where,
      include: { business: { select: { id: true, companyName: true } } },
      orderBy: { updatedAt: 'desc' }
    });

    return NextResponse.json({ success: true, data: { orders } });
  } catch (error) {
    console.error('Tracking GET error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load tracking records.' }, { status: 500 });
  }
}
