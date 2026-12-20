import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import { dispatchStockForOrder } from '@/lib/inventory';
import Decimal from 'decimal.js';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requirePermission(req, 'orders:approve');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { session } = auth;
  const { id } = params;

  try {
    const body = await req.json();
    const { trackingCourier, trackingNumber, dispatchNotes } = body;

    if (!trackingCourier || !trackingNumber) {
      return NextResponse.json(
        {
          success: false,
          error: 'Both Courier Carrier (trackingCourier) and Waybill / Tracking # (trackingNumber) are required.'
        },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        invoices: true,
        payments: { where: { status: 'VERIFIED' } },
        qualityInspections: { where: { status: 'APPROVED' }, take: 1 }
      }
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found.' },
        { status: 404 }
      );
    }

    // MANDATORY DISPATCH GATE: Verified Full Payment Check
    const totalVerifiedPaid = order.payments.reduce(
      (sum, p) => sum.plus(new Decimal(p.verifiedAmount?.toString() || '0')),
      new Decimal(0)
    );
    const grandTotal = new Decimal(order.grandTotal.toString());

    if (totalVerifiedPaid.lt(grandTotal)) {
      const remaining = grandTotal.minus(totalVerifiedPaid);
      return NextResponse.json(
        {
          success: false,
          error: `Dispatch requires verified full payment: ₹${remaining.toFixed(2)} remaining unpaid.`
        },
        { status: 409 }
      );
    }

    // MANDATORY DISPATCH GATE: Explicit Quality Control Approval Check
    if (!order.qualityInspections || order.qualityInspections.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Dispatch requires an explicitly APPROVED Quality Control inspection for this order.'
        },
        { status: 409 }
      );
    }

    // Full payment & QC confirmed! Atomically claim dispatch to prevent concurrent double-dispatch
    const updated = await prisma.$transaction(async (tx) => {
      const claim = await tx.order.updateMany({
        where: { id, orderStatus: { not: 'DISPATCHED' } },
        data: {
          orderStatus: 'DISPATCHED',
          trackingCourier,
          trackingNumber,
          dispatchedAt: new Date()
        }
      });

      if (claim.count === 0) {
        return null;
      }

      const ord = await tx.order.findUniqueOrThrow({ where: { id } });

      await dispatchStockForOrder(tx, id, auth.session.userId, order.orderNumber);

      await tx.orderStatusHistory.create({
        data: {
          orderId: id,
          fromStatus: order.orderStatus,
          toStatus: 'DISPATCHED',
          changedByUserId: session.userId,
          changeReason: dispatchNotes || `Dispatched via ${trackingCourier} (AWB: ${trackingNumber}).`
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'DISPATCH_ORDER',
          module: 'orders',
          recordId: id,
          details: JSON.stringify({
            orderNumber: ord.orderNumber,
            trackingCourier,
            trackingNumber,
            verifiedPaidTotal: totalVerifiedPaid.toString()
          })
        }
      });

      return ord;
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Order has already been dispatched.' },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Order ${updated.orderNumber} successfully marked as Dispatched.`,
      data: updated
    });
  } catch (error: any) {
    console.error('Error dispatching order:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error processing dispatch.' },
      { status: 500 }
    );
  }
}
