import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import { isEmailConfigured, sendInvoiceEmail } from '@/lib/email';
import { renderProformaInvoiceEmail } from '@/lib/email-templates';
import { generateProformaPdf } from '@/lib/proforma-pdf';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requirePermission(req, 'invoices:create');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { session } = auth;
  const invoiceId = params.id;

  let resend = false;
  let documentType: 'INVOICE' | 'PROFORMA' = 'INVOICE';
  try {
    const body = await req.json();
    resend = Boolean(body?.resend);
    if (body?.documentType === 'PROFORMA') documentType = 'PROFORMA';
  } catch {
    // Empty body is valid
  }

  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      business: {
        include: {
          users: { select: { email: true, fullName: true }, take: 1 }
        }
      },
      order: {
        include: {
          items: true
        }
      }
    }
  });

  if (!invoice) {
    return NextResponse.json(
      { success: false, error: 'Proforma Invoice not found.' },
      { status: 404 }
    );
  }

  const primaryUser = invoice.business?.users?.[0];
  const recipientEmail = primaryUser?.email?.trim();
  if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
    return NextResponse.json(
      { success: false, error: 'Customer registered email address is missing or invalid.' },
      { status: 400 }
    );
  }

  // Duplicate-send protection
  const existingSent = await prisma.auditLog.findFirst({
    where: {
      module: 'invoices',
      recordId: invoice.id,
      action: 'PROFORMA_EMAIL_SENT'
    },
    orderBy: { createdAt: 'desc' }
  });

  if (existingSent && !resend) {
    return NextResponse.json(
      {
        success: false,
        error: `Proforma Invoice ${invoice.invoiceNumber} was already sent to ${recipientEmail}. Use RESEND to send again.`,
        alreadySent: true,
        lastSentAt: existingSent.createdAt
      },
      { status: 409 }
    );
  }

  if (!isEmailConfigured()) {
    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: 'PROFORMA_EMAIL_FAILED',
        module: 'invoices',
        recordId: invoice.id,
        details: JSON.stringify({
          recipient: recipientEmail,
          piNumber: invoice.invoiceNumber,
          reason: 'SMTP_USER / SMTP_PASSWORD not configured'
        })
      }
    });

    return NextResponse.json(
      {
        success: false,
        error: 'Email provider is not configured. Please set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASSWORD in environment variables.'
      },
      { status: 503 }
    );
  }

  const isProforma = documentType === 'PROFORMA';
  const customerName = primaryUser?.fullName || invoice.business?.companyName || 'Customer';
  const subject = isProforma
    ? `Proforma Invoice ${invoice.invoiceNumber} — InfiKnit Apparels`
    : `Invoice ${invoice.invoiceNumber} — InfiKnit Apparels`;
  const text = isProforma
    ? [
        `Dear ${customerName},`,
        '',
        'Thank you for your interest in InfiKnit Apparels.',
        '',
        'Please find attached the Proforma Invoice for your requested apparel order.',
        '',
        'Kindly review the product specifications, quantities, pricing and payment instructions.',
        '',
        'Please share your Purchase Order or written acceptance to proceed with the next stage.',
        '',
        'Regards,',
        'InfiKnit Apparels'
      ].join('\n')
    : [
        `Dear ${customerName},`,
        '',
        'Thank you for your order with InfiKnit Apparels.',
        '',
        'Please find attached your invoice for your reference and records.',
        '',
        'Kindly review the invoice details. If you have any questions, please contact our team.',
        '',
        'Thank you for your business.',
        '',
        'Regards,',
        'InfiKnit Apparels'
      ].join('\n');

  const items = (invoice.order?.items || []).map((item) => ({
    description: item.productTitleSnapshot,
    hsn: null,
    quantity: item.quantity,
    rate: Number(item.unitPriceSnapshot),
    amount: Number(item.totalPriceSnapshot)
  }));

  const grandTotal = Number(invoice.totalAmount);
  const pdfBuffer = await generateProformaPdf({
    documentType,
    invoiceNumber: invoice.invoiceNumber,
    issuedAt: invoice.issuedAt,
    poNumber: invoice.order?.orderNumber || null,
    customerName,
    companyName: invoice.business?.companyName || customerName,
    customerEmail: recipientEmail,
    customerPhone: null,
    customerGstin: invoice.business?.gstin || null,
    customerAddress: invoice.business?.addressLine1 || null,
    items: items.length > 0 ? items : [{ description: 'Apparel Order', quantity: 1, rate: grandTotal, amount: grandTotal }],
    subtotal: grandTotal,
    taxAmount: 0,
    grandTotal,
    advancePercentage: invoice.snapshotAdvancePercentage,
    balancePercentage: invoice.snapshotBalancePercentage,
    upiPayeeName: invoice.snapshotPayeeName,
    upiId: invoice.snapshotUpiId,
    paymentInstructions: invoice.snapshotInstructions
  });

  const piTemplate = isProforma
    ? renderProformaInvoiceEmail({
        customerName,
        businessName: invoice.business?.companyName || customerName,
        piNumber: `PI-${invoice.invoiceNumber}`,
        issueDate: new Date(invoice.issuedAt).toLocaleDateString('en-IN'),
        orderNumber: invoice.order?.orderNumber || undefined,
        grandTotal: `₹${grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        paymentTerms: `${invoice.snapshotAdvancePercentage}% Advance, ${invoice.snapshotBalancePercentage}% Before Dispatch`,
        paymentInstructions: invoice.snapshotInstructions || `UPI ID: ${invoice.snapshotUpiId}`,
        dashboardUrl: `${req.headers.get('origin') || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001'}/invoices/${invoice.id}`
      })
    : null;

  const emailResult = await sendInvoiceEmail({
    to: recipientEmail,
    subject: piTemplate ? piTemplate.subject : subject,
    html: piTemplate ? piTemplate.html : undefined,
    text: piTemplate ? piTemplate.text : text,
    attachments: [
      {
        filename: isProforma ? `PI-${invoice.invoiceNumber}.pdf` : `${invoice.invoiceNumber}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf'
      }
    ]
  });

  await prisma.auditLog.create({
    data: {
      userId: session.userId,
      action: emailResult.success ? 'PROFORMA_EMAIL_SENT' : 'PROFORMA_EMAIL_FAILED',
      module: 'invoices',
      recordId: invoice.id,
      details: JSON.stringify({
        recipient: recipientEmail,
        subject,
        piNumber: invoice.invoiceNumber,
        sentAt: new Date().toISOString(),
        messageId: emailResult.messageId || null,
        error: emailResult.error || null
      })
    }
  });

  if (!emailResult.success) {
    return NextResponse.json(
      { success: false, error: emailResult.error || 'Email provider rejected the send request.' },
      { status: 502 }
    );
  }

  return NextResponse.json({
    success: true,
    message: `Proforma Invoice ${invoice.invoiceNumber} accepted by email provider for ${recipientEmail}.`,
    data: {
      invoiceNumber: invoice.invoiceNumber,
      recipient: recipientEmail,
      messageId: emailResult.messageId
    }
  });
}
