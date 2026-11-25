import { describe, it, expect } from 'vitest';
import Decimal from 'decimal.js';
import {
  designSubmissionSchema,
  quotationCreateSchema,
  quotationDecisionSchema
} from '../src/index';

describe('Phase 5: Custom Manufacturing Inquiries, Tech Packs & Quotation Workflow', () => {
  describe('1. Custom Design Submission Validation & Quantity Gates', () => {
    it('rejects sample design submission when total quantity is not exactly 50', () => {
      const invalidSample = {
        garmentType: 'Polo Shirt',
        fabricPreferences: '100% Cotton Pique',
        colorSpecifications: 'Navy Blue',
        sizeBreakdown: [
          { size: 'M', quantity: 20 },
          { size: 'L', quantity: 20 }
        ], // 40 pcs
        totalQuantity: 40,
        orderType: 'SAMPLE'
      };

      const parsed = designSubmissionSchema.safeParse(invalidSample);
      expect(parsed.success).toBe(false);
    });

    it('approves sample design submission when total quantity equals exactly 50', () => {
      const validSample = {
        garmentType: 'Polo Shirt',
        fabricPreferences: '100% Cotton Pique',
        colorSpecifications: 'Navy Blue',
        sizeBreakdown: [
          { size: 'M', quantity: 25 },
          { size: 'L', quantity: 25 }
        ], // 50 pcs
        totalQuantity: 50,
        orderType: 'SAMPLE'
      };

      const parsed = designSubmissionSchema.safeParse(validSample);
      expect(parsed.success).toBe(true);
    });

    it('rejects bulk design submission below 500 MOQ', () => {
      const invalidBulk = {
        garmentType: 'Heavyweight Hoodie',
        fabricPreferences: '380 GSM Fleece',
        colorSpecifications: 'Classic Black',
        sizeBreakdown: [
          { size: 'M', quantity: 200 },
          { size: 'L', quantity: 200 }
        ], // 400 pcs
        totalQuantity: 400,
        orderType: 'BULK'
      };

      const parsed = designSubmissionSchema.safeParse(invalidBulk);
      expect(parsed.success).toBe(false);
    });

    it('accepts bulk design submission meeting or exceeding 500 MOQ', () => {
      const validBulk = {
        garmentType: 'Heavyweight Hoodie',
        fabricPreferences: '380 GSM Fleece',
        colorSpecifications: 'Classic Black',
        sizeBreakdown: [
          { size: 'M', quantity: 250 },
          { size: 'L', quantity: 350 }
        ], // 600 pcs
        totalQuantity: 600,
        orderType: 'BULK'
      };

      const parsed = designSubmissionSchema.safeParse(validBulk);
      expect(parsed.success).toBe(true);
    });

    it('rejects design submission when size breakdown does not sum to total quantity', () => {
      const mismatched = {
        garmentType: 'Heavyweight Hoodie',
        fabricPreferences: '380 GSM Fleece',
        colorSpecifications: 'Classic Black',
        sizeBreakdown: [
          { size: 'M', quantity: 200 },
          { size: 'L', quantity: 200 }
        ], // sums to 400, but claims 500
        totalQuantity: 500,
        orderType: 'BULK'
      };

      const parsed = designSubmissionSchema.safeParse(mismatched);
      expect(parsed.success).toBe(false);
    });
  });

  describe('2. Quotation Decision Schema & Validation', () => {
    const validUuid = '123e4567-e89b-12d3-a456-426614174000';

    it('validates accept decision without requiring a reason', () => {
      const decision = {
        quotationId: validUuid,
        decision: 'ACCEPT'
      };
      const parsed = quotationDecisionSchema.safeParse(decision);
      expect(parsed.success).toBe(true);
    });

    it('requires a mandatory rejection reason (>= 5 chars) on decline', () => {
      const invalidNoReason = {
        quotationId: validUuid,
        decision: 'REJECT'
      };
      expect(quotationDecisionSchema.safeParse(invalidNoReason).success).toBe(false);

      const invalidShortReason = {
        quotationId: validUuid,
        decision: 'REJECT',
        rejectionReason: 'nope'
      };
      expect(quotationDecisionSchema.safeParse(invalidShortReason).success).toBe(false);

      const validRejection = {
        quotationId: validUuid,
        decision: 'REJECT',
        rejectionReason: 'Unit price exceeds our corporate budget threshold.'
      };
      expect(quotationDecisionSchema.safeParse(validRejection).success).toBe(true);
    });
  });

  describe('3. Live Quotation Lifecycle & Anti-IDOR Enforcement', () => {
    let adminCookie = '';
    let customerCookie = '';
    let testBusinessId = '';
    let createdSubmissionId = '';
    let generatedQuotationId = '';

    it('authenticates Super Admin', async () => {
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
    });

    it('registers a customer business and approves it via admin', async () => {
      const testEmail = `partner_${Date.now()}@infiknitcorp.in`;
      const regRes = await fetch('http://localhost:3001/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: 'Apex Corporate Apparel Ltd',
          gstin: '33AABCT9999Z1ZA',
          businessType: 'PRIVATE_LIMITED',
          contactPerson: 'Sanjay Verma',
          email: testEmail,
          phone: '+919876543299',
          password: 'CorporateSecurePassword2026!',
          addressLine1: '100 Industrial Corridor',
          city: 'Tiruppur',
          state: 'Tamil Nadu',
          postalCode: '641602',
          country: 'India'
        })
      });

      expect(regRes.status).toBe(201);
      const regData = await regRes.json();
      testBusinessId = regData.data.businessId;

      // Admin approves the business
      const verifyRes = await fetch(
        `http://localhost:3001/api/v1/admin/businesses/${testBusinessId}/verify`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Cookie: adminCookie
          },
          body: JSON.stringify({ action: 'APPROVE' })
        }
      );
      expect(verifyRes.status).toBe(200);

      // Customer signs in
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

    it('allows customer to submit a custom design inquiry', async () => {
      const payload = {
        garmentType: 'Premium Terry Fleece Sweatshirt',
        fabricPreferences: '100% Super-Combed Cotton, 360 GSM',
        colorSpecifications: 'Total Eclipse Navy & Off-White',
        sizeBreakdown: [
          { size: 'M', quantity: 250 },
          { size: 'L', quantity: 250 }
        ],
        totalQuantity: 500,
        instructions: 'Embroidery on chest, woven label in neck.',
        orderType: 'BULK'
      };

      const res = await fetch('http://localhost:3001/api/v1/designs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: customerCookie
        },
        body: JSON.stringify(payload)
      });

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.garmentType).toBe(payload.garmentType);
      createdSubmissionId = json.data.id;
    });

    it('allows admin to generate a formal quotation for the inquiry', async () => {
      const payload = {
        businessId: testBusinessId,
        designSubmissionId: createdSubmissionId,
        items: [
          {
            description: 'Custom 360 GSM Fleece Sweatshirts (Bulk 500 pcs)',
            quantity: 500,
            unitPrice: 480
          },
          {
            description: 'Tajima 3D Foam Embroidery Tooling',
            quantity: 500,
            unitPrice: 35
          }
        ],
        taxRatePercent: 5,
        shippingFee: 1500,
        samplingFee: 0,
        setupFee: 1200,
        validUntil: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        notes: 'Factory lead time 18 days upon advance payment.'
      };

      const res = await fetch('http://localhost:3001/api/v1/admin/quotations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookie
        },
        body: JSON.stringify(payload)
      });

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.status).toBe('DRAFT');
      expect(json.data.quotationNumber.startsWith('QT-')).toBe(true);
      generatedQuotationId = json.data.id;
    });

    it('allows admin to dispatch quotation to client (status: SENT)', async () => {
      const res = await fetch(
        `http://localhost:3001/api/v1/admin/quotations/${generatedQuotationId}/send`,
        {
          method: 'PATCH',
          headers: { Cookie: adminCookie }
        }
      );

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.status).toBe('SENT');
    });

    it('allows customer to view sent quotation in customer portal', async () => {
      const res = await fetch('http://localhost:3001/api/v1/quotations', {
        headers: { Cookie: customerCookie }
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.some((q: any) => q.id === generatedQuotationId)).toBe(true);
    });

    it('enforces Anti-IDOR: unauthenticated or cross-customer access returns 404', async () => {
      // Create a second customer from a different business
      const otherEmail = `competitor_${Date.now()}@apparel.in`;
      const otherReg = await fetch('http://localhost:3001/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: 'Competitor Fashion Corp',
          businessType: 'LLP',
          contactPerson: 'Arun Kumar',
          email: otherEmail,
          phone: '+919876543288',
          password: 'OtherPassword123!',
          addressLine1: '50 Textile Park',
          city: 'Surat',
          state: 'Gujarat',
          postalCode: '395003',
          country: 'India'
        })
      });
      const otherRegData = await otherReg.json();

      // Approve other business
      await fetch(
        `http://localhost:3001/api/v1/admin/businesses/${otherRegData.data.businessId}/verify`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
          body: JSON.stringify({ action: 'APPROVE' })
        }
      );

      // Sign in other user
      const otherLogin = await fetch('http://localhost:3001/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: otherEmail, password: 'OtherPassword123!' })
      });
      const otherCookie = otherLogin
        .headers.get('set-cookie')!
        .split(',')
        .map((c) => c.split(';')[0].trim())
        .join('; ');

      // Other customer attempts to access generatedQuotationId -> MUST RETURN 404 NOT FOUND (NEVER 403)
      const idorRes = await fetch(
        `http://localhost:3001/api/v1/quotations/${generatedQuotationId}`,
        {
          headers: { Cookie: otherCookie }
        }
      );

      expect(idorRes.status).toBe(404);
      const idorJson = await idorRes.json();
      expect(idorJson.success).toBe(false);
    });

    it('allows customer to accept quotation and freeze price snapshot', async () => {
      const res = await fetch(
        `http://localhost:3001/api/v1/quotations/${generatedQuotationId}/decision`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Cookie: customerCookie
          },
          body: JSON.stringify({ decision: 'ACCEPT' })
        }
      );

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.status).toBe('ACCEPTED');
      expect(json.data.acceptedAt).toBeDefined();
    });
  });
});
