import { describe, it, expect } from 'vitest';
import {
  validateSampleQuantity,
  validateBulkQuantity,
  calculateProductCartPricing,
  resolveTierPrice,
  formatINR
} from '../src/index';

describe('Phase 4: Product Catalogues & Strict Quantity Enforcement', () => {
  const sampleBasePrice = 650; // <= ₹1,000 (5% GST)
  const bulkBasePrice = 420;
  const bulkTiers = [
    { minQuantity: 500, maxQuantity: 999, unitPrice: 420 },
    { minQuantity: 1000, maxQuantity: 2499, unitPrice: 385 },
    { minQuantity: 2500, maxQuantity: 4999, unitPrice: 350 },
    { minQuantity: 5000, maxQuantity: null, unitPrice: 320 }
  ];

  describe('1. Sample Quantity Rule (Fixed 50 Pieces Exact)', () => {
    it('rejects sample orders with less than 50 pieces', () => {
      const items = [
        { size: 'M', color: 'Navy Blue', quantity: 20 },
        { size: 'L', color: 'Navy Blue', quantity: 25 }
      ]; // 45 pieces
      const result = validateSampleQuantity(items, 50);
      expect(result.isValid).toBe(false);
      expect(result.total).toBe(45);
      expect(result.difference).toBe(-5);
      expect(result.message).toContain('require exactly 50 pieces');
      expect(result.message).toContain('add 5 more piece(s)');
    });

    it('rejects sample orders with more than 50 pieces', () => {
      const items = [
        { size: 'S', color: 'Black', quantity: 20 },
        { size: 'M', color: 'Black', quantity: 20 },
        { size: 'L', color: 'Black', quantity: 15 }
      ]; // 55 pieces
      const result = validateSampleQuantity(items, 50);
      expect(result.isValid).toBe(false);
      expect(result.total).toBe(55);
      expect(result.difference).toBe(5);
      expect(result.message).toContain('require exactly 50 pieces');
      expect(result.message).toContain('remove 5 piece(s)');
    });

    it('approves sample orders with exactly 50 pieces across multiple sizes/colors', () => {
      const items = [
        { size: 'S', color: 'Navy Blue', quantity: 10 },
        { size: 'M', color: 'Navy Blue', quantity: 15 },
        { size: 'L', color: 'Classic Black', quantity: 15 },
        { size: 'XL', color: 'Classic Black', quantity: 10 }
      ]; // 50 pieces
      const result = validateSampleQuantity(items, 50);
      expect(result.isValid).toBe(true);
      expect(result.total).toBe(50);
      expect(result.difference).toBe(0);
      expect(result.message).toBeUndefined();
    });
  });

  describe('2. Bulk Quantity Rule (Minimum 500 Pieces MOQ)', () => {
    it('rejects bulk orders below 500 MOQ', () => {
      const items = [
        { size: 'S', color: 'Navy', quantity: 100 },
        { size: 'M', color: 'Navy', quantity: 200 },
        { size: 'L', color: 'Navy', quantity: 150 }
      ]; // 450 pieces
      const result = validateBulkQuantity(items, 500);
      expect(result.isValid).toBe(false);
      expect(result.total).toBe(450);
      expect(result.shortfall).toBe(50);
      expect(result.message).toContain('minimum of 500 pieces');
      expect(result.message).toContain('need 50 more piece(s)');
    });

    it('accepts bulk orders meeting or exceeding 500 MOQ', () => {
      const exactMoqItems = [
        { size: 'S', quantity: 100 },
        { size: 'M', quantity: 200 },
        { size: 'L', quantity: 200 }
      ]; // 500 pieces
      const exactResult = validateBulkQuantity(exactMoqItems, 500);
      expect(exactResult.isValid).toBe(true);
      expect(exactResult.total).toBe(500);
      expect(exactResult.shortfall).toBe(0);

      const highVolumeItems = [{ quantity: 2500 }];
      const highVolumeResult = validateBulkQuantity(highVolumeItems, 500);
      expect(highVolumeResult.isValid).toBe(true);
      expect(highVolumeResult.total).toBe(2500);
    });
  });

  describe('3. Volume Tier Price Resolution & GST Calculations', () => {
    it('resolves correct volume pricing tier based on quantity', () => {
      // 500-999 tier
      const t1 = resolveTierPrice(bulkTiers, 750, bulkBasePrice);
      expect(t1.unitPrice.toNumber()).toBe(420);
      expect(t1.appliedTier?.minQuantity).toBe(500);

      // 1000-2499 tier
      const t2 = resolveTierPrice(bulkTiers, 1500, bulkBasePrice);
      expect(t2.unitPrice.toNumber()).toBe(385);
      expect(t2.appliedTier?.minQuantity).toBe(1000);

      // 2500-4999 tier
      const t3 = resolveTierPrice(bulkTiers, 3000, bulkBasePrice);
      expect(t3.unitPrice.toNumber()).toBe(350);
      expect(t3.appliedTier?.minQuantity).toBe(2500);

      // 5000+ tier
      const t4 = resolveTierPrice(bulkTiers, 8000, bulkBasePrice);
      expect(t4.unitPrice.toNumber()).toBe(320);
      expect(t4.appliedTier?.minQuantity).toBe(5000);
    });

    it('calculates 5% GST for apparel <= ₹1,000 and 50/50 payment milestones', () => {
      // 50 pieces @ ₹650 = ₹32,500 subtotal
      // 5% GST = ₹1,625
      // Total = ₹34,125
      // 50% Advance = ₹17,062.50, 50% Balance = ₹17,062.50
      const items = [{ quantity: 50 }];
      const pricing = calculateProductCartPricing('SAMPLE', sampleBasePrice, [], items);

      expect(pricing.isValid).toBe(true);
      expect(pricing.totalQuantity).toBe(50);
      expect(pricing.effectiveUnitPrice).toBe(650);
      expect(pricing.subtotal).toBe(32500);
      expect(pricing.gstRatePercent).toBe(5);
      expect(pricing.gstAmount).toBe(1625);
      expect(pricing.grandTotal).toBe(34125);
      expect(pricing.advanceAmount).toBe(17062.5);
      expect(pricing.balanceAmount).toBe(17062.5);
      expect(pricing.advanceAmount + pricing.balanceAmount).toBe(pricing.grandTotal);
    });

    it('calculates 12% GST for luxury apparel > ₹1,000', () => {
      const luxuryBasePrice = 1450;
      const items = [{ quantity: 50 }];
      const pricing = calculateProductCartPricing('SAMPLE', luxuryBasePrice, [], items);

      expect(pricing.isValid).toBe(true);
      expect(pricing.gstRatePercent).toBe(12);
      expect(pricing.subtotal).toBe(72500);
      expect(pricing.gstAmount).toBe(8700); // 12% of 72,500
      expect(pricing.grandTotal).toBe(81200);
    });
  });

  describe('4. Live Cart Validation & Catalogue API Integration', () => {
    let sampleProductId = '';
    let sampleVariantId = '';
    let bulkProductId = '';
    let bulkVariantId = '';
    let adminAuthCookie = '';

    it('authenticates Super Admin for admin catalogue testing', async () => {
      const res = await fetch('http://localhost:3001/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@infiknitapparel.in',
          password: 'ChangeThisSecurePassword2026!'
        })
      });

      expect(res.status).toBe(200);
      const setCookies = res.headers.get('set-cookie');
      adminAuthCookie = setCookies!
        .split(',')
        .map((c) => c.split(';')[0].trim())
        .join('; ');
    });

    it('fetches published catalogue products and segregates SAMPLE vs BULK', async () => {
      const sampleRes = await fetch('http://localhost:3001/api/v1/catalogue?type=SAMPLE');
      const sampleData = await sampleRes.json();
      expect(sampleRes.status).toBe(200);
      expect(sampleData.data.length).toBeGreaterThan(0);
      expect(sampleData.data.every((p: any) => p.catalogueType === 'SAMPLE')).toBe(true);

      const bulkRes = await fetch('http://localhost:3001/api/v1/catalogue?type=BULK');
      const bulkData = await bulkRes.json();
      expect(bulkRes.status).toBe(200);
      expect(bulkData.data.length).toBeGreaterThan(0);
      expect(bulkData.data.every((p: any) => p.catalogueType === 'BULK')).toBe(true);

      sampleProductId = sampleData.data[0].id;
      sampleVariantId = sampleData.data[0].variants[0]?.id;
      bulkProductId = bulkData.data[0].id;
      bulkVariantId = bulkData.data[0].variants[0]?.id;
    });

    it('rejects /api/v1/catalogue/validate-cart when sample quantity != 50', async () => {
      const res = await fetch('http://localhost:3001/api/v1/catalogue/validate-cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: sampleProductId,
          items: [{ variantId: sampleVariantId, quantity: 35 }] // 35 instead of 50
        })
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain('require exactly 50 pieces');
    });

    it('approves /api/v1/catalogue/validate-cart when sample quantity == 50', async () => {
      const res = await fetch('http://localhost:3001/api/v1/catalogue/validate-cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: sampleProductId,
          items: [{ variantId: sampleVariantId, quantity: 50 }]
        })
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.totalQuantity).toBe(50);
      expect(json.data.grandTotal).toBeGreaterThan(0);
      expect(json.data.advanceAmount).toBe(json.data.grandTotal / 2);
    });

    it('rejects /api/v1/catalogue/validate-cart when bulk quantity < 500', async () => {
      const res = await fetch('http://localhost:3001/api/v1/catalogue/validate-cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: bulkProductId,
          items: [{ variantId: bulkVariantId, quantity: 400 }]
        })
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain('minimum of 500 pieces (MOQ)');
    });

    it('approves /api/v1/catalogue/validate-cart when bulk quantity >= 500 and applies tier pricing', async () => {
      const res = await fetch('http://localhost:3001/api/v1/catalogue/validate-cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: bulkProductId,
          items: [{ variantId: bulkVariantId, quantity: 1200 }]
        })
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.totalQuantity).toBe(1200);
      expect(json.data.subtotal).toBeGreaterThan(0);
    });

    it('creates a new product in admin catalogue and enforces slug uniqueness', async () => {
      const uniqueSlug = `test-hoodie-${Date.now()}`;
      const payload = {
        catalogueType: 'SAMPLE',
        title: 'Test Heavyweight Sample Hoodie',
        slug: uniqueSlug,
        description: 'Test hoodie description for automated validation suite.',
        fabricComposition: '100% Cotton',
        gsm: 320,
        basePrice: 750,
        isPublished: true,
        variants: [
          {
            sku: `${uniqueSlug.toUpperCase()}-NAVY-M`,
            size: 'M',
            colorName: 'Navy Blue',
            colorHex: '#191A1C',
            priceAdjustment: 0,
            isActive: true
          }
        ],
        tiers: []
      };

      const res = await fetch('http://localhost:3001/api/v1/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminAuthCookie
        },
        body: JSON.stringify(payload)
      });

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.slug).toBe(uniqueSlug);

      // Attempt creating same slug again -> MUST RETURN 409 CONFLICT
      const duplicateRes = await fetch('http://localhost:3001/api/v1/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminAuthCookie
        },
        body: JSON.stringify(payload)
      });

      expect(duplicateRes.status).toBe(409);
      const duplicateJson = await duplicateRes.json();
      expect(duplicateJson.success).toBe(false);
      expect(duplicateJson.error).toContain('already exists');

      const productId = json.data.id;

      // 1. PATCH with size-specific and SAMPLE/BULK tiers
      const patchTiersRes = await fetch(`http://localhost:3001/api/v1/admin/products/${productId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminAuthCookie
        },
        body: JSON.stringify({
          tiers: [
            { orderType: 'SAMPLE', size: 'S-XL', minQuantity: 50, maxQuantity: 50, unitPrice: 175 },
            { orderType: 'BULK', size: 'XXL', minQuantity: 500, maxQuantity: 999, unitPrice: 175 },
            { orderType: 'BULK', size: '3XL', minQuantity: 500, maxQuantity: 999, unitPrice: 190 }
          ]
        })
      });
      expect(patchTiersRes.status).toBe(200);
      const patchTiersJson = await patchTiersRes.json();
      expect(patchTiersJson.data.priceTiers).toHaveLength(3);
      expect(patchTiersJson.data.priceTiers.some((t: any) => t.size === 'XXL' && t.orderType === 'BULK')).toBe(true);
      expect(patchTiersJson.data.priceTiers.some((t: any) => t.size === 'S-XL' && t.orderType === 'SAMPLE')).toBe(true);

      // 2. PATCH omitting tiers preserves existing tiers
      const patchOmitRes = await fetch(`http://localhost:3001/api/v1/admin/products/${productId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminAuthCookie
        },
        body: JSON.stringify({
          title: 'Updated Title Preserving Tiers'
        })
      });
      expect(patchOmitRes.status).toBe(200);
      const patchOmitJson = await patchOmitRes.json();
      expect(patchOmitJson.data.priceTiers).toHaveLength(3);

      // 3. PATCH with invalid SAMPLE quantity (49, 51, or null maxQuantity) or BULK (499) is rejected and rolls back
      for (const badSample of [
        { orderType: 'SAMPLE', size: 'S-XL', minQuantity: 49, maxQuantity: 49, unitPrice: 175 },
        { orderType: 'SAMPLE', size: 'S-XL', minQuantity: 51, maxQuantity: 51, unitPrice: 175 },
        { orderType: 'SAMPLE', size: 'S-XL', minQuantity: 50, maxQuantity: null, unitPrice: 175 }
      ]) {
        const resBadSample = await fetch(`http://localhost:3001/api/v1/admin/products/${productId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Cookie: adminAuthCookie
          },
          body: JSON.stringify({ tiers: [badSample] })
        });
        expect(resBadSample.status).toBe(400);
      }

      const patchInvalidBulk = await fetch(`http://localhost:3001/api/v1/admin/products/${productId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminAuthCookie
        },
        body: JSON.stringify({
          tiers: [{ orderType: 'BULK', size: 'S-XL', minQuantity: 499, maxQuantity: 999, unitPrice: 160 }]
        })
      });
      expect(patchInvalidBulk.status).toBe(400);

      // Verify rollback: existing 3 tiers are still intact
      const getAfterInvalid = await fetch(`http://localhost:3001/api/v1/admin/products/${productId}`, {
        headers: { Cookie: adminAuthCookie }
      });
      expect(getAfterInvalid.status).toBe(200);
      const getAfterInvalidJson = await getAfterInvalid.json();
      expect(getAfterInvalidJson.data.priceTiers).toHaveLength(3);

      // 4. PATCH with explicit empty tiers: [] clears only this product's tiers
      const patchClearRes = await fetch(`http://localhost:3001/api/v1/admin/products/${productId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminAuthCookie
        },
        body: JSON.stringify({
          tiers: []
        })
      });
      expect(patchClearRes.status).toBe(200);
      const patchClearJson = await patchClearRes.json();
      expect(patchClearJson.data.priceTiers).toHaveLength(0);
    });
  });
});
