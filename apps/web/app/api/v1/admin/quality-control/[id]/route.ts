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
    const remarks = typeof body?.remarks === 'string' ? body.remarks.trim() : '';

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Status must be APPROVED or REJECTED.' },
        { status: 400 }
      );
    }

    const existing = await prisma.qualityInspection.findUnique({ where: { id: params.id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Quality inspection not found.' }, { status: 404 });
    }

    if (existing.status === 'APPROVED') {
      return NextResponse.json(
        { success: false, error: 'Approved quality inspections cannot be modified.' },
        { status: 409 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const qc = await tx.qualityInspection.update({
        where: { id: params.id },
        data: {
          status,
          remarks: remarks || existing.remarks,
          approvedById: session.userId,
          approvedAt: new Date()
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: status === 'APPROVED' ? 'APPROVE_QUALITY_INSPECTION' : 'REJECT_QUALITY_INSPECTION',
          module: 'quality_control',
          recordId: qc.id,
          details: JSON.stringify({
            inspectionRef: qc.inspectionRef,
            previousStatus: existing.status,
            newStatus: status,
            remarks: remarks || null
          })
        }
      });

      return qc;
    });

    return NextResponse.json({
      success: true,
      message: `Quality inspection ${updated.inspectionRef} ${status.toLowerCase()}.`,
      data: updated
    });
  } catch (error: any) {
    console.error('Update QC error:', error);
    return NextResponse.json({ success: false, error: error?.message || 'Failed to update quality inspection.' }, { status: 500 });
  }
}
