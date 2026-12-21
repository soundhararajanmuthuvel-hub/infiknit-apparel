import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import { calculateResellerCommission } from '@infiknit/shared';

export const dynamic = 'force-dynamic';

const adminPatchSchema = z.object({
  action: z.enum(['APPROVE_COMMISSION', 'REJECT_COMMISSION', 'CREATE_WHOLESALE_QUOTATION', 'SEND_WHOLESALE_QUOTATION']),
  commissionType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']).optional(),
  approvedValue: z.number().min(0).optional(),
  rejectionReason: z.string().trim().min(3).max(1000).optional(),
  wholesaleUnitPrice: z.number().positive().optional(),
  taxRate: z.number().min(0).max(100).optional(),
  shippingAmount: z.number().min(0).optional(),
  paymentTerms: z.string().trim().min(1).max(500).optional(),
  validUntil: z.string().optional(),
  quotationId: z.string().uuid().optional()
});

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requirePermission(req, 'quotations:manage');
  if ('errorResponse' in auth) return auth.errorResponse;

  const enquiry = await prisma.designSubmission.findFirst({
    where: { id: params.id, resellerCustomerId: { not: null } },
    include: {
      business: { select: { id: true, companyName: true, gstin: true, city: true, state: true } },
      resellerCustomer: true,
      product: { select: { id: true, title: true, basePrice: true } },
      quotations: {
        include: { items: true },
        orderBy: { createdAt: 'desc' }
      }
    }
  });

  if (!enquiry) {
    return NextResponse.json({ success: false, error: 'Reseller enquiry not found.' }, { status: 404 });
  }

  const commission = await prisma.resellerCommission.findFirst({
    where: { enquiryId: enquiry.id }
  });

  return NextResponse.json({ success: true, data: { ...enquiry, commission } });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requirePermission(req, 'quotations:manage');
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;

  const enquiry = await prisma.designSubmission.findFirst({
    where: { id: params.id, resellerCustomerId: { not: null } },
    include: {
      business: true,
      product: true
    }
  });

  if (!enquiry) {
    return NextResponse.json({ success: false, error: 'Reseller enquiry not found.' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = adminPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.errors[0]?.message || 'Invalid request payload.' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const commission = await prisma.resellerCommission.findFirst({
      where: { enquiryId: enquiry.id }
    });

    if (data.action === 'APPROVE_COMMISSION') {
      if (!commission) {
        return NextResponse.json({ success: false, error: 'Commission record not found.' }, { status: 404 });
      }
      const cType = (data.commissionType || commission.commissionType) as 'PERCENTAGE' | 'FIXED_AMOUNT';
      const val = data.approvedValue ?? Number(commission.proposedValue);
      const baseUnitPrice = data.wholesaleUnitPrice ?? Number(enquiry.product?.basePrice ?? 0);
      const wholesaleSubtotal = Number((baseUnitPrice * enquiry.totalQuantity).toFixed(2));
      const calc = calculateResellerCommission({
        wholesaleSubtotal,
        commissionType: cType,
        value: val
      });

      const updated = await prisma.$transaction(async (tx) => {
        const comm = await tx.resellerCommission.update({
          where: { id: commission.id },
          data: {
            commissionType: cType,
            approvedValue: val,
            commissionAmount: calc.commissionAmount,
            status: 'APPROVED',
            approvedBy: session.userId,
            approvedAt: new Date()
          }
        });
        await tx.auditLog.create({
          data: {
            userId: session.userId,
            action: 'RESELLER_COMMISSION_APPROVED',
            module: 'RESELLER_COMMISSION',
            recordId: comm.id,
            details: JSON.stringify({ enquiryId: enquiry.id, commissionType: cType, approvedValue: val, commissionAmount: calc.commissionAmount })
          }
        });
        return comm;
      });

      return NextResponse.json({ success: true, data: updated });
    }

    if (data.action === 'REJECT_COMMISSION') {
      if (!commission) {
        return NextResponse.json({ success: false, error: 'Commission record not found.' }, { status: 404 });
      }
      if (!data.rejectionReason) {
        return NextResponse.json({ success: false, error: 'Rejection reason is required.' }, { status: 400 });
      }

      const updated = await prisma.$transaction(async (tx) => {
        const comm = await tx.resellerCommission.update({
          where: { id: commission.id },
          data: {
            status: 'REJECTED',
            approvalReason: data.rejectionReason,
            approvedBy: session.userId,
            approvedAt: new Date()
          }
        });
        await tx.auditLog.create({
          data: {
            userId: session.userId,
            action: 'RESELLER_COMMISSION_REJECTED',
            module: 'RESELLER_COMMISSION',
            recordId: comm.id,
            details: JSON.stringify({ enquiryId: enquiry.id, reason: data.rejectionReason })
          }
        });
        return comm;
      });

      return NextResponse.json({ success: true, data: updated });
    }

    if (data.action === 'CREATE_WHOLESALE_QUOTATION') {
      if (!data.wholesaleUnitPrice || data.wholesaleUnitPrice <= 0) {
        return NextResponse.json({ success: false, error: 'Valid wholesale unit price is required.' }, { status: 400 });
      }

      const subtotal = Number((data.wholesaleUnitPrice * enquiry.totalQuantity).toFixed(2));
      const taxRate = data.taxRate ?? 5;
      const taxAmount = Number(((subtotal * taxRate) / 100).toFixed(2));
      const shippingAmount = Number((data.shippingAmount ?? 0).toFixed(2));
      const totalAmount = Number((subtotal + taxAmount + shippingAmount).toFixed(2));
      const validUntil = data.validUntil ? new Date(data.validUntil) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

      const quotationNumber = `QT-WS-${Date.now().toString().slice(-8)}`;

      const quotation = await prisma.$transaction(async (tx) => {
        const q = await tx.quotation.create({
          data: {
            quotationNumber,
            businessId: enquiry.businessId,
            designSubmissionId: enquiry.id,
            status: 'DRAFT',
            subtotal,
            taxRatePercent: taxRate,
            taxTotal: taxAmount,
            shippingFee: shippingAmount,
            grandTotal: totalAmount,
            validUntil,
            notes: `Wholesale quotation for Reseller (${enquiry.business.companyName}). Payment Terms: ${data.paymentTerms || '50% Advance, 50% Before Dispatch'}`,
            items: {
              create: [
                {
                  description: `${enquiry.garmentType} (${enquiry.fabricPreferences} | ${enquiry.colorSpecifications})`,
                  quantity: enquiry.totalQuantity,
                  unitPrice: data.wholesaleUnitPrice!,
                  totalPrice: subtotal
                }
              ]
            }
          },
          include: { items: true }
        });

        await tx.designSubmission.update({
          where: { id: enquiry.id },
          data: { status: 'IN_REVIEW' }
        });

        if (commission) {
          await tx.resellerCommission.update({
            where: { id: commission.id },
            data: { quotationId: q.id }
          });
        }

        await tx.auditLog.create({
          data: {
            userId: session.userId,
            action: 'WHOLESALE_QUOTATION_CREATED',
            module: 'QUOTATION',
            recordId: q.id,
            details: JSON.stringify({
              enquiryId: enquiry.id,
              quotationNumber: q.quotationNumber,
              subtotal,
              taxAmount,
              shippingAmount,
              totalAmount
            })
          }
        });

        return q;
      });

      return NextResponse.json({ success: true, data: quotation }, { status: 201 });
    }

    if (data.action === 'SEND_WHOLESALE_QUOTATION') {
      const targetQuotation = data.quotationId
        ? await prisma.quotation.findFirst({ where: { id: data.quotationId, designSubmissionId: enquiry.id } })
        : await prisma.quotation.findFirst({ where: { designSubmissionId: enquiry.id }, orderBy: { createdAt: 'desc' } });

      if (!targetQuotation) {
        return NextResponse.json({ success: false, error: 'Wholesale quotation not found.' }, { status: 404 });
      }

      const sent = await prisma.$transaction(async (tx) => {
        const q = await tx.quotation.update({
          where: { id: targetQuotation.id },
          data: { status: 'SENT' }
        });
        await tx.designSubmission.update({
          where: { id: enquiry.id },
          data: { status: 'APPROVED' }
        });
        await tx.auditLog.create({
          data: {
            userId: session.userId,
            action: 'WHOLESALE_QUOTATION_SENT',
            module: 'QUOTATION',
            recordId: q.id,
            details: JSON.stringify({ enquiryId: enquiry.id, quotationNumber: q.quotationNumber })
          }
        });
        return q;
      });

      return NextResponse.json({ success: true, data: sent });
    }

    return NextResponse.json({ success: false, error: 'Unsupported action.' }, { status: 400 });
  } catch (error) {
    console.error('Admin reseller enquiry patch error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update reseller enquiry.' }, { status: 500 });
  }
}
