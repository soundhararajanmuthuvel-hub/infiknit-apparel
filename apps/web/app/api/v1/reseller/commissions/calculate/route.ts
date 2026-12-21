import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';
import { calculateResellerCommission } from '@infiknit/shared';

export const dynamic = 'force-dynamic';

const calcSchema = z.object({
  productId: z.string().uuid('Invalid product ID'),
  orderType: z.enum(['SAMPLE', 'BULK']),
  quantity: z.number().int().positive(),
  commissionType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']),
  commissionValue: z.number().min(0)
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;

  if (!session.businessId) {
    return NextResponse.json({ success: false, error: 'Reseller business not found.' }, { status: 403 });
  }

  const business = await prisma.business.findUnique({
    where: { id: session.businessId },
    select: { id: true, verificationStatus: true }
  });
  if (!business || business.verificationStatus !== 'APPROVED') {
    return NextResponse.json({ success: false, error: 'Reseller account is not approved.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = calcSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid calculation parameters.' }, { status: 400 });
    }

    const { productId, orderType, quantity, commissionType, commissionValue } = parsed.data;
    if (orderType === 'SAMPLE' && quantity !== 50) {
      return NextResponse.json({ success: false, error: 'Sample orders must be exactly 50 pieces.' }, { status: 400 });
    }
    if (orderType === 'BULK' && quantity < 500) {
      return NextResponse.json({ success: false, error: 'Bulk orders require a minimum of 500 pieces.' }, { status: 400 });
    }

    const [product, resellerPrice] = await Promise.all([
      prisma.product.findUnique({ where: { id: productId }, select: { id: true, basePrice: true, isPublished: true } }),
      prisma.resellerPrice.findUnique({
        where: { businessId_productId: { businessId: business.id, productId } },
        select: { unitPrice: true, isActive: true }
      })
    ]);

    if (!product || !product.isPublished) {
      return NextResponse.json({ success: false, error: 'Product not found.' }, { status: 404 });
    }

    const trustedUnitPrice = resellerPrice?.isActive ? Number(resellerPrice.unitPrice) : Number(product.basePrice);
    const wholesaleSubtotal = Number((trustedUnitPrice * quantity).toFixed(2));

    const result = calculateResellerCommission({
      wholesaleSubtotal,
      commissionType,
      value: commissionValue
    });

    if (!result.isValid) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      data: {
        trustedUnitPrice,
        ...result,
        note: 'Estimated only — subject to InfiKnit wholesale quotation and commission approval.'
      }
    });
  } catch (error) {
    console.error('POST /api/v1/reseller/commissions/calculate error:', error);
    return NextResponse.json({ success: false, error: 'Failed to calculate commission.' }, { status: 500 });
  }
}
