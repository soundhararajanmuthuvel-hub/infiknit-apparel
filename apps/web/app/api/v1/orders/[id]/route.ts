import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireAuth, checkBusinessScope } from '@/lib/auth/server';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { session } = auth;
  const { id } = params;

  try {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        business: {
          select: {
            id: true,
            companyName: true,
            businessType: true,
            gstin: true,
            city: true,
            state: true
          }
        },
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

    // Anti-IDOR Enforcement: If not staff, client can only view their own business orders.
    // Return 404 to prevent resource existence enumeration.
    const scope = checkBusinessScope(session, order.businessId);
    if (!scope.allowed) {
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
    console.error('Error fetching order detail:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error fetching order detail.' },
      { status: 500 }
    );
  }
}
