import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';
import { calculateResellerCommission } from '@infiknit/shared';

export const dynamic = 'force-dynamic';

const createEnquirySchema = z.object({
  resellerCustomerId: z.string().uuid('Invalid customer ID'),
  productId: z.string().uuid('Invalid product ID'),
  orderType: z.enum(['SAMPLE', 'BULK']),
  totalQuantity: z.number().int().positive(),
  sizeBreakdown: z.record(z.string().min(1), z.number().int().min(0)),
  fabricPreferences: z.string().trim().min(1, 'Fabric preference is required').max(500),
  colorSpecifications: z.string().trim().min(1, 'Color specification is required').max(500),
  instructions: z.string().trim().max(2000).optional(),
  commissionType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']),
  commissionValue: z.number().min(0)
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;

  if (!session.businessId) {
    return NextResponse.json({ success: false, error: 'Reseller business not found.' }, { status: 403 });
  }

  const enquiries = await prisma.designSubmission.findMany({
    where: { businessId: session.businessId, resellerCustomerId: { not: null } },
    include: {
      resellerCustomer: { select: { id: true, customerName: true, businessName: true, email: true } },
      product: { select: { id: true, title: true } },
      quotations: {
        select: { id: true, quotationNumber: true, status: true, grandTotal: true, validUntil: true, createdAt: true },
        orderBy: { createdAt: 'desc' }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  const enquiryIds = enquiries.map((e) => e.id);
  const commissions = enquiryIds.length
    ? await prisma.resellerCommission.findMany({
        where: { enquiryId: { in: enquiryIds }, resellerBusinessId: session.businessId }
      })
    : [];
  const commissionMap = new Map(commissions.map((c) => [c.enquiryId, c]));

  const data = enquiries.map((e) => ({
    ...e,
    commission: commissionMap.get(e.id) || null
  }));

  return NextResponse.json({ success: true, data });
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
    select: { id: true, verificationStatus: true, businessType: true }
  });
  if (!business || business.verificationStatus !== 'APPROVED') {
    return NextResponse.json({ success: false, error: 'Reseller account is not approved.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createEnquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.errors[0]?.message || 'Invalid enquiry payload.' },
        { status: 400 }
      );
    }

    const {
      resellerCustomerId,
      productId,
      orderType,
      totalQuantity,
      sizeBreakdown,
      fabricPreferences,
      colorSpecifications,
      instructions,
      commissionType,
      commissionValue
    } = parsed.data;

    if (orderType === 'SAMPLE' && totalQuantity !== 50) {
      return NextResponse.json({ success: false, error: 'Sample orders must be exactly 50 pieces.' }, { status: 400 });
    }
    if (orderType === 'BULK' && totalQuantity < 500) {
      return NextResponse.json({ success: false, error: 'Bulk orders require a minimum of 500 pieces.' }, { status: 400 });
    }

    const sizeTotal = Object.values(sizeBreakdown).reduce((acc, qty) => acc + qty, 0);
    if (sizeTotal !== totalQuantity) {
      return NextResponse.json(
        { success: false, error: `Size breakdown total (${sizeTotal}) must equal total quantity (${totalQuantity}).` },
        { status: 400 }
      );
    }

    // Ownership check on ResellerCustomer
    const customer = await prisma.resellerCustomer.findFirst({
      where: { id: resellerCustomerId, resellerBusinessId: session.businessId }
    });
    if (!customer) {
      return NextResponse.json({ success: false, error: 'Customer not found or unauthorized.' }, { status: 404 });
    }

    // Trusted DB lookup for Product & ResellerPrice
    const product = await prisma.product.findFirst({
      where: { id: productId, isPublished: true },
      include: {
        resellerPrices: {
          where: { businessId: session.businessId },
          take: 1
        }
      }
    });
    if (!product) {
      return NextResponse.json({ success: false, error: 'Product not found or unavailable.' }, { status: 404 });
    }

    const wholesaleUnitPrice = Number(product.resellerPrices[0]?.unitPrice ?? product.basePrice);
    const wholesaleSubtotal = Number((wholesaleUnitPrice * totalQuantity).toFixed(2));
    const calc = calculateResellerCommission({
      wholesaleSubtotal,
      commissionType,
      value: commissionValue
    });

    const result = await prisma.$transaction(async (tx) => {
      const submission = await tx.designSubmission.create({
        data: {
          businessId: session.businessId!,
          userId: session.userId,
          resellerCustomerId,
          productId,
          garmentType: product.title,
          fabricPreferences,
          colorSpecifications,
          sizeBreakdown: JSON.stringify(sizeBreakdown),
          totalQuantity,
          instructions: instructions || null,
          orderType,
          status: 'SUBMITTED'
        }
      });

      const commission = await tx.resellerCommission.create({
        data: {
          resellerBusinessId: session.businessId!,
          enquiryId: submission.id,
          commissionType,
          proposedValue: commissionValue,
          commissionAmount: calc.commissionAmount,
          status: 'PROPOSED'
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'RESELLER_ENQUIRY_CREATED',
          module: 'RESELLER_ENQUIRY',
          recordId: submission.id,
          details: JSON.stringify({
            resellerCustomerId,
            productId,
            orderType,
            totalQuantity,
            commissionType,
            proposedValue: commissionValue,
            estimatedCommissionAmount: calc.commissionAmount,
            estimatedCustomerSubtotal: calc.customerSubtotal
          })
        }
      });

      return { submission, commission, estimate: calc };
    });

    return NextResponse.json({ success: true, data: result }, { status: 201 });
  } catch (error) {
    console.error('Reseller enquiry creation error:', error);
    return NextResponse.json({ success: false, error: 'Failed to create reseller enquiry.' }, { status: 500 });
  }
}
