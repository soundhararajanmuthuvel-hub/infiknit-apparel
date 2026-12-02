import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'inventory:issue');
    if ('errorResponse' in auth) return auth.errorResponse;
    const { session } = auth;

    const body = await req.json();
    const { variantId, quantity, reason, referenceNumber, notes } = body;
    const qty = parseInt(quantity, 10);

    if (!variantId || isNaN(qty) || qty <= 0 || !reason?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Variant, positive quantity, and reason are required.' },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const location = await tx.inventoryLocation.findFirst({ where: { isDefault: true, isActive: true } });
      if (!location) {
        throw new Error('NO_LOCATION');
      }

      const existing = await tx.inventoryStock.findUnique({
        where: { variantId_locationId: { variantId, locationId: location.id } }
      });

      const previousQty = existing ? existing.availableQty : 0;
      if (previousQty < qty) {
        throw new Error(`INSUFFICIENT_STOCK:${previousQty}`);
      }

      const newQty = previousQty - qty;

      const stock = await tx.inventoryStock.update({
        where: { id: existing!.id },
        data: { availableQty: newQty }
      });

      const movement = await tx.stockMovement.create({
        data: {
          variantId,
          locationId: location.id,
          type: 'STOCK_OUT',
          quantity: qty,
          previousQty,
          newQty,
          referenceNumber: referenceNumber?.trim() || null,
          reason: reason.trim(),
          notes: notes?.trim() || null,
          performedById: session.userId
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'stock_out',
          module: 'inventory',
          recordId: stock.id,
          details: JSON.stringify({ variantId, qty, previousQty, newQty, reason, referenceNumber }),
          ipAddress: req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1',
          userAgent: req.headers.get('user-agent') || 'Admin UI'
        }
      });

      return { stock, movement };
    });

    return NextResponse.json({ success: true, data: result }, { status: 201 });
  } catch (error: any) {
    if (error?.message?.startsWith('INSUFFICIENT_STOCK:')) {
      const avail = error.message.split(':')[1];
      return NextResponse.json(
        { success: false, error: `Insufficient available stock (${avail} available). Negative stock is not allowed.` },
        { status: 400 }
      );
    }
    console.error('Stock Out error:', error);
    return NextResponse.json({ success: false, error: 'Failed to record Stock Out.' }, { status: 500 });
  }
}
