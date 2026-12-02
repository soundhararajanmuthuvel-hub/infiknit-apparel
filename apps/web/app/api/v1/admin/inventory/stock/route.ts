import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'inventory:view');
    if ('errorResponse' in auth) return auth.errorResponse;

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search')?.trim() || '';
    const categoryId = searchParams.get('categoryId') || '';
    const size = searchParams.get('size') || '';
    const color = searchParams.get('color') || '';
    const status = searchParams.get('status') || '';
    const sort = searchParams.get('sort') || 'qty_desc';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));

    const whereVariant: any = { isActive: true };
    if (size) whereVariant.size = size;
    if (color) whereVariant.colorName = color;
    if (categoryId) whereVariant.product = { categoryId };
    if (search) {
      whereVariant.OR = [
        { sku: { contains: search } },
        { product: { title: { contains: search } } },
        { product: { slug: { contains: search } } }
      ];
    }

    const variants = await prisma.productVariant.findMany({
      where: whereVariant,
      include: {
        product: {
          include: {
            category: true,
            images: { orderBy: { sortOrder: 'asc' } }
          }
        },
        inventoryStocks: {
          include: { location: true }
        }
      },
      orderBy: [{ product: { title: 'asc' } }, { size: 'asc' }]
    });

    let rows = variants.map((v) => {
      const available = v.inventoryStocks.reduce((acc, s) => acc + s.availableQty, 0);
      const reserved = v.inventoryStocks.reduce((acc, s) => acc + s.reservedQty, 0);
      const total = available + reserved;
      const minStockLevel = v.inventoryStocks[0]?.minStockLevel ?? 10;
      const stockStatus =
        available <= 0 ? 'OUT_OF_STOCK' : available <= minStockLevel ? 'LOW_STOCK' : 'IN_STOCK';
      const primaryImg = v.product.images.find((i) => i.isPrimary) || v.product.images[0] || null;

      return {
        variantId: v.id,
        sku: v.sku,
        size: v.size,
        colorName: v.colorName,
        colorHex: v.colorHex,
        productId: v.product.id,
        productTitle: v.product.title,
        productSlug: v.product.slug,
        catalogueType: v.product.catalogueType,
        categoryName: v.product.category?.name || 'Uncategorized',
        imageUrl: primaryImg?.url || null,
        availableQty: available,
        reservedQty: reserved,
        totalQty: total,
        minStockLevel,
        stockStatus
      };
    });

    if (status) {
      rows = rows.filter((r) => r.stockStatus === status);
    }

    if (sort === 'qty_asc') rows.sort((a, b) => a.totalQty - b.totalQty);
    else if (sort === 'qty_desc') rows.sort((a, b) => b.totalQty - a.totalQty);

    const total = rows.length;
    const paginated = rows.slice((page - 1) * limit, page * limit);

    return NextResponse.json({
      success: true,
      data: {
        items: paginated,
        pagination: { total, page, pageSize: limit, totalPages: Math.ceil(total / limit) }
      }
    });
  } catch (error) {
    console.error('Stock overview error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load stock overview.' }, { status: 500 });
  }
}
