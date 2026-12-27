import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireAuth, requireBusinessApproved } from '@/lib/auth/server';
import {
  sampleOrderSchema,
  bulkOrderSchema,
  calculateProductCartPricing,
  resolveTierPrice,
  isInternalStaff
} from '@infiknit/shared';
import Decimal from 'decimal.js';

// Helper to generate sequential order number: ORD-YYYY-XXXX
async function generateOrderNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.order.count();
  let candidate = `ORD-${year}-${String(count + 1).padStart(4, '0')}`;
  let exists = await prisma.order.findUnique({ where: { orderNumber: candidate } });
  let offset = 1;
  while (exists) {
    offset++;
    candidate = `ORD-${year}-${String(count + offset).padStart(4, '0')}`;
    exists = await prisma.order.findUnique({ where: { orderNumber: candidate } });
  }
  return candidate;
}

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
    const body = await req.json();
    const {
      catalogueType,
      productId,
      customDesignId,
      items,
      shippingAddressLine1,
      shippingAddressLine2,
      shippingCity,
      shippingState,
      shippingPostalCode,
      notes
    } = body;

    const rawIdempotencyKey =
      typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim() : '';
    if (rawIdempotencyKey && rawIdempotencyKey.length > 191) {
      return NextResponse.json(
        { success: false, error: 'Invalid idempotency key.' },
        { status: 400 }
      );
    }
    const idempotencyKey = rawIdempotencyKey || null;

    // Check idempotency if key provided (strictly scoped to authenticated business)
    if (idempotencyKey) {
      const existing = await prisma.order.findUnique({
        where: { idempotencyKey },
        include: { items: true, statusHistory: true }
      });
      if (existing) {
        if (existing.businessId !== businessId) {
          return NextResponse.json(
            { success: false, error: 'Idempotency key conflicts with an existing order.' },
            { status: 409 }
          );
        }
        return NextResponse.json({
          success: true,
          message: 'Order retrieved via idempotency key.',
          data: existing
        });
      }
    }

    if (catalogueType !== 'SAMPLE' && catalogueType !== 'BULK') {
      return NextResponse.json(
        { success: false, error: 'catalogueType must be either SAMPLE or BULK.' },
        { status: 400 }
      );
    }

    // Validate quantities using dedicated Zod schemas
    const rawOrderPayload = {
      productId,
      customDesignId,
      items,
      shippingAddressLine1,
      shippingAddressLine2,
      shippingCity,
      shippingState,
      shippingPostalCode,
      notes
    };

    const parsed =
      catalogueType === 'SAMPLE'
        ? sampleOrderSchema.safeParse(rawOrderPayload)
        : bulkOrderSchema.safeParse(rawOrderPayload);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error:
            parsed.error.errors[0]?.message ||
            (catalogueType === 'SAMPLE'
              ? 'Invalid sample order data. Must equal exactly 50 pieces.'
              : 'Invalid bulk order data. Must be at least 500 pieces MOQ.')
        },
        { status: 400 }
      );
    }

    const validated = parsed.data;

    let productTitle = 'Custom Production Order';
    let sku = 'CUSTOM-ORD';
    let unitPrice = new Decimal(0);
    let subtotal = new Decimal(0);
    let taxTotal = new Decimal(0);
    let grandTotal = new Decimal(0);
    const totalQty = validated.items.reduce((sum, it) => sum + it.quantity, 0);

    let productBasePrice = 0;
    let productPriceTiers: Array<{
      orderType: string;
      size: string;
      minQuantity: number;
      maxQuantity: number | null;
      unitPrice: number;
    }> = [];
    const matchedVariantsByIndex: Array<{ sku: string; priceAdjustment: number }> = [];

    // If product is provided, fetch published product and calculate pricing from DB
    if (validated.productId) {
      const product = await prisma.product.findUnique({
        where: { id: validated.productId },
        include: { priceTiers: true, variants: true }
      });

      if (!product || !product.isPublished) {
        return NextResponse.json(
          { success: false, error: 'Product not found in catalogue.' },
          { status: 404 }
        );
      }

      // Validate every submitted size/color combination against active ProductVariant records
      const pricingItems = [];
      for (const it of validated.items) {
        const variant = product.variants.find(
          (v) =>
            v.isActive &&
            v.size.trim().toLowerCase() === it.size.toLowerCase() &&
            v.colorName.trim().toLowerCase() === it.color.toLowerCase()
        );
        if (!variant) {
          return NextResponse.json(
            {
              success: false,
              error: `Selected variant (${it.color} / ${it.size}) is unavailable or invalid.`
            },
            { status: 400 }
          );
        }
        const priceAdjustment = Number(variant.priceAdjustment);
        matchedVariantsByIndex.push({ sku: variant.sku, priceAdjustment });
        pricingItems.push({
          variantId: variant.id,
          size: variant.size,
          quantity: it.quantity,
          priceAdjustment
        });
      }

      productTitle = product.title;
      sku = matchedVariantsByIndex[0]?.sku || product.slug;
      productBasePrice = Number(product.basePrice);
      productPriceTiers = product.priceTiers.map((pt) => ({
        orderType: pt.orderType,
        size: pt.size,
        minQuantity: pt.minQuantity,
        maxQuantity: pt.maxQuantity,
        unitPrice: Number(pt.unitPrice)
      }));

      const pricing = calculateProductCartPricing(
        catalogueType,
        productBasePrice,
        productPriceTiers,
        pricingItems
      );

      if (!pricing.isValid) {
        return NextResponse.json(
          { success: false, error: pricing.error || 'Invalid order pricing configuration.' },
          { status: 400 }
        );
      }

      unitPrice = new Decimal(pricing.effectiveUnitPrice);
      subtotal = new Decimal(pricing.subtotal);
      taxTotal = new Decimal(pricing.gstAmount);
      grandTotal = new Decimal(pricing.grandTotal);
    } else if (validated.customDesignId) {
      // Custom design inquiry order: verify ownership
      const design = await prisma.designSubmission.findUnique({
        where: { id: validated.customDesignId }
      });
      if (!design || design.businessId !== businessId) {
        return NextResponse.json(
          { success: false, error: 'Design submission not found.' },
          { status: 404 }
        );
      }
      productTitle = `Custom: ${design.garmentType}`;
      sku = `CUSTOM-${design.orderType}`;

      // Look for accepted quotation scoped to this business
      const quotation = await prisma.quotation.findFirst({
        where: {
          designSubmissionId: validated.customDesignId,
          businessId,
          status: 'ACCEPTED'
        },
        include: { items: true }
      });
      if (!quotation) {
        return NextResponse.json(
          {
            success: false,
            error: 'No accepted quotation exists for this custom design inquiry.'
          },
          { status: 400 }
        );
      }

      if (quotation.items.length > 0) {
        const quotedQty = quotation.items.reduce((sum, qi) => sum + qi.quantity, 0);
        if (quotedQty !== totalQty) {
          return NextResponse.json(
            {
              success: false,
              error: `Order quantity (${totalQty}) must match the accepted quotation quantity (${quotedQty}).`
            },
            { status: 400 }
          );
        }
      }

      subtotal = new Decimal(quotation.subtotal.toString());
      taxTotal = new Decimal(quotation.taxTotal.toString());
      grandTotal = new Decimal(quotation.grandTotal.toString());
      unitPrice = subtotal.dividedBy(totalQty);
    } else {
      return NextResponse.json(
        { success: false, error: 'Either productId or customDesignId must be provided.' },
        { status: 400 }
      );
    }

    // Advance 50% and Balance 50%
    const advanceAmount = grandTotal.mul(0.5).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const balanceAmount = grandTotal.minus(advanceAmount);

    // Create Order, OrderItems, OrderStatusHistory, and AuditLog in transaction with P2002 retry
    const MAX_ATTEMPTS = 5;
    let order = null;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const orderNumber = await generateOrderNumber();
      try {
        order = await prisma.$transaction(async (tx) => {
          const created = await tx.order.create({
            data: {
              orderNumber,
              businessId,
              catalogueType,
              orderStatus: 'ORDER_RECEIVED',
              paymentStatus: 'UNPAID',
              totalQuantity: totalQty,
              subtotal,
              taxTotal,
              grandTotal,
              advanceAmount,
              balanceAmount,
              advancePaid: new Decimal(0),
              balancePaid: new Decimal(0),
              shippingAddressLine1: validated.shippingAddressLine1,
              shippingAddressLine2: validated.shippingAddressLine2 || null,
              shippingCity: validated.shippingCity,
              shippingState: validated.shippingState,
              shippingPostalCode: validated.shippingPostalCode,
              idempotencyKey,
              items: {
                create: validated.items.map((it, idx) => {
                  const matched = matchedVariantsByIndex[idx];
                  const itemUnitPrice = validated.productId
                    ? resolveTierPrice(productPriceTiers, totalQty, productBasePrice, {
                        orderType: catalogueType,
                        size: it.size
                      }).unitPrice.plus(matched ? matched.priceAdjustment : 0)
                    : unitPrice;
                  const itemTotal = itemUnitPrice
                    .mul(it.quantity)
                    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
                  return {
                    productId: validated.productId || null,
                    productTitleSnapshot: productTitle,
                    skuSnapshot: matched?.sku || sku,
                    size: it.size,
                    color: it.color,
                    quantity: it.quantity,
                    unitPriceSnapshot: itemUnitPrice,
                    totalPriceSnapshot: itemTotal
                  };
                })
              },
              statusHistory: {
                create: {
                  fromStatus: 'NONE',
                  toStatus: 'ORDER_RECEIVED',
                  changedByUserId: userId,
                  changeReason: validated.notes || 'Order placed by client.'
                }
              }
            },
            include: {
              items: true,
              statusHistory: true
            }
          });

          await tx.auditLog.create({
            data: {
              userId,
              action: 'CREATE_ORDER',
              module: 'orders',
              recordId: created.id,
              details: JSON.stringify({
                orderNumber: created.orderNumber,
                totalQuantity: created.totalQuantity,
                grandTotal: created.grandTotal.toString(),
                catalogueType: created.catalogueType
              })
            }
          });

          return created;
        });
        break;
      } catch (txError: any) {
        if (txError?.code === 'P2002') {
          const target = String(txError?.meta?.target || '');
          if (idempotencyKey && target.includes('idempotency')) {
            const existing = await prisma.order.findUnique({
              where: { idempotencyKey },
              include: { items: true, statusHistory: true }
            });
            if (existing) {
              if (existing.businessId !== businessId) {
                return NextResponse.json(
                  { success: false, error: 'Idempotency key conflicts with an existing order.' },
                  { status: 409 }
                );
              }
              return NextResponse.json({
                success: true,
                message: 'Order retrieved via idempotency key.',
                data: existing
              });
            }
          }
          if (target.includes('order_number') || target.includes('orderNumber')) {
            if (attempt < MAX_ATTEMPTS) continue;
          }
        }
        throw txError;
      }
    }

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Could not allocate a unique order number. Please retry.' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Order created successfully.',
        data: order
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error creating order:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error while processing order.' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { session } = auth;
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const catalogueType = searchParams.get('catalogueType');
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
  const skip = (page - 1) * limit;

  const isStaff = isInternalStaff(session.role);

  const where: any = {};
  if (!isStaff) {
    where.businessId = session.businessId;
  } else if (searchParams.get('businessId')) {
    where.businessId = searchParams.get('businessId');
  }

  if (status) where.orderStatus = status;
  if (catalogueType) where.catalogueType = catalogueType;

  try {
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          business: { select: { id: true, companyName: true } },
          items: true,
          _count: { select: { items: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.order.count({ where })
    ]);

    return NextResponse.json({
      success: true,
      data: orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error: any) {
    console.error('Error fetching orders:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error fetching orders.' },
      { status: 500 }
    );
  }
}
