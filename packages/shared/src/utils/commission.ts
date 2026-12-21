export type CommissionType = 'PERCENTAGE' | 'FIXED_AMOUNT';

export interface CommissionInput {
  wholesaleSubtotal: number;
  commissionType: CommissionType;
  value: number;
  maxPercentage?: number;
  maxFixed?: number;
}

export interface CommissionResult {
  isValid: boolean;
  error?: string;
  wholesaleSubtotal: number;
  commissionAmount: number;
  customerSubtotal: number;
}

/**
 * Decimal-safe (paise-integer) commission calculation.
 * Never calculates commission on tax or shipping.
 */
export function calculateResellerCommission(input: CommissionInput): CommissionResult {
  const {
    wholesaleSubtotal,
    commissionType,
    value,
    maxPercentage = 50,
    maxFixed = 500000
  } = input;

  if (!Number.isFinite(wholesaleSubtotal) || wholesaleSubtotal < 0) {
    return { isValid: false, error: 'Invalid wholesale subtotal.', wholesaleSubtotal: 0, commissionAmount: 0, customerSubtotal: 0 };
  }
  if (!Number.isFinite(value) || value < 0) {
    return { isValid: false, error: 'Commission cannot be negative.', wholesaleSubtotal, commissionAmount: 0, customerSubtotal: wholesaleSubtotal };
  }

  const basePaise = Math.round(wholesaleSubtotal * 100);
  let commissionPaise = 0;

  if (commissionType === 'PERCENTAGE') {
    if (value > maxPercentage) {
      return {
        isValid: false,
        error: `Commission percentage cannot exceed ${maxPercentage}%.`,
        wholesaleSubtotal,
        commissionAmount: 0,
        customerSubtotal: wholesaleSubtotal
      };
    }
    commissionPaise = Math.round((basePaise * Math.round(value * 100)) / 10000);
  } else {
    if (value > maxFixed) {
      return {
        isValid: false,
        error: `Fixed commission cannot exceed ₹${maxFixed.toLocaleString('en-IN')}.`,
        wholesaleSubtotal,
        commissionAmount: 0,
        customerSubtotal: wholesaleSubtotal
      };
    }
    commissionPaise = Math.round(value * 100);
  }

  return {
    isValid: true,
    wholesaleSubtotal: basePaise / 100,
    commissionAmount: commissionPaise / 100,
    customerSubtotal: (basePaise + commissionPaise) / 100
  };
}
