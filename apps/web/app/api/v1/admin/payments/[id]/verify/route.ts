import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import { paymentVerificationSchema } from '@infiknit/shared';
import Decimal from 'decimal.js';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requirePermission(req, 'payments:approve');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { session } = auth;
  const { id } = params;

  try {
    const body = await req.json();
    const parsed = paymentVerificationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.errors[0]?.message || 'Invalid verification data.'
        },
        { status: 400 }
      );
    }

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: {
        invoice: true,
        order: true
      }
    });

    if (!payment) {
      return NextResponse.json(
        { success: false, error: 'Payment record not found.' },
        { status: 404 }
      );
    }

    const { action, verifiedAmount, rejectionReason, notes } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      if (action === 'REJECT') {
        const updated = await tx.payment.update({
          where: { id },
          data: {
            status: 'REJECTED',
            rejectionReason: rejectionReason || 'Payment could not be verified in bank ledger.',
            notes: notes || null,
            verifiedAt: new Date(),
            verifiedByUserId: session.userId
          }
        });

        await tx.auditLog.create({
          data: {
            userId: session.userId,
            action: 'REJECT_PAYMENT',
            module: 'payments',
            recordId: id,
            details: JSON.stringify({
              utrNumber: payment.utrNumber,
              reason: rejectionReason
            })
          }
        });

        return updated;
      }

      // Action is VERIFY
      const amountDec = new Decimal(verifiedAmount!);

      const verifiedPayment = await tx.payment.update({
        where: { id },
        data: {
          status: 'VERIFIED',
          verifiedAmount: amountDec,
          verifiedAt: new Date(),
          verifiedByUserId: session.userId,
          notes: notes || null
        }
      });

      // Sum all verified payments for this invoice
      const allVerified = await tx.payment.findMany({
        where: {
          invoiceId: payment.invoiceId,
          status: 'VERIFIED'
        }
      });

      const totalVerified = allVerified.reduce(
        (sum, p) => sum.plus(new Decimal(p.verifiedAmount?.toString() || '0')),
        new Decimal(0)
      );

      const totalInvoiceAmount = new Decimal(payment.invoice.totalAmount.toString());
      const advanceTarget = new Decimal(payment.invoice.advanceAmount.toString());

      // Update invoice paid amounts and status
      let advancePaid = Decimal.min(totalVerified, advanceTarget);
      let balancePaid = Decimal.max(new Decimal(0), totalVerified.minus(advanceTarget));
      let invoiceStatus = 'ISSUED';

      if (totalVerified.gte(totalInvoiceAmount)) {
        invoiceStatus = 'PAID';
        advancePaid = advanceTarget;
        balancePaid = new Decimal(payment.invoice.balanceAmount.toString());
      } else if (totalVerified.gte(advanceTarget)) {
        invoiceStatus = 'PARTIALLY_PAID';
      }

      await tx.invoice.update({
        where: { id: payment.invoiceId },
        data: {
          advancePaid,
          balancePaid,
          status: invoiceStatus
        }
      });

      // Update Order paid totals and paymentStatus
      let orderPaymentStatus = 'UNPAID';
      if (totalVerified.gte(totalInvoiceAmount)) {
        orderPaymentStatus = 'FULLY_PAID';
      } else if (totalVerified.gte(advanceTarget)) {
        orderPaymentStatus = 'ADVANCE_PAID';
      }

      // Determine if order status should advance:
      // If advance verified and order was ADVANCE_PAYMENT_PENDING -> PRODUCTION_PROCESSING!
      let targetOrderStatus = payment.order.orderStatus;
      if (
        payment.order.orderStatus === 'ADVANCE_PAYMENT_PENDING' &&
        totalVerified.gte(advanceTarget)
      ) {
        targetOrderStatus = 'PRODUCTION_PROCESSING';
      } else if (
        payment.order.orderStatus === 'BALANCE_PAYMENT_PENDING' &&
        totalVerified.gte(totalInvoiceAmount)
      ) {
        targetOrderStatus = 'FULLY_PAID';
      }

      const updatedOrder = await tx.order.update({
        where: { id: payment.orderId },
        data: {
          advancePaid,
          balancePaid,
          paymentStatus: orderPaymentStatus,
          orderStatus: targetOrderStatus
        }
      });

      if (targetOrderStatus !== payment.order.orderStatus) {
        await tx.orderStatusHistory.create({
          data: {
            orderId: payment.orderId,
            fromStatus: payment.order.orderStatus,
            toStatus: targetOrderStatus,
            changedByUserId: session.userId,
            changeReason: `Payment of ${amountDec.toString()} verified via UTR ${payment.utrNumber}. Auto-transition to ${targetOrderStatus}.`
          }
        });
      }

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'VERIFY_PAYMENT',
          module: 'payments',
          recordId: id,
          details: JSON.stringify({
            utrNumber: payment.utrNumber,
            verifiedAmount: amountDec.toString(),
            totalVerifiedPaid: totalVerified.toString(),
            orderPaymentStatus,
            targetOrderStatus
          })
        }
      });

      return verifiedPayment;
    });

    const updatedInvoice = await prisma.invoice.findUnique({
      where: { id: payment.invoiceId }
    });
    const updatedOrder = await prisma.order.findUnique({
      where: { id: payment.orderId }
    });

    return NextResponse.json({
      success: true,
      message: `Payment successfully ${action === 'VERIFY' ? 'verified' : 'rejected'}.`,
      data: {
        payment: result,
        invoice: updatedInvoice,
        order: updatedOrder
      }
    });
  } catch (error: any) {
    console.error('Error verifying payment:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error verifying payment.' },
      { status: 500 }
    );
  }
}
