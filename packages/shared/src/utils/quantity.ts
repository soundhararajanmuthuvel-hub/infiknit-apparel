export interface BreakdownItem {
  quantity: number;
  size?: string;
  color?: string;
}

export function calculateTotalQuantity(items: BreakdownItem[]): number {
  if (!items || !Array.isArray(items)) return 0;
  return items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

export function validateSampleQuantity(items: BreakdownItem[], requiredQty = 50): {
  isValid: boolean;
  total: number;
  difference: number;
  message?: string;
} {
  const total = calculateTotalQuantity(items);
  const isValid = total === requiredQty;
  const difference = total - requiredQty;

  let message: string | undefined;
  if (!isValid) {
    if (difference < 0) {
      message = `Sample orders require exactly ${requiredQty} pieces. You need to add ${Math.abs(difference)} more piece(s).`;
    } else {
      message = `Sample orders require exactly ${requiredQty} pieces. You need to remove ${difference} piece(s).`;
    }
  }

  return { isValid, total, difference, message };
}

export function validateBulkQuantity(items: BreakdownItem[], moq = 500): {
  isValid: boolean;
  total: number;
  shortfall: number;
  message?: string;
} {
  const total = calculateTotalQuantity(items);
  const isValid = total >= moq;
  const shortfall = isValid ? 0 : moq - total;

  let message: string | undefined;
  if (!isValid) {
    message = `Bulk orders require a minimum of ${moq} pieces (MOQ). You need ${shortfall} more piece(s) to reach the threshold.`;
  }

  return { isValid, total, shortfall, message };
}
