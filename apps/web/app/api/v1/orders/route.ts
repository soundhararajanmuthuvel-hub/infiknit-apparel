import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireAuth, requireBusinessApproved } from '@/lib/auth/server';
import {
  sampleOrderSchema,
  bulkOrderSchema,
  calculateProductCartPricing,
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
      notes,
      idempotencyKey
    } = body;

    // Check idempotency if key provided
    if (idempotencyKey) {
      const existing = await prisma.order.findUnique({
        where: { idempotencyKey },
        include: { items: true }
      });
      if (existing) {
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
    if (catalogueType === 'SAMPLE') {
      const parsed = sampleOrderSchema.safeParse({
        productId,
        customDesignId,
        items,
        shippingAddressLine1,
        shippingAddressLine2,
        shippingCity,
        shippingState,
        shippingPostalCode,
        notes
      });
      if (!parsed.success) {
        return NextResponse.json(
          {
            success: false,
            error:
              parsed.error.errors[0]?.message ||
              'Invalid sample order data. Must equal exactly 50 pieces.'
          },
          { status: 400 }
        );
      }
    } else {
      const parsed = bulkOrderSchema.safeParse({
        productId,
        customDesignId,
        items,
        shippingAddressLine1,
        shippingAddressLine2,
        shippingCity,
        shippingState,
        shippingPostalCode,
        notes
      });
      if (!parsed.success) {
        return NextResponse.json(
          {
            success: false,
            error:
              parsed.error.errors[0]?.message ||
              'Invalid bulk order data. Must be at least 500 pieces MOQ.'
          },
          { status: 400 }
        );
      }
    }

    let productTitle = 'Custom Production Order';
    let sku = 'CUSTOM-ORD';
    let unitPrice = new Decimal(0);
    let subtotal = new Decimal(0);
    let taxTotal = new Decimal(0);
    let grandTotal = new Decimal(0);
    const totalQty = items.reduce(
      (sum: number, it: { quantity: number }) => sum + it.quantity,
      0
    );

    // If product is provided, fetch product and calculate pricing from DB
    if (productId) {
      const product = await prisma.product.findUnique({
        where: { id: productId },
        include: { priceTiers: true, variants: true }
      });

      if (!product) {
        return NextResponse.json(
          { success: false, error: 'Product not found in catalogue.' },
          { status: 404 }
        );
      }

      // Enforce catalogue isolation
      if (product.catalogueType !== catalogueType) {
        return NextResponse.json(
          {
            success: false,
            error: `Product belongs to ${product.catalogueType} catalogue, cannot order via ${catalogueType}.`
          },
          { status: 400 }
        );
      }

      productTitle = product.title;
      sku = product.variants[0]?.sku || product.slug;

      const pricing = calculateProductCartPricing(
        product.catalogueType,
        Number(product.basePrice),
        product.priceTiers.map((pt) => ({
          minQuantity: pt.minQuantity,
          maxQuantity: pt.maxQuantity,
          unitPrice: Number(pt.unitPrice)
        })),
        items.map((it: { quantity: number }) => ({ quantity: it.quantity }))
      );

      unitPrice = new Decimal(pricing.effectiveUnitPrice);
      subtotal = new Decimal(pricing.subtotal);
      taxTotal = new Decimal(pricing.gstAmount);
      grandTotal = new Decimal(pricing.grandTotal);
    } else if (customDesignId) {
      // Custom design inquiry order: verify ownership
      const design = await prisma.designSubmission.findUnique({
        where: { id: customDesignId }
      });
      if (!design || design.businessId !== businessId) {
        return NextResponse.json(
          { success: false, error: 'Design submission not found.' },
          { status: 404 }
        );
      }
      productTitle = `Custom: ${design.garmentType}`;
      sku = `CUSTOM-${design.orderType}`;

      // Look for accepted quotation
      const quotation = await prisma.quotation.findFirst({
        where: { designSubmissionId: customDesignId, status: 'ACCEPTED' }
      });
      if (quotation) {
        subtotal = new Decimal(quotation.subtotal.toString());
        taxTotal = new Decimal(quotation.taxTotal.toString());
        grandTotal = new Decimal(quotation.grandTotal.toString());
        unitPrice = subtotal.dividedBy(totalQty);
      } else {
        return NextResponse.json(
          {
            success: false,
            error: 'No accepted quotation exists for this custom design inquiry.'
          },
          { status: 400 }
        );
      }
    } else {
      return NextResponse.json(
        { success: false, error: 'Either productId or customDesignId must be provided.' },
        { status: 400 }
      );
    }

    // Advance 50% and Balance 50%
    const advanceAmount = grandTotal.mul(0.5).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const balanceAmount = grandTotal.minus(advanceAmount);

    const orderNumber = await generateOrderNumber();

    // Create Order, OrderItems, OrderStatusHistory, and AuditLog in transaction
    const order = await prisma.$transaction(async (tx) => {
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
          shippingAddressLine1,
          shippingAddressLine2: shippingAddressLine2 || null,
          shippingCity,
          shippingState,
          shippingPostalCode,
          idempotencyKey: idempotencyKey || null,
          items: {
            create: items.map(
              (it: { size: string; color: string; quantity: number }) => {
                const itemTotal = unitPrice
                  .mul(it.quantity)
                  .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
                return {
                  productId: productId || null,
                  productTitleSnapshot: productTitle,
                  skuSnapshot: sku,
                  size: it.size,
                  color: it.color,
                  quantity: it.quantity,
                  unitPriceSnapshot: unitPrice,
                  totalPriceSnapshot: itemTotal
                };
              }
            )
          },
          statusHistory: {
            create: {
              fromStatus: 'NONE',
              toStatus: 'ORDER_RECEIVED',
              changedByUserId: userId,
              changeReason: notes || 'Order placed by client.'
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
