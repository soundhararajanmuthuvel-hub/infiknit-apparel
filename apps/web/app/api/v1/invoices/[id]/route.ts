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
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        business: {
          select: {
            id: true,
            companyName: true,
            gstin: true,
            businessType: true,
            addressLine1: true,
            addressLine2: true,
            city: true,
            state: true,
            postalCode: true
          }
        },
        order: {
          include: {
            items: true
          }
        },
        payments: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!invoice) {
      return NextResponse.json(
        { success: false, error: 'Invoice not found.' },
        { status: 404 }
      );
    }

    // Anti-IDOR Enforcement: returns 404 on cross-business access
    const scope = checkBusinessScope(session, invoice.businessId);
    if (!scope.allowed) {
      return NextResponse.json(
        { success: false, error: 'Invoice not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: invoice
    });
  } catch (error: any) {
    console.error('Error fetching invoice detail:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error fetching invoice detail.' },
      { status: 500 }
    );
  }
}
