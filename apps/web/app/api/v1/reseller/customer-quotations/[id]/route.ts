import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;

  if (!session.businessId) {
    return NextResponse.json({ success: false, error: 'Reseller business not found.' }, { status: 403 });
  }

  const quotation = await prisma.resellerCustomerQuotation.findFirst({
    where: { id: params.id, resellerBusinessId: session.businessId },
    include: {
      resellerCustomer: true,
      resellerBusiness: { select: { id: true, companyName: true, city: true, state: true } }
    }
  });

  if (!quotation) {
    return NextResponse.json({ success: false, error: 'Customer quotation not found.' }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: quotation });
}
