import { describe, it, expect } from 'vitest';
import {
  validateSampleQuantity,
  validateBulkQuantity,
  sampleOrderSchema,
  bulkOrderSchema
} from '../src/index';

describe('Quantity Business Rules & Validation', () => {
  describe('Sample Orders (Strictly 50 Pieces Exact)', () => {
    it('accepts breakdown that sums to exactly 50 pieces', () => {
      const items = [
        { size: 'M', color: 'Black', quantity: 20 },
        { size: 'L', color: 'Black', quantity: 15 },
        { size: 'XL', color: 'Navy', quantity: 15 }
      ];
      const result = validateSampleQuantity(items);
      expect(result.isValid).toBe(true);
      expect(result.total).toBe(50);
      expect(result.difference).toBe(0);
      expect(result.message).toBeUndefined();

      const schemaResult = sampleOrderSchema.safeParse({
        items,
        shippingAddressLine1: '123 Textile Park',
        shippingCity: 'Tirupur',
        shippingState: 'Tamil Nadu',
        shippingPostalCode: '641601'
      });
      expect(schemaResult.success).toBe(true);
    });

    it('rejects breakdown with 49 pieces (under by 1)', () => {
      const items = [
        { size: 'M', color: 'Black', quantity: 25 },
        { size: 'L', color: 'Black', quantity: 24 }
      ];
      const result = validateSampleQuantity(items);
      expect(result.isValid).toBe(false);
      expect(result.total).toBe(49);
      expect(result.difference).toBe(-1);
      expect(result.message).toContain('add 1 more piece(s)');

      const schemaResult = sampleOrderSchema.safeParse({
        items,
        shippingAddressLine1: '123 Textile Park',
        shippingCity: 'Tirupur',
        shippingState: 'Tamil Nadu',
        shippingPostalCode: '641601'
      });
      expect(schemaResult.success).toBe(false);
    });

    it('rejects breakdown with 51 pieces (over by 1)', () => {
      const items = [
        { size: 'M', color: 'Black', quantity: 26 },
        { size: 'L', color: 'Black', quantity: 25 }
      ];
      const result = validateSampleQuantity(items);
      expect(result.isValid).toBe(false);
      expect(result.total).toBe(51);
      expect(result.difference).toBe(1);
      expect(result.message).toContain('remove 1 piece(s)');

      const schemaResult = sampleOrderSchema.safeParse({
        items,
        shippingAddressLine1: '123 Textile Park',
        shippingCity: 'Tirupur',
        shippingState: 'Tamil Nadu',
        shippingPostalCode: '641601'
      });
      expect(schemaResult.success).toBe(false);
    });
  });

  describe('Bulk Orders (Minimum 500 Pieces MOQ)', () => {
    it('accepts breakdown that equals exactly 500 pieces', () => {
      const items = [
        { size: 'S', color: 'Black', quantity: 100 },
        { size: 'M', color: 'Black', quantity: 200 },
        { size: 'L', color: 'Black', quantity: 150 },
        { size: 'XL', color: 'Black', quantity: 50 }
      ];
      const result = validateBulkQuantity(items);
      expect(result.isValid).toBe(true);
      expect(result.total).toBe(500);
      expect(result.shortfall).toBe(0);

      const schemaResult = bulkOrderSchema.safeParse({
        items,
        shippingAddressLine1: '123 Textile Park',
        shippingCity: 'Tirupur',
        shippingState: 'Tamil Nadu',
        shippingPostalCode: '641601'
      });
      expect(schemaResult.success).toBe(true);
    });

    it('accepts large volume breakdown (1500 pieces)', () => {
      const items = [
        { size: 'M', color: 'Black', quantity: 1000 },
        { size: 'L', color: 'Black', quantity: 500 }
      ];
      const result = validateBulkQuantity(items);
      expect(result.isValid).toBe(true);
      expect(result.total).toBe(1500);
      expect(result.shortfall).toBe(0);
    });

    it('rejects breakdown with 499 pieces (short by 1)', () => {
      const items = [
        { size: 'M', color: 'Black', quantity: 300 },
        { size: 'L', color: 'Black', quantity: 199 }
      ];
      const result = validateBulkQuantity(items);
      expect(result.isValid).toBe(false);
      expect(result.total).toBe(499);
      expect(result.shortfall).toBe(1);
      expect(result.message).toContain('need 1 more piece(s)');

      const schemaResult = bulkOrderSchema.safeParse({
        items,
        shippingAddressLine1: '123 Textile Park',
        shippingCity: 'Tirupur',
        shippingState: 'Tamil Nadu',
        shippingPostalCode: '641601'
      });
      expect(schemaResult.success).toBe(false);
    });
  });
});
