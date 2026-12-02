import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'inventory:receive');
    if ('errorResponse' in auth) return auth.errorResponse;
    const { session } = auth;

    const body = await req.json();
    const { variantId, quantity, unitCost, referenceNumber, supplier, notes } = body;
    const qty = parseInt(quantity, 10);

    if (!variantId || isNaN(qty) || qty <= 0) {
      return NextResponse.json(
        { success: false, error: 'Valid variantId and positive quantity are required.' },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      let location = await tx.inventoryLocation.findFirst({ where: { isDefault: true, isActive: true } });
      if (!location) {
        location = await tx.inventoryLocation.create({
          data: { name: 'Main Mill Warehouse', code: 'MAIN', type: 'WAREHOUSE', isDefault: true, isActive: true }
        });
      }

      const existing = await tx.inventoryStock.findUnique({
        where: { variantId_locationId: { variantId, locationId: location.id } }
      });

      const previousQty = existing ? existing.availableQty : 0;
      const newQty = previousQty + qty;
      const costVal = unitCost !== undefined && unitCost !== '' ? parseFloat(unitCost) : undefined;

      const stock = await tx.inventoryStock.upsert({
        where: { variantId_locationId: { variantId, locationId: location.id } },
        update: {
          availableQty: newQty,
          ...(costVal !== undefined && !isNaN(costVal) ? { unitCost: costVal } : {}),
          lastRestockedAt: new Date()
        },
        create: {
          variantId,
          locationId: location.id,
          availableQty: newQty,
          reservedQty: 0,
          unitCost: costVal !== undefined && !isNaN(costVal) ? costVal : 0,
          lastRestockedAt: new Date()
        }
      });

      const movement = await tx.stockMovement.create({
        data: {
          variantId,
          locationId: location.id,
          type: 'STOCK_IN',
          quantity: qty,
          previousQty,
          newQty,
          unitCost: costVal !== undefined && !isNaN(costVal) ? costVal : null,
          referenceNumber: referenceNumber?.trim() || null,
          supplier: supplier?.trim() || null,
          reason: 'Stock Receipt',
          notes: notes?.trim() || null,
          performedById: session.userId
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'stock_in',
          module: 'inventory',
          recordId: stock.id,
          details: JSON.stringify({ variantId, qty, previousQty, newQty, referenceNumber }),
          ipAddress: req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1',
          userAgent: req.headers.get('user-agent') || 'Admin UI'
        }
      });

      return { stock, movement };
    });

    return NextResponse.json({ success: true, data: result }, { status: 201 });
  } catch (error) {
    console.error('Stock In error:', error);
    return NextResponse.json({ success: false, error: 'Failed to record Stock In.' }, { status: 500 });
  }
}
