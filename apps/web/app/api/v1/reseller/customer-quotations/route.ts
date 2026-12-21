import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'crypto';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

const createCustomerQuotationSchema = z.object({
  sourceQuotationId: z.string().uuid('Invalid wholesale quotation ID'),
  resellerCustomerId: z.string().uuid('Invalid customer ID'),
  taxRatePercent: z.number().min(0).max(100).optional(),
  shippingAmount: z.number().min(0).optional(),
  terms: z.string().trim().max(2000).optional(),
  validDays: z.number().int().min(1).max(90).optional()
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;

  if (!session.businessId) {
    return NextResponse.json({ success: false, error: 'Reseller business not found.' }, { status: 403 });
  }

  const quotations = await prisma.resellerCustomerQuotation.findMany({
    where: { resellerBusinessId: session.businessId },
    include: {
      resellerCustomer: {
        select: { id: true, customerName: true, businessName: true, email: true, phone: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  return NextResponse.json({ success: true, data: quotations });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;

  if (!session.businessId) {
    return NextResponse.json({ success: false, error: 'Reseller business not found.' }, { status: 403 });
  }

  const business = await prisma.business.findUnique({
    where: { id: session.businessId },
    select: { id: true, verificationStatus: true, companyName: true }
  });
  if (!business || business.verificationStatus !== 'APPROVED') {
    return NextResponse.json({ success: false, error: 'Reseller account is not approved.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createCustomerQuotationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.errors[0]?.message || 'Invalid payload.' },
        { status: 400 }
      );
    }

    const { sourceQuotationId, resellerCustomerId, taxRatePercent, shippingAmount, terms, validDays } = parsed.data;

    // Verify customer ownership
    const customer = await prisma.resellerCustomer.findFirst({
      where: { id: resellerCustomerId, resellerBusinessId: session.businessId }
    });
    if (!customer) {
      return NextResponse.json({ success: false, error: 'Customer not found or unauthorized.' }, { status: 404 });
    }

    // Verify wholesale quotation eligibility: owned by reseller, status SENT
    const wholesaleQuotation = await prisma.quotation.findFirst({
      where: {
        id: sourceQuotationId,
        businessId: session.businessId,
        status: { in: ['SENT', 'ACCEPTED'] }
      },
      include: { items: true }
    });
    if (!wholesaleQuotation) {
      return NextResponse.json(
        { success: false, error: 'Eligible sent wholesale quotation not found.' },
        { status: 404 }
      );
    }

    // Verify approved commission
    const commission = await prisma.resellerCommission.findFirst({
      where: {
        resellerBusinessId: session.businessId,
        OR: [
          { quotationId: wholesaleQuotation.id },
          ...(wholesaleQuotation.designSubmissionId ? [{ enquiryId: wholesaleQuotation.designSubmissionId }] : [])
        ],
        status: 'APPROVED'
      }
    });
    if (!commission) {
      return NextResponse.json(
        { success: false, error: 'Commission must be approved before generating a customer quotation.' },
        { status: 400 }
      );
    }

    const wholesaleSubtotal = Number(wholesaleQuotation.subtotal);
    const commissionAmount = Number(commission.commissionAmount);
    const customerSubtotal = Number((wholesaleSubtotal + commissionAmount).toFixed(2));
    const effectiveTaxRate = taxRatePercent ?? Number(wholesaleQuotation.taxRatePercent ?? 5);
    const taxAmount = Number(((customerSubtotal * effectiveTaxRate) / 100).toFixed(2));
    const effectiveShipping = Number((shippingAmount ?? Number(wholesaleQuotation.shippingFee ?? 0)).toFixed(2));
    const grandTotal = Number((customerSubtotal + taxAmount + effectiveShipping).toFixed(2));

    const rawToken = crypto.randomBytes(32).toString('hex');
    const secureTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const tokenExpiresAt = new Date(Date.now() + (validDays ?? 14) * 24 * 60 * 60 * 1000);
    const quotationNumber = `RCQ-${Date.now().toString().slice(-8)}`;

    const created = await prisma.$transaction(async (tx) => {
      const cq = await tx.resellerCustomerQuotation.create({
        data: {
          resellerBusinessId: session.businessId!,
          resellerCustomerId,
          sourceQuotationId: wholesaleQuotation.id,
          quotationNumber,
          version: 1,
          secureTokenHash,
          tokenExpiresAt,
          status: 'SENT',
          customerSubtotal,
          taxAmount,
          shippingAmount: effectiveShipping,
          grandTotal,
          terms: terms || '50% Advance, 50% Before Dispatch',
          sentAt: new Date()
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'RESELLER_CUSTOMER_QUOTATION_CREATED',
          module: 'RESELLER_QUOTATION',
          recordId: cq.id,
          details: JSON.stringify({
            quotationNumber,
            sourceQuotationId: wholesaleQuotation.id,
            resellerCustomerId,
            customerSubtotal,
            taxAmount,
            shippingAmount: effectiveShipping,
            grandTotal
          })
        }
      });

      return cq;
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          ...created,
          sharePath: `/reseller/quote/${rawToken}`
        }
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create customer quotation error:', error);
    return NextResponse.json({ success: false, error: 'Failed to create customer quotation.' }, { status: 500 });
  }
}
