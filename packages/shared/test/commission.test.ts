import { describe, it, expect } from 'vitest';
import { calculateResellerCommission } from '../src/utils/commission';

describe('Reseller Commission Engine', () => {
  it('calculates percentage commission accurately (10% of 50000 = 5000)', () => {
    const res = calculateResellerCommission({
      wholesaleSubtotal: 50000,
      commissionType: 'PERCENTAGE',
      value: 10
    });
    expect(res.isValid).toBe(true);
    expect(res.commissionAmount).toBe(5000);
    expect(res.customerSubtotal).toBe(55000);
  });

  it('calculates fixed commission accurately', () => {
    const res = calculateResellerCommission({
      wholesaleSubtotal: 50000,
      commissionType: 'FIXED_AMOUNT',
      value: 7500.5
    });
    expect(res.isValid).toBe(true);
    expect(res.commissionAmount).toBe(7500.5);
    expect(res.customerSubtotal).toBe(57500.5);
  });

  it('handles zero commission', () => {
    const res = calculateResellerCommission({
      wholesaleSubtotal: 50000,
      commissionType: 'PERCENTAGE',
      value: 0
    });
    expect(res.isValid).toBe(true);
    expect(res.commissionAmount).toBe(0);
    expect(res.customerSubtotal).toBe(50000);
  });

  it('rejects negative commission', () => {
    const res = calculateResellerCommission({
      wholesaleSubtotal: 50000,
      commissionType: 'PERCENTAGE',
      value: -5
    });
    expect(res.isValid).toBe(false);
  });

  it('enforces maximum percentage and fixed limits', () => {
    const pct = calculateResellerCommission({
      wholesaleSubtotal: 50000,
      commissionType: 'PERCENTAGE',
      value: 60,
      maxPercentage: 50
    });
    expect(pct.isValid).toBe(false);

    const fixed = calculateResellerCommission({
      wholesaleSubtotal: 50000,
      commissionType: 'FIXED_AMOUNT',
      value: 600000,
      maxFixed: 500000
    });
    expect(fixed.isValid).toBe(false);
  });
});
