import { describe, it, expect } from 'vitest';
import { paymentSettingsSchema, calculateMilestones, formatINR } from '../src/index';

describe('Payment Settings & Currency Calculation (Addendum A)', () => {
  describe('Payment Settings Schema', () => {
    it('accepts valid 50% advance and 50% balance configuration', () => {
      const valid = {
        payeeName: 'InfiKnit Apparel Private Limited',
        upiId: 'infiknit@icici',
        paymentInstructions: 'Scan and pay via any UPI app. Submit UTR in dashboard.',
        advancePercentage: 50,
        balancePercentage: 50
      };
      const result = paymentSettingsSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('accepts non-50 splits that sum to 100 (e.g., 60% advance, 40% balance)', () => {
      const valid = {
        payeeName: 'InfiKnit Apparel',
        upiId: 'orders@upi',
        paymentInstructions: 'Standard terms',
        advancePercentage: 60,
        balancePercentage: 40
      };
      const result = paymentSettingsSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('rejects percentages that do not sum to 100 (e.g., 50% and 40% = 90%)', () => {
      const invalid = {
        payeeName: 'InfiKnit Apparel',
        upiId: 'orders@upi',
        paymentInstructions: 'Standard terms',
        advancePercentage: 50,
        balancePercentage: 40
      };
      const result = paymentSettingsSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('sum to EXACTLY 100%');
      }
    });

    it('rejects invalid UPI ID formats', () => {
      const invalidUpi = {
        payeeName: 'InfiKnit Apparel',
        upiId: 'invalid-upi-without-at-symbol',
        paymentInstructions: 'Standard terms',
        advancePercentage: 50,
        balancePercentage: 50
      };
      const result = paymentSettingsSchema.safeParse(invalidUpi);
      expect(result.success).toBe(false);
    });
  });

  describe('Milestone Currency Calculation (Decimal Accuracy)', () => {
    it('calculates 50/50 split cleanly on odd totals with no rounding drift', () => {
      const total = '175250.75';
      const { advanceAmount, balanceAmount } = calculateMilestones(total, 50, 50);

      // advance + balance must equal total exactly
      expect(advanceAmount.plus(balanceAmount).toString()).toBe(total);
      expect(advanceAmount.toString()).toBe('87625.38');
      expect(balanceAmount.toString()).toBe('87625.37');
    });

    it('formats Indian currency with correct commas', () => {
      expect(formatINR('175250.75')).toBe('₹1,75,250.75');
      expect(formatINR('5000000')).toBe('₹50,00,000.00');
      expect(formatINR('500')).toBe('₹500.00');
    });
  });
});
