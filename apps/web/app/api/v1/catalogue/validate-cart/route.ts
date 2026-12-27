import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { validateCartSchema, calculateProductCartPricing } from '@infiknit/shared';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = validateCartSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid cart validation input',
          errors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const { productId, items } = parsed.data;
    const requestedOrderType =
      body?.orderType === 'SAMPLE' || body?.orderType === 'BULK'
        ? body.orderType
        : body?.catalogueType === 'SAMPLE' || body?.catalogueType === 'BULK'
          ? body.catalogueType
          : null;

    // Fetch product with variants and tiers
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        variants: { where: { isActive: true } },
        priceTiers: { orderBy: { minQuantity: 'asc' } }
      }
    });

    if (!product || !product.isPublished) {
      return NextResponse.json(
        { success: false, error: 'Product not found.' },
        { status: 404 }
      );
    }

    // Fetch system quantity settings if configured
    const [sampleQtySetting, bulkMoqSetting] = await Promise.all([
      prisma.websiteSetting.findUnique({ where: { key: 'SAMPLE_QTY' } }),
      prisma.websiteSetting.findUnique({ where: { key: 'BULK_MOQ' } })
    ]);

    const sampleQty = sampleQtySetting ? parseInt(sampleQtySetting.value, 10) : 50;
    const bulkMoq = bulkMoqSetting ? parseInt(bulkMoqSetting.value, 10) : 500;

    // Validate all submitted variants belong to this product and are active
    const pricingItems = [];
    for (const item of items) {
      const variant = product.variants.find(v => v.id === item.variantId);
      if (!variant) {
        return NextResponse.json(
          { success: false, error: 'One or more selected variants are unavailable or invalid.' },
          { status: 400 }
        );
      }
      pricingItems.push({
        variantId: variant.id,
        size: variant.size,
        quantity: item.quantity,
        priceAdjustment: Number(variant.priceAdjustment)
      });
    }

    const effectiveOrderType = requestedOrderType ?? product.catalogueType;

    const pricing = calculateProductCartPricing(
      effectiveOrderType,
      Number(product.basePrice),
      product.priceTiers.map(t => ({
        orderType: t.orderType,
        size: t.size,
        minQuantity: t.minQuantity,
        maxQuantity: t.maxQuantity,
        unitPrice: Number(t.unitPrice)
      })),
      pricingItems,
      sampleQty,
      bulkMoq
    );

    if (!pricing.isValid) {
      return NextResponse.json(
        {
          success: false,
          error: pricing.error,
          data: pricing
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        productId: product.id,
        catalogueType: product.catalogueType,
        ...pricing
      }
    });
  } catch (error) {
    console.error('Cart validation error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to validate cart configuration.' },
      { status: 500 }
    );
  }
}
