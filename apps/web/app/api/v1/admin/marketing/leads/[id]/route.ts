import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requirePermission(req, 'marketing:leads:edit' as any);
  if ('errorResponse' in auth) return auth.errorResponse;

  const { session } = auth;
  const body = await req.json();

  const existing = await prisma.enquiry.findFirst({ where: { id: params.id, isDeleted: false } });
  if (!existing) {
    return NextResponse.json({ success: false, error: 'Lead not found.' }, { status: 404 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const lead = await tx.enquiry.update({
      where: { id: params.id },
      data: {
        statusId: body?.statusId ?? existing.statusId,
        assignedAdminId: body?.assignedAdminId !== undefined ? body.assignedAdminId : existing.assignedAdminId,
        priority: body?.priority ?? existing.priority,
        notes: body?.notes !== undefined ? body.notes : existing.notes,
        followUpDate: body?.followUpDate !== undefined ? (body.followUpDate ? new Date(body.followUpDate) : null) : existing.followUpDate,
        followUpCompletedAt: body?.markFollowUpCompleted ? new Date() : existing.followUpCompletedAt
      }
    });

    await tx.auditLog.create({
      data: {
        userId: session.userId,
        action: 'UPDATE_MARKETING_LEAD',
        module: 'marketing',
        recordId: lead.id,
        details: JSON.stringify({ statusId: lead.statusId, assignedAdminId: lead.assignedAdminId, priority: lead.priority })
      }
    });

    return lead;
  });

  return NextResponse.json({ success: true, message: 'Lead updated.', data: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requirePermission(req, 'marketing:leads:delete' as any);
  if ('errorResponse' in auth) return auth.errorResponse;

  const { session } = auth;
  const existing = await prisma.enquiry.findFirst({ where: { id: params.id, isDeleted: false } });
  if (!existing) {
    return NextResponse.json({ success: false, error: 'Lead not found.' }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.enquiry.update({
      where: { id: params.id },
      data: { isDeleted: true, deletedAt: new Date() }
    });
    await tx.auditLog.create({
      data: {
        userId: session.userId,
        action: 'DELETE_MARKETING_LEAD',
        module: 'marketing',
        recordId: params.id,
        details: JSON.stringify({ referenceNumber: existing.referenceNumber })
      }
    });
  });

  return NextResponse.json({ success: true, message: 'Lead deleted.' });
}
