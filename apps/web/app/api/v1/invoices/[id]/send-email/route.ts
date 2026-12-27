import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';
import { generateProformaPdf } from '@/lib/proforma-pdf';
import { renderProformaInvoiceEmail } from '@/lib/email-templates';
import { isEmailConfigured, createSmtpTransport } from '@/lib/email';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;

  if (!session.businessId) {
    return NextResponse.json({ success: false, error: 'Business account required.' }, { status: 403 });
  }

  if (!isEmailConfigured()) {
    return NextResponse.json(
      { success: false, error: 'Email service is not configured.' },
      { status: 503 }
    );
  }

  const invoice = await prisma.invoice.findFirst({
    where: { id: params.id, businessId: session.businessId },
    include: {
      business: {
        include: { users: { select: { email: true, fullName: true }, take: 1 } }
      },
      order: { include: { items: true } }
    }
  });

  if (!invoice) {
    return NextResponse.json({ success: false, error: 'Proforma Invoice not found.' }, { status: 404 });
  }

  const primaryUser = invoice.business?.users?.[0];
  const recipientEmail = session.email || primaryUser?.email;
  if (!recipientEmail) {
    return NextResponse.json({ success: false, error: 'Registered business email not found.' }, { status: 400 });
  }

  const grandTotal = Number(invoice.totalAmount);
  const orderNumber = invoice.order?.orderNumber || invoice.invoiceNumber;
  const customerName = primaryUser?.fullName || invoice.business?.companyName || 'Customer';

  const orderSubtotal = invoice.order ? Number(invoice.order.subtotal) : grandTotal;
  const orderTaxTotal = invoice.order ? Number(invoice.order.taxTotal) : 0;
  const hasConsistentTax = Math.abs(orderSubtotal + orderTaxTotal - grandTotal) < 0.01;

  const pdfBuffer = await generateProformaPdf({
    documentType: 'PROFORMA',
    invoiceNumber: invoice.invoiceNumber,
    issuedAt: invoice.issuedAt,
    poNumber: orderNumber,
    customerName,
    companyName: invoice.business?.companyName || customerName,
    customerEmail: recipientEmail,
    customerPhone: null,
    customerGstin: invoice.business?.gstin || null,
    customerAddress: invoice.business?.addressLine1 || null,
    items: (invoice.order?.items || []).map((item) => ({
      description: item.productTitleSnapshot,
      hsn: null,
      quantity: item.quantity,
      rate: Number(item.unitPriceSnapshot),
      amount: Number(item.totalPriceSnapshot)
    })),
    subtotal: hasConsistentTax ? orderSubtotal : grandTotal,
    taxAmount: hasConsistentTax ? orderTaxTotal : 0,
    grandTotal,
    advancePercentage: invoice.snapshotAdvancePercentage,
    balancePercentage: invoice.snapshotBalancePercentage,
    upiPayeeName: invoice.snapshotPayeeName,
    upiId: invoice.snapshotUpiId,
    paymentInstructions: invoice.snapshotInstructions
  });

  const emailContent = renderProformaInvoiceEmail({
    customerName,
    businessName: invoice.business?.companyName || customerName,
    piNumber: invoice.invoiceNumber,
    issueDate: invoice.issuedAt.toLocaleDateString('en-IN'),
    orderNumber,
    grandTotal: `INR ${grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
    paymentInstructions: invoice.snapshotInstructions,
    dashboardUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001'}/invoices/${invoice.id}`
  });

  const filename = invoice.invoiceNumber.startsWith('PI-')
    ? `${invoice.invoiceNumber}.pdf`
    : `PI-${invoice.invoiceNumber}.pdf`;

  try {
    const transporter = createSmtpTransport();
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'InfiKnit Apparel <notifications@infiknitapparel.in>',
      to: recipientEmail,
      subject: `InfiKnit Apparel — Proforma Invoice ${invoice.invoiceNumber} for Order ${orderNumber}`,
      html: emailContent.html,
      text: emailContent.text,
      attachments: [{ filename, content: pdfBuffer, contentType: 'application/pdf' }]
    });
  } catch (error) {
    console.error('Failed to send Proforma Invoice email:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to send Proforma Invoice email. Please try again later.' },
      { status: 502 }
    );
  }

  await prisma.auditLog.create({
    data: {
      userId: session.userId,
      action: 'CUSTOMER_PI_EMAIL_SENT',
      module: 'invoices',
      recordId: invoice.id,
      details: JSON.stringify({ invoiceNumber: invoice.invoiceNumber, recipientEmail })
    }
  });

  return NextResponse.json({
    success: true,
    message: `Proforma Invoice ${invoice.invoiceNumber} sent to ${recipientEmail}.`
  });
}
