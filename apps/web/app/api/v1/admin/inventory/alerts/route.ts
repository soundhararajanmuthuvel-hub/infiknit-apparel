import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'inventory:view');
    if ('errorResponse' in auth) return auth.errorResponse;

    const stocks = await prisma.inventoryStock.findMany({
      include: {
        variant: {
          include: {
            product: {
              include: {
                images: { orderBy: { sortOrder: 'asc' }, take: 1 }
              }
            }
          }
        },
        location: true
      },
      orderBy: { availableQty: 'asc' }
    });

    const alerts = stocks
      .filter((s) => s.availableQty <= s.minStockLevel)
      .map((s) => ({
        stockId: s.id,
        variantId: s.variantId,
        sku: s.variant.sku,
        size: s.variant.size,
        colorName: s.variant.colorName,
        colorHex: s.variant.colorHex,
        productTitle: s.variant.product.title,
        productSlug: s.variant.product.slug,
        imageUrl: s.variant.product.images[0]?.url || null,
        availableQty: s.availableQty,
        reservedQty: s.reservedQty,
        minStockLevel: s.minStockLevel,
        alertReviewedAt: s.alertReviewedAt,
        status: s.availableQty <= 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK'
      }));

    return NextResponse.json({ success: true, data: { alerts } });
  } catch (error) {
    console.error('Low stock alerts error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load low stock alerts.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'inventory:manage');
    if ('errorResponse' in auth) return auth.errorResponse;

    const body = await req.json();
    const { stockId, minStockLevel, markReviewed } = body;

    if (!stockId) {
      return NextResponse.json({ success: false, error: 'stockId is required.' }, { status: 400 });
    }

    const updateData: any = {};
    if (minStockLevel !== undefined) {
      const minVal = parseInt(minStockLevel, 10);
      if (isNaN(minVal) || minVal < 0) {
        return NextResponse.json({ success: false, error: 'Invalid minimum stock level.' }, { status: 400 });
      }
      updateData.minStockLevel = minVal;
    }
    if (markReviewed) {
      updateData.alertReviewedAt = new Date();
    }

    const updated = await prisma.inventoryStock.update({
      where: { id: stockId },
      data: updateData
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Update alert error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update alert settings.' }, { status: 500 });
  }
}
