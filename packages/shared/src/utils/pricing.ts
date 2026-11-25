import Decimal from 'decimal.js';
import { validateSampleQuantity, validateBulkQuantity } from './quantity';

export interface TierLike {
  minQuantity: number;
  maxQuantity?: number | null;
  unitPrice: number | string | Decimal;
}

export interface PricingItem {
  variantId?: string;
  quantity: number;
  priceAdjustment?: number | string | Decimal;
}

export interface CartPricingResult {
  isValid: boolean;
  error?: string;
  totalQuantity: number;
  basePrice: number;
  effectiveUnitPrice: number;
  subtotal: number;
  gstRatePercent: number;
  gstAmount: number;
  grandTotal: number;
  advanceAmount: number;
  balanceAmount: number;
  appliedTier?: {
    minQuantity: number;
    maxQuantity?: number | null;
    unitPrice: number;
  } | null;
}

/**
 * Resolves the unit price according to total ordered quantity across volume tiers.
 * If no tiers match (or for sample products), falls back to basePrice.
 */
export function resolveTierPrice(
  tiers: TierLike[] | undefined | null,
  totalQuantity: number,
  basePrice: number | string | Decimal
): { unitPrice: Decimal; appliedTier: TierLike | null } {
  const baseDec = new Decimal(basePrice);
  if (!tiers || tiers.length === 0) {
    return { unitPrice: baseDec, appliedTier: null };
  }

  // Sort tiers by minQuantity descending to find highest applicable tier
  const sorted = [...tiers].sort((a, b) => b.minQuantity - a.minQuantity);
  for (const tier of sorted) {
    if (totalQuantity >= tier.minQuantity) {
      if (tier.maxQuantity === null || tier.maxQuantity === undefined || totalQuantity <= tier.maxQuantity) {
        return { unitPrice: new Decimal(tier.unitPrice), appliedTier: tier };
      }
    }
  }

  return { unitPrice: baseDec, appliedTier: null };
}

/**
 * Calculates complete cart pricing, applying catalogue quantity rules,
 * volume price tiers, Indian apparel GST rates, and 50/50 payment milestones.
 */
export function calculateProductCartPricing(
  catalogueType: 'SAMPLE' | 'BULK' | string,
  basePrice: number | string | Decimal,
  tiers: TierLike[] | undefined | null,
  items: PricingItem[],
  sampleQtyRequired = 50,
  bulkMoqRequired = 500
): CartPricingResult {
  const totalQuantity = items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);

  // 1. Enforce strict quantity rules by catalogue type
  if (catalogueType === 'SAMPLE') {
    const sampleCheck = validateSampleQuantity(items, sampleQtyRequired);
    if (!sampleCheck.isValid) {
      return {
        isValid: false,
        error: sampleCheck.message || `Sample orders must contain exactly ${sampleQtyRequired} pieces. Current total: ${totalQuantity}`,
        totalQuantity,
        basePrice: new Decimal(basePrice).toNumber(),
        effectiveUnitPrice: new Decimal(basePrice).toNumber(),
        subtotal: 0,
        gstRatePercent: 0,
        gstAmount: 0,
        grandTotal: 0,
        advanceAmount: 0,
        balanceAmount: 0,
        appliedTier: null
      };
    }
  } else if (catalogueType === 'BULK') {
    const bulkCheck = validateBulkQuantity(items, bulkMoqRequired);
    if (!bulkCheck.isValid) {
      return {
        isValid: false,
        error: bulkCheck.message || `Bulk orders require a minimum of ${bulkMoqRequired} pieces per design (MOQ). Current total: ${totalQuantity}`,
        totalQuantity,
        basePrice: new Decimal(basePrice).toNumber(),
        effectiveUnitPrice: new Decimal(basePrice).toNumber(),
        subtotal: 0,
        gstRatePercent: 0,
        gstAmount: 0,
        grandTotal: 0,
        advanceAmount: 0,
        balanceAmount: 0,
        appliedTier: null
      };
    }
  }

  // 2. Resolve volume tier unit price
  const { unitPrice: resolvedUnitPrice, appliedTier } = resolveTierPrice(tiers, totalQuantity, basePrice);

  // 3. Calculate subtotal with variant price adjustments
  let subtotal = new Decimal(0);
  for (const item of items) {
    const qty = new Decimal(item.quantity || 0);
    const adj = new Decimal(item.priceAdjustment || 0);
    const itemUnitPrice = resolvedUnitPrice.plus(adj);
    subtotal = subtotal.plus(itemUnitPrice.times(qty));
  }
  subtotal = subtotal.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  // 4. GST Determination for Apparel:
  // Apparel unit price <= ₹1,000 -> 5% GST; > ₹1,000 -> 12% GST
  const averageUnitPrice = totalQuantity > 0 ? subtotal.dividedBy(totalQuantity) : resolvedUnitPrice;
  const gstRatePercent = averageUnitPrice.lessThanOrEqualTo(1000) ? 5 : 12;
  const gstAmount = subtotal
    .times(gstRatePercent)
    .dividedBy(100)
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  const grandTotal = subtotal.plus(gstAmount);

  // 5. Payment milestones: 50% advance, 50% balance
  const advanceAmount = grandTotal.times(50).dividedBy(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  const balanceAmount = grandTotal.minus(advanceAmount);

  return {
    isValid: true,
    totalQuantity,
    basePrice: new Decimal(basePrice).toNumber(),
    effectiveUnitPrice: resolvedUnitPrice.toNumber(),
    subtotal: subtotal.toNumber(),
    gstRatePercent,
    gstAmount: gstAmount.toNumber(),
    grandTotal: grandTotal.toNumber(),
    advanceAmount: advanceAmount.toNumber(),
    balanceAmount: balanceAmount.toNumber(),
    appliedTier: appliedTier
      ? {
          minQuantity: appliedTier.minQuantity,
          maxQuantity: appliedTier.maxQuantity,
          unitPrice: new Decimal(appliedTier.unitPrice).toNumber()
        }
      : null
  };
}
