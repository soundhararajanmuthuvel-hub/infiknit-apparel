import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'orders:view');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const status = req.nextUrl.searchParams.get('status') || undefined;
  const orderId = req.nextUrl.searchParams.get('orderId') || undefined;

  const where: any = {};
  if (status && status !== 'ALL') where.status = status;
  if (orderId) where.orderId = orderId;

  const inspections = await prisma.qualityInspection.findMany({
    where,
    include: {
      order: {
        select: {
          id: true,
          orderNumber: true,
          totalQuantity: true,
          business: { select: { companyName: true } }
        }
      },
      inspector: { select: { id: true, fullName: true } },
      approvedBy: { select: { id: true, fullName: true } }
    },
    orderBy: { createdAt: 'desc' },
    take: 100
  });

  return NextResponse.json({ success: true, data: inspections });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'orders:edit');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { session } = auth;

  try {
    const body = await req.json();
    const orderId = String(body?.orderId || '').trim();
    const quantityInspected = Number(body?.quantityInspected);
    const quantityPassed = Number(body?.quantityPassed);
    const quantityRejected = Number(body?.quantityRejected);
    const remarks = typeof body?.remarks === 'string' ? body.remarks.trim() : '';

    if (!orderId) {
      return NextResponse.json({ success: false, error: 'orderId is required.' }, { status: 400 });
    }
    if (
      !Number.isInteger(quantityInspected) ||
      !Number.isInteger(quantityPassed) ||
      !Number.isInteger(quantityRejected) ||
      quantityInspected <= 0 ||
      quantityPassed < 0 ||
      quantityRejected < 0 ||
      quantityPassed + quantityRejected !== quantityInspected
    ) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid quantities: quantityInspected must be > 0 and equal quantityPassed + quantityRejected.'
        },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      return NextResponse.json({ success: false, error: 'Order not found.' }, { status: 404 });
    }

    const inspectionRef = `QC-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

    const created = await prisma.$transaction(async (tx) => {
      const qc = await tx.qualityInspection.create({
        data: {
          inspectionRef,
          orderId: order.id,
          inspectorId: session.userId,
          quantityInspected,
          quantityPassed,
          quantityRejected,
          remarks: remarks || null,
          status: 'PENDING'
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'CREATE_QUALITY_INSPECTION',
          module: 'quality_control',
          recordId: qc.id,
          details: JSON.stringify({
            inspectionRef,
            orderNumber: order.orderNumber,
            quantityInspected,
            quantityPassed,
            quantityRejected
          })
        }
      });

      return qc;
    });

    return NextResponse.json(
      { success: true, message: `Quality inspection ${inspectionRef} created.`, data: created },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Create QC error:', error);
    return NextResponse.json({ success: false, error: error?.message || 'Failed to create quality inspection.' }, { status: 500 });
  }
}
