import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'inventory:adjust');
    if ('errorResponse' in auth) return auth.errorResponse;
    const { session } = auth;

    const body = await req.json();
    const { variantId, newQuantity, reason, notes } = body;
    const targetQty = parseInt(newQuantity, 10);

    if (!variantId || isNaN(targetQty) || targetQty < 0 || !reason?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Variant, non-negative new quantity, and reason are required.' },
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
      const diff = targetQty - previousQty;

      const stock = await tx.inventoryStock.upsert({
        where: { variantId_locationId: { variantId, locationId: location.id } },
        update: { availableQty: targetQty },
        create: {
          variantId,
          locationId: location.id,
          availableQty: targetQty,
          reservedQty: 0
        }
      });

      const movement = await tx.stockMovement.create({
        data: {
          variantId,
          locationId: location.id,
          type: 'ADJUSTMENT',
          quantity: Math.abs(diff),
          previousQty,
          newQty: targetQty,
          reason: reason.trim(),
          notes: notes?.trim() || null,
          performedById: session.userId
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'stock_adjustment',
          module: 'inventory',
          recordId: stock.id,
          details: JSON.stringify({ variantId, previousQty, newQty: targetQty, difference: diff, reason }),
          ipAddress: req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1',
          userAgent: req.headers.get('user-agent') || 'Admin UI'
        }
      });

      return { stock, movement };
    });

    return NextResponse.json({ success: true, data: result }, { status: 201 });
  } catch (error) {
    console.error('Stock Adjustment error:', error);
    return NextResponse.json({ success: false, error: 'Failed to record stock adjustment.' }, { status: 500 });
  }
}
