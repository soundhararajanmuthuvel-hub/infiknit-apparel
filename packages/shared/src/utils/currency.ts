import Decimal from 'decimal.js';

export function toDecimal(val: number | string | Decimal): Decimal {
  return new Decimal(val);
}

export function formatINR(val: number | string | Decimal): string {
  const dec = new Decimal(val);
  const rounded = dec.toFixed(2);
  const parts = rounded.split('.');
  const integerPart = parts[0];
  const decimalPart = parts[1];

  // Indian numbering system format (last 3, then groups of 2)
  const lastThree = integerPart.substring(integerPart.length - 3);
  const otherNumbers = integerPart.substring(0, integerPart.length - 3);
  const formattedInteger = otherNumbers !== ''
    ? otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree
    : lastThree;

  return `₹${formattedInteger}.${decimalPart}`;
}

export function calculateMilestones(
  grandTotal: number | string | Decimal,
  advancePercent = 50,
  balancePercent = 50
): {
  total: Decimal;
  advanceAmount: Decimal;
  balanceAmount: Decimal;
} {
  const total = new Decimal(grandTotal);
  if (advancePercent + balancePercent !== 100) {
    throw new Error('Advance percentage and balance percentage must sum to 100%');
  }

  // Calculate advance rounded to 2 decimals
  const advanceAmount = total.times(advancePercent).dividedBy(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  // Balance is exact difference so sum matches total exactly
  const balanceAmount = total.minus(advanceAmount);

  return { total, advanceAmount, balanceAmount };
}
