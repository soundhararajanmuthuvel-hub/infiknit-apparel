import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

// Helper to generate sequential invoice number: INV-YYYY-XXXX
async function generateInvoiceNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.invoice.count();
  let candidate = `INV-${year}-${String(count + 1).padStart(4, '0')}`;
  let exists = await prisma.invoice.findUnique({ where: { invoiceNumber: candidate } });
  let offset = 1;
  while (exists) {
    offset++;
    candidate = `INV-${year}-${String(count + offset).padStart(4, '0')}`;
    exists = await prisma.invoice.findUnique({ where: { invoiceNumber: candidate } });
  }
  return candidate;
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'invoices:create');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { session } = auth;

  try {
    const body = await req.json();
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: 'orderId is required to generate an invoice.' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { business: true }
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found.' },
        { status: 404 }
      );
    }

    // Check if an active invoice already exists for this order
    const existing = await prisma.invoice.findFirst({
      where: { orderId, status: { not: 'CANCELLED' } }
    });
    if (existing) {
      return NextResponse.json(
        {
          success: false,
          error: 'Active invoice already exists for this order.',
          data: existing
        },
        { status: 400 }
      );
    }

    // Fetch active payment settings and active QR code
    const [settings, activeQr] = await Promise.all([
      prisma.websiteSetting.findMany({
        where: {
          key: {
            in: [
              'PAYEE_NAME',
              'UPI_ID',
              'PAYMENT_INSTRUCTIONS',
              'ADVANCE_PERCENTAGE',
              'BALANCE_PERCENTAGE'
            ]
          }
        }
      }),
      prisma.paymentQrAsset.findFirst({
        where: { isActive: true },
        orderBy: { version: 'desc' }
      })
    ]);

    const settingsMap: Record<string, string> = {};
    for (const s of settings) {
      settingsMap[s.key] = s.value;
    }

    const payeeName = settingsMap['PAYEE_NAME'] || '';
    const upiId = settingsMap['UPI_ID'] || '';
    const paymentInstructions =
      settingsMap['PAYMENT_INSTRUCTIONS'] ||
      'Please scan the UPI QR code on your invoice to make payment.';
    const advancePercentage = parseInt(settingsMap['ADVANCE_PERCENTAGE'] || '50', 10);
    const balancePercentage = parseInt(settingsMap['BALANCE_PERCENTAGE'] || '50', 10);

    // Mandatory Addendum A verification: Cannot issue invoice without QR and credentials
    if (!activeQr || !payeeName.trim() || !upiId.trim()) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Cannot generate invoice: Official UPI QR Code, Payee Name, and UPI ID must be configured in Payment Settings first.'
        },
        { status: 400 }
      );
    }

    const invoiceNumber = await generateInvoiceNumber();

    // Create Invoice with immutable snapshot in transaction
    const invoice = await prisma.$transaction(async (tx) => {
      const created = await tx.invoice.create({
        data: {
          invoiceNumber,
          orderId: order.id,
          businessId: order.businessId,
          totalAmount: order.grandTotal,
          advanceAmount: order.advanceAmount,
          balanceAmount: order.balanceAmount,
          advancePaid: order.advancePaid,
          balancePaid: order.balancePaid,
          status: 'ISSUED',
          snapshotQrAssetVersionId: activeQr.id,
          snapshotPayeeName: payeeName,
          snapshotUpiId: upiId,
          snapshotInstructions: paymentInstructions,
          snapshotAdvancePercentage: advancePercentage,
          snapshotBalancePercentage: balancePercentage
        }
      });

      // If order was in ORDER_RECEIVED or ADMIN_REVIEW, advance it to ADVANCE_PAYMENT_PENDING
      if (order.orderStatus === 'ORDER_RECEIVED' || order.orderStatus === 'ADMIN_REVIEW') {
        await tx.order.update({
          where: { id: order.id },
          data: {
            orderStatus: 'ADVANCE_PAYMENT_PENDING',
            updatedAt: new Date()
          }
        });

        await tx.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: order.orderStatus,
            toStatus: 'ADVANCE_PAYMENT_PENDING',
            changedByUserId: session.userId,
            changeReason: `Commercial invoice ${invoiceNumber} issued with immutable UPI QR snapshot.`
          }
        });
      }

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'GENERATE_INVOICE',
          module: 'invoices',
          recordId: created.id,
          details: JSON.stringify({
            invoiceNumber: created.invoiceNumber,
            orderNumber: order.orderNumber,
            totalAmount: created.totalAmount.toString(),
            qrVersion: activeQr.version
          })
        }
      });

      return created;
    });

    return NextResponse.json(
      {
        success: true,
        message: `Invoice ${invoiceNumber} generated successfully.`,
        data: invoice
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error generating invoice:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error generating invoice.' },
      { status: 500 }
    );
  }
}
