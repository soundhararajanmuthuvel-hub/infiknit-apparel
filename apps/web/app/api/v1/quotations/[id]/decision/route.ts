import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@infiknit/database';
import { quotationDecisionSchema } from '@infiknit/shared';
import { requireAuth, checkBusinessScope } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;
    const body = await req.json();

    const parsed = quotationDecisionSchema.safeParse({
      ...body,
      quotationId: params.id
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid quotation decision input',
          errors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const { decision, rejectionReason } = parsed.data;

    const quotation = await prisma.quotation.findUnique({
      where: { id: params.id },
      include: { business: true }
    });

    if (!quotation) {
      return NextResponse.json(
        { success: false, error: 'Quotation not found.' },
        { status: 404 }
      );
    }

    // Anti-IDOR check
    const scope = checkBusinessScope(session, quotation.businessId);
    if (!scope.allowed) {
      return scope.errorResponse!;
    }

    // Expiry check
    if (new Date(quotation.validUntil).getTime() < Date.now()) {
      await prisma.quotation.update({
        where: { id: params.id },
        data: { status: 'EXPIRED' }
      });
      return NextResponse.json(
        {
          success: false,
          error: 'This quotation has expired and can no longer be accepted. Please request a new quote.'
        },
        { status: 400 }
      );
    }

    if (quotation.status !== 'SENT') {
      return NextResponse.json(
        {
          success: false,
          error: `This quotation cannot be updated because its current status is ${quotation.status}.`
        },
        { status: 400 }
      );
    }

    const newStatus =
      decision === 'ACCEPT'
        ? 'ACCEPTED'
        : decision === 'REVISION_REQUESTED'
          ? 'REVISION_REQUESTED'
          : 'REJECTED';

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.quotation.update({
        where: { id: params.id },
        data: {
          status: newStatus,
          acceptedAt: decision === 'ACCEPT' ? new Date() : null,
          rejectionReason:
            decision === 'REJECT' || decision === 'REVISION_REQUESTED'
              ? rejectionReason?.trim()
              : null
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: decision === 'ACCEPT' ? 'accept' : decision === 'REVISION_REQUESTED' ? 'revision_requested' : 'reject',
          module: 'quotations',
          recordId: params.id,
          details: JSON.stringify({
            quotationNumber: quotation.quotationNumber,
            companyName: quotation.business.companyName,
            decision,
            rejectionReason: rejectionReason || null
          }),
          ipAddress: req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1',
          userAgent: req.headers.get('user-agent') || 'Client Portal'
        }
      });

      let createdOrder = null;
      let createdPi = null;

      if (decision === 'ACCEPT') {
        const existingOrder = await tx.order.findFirst({
          where: { quotationId: quotation.id }
        });

        if (existingOrder) {
          createdOrder = existingOrder;
        } else {
          const suffix = `${Date.now().toString(36).toUpperCase().slice(-4)}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
          const orderNumber = `ORD-${new Date().getFullYear()}-${suffix}`;
          const grandTotal = Number(quotation.grandTotal);
          const advPct = 50;
          const advanceAmount = Number(((grandTotal * advPct) / 100).toFixed(2));
          const balanceAmount = Number((grandTotal - advanceAmount).toFixed(2));
          const qty = Number((quotation as any).quotedQuantity ?? (quotation as any).quantity ?? 50);

          createdOrder = await tx.order.create({
            data: {
              orderNumber,
              businessId: quotation.businessId,
              quotationId: quotation.id,
              catalogueType: qty === 50 ? 'SAMPLE' : 'BULK',
              totalQuantity: qty,
              subtotal: quotation.subtotal,
              taxTotal: quotation.taxTotal,
              grandTotal: quotation.grandTotal,
              advanceAmount,
              balanceAmount,
              orderStatus: 'ADVANCE_PAYMENT_PENDING',
              shippingAddressLine1: quotation.business.addressLine1,
              shippingCity: quotation.business.city,
              shippingState: quotation.business.state,
              shippingPostalCode: quotation.business.postalCode
            }
          });
        }

        const existingPi = await tx.invoice.findFirst({
          where: { orderId: createdOrder.id, invoiceType: 'PROFORMA' }
        });

        if (existingPi) {
          createdPi = existingPi;
        } else {
          const invCount = await tx.invoice.count();
          const piNumber = `PI-${new Date().getFullYear()}-${String(invCount + 1).padStart(4, '0')}`;
          createdPi = await tx.invoice.create({
            data: {
              invoiceNumber: piNumber,
              invoiceType: 'PROFORMA',
              orderId: createdOrder.id,
              businessId: quotation.businessId,
              totalAmount: createdOrder.grandTotal,
              advanceAmount: createdOrder.advanceAmount,
              balanceAmount: createdOrder.balanceAmount,
              snapshotPayeeName: 'InfiKnit Apparels',
              snapshotUpiId: 'infiknit@upi',
              snapshotInstructions: 'Pay via UPI',
              snapshotAdvancePercentage: 50,
              snapshotBalancePercentage: 50
            }
          });
        }
      }

      return { updated, order: createdOrder, proformaInvoice: createdPi };
    });

    return NextResponse.json({
      success: true,
      message: `Quotation ${quotation.quotationNumber} has been ${decision === 'ACCEPT' ? 'accepted' : decision === 'REVISION_REQUESTED' ? 'marked for revision' : 'rejected'}.`,
      data: result.updated,
      order: result.order,
      proformaInvoice: result.proformaInvoice
    });
  } catch (error: any) {
    if (error?.code === 'P2002') {
      const existingQuotation = await prisma.quotation.findUnique({ where: { id: params.id } });
      if (existingQuotation?.status === 'ACCEPTED') {
        const existingOrder = await prisma.order.findFirst({ where: { quotationId: params.id } });
        const existingPi = existingOrder
          ? await prisma.invoice.findFirst({ where: { orderId: existingOrder.id, invoiceType: 'PROFORMA' } })
          : null;
        return NextResponse.json({
          success: true,
          message: 'Quotation already accepted.',
          data: existingQuotation,
          order: existingOrder,
          proformaInvoice: existingPi
        });
      }
      return NextResponse.json(
        { success: false, error: 'Order number or acceptance conflict. Please retry.' },
        { status: 409 }
      );
    }
    console.error('Error recording quotation decision:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to record decision.' },
      { status: 500 }
    );
  }
}
