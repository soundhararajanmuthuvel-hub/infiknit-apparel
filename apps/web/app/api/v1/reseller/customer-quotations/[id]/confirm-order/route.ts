import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

const confirmOrderSchema = z.object({
  version: z.number().int().positive()
});

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;

  if (!session.businessId) {
    return NextResponse.json({ success: false, error: 'Reseller business not found.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = confirmOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid version payload.' }, { status: 400 });
    }

    const customerQuotation = await prisma.resellerCustomerQuotation.findFirst({
      where: { id: params.id, resellerBusinessId: session.businessId }
    });

    if (!customerQuotation) {
      return NextResponse.json({ success: false, error: 'Customer quotation not found.' }, { status: 404 });
    }
    if (customerQuotation.status !== 'ACCEPTED') {
      return NextResponse.json({ success: false, error: 'Customer quotation has not been accepted yet.' }, { status: 400 });
    }
    if (customerQuotation.version !== parsed.data.version) {
      return NextResponse.json({ success: false, error: 'Quotation version mismatch.' }, { status: 409 });
    }
    if (!customerQuotation.sourceQuotationId) {
      return NextResponse.json({ success: false, error: 'Linked wholesale quotation is missing.' }, { status: 400 });
    }

    const wholesaleQuotation = await prisma.quotation.findFirst({
      where: { id: customerQuotation.sourceQuotationId, businessId: session.businessId },
      include: { items: true }
    });

    if (!wholesaleQuotation) {
      return NextResponse.json({ success: false, error: 'Wholesale quotation not found.' }, { status: 404 });
    }

    // Idempotency check: if order already exists for this wholesale quotation, return it
    const existingOrder = await prisma.order.findFirst({
      where: { quotationId: wholesaleQuotation.id },
      include: { invoices: { where: { invoiceType: 'PROFORMA' }, take: 1 } }
    });

    if (existingOrder) {
      return NextResponse.json({
        success: true,
        data: {
          order: existingOrder,
          invoice: existingOrder.invoices[0] || null,
          idempotent: true
        }
      });
    }

    const orderNumber = `ORD-RS-${Date.now().toString().slice(-8)}`;
    const invoiceNumber = `PI-RS-${Date.now().toString().slice(-8)}`;

    const created = await prisma.$transaction(async (tx) => {
      await tx.quotation.update({
        where: { id: wholesaleQuotation.id },
        data: { status: 'ACCEPTED', acceptedAt: new Date() }
      });

      const totalQty = wholesaleQuotation.items.reduce((acc, item) => acc + item.quantity, 0);
      const grandTotalNum = Number(wholesaleQuotation.grandTotal);
      const advanceAmount = Number((grandTotalNum * 0.5).toFixed(2));
      const balanceAmount = Number((grandTotalNum - advanceAmount).toFixed(2));

      const order = await tx.order.create({
        data: {
          orderNumber,
          businessId: session.businessId!,
          quotationId: wholesaleQuotation.id,
          designSubmissionId: wholesaleQuotation.designSubmissionId,
          catalogueType: totalQty === 50 ? 'SAMPLE' : 'BULK',
          orderStatus: 'ADVANCE_PAYMENT_PENDING',
          paymentStatus: 'UNPAID',
          totalQuantity: totalQty,
          subtotal: wholesaleQuotation.subtotal,
          taxTotal: wholesaleQuotation.taxTotal,
          grandTotal: wholesaleQuotation.grandTotal,
          advanceAmount,
          balanceAmount,
          shippingAddressLine1: 'As per registered business address',
          shippingCity: 'Tirupur',
          shippingState: 'Tamil Nadu',
          shippingPostalCode: '641601'
        }
      });

      const invoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          orderId: order.id,
          businessId: session.businessId!,
          invoiceType: 'PROFORMA',
          status: 'ISSUED',
          totalAmount: wholesaleQuotation.grandTotal,
          advanceAmount,
          balanceAmount,
          snapshotPayeeName: 'InfiKnit Apparel',
          snapshotUpiId: 'configured-upi-pending',
          snapshotInstructions: 'Pay 50% advance as per Proforma Invoice terms.',
          snapshotAdvancePercentage: 50,
          snapshotBalancePercentage: 50
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'RESELLER_ORDER_CONFIRMED',
          module: 'RESELLER_ORDER',
          recordId: order.id,
          details: JSON.stringify({
            customerQuotationId: customerQuotation.id,
            wholesaleQuotationId: wholesaleQuotation.id,
            orderNumber,
            invoiceNumber
          })
        }
      });

      return { order, invoice };
    });

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error: unknown) {
    if (typeof error === 'object' && error !== null && 'code' in error && (error as { code: string }).code === 'P2002') {
      return NextResponse.json({ success: false, error: 'Order already exists for this quotation.' }, { status: 409 });
    }
    console.error('Confirm reseller order error:', error);
    return NextResponse.json({ success: false, error: 'Failed to confirm reseller order.' }, { status: 500 });
  }
}
