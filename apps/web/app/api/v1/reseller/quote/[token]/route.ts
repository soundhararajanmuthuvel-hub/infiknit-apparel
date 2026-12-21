import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'crypto';
import { prisma } from '@infiknit/database';

export const dynamic = 'force-dynamic';

const decisionSchema = z.object({
  decision: z.enum(['ACCEPT', 'REJECT', 'REQUEST_REVISION']),
  version: z.number().int().positive(),
  notes: z.string().trim().max(1000).optional()
});

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { token: string } }
) {
  const tokenHash = hashToken(params.token);

  const quotation = await prisma.resellerCustomerQuotation.findUnique({
    where: { secureTokenHash: tokenHash },
    select: {
      id: true,
      quotationNumber: true,
      version: true,
      status: true,
      tokenExpiresAt: true,
      customerSubtotal: true,
      taxAmount: true,
      shippingAmount: true,
      grandTotal: true,
      terms: true,
      sentAt: true,
      viewedAt: true,
      acceptedAt: true,
      resellerBusiness: {
        select: { companyName: true, city: true, state: true }
      },
      resellerCustomer: {
        select: { customerName: true, businessName: true }
      }
    }
  });

  if (!quotation) {
    return NextResponse.json({ success: false, error: 'Quotation link is invalid.' }, { status: 404 });
  }

  if (quotation.tokenExpiresAt < new Date()) {
    return NextResponse.json({ success: false, error: 'Quotation link has expired.' }, { status: 410 });
  }

  if (!quotation.viewedAt && quotation.status === 'SENT') {
    await prisma.resellerCustomerQuotation.update({
      where: { id: quotation.id },
      data: { viewedAt: new Date(), status: 'VIEWED' }
    });
  }

  return NextResponse.json({ success: true, data: quotation });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { token: string } }
) {
  const tokenHash = hashToken(params.token);

  try {
    const body = await req.json();
    const parsed = decisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.errors[0]?.message || 'Invalid decision payload.' },
        { status: 400 }
      );
    }

    const quotation = await prisma.resellerCustomerQuotation.findUnique({
      where: { secureTokenHash: tokenHash }
    });

    if (!quotation) {
      return NextResponse.json({ success: false, error: 'Quotation link is invalid.' }, { status: 404 });
    }
    if (quotation.tokenExpiresAt < new Date()) {
      return NextResponse.json({ success: false, error: 'Quotation link has expired.' }, { status: 410 });
    }
    if (quotation.version !== parsed.data.version) {
      return NextResponse.json(
        { success: false, error: 'Quotation version mismatch. Please refresh the page.' },
        { status: 409 }
      );
    }

    if (quotation.status === 'ACCEPTED' && parsed.data.decision === 'ACCEPT') {
      return NextResponse.json({ success: true, data: quotation, message: 'Quotation already accepted.' });
    }

    const nextStatus =
      parsed.data.decision === 'ACCEPT'
        ? 'ACCEPTED'
        : parsed.data.decision === 'REJECT'
          ? 'REJECTED'
          : 'REVISION_REQUESTED';

    const updated = await prisma.$transaction(async (tx) => {
      const cq = await tx.resellerCustomerQuotation.update({
        where: { id: quotation.id },
        data: {
          status: nextStatus,
          ...(nextStatus === 'ACCEPTED' ? { acceptedAt: new Date() } : {})
        }
      });

      await tx.auditLog.create({
        data: {
          action: `CUSTOMER_QUOTATION_${nextStatus}`,
          module: 'RESELLER_QUOTATION',
          recordId: cq.id,
          details: JSON.stringify({
            quotationNumber: cq.quotationNumber,
            version: cq.version,
            decision: parsed.data.decision,
            notes: parsed.data.notes || null
          })
        }
      });

      return cq;
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Customer quotation decision error:', error);
    return NextResponse.json({ success: false, error: 'Failed to record decision.' }, { status: 500 });
  }
}
