import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;
    if (!session.businessId) {
      return NextResponse.json({ success: true, data: [] });
    }

    const quotations = await prisma.quotation.findMany({
      where: {
        businessId: session.businessId,
        status: { in: ['SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED'] }
      },
      orderBy: { createdAt: 'desc' },
      include: {
        items: true,
        designSubmission: {
          select: {
            id: true,
            garmentType: true,
            orderType: true,
            totalQuantity: true
          }
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: quotations
    });
  } catch (error) {
    console.error('Error fetching customer quotations:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve quotations.' },
      { status: 500 }
    );
  }
}
