import { describe, it, expect } from 'vitest';

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:3001';

describe('Shop Page & Catalogue Integration Tests', () => {
  it('GET /api/v1/catalogue should return published products from both SAMPLE and BULK catalogues', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/catalogue?limit=50`);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(Array.isArray(json.data)).toBe(true);
    expect(json.data.length).toBeGreaterThan(0);

    const types = new Set(json.data.map((p: any) => p.catalogueType));
    expect(types.has('SAMPLE')).toBe(true);
    expect(types.has('BULK')).toBe(true);
  });

  it('GET /api/v1/catalogue?catalogueType=SAMPLE should return only SAMPLE products', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/catalogue?catalogueType=SAMPLE`);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.length).toBeGreaterThan(0);
    json.data.forEach((p: any) => {
      expect(p.catalogueType).toBe('SAMPLE');
    });
  });

  it('GET /api/v1/catalogue?catalogueType=BULK should return only BULK products', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/catalogue?catalogueType=BULK`);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.length).toBeGreaterThan(0);
    json.data.forEach((p: any) => {
      expect(p.catalogueType).toBe('BULK');
    });
  });

  it('GET /api/v1/catalogue?limit=2&page=1 should respect pagination parameters', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/catalogue?limit=2&page=1`);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.length).toBeLessThanOrEqual(2);
    expect(json.pagination).toBeDefined();
    expect(json.pagination.page).toBe(1);
    expect(json.pagination.limit).toBe(2);
    expect(json.pagination.total).toBeGreaterThan(0);
  });

  it('GET /api/v1/catalogue with non-matching search should return an empty array with total 0', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/catalogue?q=nonexistent_xyz_9988_search`);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.length).toBe(0);
    expect(json.pagination.total).toBe(0);
  });

  it('GET /api/v1/catalogue?catalogueType=INVALID should reject with HTTP 400', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/catalogue?catalogueType=INVALID`);
    expect(res.status).toBe(400);

    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error).toContain('Invalid catalogue type');
  });

  describe('Strict Zero Cart/Checkout/Gateway Regression Boundary', () => {
    it('confirms no B2C cart API exists', async () => {
      const res = await fetch(`${BASE_URL}/api/v1/cart`);
      expect([404, 405]).toContain(res.status);
    });

    it('confirms no checkout API exists', async () => {
      const res = await fetch(`${BASE_URL}/api/v1/checkout`);
      expect([404, 405]).toContain(res.status);
    });

    it('confirms no payment gateway webhook/redirect endpoints exist', async () => {
      const razorpayRes = await fetch(`${BASE_URL}/api/v1/payments/razorpay`);
      expect([404, 405]).toContain(razorpayRes.status);

      const stripeRes = await fetch(`${BASE_URL}/api/v1/payments/stripe`);
      expect([404, 405]).toContain(stripeRes.status);
    });
  });
});
