import { describe, it, expect } from 'vitest';
import Decimal from 'decimal.js';
import {
  sampleOrderSchema,
  bulkOrderSchema,
  validateOrderQuantity,
  ORDER_STATUSES,
  isValidTransition
} from '../src/index';

describe('Phase 6: Order Placement, State Machine & Anti-IDOR Security', () => {
  describe('1. Order Quantity Schemas & Validation Logic', () => {
    const validShipping = {
      shippingAddressLine1: '100 Industrial Corridor',
      shippingCity: 'Tiruppur',
      shippingState: 'Tamil Nadu',
      shippingPostalCode: '641602'
    };

    it('rejects sample order when total pieces is 49 (less than 50)', () => {
      const parsed = sampleOrderSchema.safeParse({
        ...validShipping,
        productId: 'a0000000-0000-0000-0000-000000000001',
        items: [
          { size: 'M', color: 'Navy', quantity: 25 },
          { size: 'L', color: 'Navy', quantity: 24 }
        ]
      });
      expect(parsed.success).toBe(false);
    });

    it('rejects sample order when total pieces is 51 (more than 50)', () => {
      const parsed = sampleOrderSchema.safeParse({
        ...validShipping,
        productId: 'a0000000-0000-0000-0000-000000000001',
        items: [
          { size: 'M', color: 'Navy', quantity: 25 },
          { size: 'L', color: 'Navy', quantity: 26 }
        ]
      });
      expect(parsed.success).toBe(false);
    });

    it('approves sample order when total pieces is EXACTLY 50', () => {
      const parsed = sampleOrderSchema.safeParse({
        ...validShipping,
        productId: 'a0000000-0000-0000-0000-000000000001',
        items: [
          { size: 'S', color: 'Navy', quantity: 10 },
          { size: 'M', color: 'Navy', quantity: 20 },
          { size: 'L', color: 'Navy', quantity: 20 }
        ]
      });
      expect(parsed.success).toBe(true);
    });

    it('rejects bulk order below 500 MOQ', () => {
      const parsed = bulkOrderSchema.safeParse({
        ...validShipping,
        productId: 'a0000000-0000-0000-0000-000000000002',
        items: [
          { size: 'M', color: 'Black', quantity: 200 },
          { size: 'L', color: 'Black', quantity: 299 }
        ]
      });
      expect(parsed.success).toBe(false);
    });

    it('approves bulk order with at least 500 MOQ', () => {
      const parsed = bulkOrderSchema.safeParse({
        ...validShipping,
        productId: 'a0000000-0000-0000-0000-000000000002',
        items: [
          { size: 'S', color: 'Black', quantity: 100 },
          { size: 'M', color: 'Black', quantity: 200 },
          { size: 'L', color: 'Black', quantity: 200 }
        ]
      });
      expect(parsed.success).toBe(true);
    });
  });

  describe('2. State Machine Transition Rules & Dispatch Gate', () => {
    it('permits valid linear transitions', () => {
      expect(isValidTransition('ORDER_RECEIVED', 'ADMIN_REVIEW')).toBe(true);
      expect(isValidTransition('ADMIN_REVIEW', 'QUOTATION_SENT')).toBe(true);
      expect(isValidTransition('CUSTOMER_CONFIRMED', 'ADVANCE_PAYMENT_PENDING')).toBe(true);
      expect(isValidTransition('ADVANCE_PAYMENT_PENDING', 'PRODUCTION_PROCESSING')).toBe(true);
      expect(isValidTransition('PRODUCTION_PROCESSING', 'PROCESSING_COMPLETED')).toBe(true);
      expect(isValidTransition('PROCESSING_COMPLETED', 'BALANCE_PAYMENT_PENDING')).toBe(true);
      expect(isValidTransition('BALANCE_PAYMENT_PENDING', 'FULLY_PAID')).toBe(true);
      expect(isValidTransition('FULLY_PAID', 'DISPATCHED')).toBe(true);
      expect(isValidTransition('DISPATCHED', 'DELIVERED')).toBe(true);
    });

    it('blocks illegal skip transitions', () => {
      expect(isValidTransition('ORDER_RECEIVED', 'DELIVERED')).toBe(false);
      expect(isValidTransition('ORDER_RECEIVED', 'PROCESSING_COMPLETED')).toBe(false);
      expect(isValidTransition('ADVANCE_PAYMENT_PENDING', 'DISPATCHED')).toBe(false);
      expect(isValidTransition('DELIVERED', 'ORDER_RECEIVED')).toBe(false);
    });
  });

  describe('3. Live HTTP Endpoints, Commercial Snapshots & Anti-IDOR Enforcement', () => {
    let adminCookie = '';
    let customerCookie = '';
    let otherCustomerCookie = '';
    let sampleProductId = '';
    let bulkProductId = '';
    let placedOrderId = '';
    let placedOrderNumber = '';

    it('authenticates Super Admin and fetches catalogue products', async () => {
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
      adminCookie = setCookies!
        .split(',')
        .map((c) => c.split(';')[0].trim())
        .join('; ');

      // Fetch products to get live IDs
      const catRes = await fetch('http://localhost:3001/api/v1/catalogue?type=SAMPLE');
      const catJson = await catRes.json();
      expect(catJson.success).toBe(true);
      expect(catJson.data.length).toBeGreaterThan(0);
      sampleProductId = catJson.data[0].id;

      const bulkRes = await fetch('http://localhost:3001/api/v1/catalogue?type=BULK');
      const bulkJson = await bulkRes.json();
      expect(bulkJson.success).toBe(true);
      expect(bulkJson.data.length).toBeGreaterThan(0);
      bulkProductId = bulkJson.data[0].id;
    });

    it('registers and approves Customer A', async () => {
      const testEmail = `buyer_${Date.now()}@knittech.in`;
      const regRes = await fetch('http://localhost:3001/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: 'KnitTech Global Ltd',
          gstin: '33AABCK8888Z1Z5',
          businessType: 'PRIVATE_LIMITED',
          contactPerson: 'Karan Mehra',
          email: testEmail,
          phone: '+919876543201',
          password: 'CorporateSecurePassword2026!',
          addressLine1: '45 Textile Hub',
          city: 'Tiruppur',
          state: 'Tamil Nadu',
          postalCode: '641602',
          country: 'India'
        })
      });

      expect(regRes.status).toBe(201);
      const regData = await regRes.json();
      const businessId = regData.data.businessId;

      // Admin approves Customer A
      const verifyRes = await fetch(
        `http://localhost:3001/api/v1/admin/businesses/${businessId}/verify`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
          body: JSON.stringify({ action: 'APPROVE' })
        }
      );
      expect(verifyRes.status).toBe(200);

      // Customer A logs in
      const loginRes = await fetch('http://localhost:3001/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          password: 'CorporateSecurePassword2026!'
        })
      });
      expect(loginRes.status).toBe(200);
      const custCookies = loginRes.headers.get('set-cookie');
      customerCookie = custCookies!
        .split(',')
        .map((c) => c.split(';')[0].trim())
        .join('; ');
    });

    it('registers and approves Customer B (for Anti-IDOR verification)', async () => {
      const testEmail = `other_${Date.now()}@competitorapparel.in`;
      const regRes = await fetch('http://localhost:3001/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: 'Competitor Apparel Group',
          gstin: '33AABCC7777Z1Z9',
          businessType: 'PRIVATE_LIMITED',
          contactPerson: 'Rajesh Sharma',
          email: testEmail,
          phone: '+919876543202',
          password: 'CorporateSecurePassword2026!',
          addressLine1: '88 Export Zone',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          postalCode: '641001',
          country: 'India'
        })
      });

      expect(regRes.status).toBe(201);
      const regData = await regRes.json();
      const businessId = regData.data.businessId;

      // Admin approves Customer B
      await fetch(`http://localhost:3001/api/v1/admin/businesses/${businessId}/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ action: 'APPROVE' })
      });

      // Customer B logs in
      const loginRes = await fetch('http://localhost:3001/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          password: 'CorporateSecurePassword2026!'
        })
      });
      expect(loginRes.status).toBe(200);
      const custCookies = loginRes.headers.get('set-cookie');
      otherCustomerCookie = custCookies!
        .split(',')
        .map((c) => c.split(';')[0].trim())
        .join('; ');
    });

    it('allows Customer A to place a 50-piece Sample Order with commercial snapshots', async () => {
      const sampleRes = await fetch('http://localhost:3001/api/v1/catalogue?type=SAMPLE');
      const sampleJson = await sampleRes.json();
      const sampleList = Array.isArray(sampleJson.data) ? sampleJson.data : (sampleJson.data?.products || []);
      const sampleProd = sampleList.find((p: any) => p.id === sampleProductId) || sampleList[0];
      const v1 = sampleProd.variants[0];
      const v2 = sampleProd.variants[1] || v1;

      const orderPayload = {
        catalogueType: 'SAMPLE',
        productId: sampleProductId,
        items: [
          { size: v1.size, color: v1.colorName, quantity: 25 },
          { size: v2.size, color: v2.colorName, quantity: 25 }
        ],
        shippingAddressLine1: '45 Textile Hub, Sector 3',
        shippingCity: 'Tiruppur',
        shippingState: 'Tamil Nadu',
        shippingPostalCode: '641602',
        notes: 'Pre-production test run with reinforced neck tape.'
      };

      const res = await fetch('http://localhost:3001/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
        body: JSON.stringify(orderPayload)
      });

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.success).toBe(true);

      const order = json.data;
      placedOrderId = order.id;
      placedOrderNumber = order.orderNumber;

      // Verify sequential format ORD-YYYY-XXXX
      expect(order.orderNumber).toMatch(/^ORD-[0-9]{4}-[0-9]{4}$/);
      expect(order.totalQuantity).toBe(50);
      expect(order.orderStatus).toBe('ORDER_RECEIVED');
      expect(order.paymentStatus).toBe('UNPAID');

      // Verify 50/50 payment milestone splits
      const grandTotal = new Decimal(order.grandTotal);
      const advanceAmount = new Decimal(order.advanceAmount);
      const balanceAmount = new Decimal(order.balanceAmount);
      expect(advanceAmount.plus(balanceAmount).equals(grandTotal)).toBe(true);

      // Verify item snapshots
      expect(order.items.length).toBe(2);
      expect(order.items[0].productTitleSnapshot).toBeDefined();
      expect(order.items[0].unitPriceSnapshot).toBeDefined();
    });

    it('rejects sample order when total pieces is not 50 (e.g. 45 pieces)', async () => {
      const invalidPayload = {
        catalogueType: 'SAMPLE',
        productId: sampleProductId,
        items: [
          { size: 'M', color: 'Navy', quantity: 20 },
          { size: 'L', color: 'Navy', quantity: 25 }
        ], // 45 pcs
        shippingAddressLine1: '45 Textile Hub',
        shippingCity: 'Tiruppur',
        shippingState: 'Tamil Nadu',
        shippingPostalCode: '641602'
      };

      const res = await fetch('http://localhost:3001/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
        body: JSON.stringify(invalidPayload)
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/50 pieces/i);
    });

    it('allows Customer A to place a Bulk Order (500+ MOQ)', async () => {
      const bulkRes = await fetch('http://localhost:3001/api/v1/catalogue?type=BULK');
      const bulkJson = await bulkRes.json();
      const bulkList = Array.isArray(bulkJson.data) ? bulkJson.data : (bulkJson.data?.products || []);
      const bulkProd = bulkList.find((p: any) => p.id === bulkProductId) || bulkList[0];
      const b1 = bulkProd.variants[0];
      const b2 = bulkProd.variants[1] || b1;
      const b3 = bulkProd.variants[2] || b1;

      const bulkPayload = {
        catalogueType: 'BULK',
        productId: bulkProductId,
        items: [
          { size: b1.size, color: b1.colorName, quantity: 150 },
          { size: b2.size, color: b2.colorName, quantity: 200 },
          { size: b3.size, color: b3.colorName, quantity: 150 }
        ], // 500 pcs
        shippingAddressLine1: '45 Textile Hub',
        shippingCity: 'Tiruppur',
        shippingState: 'Tamil Nadu',
        shippingPostalCode: '641602'
      };

      const res = await fetch('http://localhost:3001/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
        body: JSON.stringify(bulkPayload)
      });

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.totalQuantity).toBe(500);
      expect(json.data.catalogueType).toBe('BULK');
    });

    it('allows Customer A to retrieve their own placed order', async () => {
      const res = await fetch(`http://localhost:3001/api/v1/orders/${placedOrderId}`, {
        headers: { Cookie: customerCookie }
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.id).toBe(placedOrderId);
      expect(json.data.orderNumber).toBe(placedOrderNumber);
    });

    it('enforces Anti-IDOR: Customer B querying Customer A order returns HTTP 404', async () => {
      const res = await fetch(`http://localhost:3001/api/v1/orders/${placedOrderId}`, {
        headers: { Cookie: otherCustomerCookie }
      });

      // Strict Anti-IDOR non-negotiable: MUST return 404, never 403
      expect(res.status).toBe(404);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/not found/i);
    });

    it('allows Admin to advance order through valid state machine transition', async () => {
      const res = await fetch(`http://localhost:3001/api/v1/orders/${placedOrderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          targetStatus: 'ADMIN_REVIEW',
          reason: 'Technical fabric specs and line item counts verified.'
        })
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.orderStatus).toBe('ADMIN_REVIEW');
    });

    it('blocks illegal state transition (e.g. ADMIN_REVIEW to DELIVERED)', async () => {
      const res = await fetch(`http://localhost:3001/api/v1/orders/${placedOrderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          targetStatus: 'DELIVERED',
          reason: 'Attempting invalid jump.'
        })
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/invalid status transition/i);
    });

    it('enforces Mandatory Phase 7 & 8 Dispatch Gate: transition to DISPATCHED returns HTTP 409', async () => {
      const res = await fetch(`http://localhost:3001/api/v1/orders/${placedOrderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          targetStatus: 'DISPATCHED',
          reason: 'Attempting early dispatch before Phase 8 payment verification.'
        })
      });

      // Mandatory Phase 7 & 8 Gate: Returns HTTP 409 Conflict
      expect(res.status).toBe(409);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toBe('Dispatch requires verified full payment (not yet available)');
    });
  });
});
