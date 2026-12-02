import { Prisma } from '@infiknit/database';

type TxClient = Prisma.TransactionClient;

async function getDefaultLocation(tx: TxClient) {
  let loc = await tx.inventoryLocation.findFirst({ where: { isDefault: true, isActive: true } });
  if (!loc) {
    loc = await tx.inventoryLocation.create({
      data: { name: 'Main Mill Warehouse', code: 'MAIN', type: 'WAREHOUSE', isDefault: true, isActive: true }
    });
  }
  return loc;
}

/**
 * Reserves available stock for each OrderItem that has a variantId and tracked inventory.
 * Idempotent: skips items that already have a StockReservation.
 */
export async function reserveStockForOrder(tx: TxClient, orderId: string, userId: string, orderNumber?: string) {
  const items = await tx.orderItem.findMany({ where: { orderId } });
  const location = await getDefaultLocation(tx);

  for (const item of items) {
    if (!item.skuSnapshot) continue;

    const variant = await tx.productVariant.findUnique({
      where: { sku: item.skuSnapshot }
    });
    if (!variant) continue;

    const existingRes = await tx.stockReservation.findUnique({
      where: { orderItemId: item.id }
    });
    if (existingRes) continue; // Prevent duplicate reservation

    const stock = await tx.inventoryStock.findUnique({
      where: { variantId_locationId: { variantId: variant.id, locationId: location.id } }
    });
    if (!stock || stock.availableQty < item.quantity) {
      // Made-to-order or untracked variant: skip without blocking
      continue;
    }

    const previousQty = stock.availableQty;
    const newQty = previousQty - item.quantity;

    await tx.inventoryStock.update({
      where: { id: stock.id },
      data: {
        availableQty: newQty,
        reservedQty: stock.reservedQty + item.quantity
      }
    });

    await tx.stockReservation.create({
      data: {
        orderId,
        orderItemId: item.id,
        variantId: variant.id,
        locationId: location.id,
        quantity: item.quantity,
        status: 'RESERVED'
      }
    });

    await tx.stockMovement.create({
      data: {
        variantId: variant.id,
        locationId: location.id,
        type: 'RESERVE',
        quantity: item.quantity,
        previousQty,
        newQty,
        referenceNumber: orderNumber || orderId,
        reason: 'Order Confirmed Reservation',
        performedById: userId
      }
    });
  }
}

/**
 * Releases any active RESERVED stock reservations when an order is cancelled.
 */
export async function releaseStockForOrder(tx: TxClient, orderId: string, userId: string, orderNumber?: string) {
  const reservations = await tx.stockReservation.findMany({
    where: { orderId, status: 'RESERVED' }
  });

  for (const res of reservations) {
    const stock = await tx.inventoryStock.findUnique({
      where: { variantId_locationId: { variantId: res.variantId, locationId: res.locationId } }
    });
    if (!stock) continue;

    const previousQty = stock.availableQty;
    const newQty = previousQty + res.quantity;

    await tx.inventoryStock.update({
      where: { id: stock.id },
      data: {
        availableQty: newQty,
        reservedQty: Math.max(0, stock.reservedQty - res.quantity)
      }
    });

    await tx.stockReservation.update({
      where: { id: res.id },
      data: { status: 'RELEASED' }
    });

    await tx.stockMovement.create({
      data: {
        variantId: res.variantId,
        locationId: res.locationId,
        type: 'RELEASE',
        quantity: res.quantity,
        previousQty,
        newQty,
        referenceNumber: orderNumber || orderId,
        reason: 'Order Cancelled Reservation Release',
        performedById: userId
      }
    });
  }
}

/**
 * Deducts reserved (or available) physical stock when an order is dispatched.
 */
export async function dispatchStockForOrder(tx: TxClient, orderId: string, userId: string, orderNumber?: string) {
  const reservations = await tx.stockReservation.findMany({
    where: { orderId, status: 'RESERVED' }
  });

  for (const res of reservations) {
    const stock = await tx.inventoryStock.findUnique({
      where: { variantId_locationId: { variantId: res.variantId, locationId: res.locationId } }
    });
    if (!stock) continue;

    const prevPhysical = stock.availableQty + stock.reservedQty;
    const newReserved = Math.max(0, stock.reservedQty - res.quantity);
    const newPhysical = stock.availableQty + newReserved;

    await tx.inventoryStock.update({
      where: { id: stock.id },
      data: { reservedQty: newReserved }
    });

    await tx.stockReservation.update({
      where: { id: res.id },
      data: { status: 'DISPATCHED' }
    });

    await tx.stockMovement.create({
      data: {
        variantId: res.variantId,
        locationId: res.locationId,
        type: 'DISPATCH',
        quantity: res.quantity,
        previousQty: prevPhysical,
        newQty: newPhysical,
        referenceNumber: orderNumber || orderId,
        reason: 'Order Dispatched',
        performedById: userId
      }
    });
  }
}
