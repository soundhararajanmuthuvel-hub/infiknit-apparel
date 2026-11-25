import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import {
  isValidTransition,
  OrderStatus,
  ORDER_STATUSES
} from '@infiknit/shared';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  // Gated by orders:edit permission
  const auth = await requirePermission(req, 'orders:edit');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { session } = auth;
  const { id } = params;

  try {
    const body = await req.json();
    const { targetStatus, reason } = body;

    if (!targetStatus) {
      return NextResponse.json(
        { success: false, error: 'targetStatus is required.' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id }
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found.' },
        { status: 404 }
      );
    }

    // PHASE 7 & 8 MANDATORY DISPATCH GATE:
    // Reject any transition to DISPATCHED with HTTP 409 Conflict
    if (targetStatus === ORDER_STATUSES.DISPATCHED) {
      return NextResponse.json(
        {
          success: false,
          error: 'Dispatch requires verified full payment (not yet available)'
        },
        { status: 409 }
      );
    }

    // Validate state machine transition
    const currentStatus = order.orderStatus as OrderStatus;
    const isAllowed = isValidTransition(currentStatus, targetStatus as OrderStatus);

    if (!isAllowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid status transition from ${currentStatus} to ${targetStatus}.`
        },
        { status: 400 }
      );
    }

    // Update order status and log history in transaction
    const updated = await prisma.$transaction(async (tx) => {
      const ord = await tx.order.update({
        where: { id },
        data: {
          orderStatus: targetStatus,
          updatedAt: new Date()
        },
        include: {
          items: true,
          statusHistory: { orderBy: { createdAt: 'desc' } }
        }
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: id,
          fromStatus: currentStatus,
          toStatus: targetStatus,
          changedByUserId: session.userId,
          changeReason: reason || `Status changed to ${targetStatus} by staff.`
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'UPDATE_ORDER_STATUS',
          module: 'orders',
          recordId: id,
          details: JSON.stringify({
            orderNumber: ord.orderNumber,
            fromStatus: currentStatus,
            toStatus: targetStatus,
            reason
          })
        }
      });

      return ord;
    });

    return NextResponse.json({
      success: true,
      message: `Order status successfully updated to ${targetStatus}.`,
      data: updated
    });
  } catch (error: any) {
    console.error('Error updating order status:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error updating order status.' },
      { status: 500 }
    );
  }
}
