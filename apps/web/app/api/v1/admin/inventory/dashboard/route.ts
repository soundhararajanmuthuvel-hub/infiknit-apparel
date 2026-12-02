import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'inventory:view');
    if ('errorResponse' in auth) return auth.errorResponse;

    const [totalProducts, stocks, recentMovements, recentStockIn] = await Promise.all([
      prisma.product.count(),
      prisma.inventoryStock.findMany({
        include: {
          variant: {
            include: {
              product: {
                include: {
                  category: true,
                  images: { orderBy: { sortOrder: 'asc' }, take: 1 }
                }
              }
            }
          },
          location: true
        }
      }),
      prisma.stockMovement.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          variant: { include: { product: true } },
          location: true,
          performedBy: { select: { fullName: true, email: true } }
        }
      }),
      prisma.stockMovement.findMany({
        where: { type: 'STOCK_IN' },
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: {
          variant: { include: { product: true } },
          performedBy: { select: { fullName: true } }
        }
      })
    ]);

    let totalAvailable = 0;
    let totalReserved = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let stockValue = 0;

    const categoryMap = new Map<string, { name: string; available: number; reserved: number; total: number }>();
    const productMap = new Map<string, { id: string; title: string; slug: string; available: number; reserved: number; total: number }>();
    const lowStockItems: any[] = [];

    for (const s of stocks) {
      const physical = s.availableQty + s.reservedQty;
      totalAvailable += s.availableQty;
      totalReserved += s.reservedQty;
      stockValue += physical * Number(s.unitCost || s.variant.product.basePrice || 0);

      if (s.availableQty <= 0) {
        outOfStockCount++;
        lowStockItems.push({ ...s, status: 'OUT_OF_STOCK' });
      } else if (s.availableQty <= s.minStockLevel) {
        lowStockCount++;
        lowStockItems.push({ ...s, status: 'LOW_STOCK' });
      }

      const catName = s.variant.product.category?.name || 'Uncategorized';
      const catEntry = categoryMap.get(catName) || { name: catName, available: 0, reserved: 0, total: 0 };
      catEntry.available += s.availableQty;
      catEntry.reserved += s.reservedQty;
      catEntry.total += physical;
      categoryMap.set(catName, catEntry);

      const prod = s.variant.product;
      const prodEntry = productMap.get(prod.id) || {
        id: prod.id,
        title: prod.title,
        slug: prod.slug,
        available: 0,
        reserved: 0,
        total: 0
      };
      prodEntry.available += s.availableQty;
      prodEntry.reserved += s.reservedQty;
      prodEntry.total += physical;
      productMap.set(prod.id, prodEntry);
    }

    return NextResponse.json({
      success: true,
      data: {
        summary: {
          totalProducts,
          totalStockUnits: totalAvailable + totalReserved,
          availableStock: totalAvailable,
          reservedStock: totalReserved,
          lowStockItems: lowStockCount,
          outOfStockItems: outOfStockCount,
          stockValue
        },
        stockByCategory: Array.from(categoryMap.values()),
        stockByProduct: Array.from(productMap.values()).slice(0, 10),
        lowStockList: lowStockItems.slice(0, 10),
        recentMovements,
        recentStockIn
      }
    });
  } catch (error) {
    console.error('Inventory dashboard error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load inventory dashboard.' }, { status: 500 });
  }
}
