import Decimal from 'decimal.js';
import { validateSampleQuantity, validateBulkQuantity } from './quantity';

export interface TierLike {
  orderType?: 'SAMPLE' | 'BULK' | string;
  size?: string | null;
  minQuantity: number;
  maxQuantity?: number | null;
  unitPrice: number | string | Decimal;
}

export interface PricingItem {
  variantId?: string;
  size?: string;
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
    orderType?: string;
    size?: string | null;
    minQuantity: number;
    maxQuantity?: number | null;
    unitPrice: number;
  } | null;
}

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'];

function normalizeSizeToken(size: string): string {
  const s = size.trim().toUpperCase();
  if (s === 'XXL') return '2XL';
  if (s === 'XXXL') return '3XL';
  return s;
}

/**
 * Returns specificity score for matching a tier's size rule against an item's size:
 * 3 = exact match, 2 = range match (e.g. "S-XL"), 1 = wildcard / unset, 0 = no match.
 */
function sizeMatchScore(tierSize: string | null | undefined, itemSize: string | undefined): number {
  if (!tierSize || !tierSize.trim()) return 1;
  if (!itemSize || !itemSize.trim()) return 1;

  const tRaw = tierSize.trim().toUpperCase();
  if (tRaw === 'ALL' || tRaw === 'ANY') return 1;

  const itemNorm = normalizeSizeToken(itemSize);
  const tierNorm = normalizeSizeToken(tRaw);
  if (tierNorm === itemNorm) return 3;

  // Check range format e.g. "S-XL"
  if (tRaw.includes('-')) {
    const parts = tRaw.split('-').map((p) => normalizeSizeToken(p));
    if (parts.length === 2) {
      const startIdx = SIZE_ORDER.indexOf(parts[0]);
      const endIdx = SIZE_ORDER.indexOf(parts[1]);
      const itemIdx = SIZE_ORDER.indexOf(itemNorm);
      if (startIdx !== -1 && endIdx !== -1 && itemIdx !== -1 && itemIdx >= startIdx && itemIdx <= endIdx) {
        return 2;
      }
    }
  }

  // Check comma-separated list e.g. "S,M,L"
  if (tRaw.includes(',')) {
    const list = tRaw.split(',').map((p) => normalizeSizeToken(p));
    if (list.includes(itemNorm)) return 3;
  }

  return 0;
}

/**
 * Resolves the unit price according to total ordered quantity across volume tiers,
 * optionally filtered by orderType (SAMPLE/BULK) and size (exact or range like S-XL).
 * If no tiers match, falls back to basePrice.
 */
export function resolveTierPrice(
  tiers: TierLike[] | undefined | null,
  totalQuantity: number,
  basePrice: number | string | Decimal,
  options?: { orderType?: 'SAMPLE' | 'BULK' | string; size?: string }
): { unitPrice: Decimal; appliedTier: TierLike | null } {
  const baseDec = new Decimal(basePrice);
  if (!tiers || tiers.length === 0) {
    return { unitPrice: baseDec, appliedTier: null };
  }

  const candidates = tiers
    .filter((tier) => {
      if (options?.orderType && tier.orderType && tier.orderType !== options.orderType) {
        return false;
      }
      if (totalQuantity < tier.minQuantity) {
        return false;
      }
      if (tier.maxQuantity !== null && tier.maxQuantity !== undefined && totalQuantity > tier.maxQuantity) {
        return false;
      }
      if (options?.size) {
        return sizeMatchScore(tier.size, options.size) > 0;
      }
      return true;
    })
    .map((tier) => ({
      tier,
      score: options?.size ? sizeMatchScore(tier.size, options.size) : 1
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.tier.minQuantity - a.tier.minQuantity;
    });

  if (candidates.length > 0) {
    const best = candidates[0].tier;
    return { unitPrice: new Decimal(best.unitPrice), appliedTier: best };
  }

  return { unitPrice: baseDec, appliedTier: null };
}

/**
 * Calculates complete cart pricing, applying catalogue quantity rules,
 * volume price tiers (respecting orderType and size), Indian apparel GST rates,
 * and 50/50 payment milestones.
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

  // 2. Resolve baseline tier for the orderType
  const { unitPrice: defaultUnitPrice, appliedTier: defaultAppliedTier } = resolveTierPrice(
    tiers,
    totalQuantity,
    basePrice,
    { orderType: catalogueType }
  );

  // 3. Calculate subtotal with per-item size/orderType tier resolution and variant adjustments
  let subtotal = new Decimal(0);
  let lastAppliedTier: TierLike | null = defaultAppliedTier;
  for (const item of items) {
    const qty = new Decimal(item.quantity || 0);
    if (qty.lessThanOrEqualTo(0)) continue;
    const { unitPrice: itemTierPrice, appliedTier } = resolveTierPrice(
      tiers,
      totalQuantity,
      basePrice,
      { orderType: catalogueType, size: item.size }
    );
    if (appliedTier) {
      lastAppliedTier = appliedTier;
    }
    const adj = new Decimal(item.priceAdjustment || 0);
    const itemUnitPrice = itemTierPrice.plus(adj);
    subtotal = subtotal.plus(itemUnitPrice.times(qty));
  }
  subtotal = subtotal.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  // 4. GST Determination for Apparel:
  // Apparel unit price <= ₹1,000 -> 5% GST; > ₹1,000 -> 12% GST
  const averageUnitPrice = totalQuantity > 0 ? subtotal.dividedBy(totalQuantity) : defaultUnitPrice;
  const gstRatePercent = averageUnitPrice.lessThanOrEqualTo(1000) ? 5 : 12;
  const gstAmount = subtotal
    .times(gstRatePercent)
    .dividedBy(100)
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  const grandTotal = subtotal.plus(gstAmount);

  // 5. Payment milestones: 50% advance, 50% balance
  const advanceAmount = grandTotal.times(50).dividedBy(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  const balanceAmount = grandTotal.minus(advanceAmount);

  const effectiveUnitPrice = totalQuantity > 0
    ? subtotal.dividedBy(totalQuantity).toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
    : defaultUnitPrice;

  const summaryTier = items.some((i) => i.size && i.quantity > 0) ? lastAppliedTier : defaultAppliedTier;

  return {
    isValid: true,
    totalQuantity,
    basePrice: new Decimal(basePrice).toNumber(),
    effectiveUnitPrice: effectiveUnitPrice.toNumber(),
    subtotal: subtotal.toNumber(),
    gstRatePercent,
    gstAmount: gstAmount.toNumber(),
    grandTotal: grandTotal.toNumber(),
    advanceAmount: advanceAmount.toNumber(),
    balanceAmount: balanceAmount.toNumber(),
    appliedTier: summaryTier
      ? {
          orderType: summaryTier.orderType,
          size: summaryTier.size,
          minQuantity: summaryTier.minQuantity,
          maxQuantity: summaryTier.maxQuantity,
          unitPrice: new Decimal(summaryTier.unitPrice).toNumber()
        }
      : null
  };
}
