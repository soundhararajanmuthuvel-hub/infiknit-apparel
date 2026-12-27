import { describe, expect, it } from 'vitest';
import {
  quantityPriceTierSchema,
  resolveTierPrice,
  calculateProductCartPricing
} from '../src';

describe('quantityPriceTierSchema', () => {
  it('preserves orderType and size for SAMPLE tiers at exactly 50 pcs', () => {
    const parsed = quantityPriceTierSchema.parse({
      orderType: 'SAMPLE',
      size: 'S-XL',
      minQuantity: 50,
      maxQuantity: 50,
      unitPrice: 175
    });
    expect(parsed.orderType).toBe('SAMPLE');
    expect(parsed.size).toBe('S-XL');
    expect(parsed.minQuantity).toBe(50);
    expect(parsed.maxQuantity).toBe(50);
  });

  it('rejects SAMPLE tiers with invalid min/max quantity', () => {
    expect(
      quantityPriceTierSchema.safeParse({
        orderType: 'SAMPLE',
        size: 'S-XL',
        minQuantity: 49,
        maxQuantity: 49,
        unitPrice: 175
      }).success
    ).toBe(false);

    expect(
      quantityPriceTierSchema.safeParse({
        orderType: 'SAMPLE',
        size: 'S-XL',
        minQuantity: 50,
        maxQuantity: null,
        unitPrice: 175
      }).success
    ).toBe(false);
  });

  it('rejects BULK tiers below 500 pcs', () => {
    expect(
      quantityPriceTierSchema.safeParse({
        orderType: 'BULK',
        size: 'XXL',
        minQuantity: 499,
        maxQuantity: 999,
        unitPrice: 160
      }).success
    ).toBe(false);
  });

  it('preserves custom sizes on valid BULK tiers and defaults orderType/size when omitted', () => {
    const xxl = quantityPriceTierSchema.parse({
      orderType: 'BULK',
      size: '3XL',
      minQuantity: 500,
      maxQuantity: 999,
      unitPrice: 190
    });
    expect(xxl.orderType).toBe('BULK');
    expect(xxl.size).toBe('3XL');

    const defaulted = quantityPriceTierSchema.parse({
      minQuantity: 500,
      maxQuantity: 999,
      unitPrice: 150
    });
    expect(defaulted.orderType).toBe('BULK');
    expect(defaulted.size).toBe('S-XL');
  });
});

describe('resolveTierPrice and calculateProductCartPricing with orderType & size', () => {
  const tiers = [
    { orderType: 'SAMPLE', size: 'S-XL', minQuantity: 50, maxQuantity: 50, unitPrice: 220 },
    { orderType: 'BULK', size: 'S-XL', minQuantity: 500, maxQuantity: 999, unitPrice: 160 },
    { orderType: 'BULK', size: 'XXL', minQuantity: 500, maxQuantity: 999, unitPrice: 175 },
    { orderType: 'BULK', size: '3XL', minQuantity: 500, maxQuantity: 999, unitPrice: 190 }
  ];

  it('resolves SAMPLE tier separately from BULK tiers', () => {
    const sample = resolveTierPrice(tiers, 50, 300, { orderType: 'SAMPLE', size: 'M' });
    expect(sample.unitPrice.toNumber()).toBe(220);

    const bulkFallback = resolveTierPrice(tiers, 50, 300, { orderType: 'BULK', size: 'M' });
    expect(bulkFallback.unitPrice.toNumber()).toBe(300);
  });

  it('matches size ranges (S-XL) and normalizes XXL <-> 2XL', () => {
    expect(resolveTierPrice(tiers, 500, 300, { orderType: 'BULK', size: 'L' }).unitPrice.toNumber()).toBe(160);
    expect(resolveTierPrice(tiers, 500, 300, { orderType: 'BULK', size: '2XL' }).unitPrice.toNumber()).toBe(175);
    expect(resolveTierPrice(tiers, 500, 300, { orderType: 'BULK', size: '3XL' }).unitPrice.toNumber()).toBe(190);
  });

  it('calculates mixed-size bulk order subtotal accurately', () => {
    const result = calculateProductCartPricing('BULK', 300, tiers, [
      { size: 'M', quantity: 300 },
      { size: '2XL', quantity: 100 },
      { size: '3XL', quantity: 100 }
    ]);
    expect(result.isValid).toBe(true);
    // 300*160 + 100*175 + 100*190 = 48000 + 17500 + 19000 = 84500
    expect(result.subtotal).toBe(84500);
    expect(result.gstRatePercent).toBe(5);
    expect(result.gstAmount).toBe(4225);
    expect(result.grandTotal).toBe(88725);
    expect(result.advanceAmount).toBe(44362.5);
    expect(result.balanceAmount).toBe(44362.5);
  });
});
