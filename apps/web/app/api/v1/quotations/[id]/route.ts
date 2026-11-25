import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireAuth, checkBusinessScope } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;
    const quotation = await prisma.quotation.findUnique({
      where: { id: params.id },
      include: {
        business: true,
        items: true,
        designSubmission: true
      }
    });

    if (!quotation) {
      return NextResponse.json(
        { success: false, error: 'Quotation not found.' },
        { status: 404 }
      );
    }

    // Anti-IDOR: verify client owns this quotation
    const scope = checkBusinessScope(session, quotation.businessId);
    if (!scope.allowed) {
      return scope.errorResponse!;
    }

    return NextResponse.json({
      success: true,
      data: quotation
    });
  } catch (error) {
    console.error('Error fetching quotation details:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve quotation details.' },
      { status: 500 }
    );
  }
}
