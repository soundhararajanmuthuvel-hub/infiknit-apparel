import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import { isEmailConfigured, sendInvoiceEmail } from '@/lib/email';
import { generateProformaPdf } from '@/lib/proforma-pdf';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requirePermission(req, 'quotations:edit');
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;
    const quotation = await prisma.quotation.findUnique({
      where: { id: params.id },
      include: {
        business: {
          include: { users: { select: { email: true, fullName: true }, take: 1 } }
        },
        items: true
      }
    });

    if (!quotation) {
      return NextResponse.json(
        { success: false, error: 'Quotation not found.' },
        { status: 404 }
      );
    }

    if (quotation.status !== 'DRAFT') {
      return NextResponse.json(
        { success: false, error: `Only draft quotations can be sent. Current status: ${quotation.status}` },
        { status: 409 }
      );
    }

    const primaryUser = quotation.business?.users?.[0];
    const recipientEmail = primaryUser?.email?.trim();
    if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      return NextResponse.json(
        { success: false, error: 'Customer registered email address is missing or invalid.' },
        { status: 400 }
      );
    }

    if (!isEmailConfigured()) {
      await prisma.auditLog.create({
        data: {
          userId: session.userId,
          action: 'QUOTATION_EMAIL_FAILED',
          module: 'quotations',
          recordId: params.id,
          details: JSON.stringify({
            quotationNumber: quotation.quotationNumber,
            recipient: recipientEmail,
            reason: 'SMTP_USER / SMTP_PASSWORD not configured'
          })
        }
      });
      return NextResponse.json(
        { success: false, error: 'Email provider is not configured. Please set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASSWORD.' },
        { status: 503 }
      );
    }

    const customerName = primaryUser?.fullName || quotation.business.companyName || 'Customer';
    const pdfBuffer = await generateProformaPdf({
      documentType: 'PROFORMA',
      invoiceNumber: quotation.quotationNumber,
      issuedAt: quotation.createdAt,
      customerName,
      companyName: quotation.business.companyName,
      customerEmail: recipientEmail,
      customerGstin: quotation.business.gstin || null,
      customerAddress: quotation.business.addressLine1 || null,
      items: quotation.items.map((item) => ({
        description: item.description,
        hsn: null,
        quantity: item.quantity,
        rate: Number(item.unitPrice),
        amount: Number(item.totalPrice)
      })),
      subtotal: Number(quotation.subtotal),
      taxAmount: Math.max(0, Number(quotation.grandTotal) - Number(quotation.subtotal)),
      grandTotal: Number(quotation.grandTotal),
      advancePercentage: 0,
      balancePercentage: 100
    });

    // Atomic database-level send claim to prevent concurrent duplicate emails
    const claim = await prisma.quotation.updateMany({
      where: { id: params.id, status: 'DRAFT' },
      data: { status: 'SENDING' }
    });
    if (claim.count === 0) {
      return NextResponse.json(
        { success: false, error: 'Quotation is already being sent or has already been sent.' },
        { status: 409 }
      );
    }

    let emailResult: { success: boolean; messageId?: string; error?: string };
    try {
      emailResult = await sendInvoiceEmail({
        to: recipientEmail,
        subject: `Quotation ${quotation.quotationNumber} — InfiKnit Apparels`,
        text: `Dear ${customerName},\n\nPlease find attached Quotation ${quotation.quotationNumber} from InfiKnit Apparels.\n\nRegards,\nInfiKnit Apparels`,
        attachments: [
          {
            filename: `${quotation.quotationNumber}.pdf`,
            content: pdfBuffer,
            contentType: 'application/pdf'
          }
        ]
      });
    } catch (sendErr) {
      await prisma.quotation.updateMany({
        where: { id: params.id, status: 'SENDING' },
        data: { status: 'DRAFT' }
      });
      throw sendErr;
    }

    if (!emailResult.success) {
      await prisma.$transaction([
        prisma.quotation.updateMany({
          where: { id: params.id, status: 'SENDING' },
          data: { status: 'DRAFT' }
        }),
        prisma.auditLog.create({
          data: {
            userId: session.userId,
            action: 'QUOTATION_EMAIL_FAILED',
            module: 'quotations',
            recordId: params.id,
            details: JSON.stringify({
              quotationNumber: quotation.quotationNumber,
              recipient: recipientEmail,
              error: emailResult.error || 'Provider rejected send request'
            })
          }
        })
      ]);
      return NextResponse.json(
        { success: false, error: emailResult.error || 'Email provider rejected the send request.' },
        { status: 502 }
      );
    }

    const [updated] = await prisma.$transaction([
      prisma.quotation.update({
        where: { id: params.id },
        data: { status: 'SENT' }
      }),
      prisma.auditLog.create({
        data: {
          userId: session.userId,
          action: 'QUOTATION_EMAIL_SENT',
          module: 'quotations',
          recordId: params.id,
          details: JSON.stringify({
            quotationNumber: quotation.quotationNumber,
            companyName: quotation.business.companyName,
            recipient: recipientEmail,
            messageId: emailResult.messageId || null,
            status: 'SENT'
          }),
          ipAddress: req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1',
          userAgent: req.headers.get('user-agent') || 'Admin UI'
        }
      })
    ]);

    return NextResponse.json({
      success: true,
      message: `Quotation ${quotation.quotationNumber} has been sent to ${quotation.business.companyName}.`,
      data: updated
    });
  } catch (error) {
    console.error('Error sending quotation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to send quotation.' },
      { status: 500 }
    );
  }
}
