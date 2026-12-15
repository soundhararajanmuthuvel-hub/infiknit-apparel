import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'marketing:leads:view' as any);
  if ('errorResponse' in auth) return auth.errorResponse;

  const sp = req.nextUrl.searchParams;
  const search = sp.get('search')?.trim() || '';
  const source = sp.get('source') || '';
  const statusId = sp.get('statusId') || '';
  const assignedAdminId = sp.get('assignedAdminId') || '';
  const page = Math.max(1, parseInt(sp.get('page') || '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') || '25', 10)));
  const skip = (page - 1) * limit;

  const where: any = { isDeleted: false };
  if (source && source !== 'ALL') where.leadSource = source;
  if (statusId && statusId !== 'ALL') where.statusId = statusId;
  if (assignedAdminId && assignedAdminId !== 'ALL') where.assignedAdminId = assignedAdminId;
  if (search) {
    where.OR = [
      { fullName: { contains: search } },
      { email: { contains: search } },
      { phone: { contains: search } },
      { businessName: { contains: search } },
      { referenceNumber: { contains: search } }
    ];
  }

  const [total, leads, statuses] = await Promise.all([
    prisma.enquiry.count({ where }),
    prisma.enquiry.findMany({
      where,
      include: {
        status: { select: { id: true, name: true, color: true } },
        assignedAdmin: { select: { id: true, fullName: true } }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit
    }),
    prisma.leadStatus.findMany({ where: { isActive: true }, orderBy: { displayOrder: 'asc' } })
  ]);

  return NextResponse.json({
    success: true,
    data: { leads, statuses, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'marketing:leads:create' as any);
  if ('errorResponse' in auth) return auth.errorResponse;

  const { session } = auth;

  try {
    const body = await req.json();
    const fullName = String(body?.fullName || '').trim();
    const email = String(body?.email || '').trim();
    const phone = String(body?.phone || '').trim();

    if (!fullName || !email || !phone) {
      return NextResponse.json(
        { success: false, error: 'fullName, email, and phone are required.' },
        { status: 400 }
      );
    }

    const defaultStatus = await prisma.leadStatus.findFirst({ orderBy: { displayOrder: 'asc' } });
    if (!defaultStatus) {
      return NextResponse.json({ success: false, error: 'No LeadStatus configured.' }, { status: 500 });
    }

    const referenceNumber = `LEAD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    const created = await prisma.$transaction(async (tx) => {
      const lead = await tx.enquiry.create({
        data: {
          referenceNumber,
          customerType: body?.businessName ? 'B2B' : 'B2C',
          fullName,
          email,
          phone,
          businessName: body?.businessName || null,
          location: body?.location || null,
          leadSource: body?.leadSource || 'Direct',
          campaignName: body?.campaignName || null,
          adName: body?.adName || null,
          utmSource: body?.utmSource || null,
          utmMedium: body?.utmMedium || null,
          utmCampaign: body?.utmCampaign || null,
          utmContent: body?.utmContent || null,
          utmTerm: body?.utmTerm || null,
          interestedProduct: body?.interestedProduct || null,
          estimatedQuantity: body?.estimatedQuantity ? Number(body.estimatedQuantity) : null,
          priority: body?.priority || 'MEDIUM',
          notes: body?.notes || null,
          message: body?.message || 'Manual marketing lead entry',
          statusId: defaultStatus.id,
          followUpDate: body?.followUpDate ? new Date(body.followUpDate) : null,
          consentGiven: true
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'CREATE_MARKETING_LEAD',
          module: 'marketing',
          recordId: lead.id,
          details: JSON.stringify({ referenceNumber, fullName, email, leadSource: lead.leadSource })
        }
      });

      return lead;
    });

    return NextResponse.json({ success: true, message: `Lead ${referenceNumber} created.`, data: created }, { status: 201 });
  } catch (error: any) {
    console.error('Create marketing lead error:', error);
    return NextResponse.json({ success: false, error: error?.message || 'Failed to create lead.' }, { status: 500 });
  }
}
