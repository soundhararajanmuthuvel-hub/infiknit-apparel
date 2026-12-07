import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'quotations:view');
    if ('errorResponse' in auth) return auth.errorResponse;

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search')?.trim() || '';
    const statusId = searchParams.get('statusId') || '';

    const where: any = {
      customerType: 'B2B',
      isDeleted: false
    };
    if (statusId) where.statusId = statusId;
    if (search) {
      where.OR = [
        { referenceNumber: { contains: search } },
        { businessName: { contains: search } },
        { fullName: { contains: search } },
        { email: { contains: search } }
      ];
    }

    const [enquiries, statuses] = await Promise.all([
      prisma.enquiry.findMany({
        where,
        include: {
          status: true,
          items: true,
          history: {
            orderBy: { createdAt: 'desc' },
            include: { admin: { select: { fullName: true } } }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.leadStatus.findMany({ orderBy: { name: 'asc' } })
    ]);

    const summary = {
      total: enquiries.length,
      newCount: enquiries.filter((e) => e.status.name.toLowerCase().includes('new')).length,
      underReview: enquiries.filter((e) => e.status.name.toLowerCase().includes('review') || e.status.name.toLowerCase().includes('contacted')).length,
      quotationSent: enquiries.filter((e) => e.status.name.toLowerCase().includes('quot')).length,
      converted: enquiries.filter((e) => e.status.name.toLowerCase().includes('convert') || e.status.name.toLowerCase().includes('won')).length
    };

    return NextResponse.json({
      success: true,
      data: { enquiries, statuses, summary }
    });
  } catch (error) {
    console.error('B2B enquiries GET error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load B2B enquiries.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'quotations:edit');
    if ('errorResponse' in auth) return auth.errorResponse;
    const { session } = auth;

    const body = await req.json();
    const { enquiryId, statusId, note } = body;

    if (!enquiryId) {
      return NextResponse.json({ success: false, error: 'enquiryId is required.' }, { status: 400 });
    }

    const existing = await prisma.enquiry.findUnique({
      where: { id: enquiryId },
      include: { status: true }
    });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Enquiry not found.' }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const upd = statusId
        ? await tx.enquiry.update({ where: { id: enquiryId }, data: { statusId }, include: { status: true } })
        : existing;

      if (statusId && statusId !== existing.statusId) {
        await tx.enquiryHistory.create({
          data: {
            enquiryId,
            adminId: session.userId,
            action: 'STATUS_CHANGED',
            oldValue: existing.status.name,
            newValue: upd.status.name,
            notes: note?.trim() || null
          }
        });
      } else if (note?.trim()) {
        await tx.enquiryHistory.create({
          data: {
            enquiryId,
            adminId: session.userId,
            action: 'NOTE_ADDED',
            notes: note.trim()
          }
        });
      }

      return upd;
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('B2B enquiries PATCH error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update enquiry.' }, { status: 500 });
  }
}
