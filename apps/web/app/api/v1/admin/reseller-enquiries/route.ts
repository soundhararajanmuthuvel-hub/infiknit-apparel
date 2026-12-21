import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'quotations:manage');
  if ('errorResponse' in auth) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const search = searchParams.get('search')?.trim();

  const enquiries = await prisma.designSubmission.findMany({
    where: {
      resellerCustomerId: { not: null },
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { garmentType: { contains: search } },
              { business: { companyName: { contains: search } } },
              { resellerCustomer: { customerName: { contains: search } } },
              { resellerCustomer: { businessName: { contains: search } } }
            ]
          }
        : {})
    },
    include: {
      business: { select: { id: true, companyName: true, gstin: true } },
      resellerCustomer: { select: { id: true, customerName: true, businessName: true, email: true, phone: true } },
      product: { select: { id: true, title: true, basePrice: true } },
      quotations: {
        include: { items: true },
        orderBy: { createdAt: 'desc' }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  const enquiryIds = enquiries.map((e) => e.id);
  const commissions = enquiryIds.length
    ? await prisma.resellerCommission.findMany({
        where: { enquiryId: { in: enquiryIds } }
      })
    : [];
  const commissionMap = new Map(commissions.map((c) => [c.enquiryId, c]));

  const data = enquiries.map((e) => ({
    ...e,
    commission: commissionMap.get(e.id) || null
  }));

  return NextResponse.json({ success: true, data });
}
