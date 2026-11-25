import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requirePermission(req, 'orders:view');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { id } = params;

  try {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        business: true,
        items: true,
        statusHistory: {
          orderBy: { createdAt: 'desc' }
        },
        invoices: {
          orderBy: { createdAt: 'desc' }
        },
        payments: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: order
    });
  } catch (error: any) {
    console.error('Error fetching admin order detail:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error fetching admin order detail.' },
      { status: 500 }
    );
  }
}
