import { describe, it, expect } from 'vitest';
import {
  parseShopFilters,
  buildShopUrl,
  getCatalogueBadgeInfo,
  formatProductPrice
} from '../src/utils/shop';

describe('Shop Page Utilities & Unit Tests', () => {
  describe('parseShopFilters', () => {
    it('should parse defaults when query params are empty', () => {
      const filters = parseShopFilters({});
      expect(filters.catalogueType).toBe('ALL');
      expect(filters.page).toBe(1);
      expect(filters.limit).toBe(12);
      expect(filters.sort).toBe('newest');
      expect(filters.category).toBeUndefined();
      expect(filters.material).toBeUndefined();
      expect(filters.size).toBeUndefined();
      expect(filters.color).toBeUndefined();
      expect(filters.q).toBeUndefined();
    });

    it('should correctly parse SAMPLE and BULK catalogue types', () => {
      expect(parseShopFilters({ catalogueType: 'SAMPLE' }).catalogueType).toBe('SAMPLE');
      expect(parseShopFilters({ type: 'sample' }).catalogueType).toBe('SAMPLE');
      expect(parseShopFilters({ catalogueType: 'BULK' }).catalogueType).toBe('BULK');
      expect(parseShopFilters({ type: 'bulk' }).catalogueType).toBe('BULK');
      expect(parseShopFilters({ catalogueType: 'INVALID' }).catalogueType).toBe('ALL');
    });

    it('should correctly parse and sanitize text, category, and material filters', () => {
      const filters = parseShopFilters({
        q: '  hoodie  ',
        category: 'knitwear',
        material: '100% Cotton',
        size: 'xl',
        color: 'Navy'
      });
      expect(filters.q).toBe('hoodie');
      expect(filters.category).toBe('knitwear');
      expect(filters.material).toBe('100% Cotton');
      expect(filters.size).toBe('XL');
      expect(filters.color).toBe('Navy');
    });

    it('should correctly parse and validate sort options', () => {
      expect(parseShopFilters({ sort: 'price_asc' }).sort).toBe('price_asc');
      expect(parseShopFilters({ sort: 'price_desc' }).sort).toBe('price_desc');
      expect(parseShopFilters({ sort: 'title_asc' }).sort).toBe('title_asc');
      expect(parseShopFilters({ sort: 'unsupported' }).sort).toBe('newest');
    });

    it('should clamp and validate pagination parameters', () => {
      expect(parseShopFilters({ page: '-5', limit: '0' })).toMatchObject({
        page: 1,
        limit: 12
      });
      expect(parseShopFilters({ page: '3', limit: '24' })).toMatchObject({
        page: 3,
        limit: 24
      });
      expect(parseShopFilters({ page: '1', limit: '500' }).limit).toBe(12); // capped at 50
    });
  });

  describe('buildShopUrl', () => {
    it('should return clean /shop when filters are empty or defaults', () => {
      expect(buildShopUrl({})).toBe('/shop');
      expect(buildShopUrl({ catalogueType: 'ALL', sort: 'newest', page: 1 })).toBe('/shop');
    });

    it('should construct query params accurately', () => {
      const url = buildShopUrl({
        catalogueType: 'SAMPLE',
        material: 'Cotton',
        q: 'T-Shirt',
        sort: 'price_asc',
        page: 2
      });
      expect(url).toContain('catalogueType=SAMPLE');
      expect(url).toContain('material=Cotton');
      expect(url).toContain('q=T-Shirt');
      expect(url).toContain('sort=price_asc');
      expect(url).toContain('page=2');
    });
  });

  describe('getCatalogueBadgeInfo', () => {
    it('should return Sample badge info with 50 pcs exact rule', () => {
      const badge = getCatalogueBadgeInfo('SAMPLE');
      expect(badge.label).toBe('Sample (50 pcs)');
      expect(badge.shortLabel).toBe('50 PCS');
      expect(badge.badgeClass).toContain('text-[#8C6B28]');
      expect(badge.ruleText).toBe('Strict Rule: Exactly 50 pieces');
    });

    it('should return Bulk badge info with 500+ pcs MOQ rule', () => {
      const badge = getCatalogueBadgeInfo('BULK');
      expect(badge.label).toBe('Bulk (MOQ 500 pcs)');
      expect(badge.shortLabel).toBe('500+ MOQ');
      expect(badge.ruleText).toBe('Volume Rule: Minimum 500 pieces');
    });
  });

  describe('formatProductPrice', () => {
    it('should return "Price on enquiry" when public prices are disabled', () => {
      const result = formatProductPrice(
        {
          basePrice: 450,
          catalogueType: 'SAMPLE'
        },
        false
      );
      expect(result.text).toBe('Price on enquiry');
      expect(result.isEnquiry).toBe(true);
    });

    it('should format Sample product price when public prices are enabled', () => {
      const result = formatProductPrice(
        {
          basePrice: 450,
          catalogueType: 'SAMPLE'
        },
        true
      );
      expect(result.text).toBe('₹450 / pc');
      expect(result.isEnquiry).toBe(false);
    });

    it('should format Bulk product price with minimum volume tier price when tiers exist', () => {
      const result = formatProductPrice(
        {
          basePrice: 500,
          catalogueType: 'BULK',
          priceTiers: [
            { unitPrice: 480 },
            { unitPrice: 420 },
            { unitPrice: 380 }
          ]
        },
        true
      );
      expect(result.text).toBe('From ₹380 / pc');
      expect(result.isEnquiry).toBe(false);
    });

    it('should format Bulk product price with basePrice when no tiers exist', () => {
      const result = formatProductPrice(
        {
          basePrice: 350,
          catalogueType: 'BULK',
          priceTiers: []
        },
        true
      );
      expect(result.text).toBe('From ₹350 / pc');
      expect(result.isEnquiry).toBe(false);
    });
  });
});
