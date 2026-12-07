import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'leads_b2c:view');
    if ('errorResponse' in auth) return auth.errorResponse;

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search')?.trim() || '';
    const statusId = searchParams.get('statusId') || '';

    const where: any = { customerType: 'B2C', isDeleted: false };
    if (statusId) where.statusId = statusId;
    if (search) {
      where.OR = [
        { referenceNumber: { contains: search } },
        { fullName: { contains: search } },
        { email: { contains: search } }
      ];
    }

    const [enquiries, statuses] = await Promise.all([
      prisma.enquiry.findMany({
        where,
        include: { status: true, items: true },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.leadStatus.findMany({ orderBy: { name: 'asc' } })
    ]);

    return NextResponse.json({ success: true, data: { enquiries, statuses } });
  } catch (error) {
    console.error('B2C enquiries GET error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load B2C enquiries.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'leads_b2c:edit');
    if ('errorResponse' in auth) return auth.errorResponse;
    const { session } = auth;

    const body = await req.json();
    const { enquiryId, statusId, note } = body;
    if (!enquiryId) return NextResponse.json({ success: false, error: 'enquiryId is required.' }, { status: 400 });

    const existing = await prisma.enquiry.findUnique({ where: { id: enquiryId }, include: { status: true } });
    if (!existing) return NextResponse.json({ success: false, error: 'Enquiry not found.' }, { status: 404 });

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
          data: { enquiryId, adminId: session.userId, action: 'NOTE_ADDED', notes: note.trim() }
        });
      }
      return upd;
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('B2C enquiries PATCH error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update B2C enquiry.' }, { status: 500 });
  }
}
