import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireBusinessApproved, checkBusinessScope } from '@/lib/auth/server';
import { utrSubmissionSchema } from '@infiknit/shared';
import { savePaymentReceiptScreenshot } from '@/lib/storage';
import Decimal from 'decimal.js';

export async function POST(req: NextRequest) {
  const auth = await requireBusinessApproved(req);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { session } = auth;
  const { businessId, userId } = session;

  if (!businessId) {
    return NextResponse.json(
      { success: false, error: 'No associated business account.' },
      { status: 403 }
    );
  }

  try {
    const formData = await req.formData();
    const invoiceId = formData.get('invoiceId') as string;
    const orderId = formData.get('orderId') as string;
    const amountStr = (formData.get('amount') || formData.get('enteredAmount')) as string;
    const utrNumber = formData.get('utrNumber') as string;
    const paymentDate = formData.get('paymentDate') as string;
    const notes = (formData.get('notes') as string) || '';
    const file = (formData.get('file') || formData.get('receipt')) as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'Payment receipt screenshot is required.' },
        { status: 400 }
      );
    }

    const parsed = utrSubmissionSchema.safeParse({
      invoiceId,
      orderId,
      amount: parseFloat(amountStr),
      utrNumber,
      paymentDate,
      notes
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.errors[0]?.message || 'Invalid UTR submission data.'
        },
        { status: 400 }
      );
    }

    // Verify invoice exists and belongs to this business
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId }
    });

    if (!invoice) {
      return NextResponse.json(
        { success: false, error: 'Invoice not found.' },
        { status: 404 }
      );
    }

    const scope = checkBusinessScope(session, invoice.businessId);
    if (!scope.allowed) {
      return NextResponse.json(
        { success: false, error: 'Invoice not found.' },
        { status: 404 }
      );
    }

    // Check duplicate UTR submission for this invoice
    const duplicate = await prisma.payment.findFirst({
      where: {
        invoiceId,
        utrNumber: parsed.data.utrNumber
      }
    });

    if (duplicate) {
      return NextResponse.json(
        {
          success: false,
          error: `UTR reference ${parsed.data.utrNumber} has already been submitted for this invoice.`
        },
        { status: 409 }
      );
    }

    // Save screenshot
    const stored = await savePaymentReceiptScreenshot(file, file.name);

    // Create Payment with PENDING_VERIFICATION in transaction
    const payment = await prisma.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: {
          invoiceId,
          orderId,
          businessId,
          enteredAmount: new Decimal(parsed.data.amount),
          utrNumber: parsed.data.utrNumber,
          paymentDate: new Date(parsed.data.paymentDate),
          screenshotPath: stored.storagePath,
          status: 'PENDING_VERIFICATION',
          notes: parsed.data.notes || null
        }
      });

      await tx.auditLog.create({
        data: {
          userId,
          action: 'SUBMIT_UTR_PAYMENT',
          module: 'payments',
          recordId: created.id,
          details: JSON.stringify({
            invoiceNumber: invoice.invoiceNumber,
            utrNumber: created.utrNumber,
            enteredAmount: created.enteredAmount.toString()
          })
        }
      });

      return created;
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Payment reference and receipt submitted for admin verification.',
        data: payment
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error submitting UTR payment:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error submitting payment.' },
      { status: 500 }
    );
  }
}
