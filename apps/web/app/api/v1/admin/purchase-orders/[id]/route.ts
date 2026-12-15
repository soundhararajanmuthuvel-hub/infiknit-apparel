import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requirePermission(req, 'orders:edit');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { session } = auth;

  try {
    const body = await req.json();
    const status = String(body?.status || '').toUpperCase();
    const reviewNotes = typeof body?.reviewNotes === 'string' ? body.reviewNotes.trim() : '';

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Status must be APPROVED or REJECTED.' },
        { status: 400 }
      );
    }

    if (status === 'REJECTED' && !reviewNotes) {
      return NextResponse.json(
        { success: false, error: 'Rejection notes are mandatory when rejecting a Purchase Order.' },
        { status: 400 }
      );
    }

    const existing = await prisma.purchaseOrder.findUnique({ where: { id: params.id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Purchase Order not found.' }, { status: 404 });
    }
    if (existing.status !== 'SUBMITTED') {
      return NextResponse.json(
        { success: false, error: `Purchase Order ${existing.poNumber} is already ${existing.status} and cannot be reviewed again.` },
        { status: 409 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.purchaseOrder.updateMany({
        where: { id: params.id, status: 'SUBMITTED' },
        data: {
          status,
          reviewerId: session.userId,
          reviewNotes: reviewNotes || null,
          reviewedAt: new Date()
        }
      });

      if (res.count === 0) {
        return null;
      }

      const po = await tx.purchaseOrder.findUniqueOrThrow({ where: { id: params.id } });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: status === 'APPROVED' ? 'APPROVE_PURCHASE_ORDER' : 'REJECT_PURCHASE_ORDER',
          module: 'purchase_orders',
          recordId: po.id,
          details: JSON.stringify({
            poNumber: po.poNumber,
            previousStatus: existing.status,
            newStatus: status,
            reviewNotes: reviewNotes || null
          })
        }
      });

      return po;
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Purchase Order was already reviewed by another request.' },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Purchase Order ${updated.poNumber} ${status.toLowerCase()}.`,
      data: updated
    });
  } catch (error: any) {
    console.error('PO review error:', error);
    return NextResponse.json({ success: false, error: error?.message || 'Failed to review Purchase Order.' }, { status: 500 });
  }
}
