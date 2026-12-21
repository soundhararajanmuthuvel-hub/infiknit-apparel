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

  const enquiry = await prisma.designSubmission.findFirst({
    where: { id: params.id, businessId: session.businessId, resellerCustomerId: { not: null } },
    include: {
      resellerCustomer: true,
      product: { select: { id: true, title: true, basePrice: true } },
      quotations: {
        include: { items: true },
        orderBy: { createdAt: 'desc' }
      }
    }
  });

  if (!enquiry) {
    return NextResponse.json({ success: false, error: 'Enquiry not found.' }, { status: 404 });
  }

  const commission = await prisma.resellerCommission.findFirst({
    where: { enquiryId: enquiry.id, resellerBusinessId: session.businessId }
  });

  return NextResponse.json({
    success: true,
    data: { ...enquiry, commission }
  });
}
