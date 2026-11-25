import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@infiknit/database';
import bcrypt from 'bcrypt';
import {
  paymentSettingsSchema,
  UPI_ID_REGEX
} from '../src/index';

describe('Phase 7: Admin Dashboard, Order Management & Payment Settings (Addendum A: UPI QR Only)', () => {
  let testUserId = '';
  let testBusinessId = '';
  const testCustomerEmail = 'test_phase7_customer@knittech.in';
  const testCustomerPassword = 'TestPassword123!';

  beforeAll(async () => {
    const customerRole = await prisma.role.findUnique({ where: { name: 'CUSTOMER_ADMIN' } });
    const biz = await prisma.business.create({
      data: {
        companyName: 'Phase 7 Test Business Ltd',
        businessType: 'PRIVATE_LIMITED',
        addressLine1: 'Test Address',
        city: 'Tirupur',
        state: 'Tamil Nadu',
        postalCode: '641601',
        country: 'India',
        verificationStatus: 'APPROVED',
        verifiedAt: new Date()
      }
    });
    testBusinessId = biz.id;

    const pwHash = await bcrypt.hash(testCustomerPassword, 10);
    const user = await prisma.user.create({
      data: {
        email: testCustomerEmail,
        passwordHash: pwHash,
        fullName: 'Phase 7 Customer Admin',
        phone: '+919876543292',
        businessId: biz.id,
        isActive: true,
        isEmailVerified: true
      }
    });
    testUserId = user.id;

    if (customerRole) {
      await prisma.userRole.create({
        data: { userId: user.id, roleId: customerRole.id }
      });
    }
  });

  afterAll(async () => {
    try {
      await prisma.userRole.deleteMany({ where: { userId: testUserId } });
      await prisma.user.deleteMany({ where: { id: testUserId } });
      await prisma.business.deleteMany({ where: { id: testBusinessId } });
    } catch {}
  });
  describe('1. Payment Settings Schema & Percentage Validation', () => {
    it('rejects payment settings when advance and balance percentages do not sum to 100', () => {
      const invalid = {
        payeeName: 'InfiKnit Apparel Pvt Ltd',
        upiId: 'infiknit@icici',
        paymentInstructions: 'Please make payment via UPI QR.',
        advancePercentage: 60,
        balancePercentage: 50 // Sum = 110%
      };

      const parsed = paymentSettingsSchema.safeParse(invalid);
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        expect(parsed.error.errors[0]?.message).toMatch(/EXACTLY 100%/i);
      }
    });

    it('rejects invalid UPI ID formats', () => {
      expect(UPI_ID_REGEX.test('invalid-upi-id')).toBe(false);
      expect(UPI_ID_REGEX.test('no_at_symbol.com')).toBe(false);
      expect(UPI_ID_REGEX.test('@icici')).toBe(false);
      expect(UPI_ID_REGEX.test('infiknit@')).toBe(false);
    });

    it('approves valid UPI ID formats', () => {
      expect(UPI_ID_REGEX.test('infiknit@icici')).toBe(true);
      expect(UPI_ID_REGEX.test('infiknitapparel@okaxis')).toBe(true);
      expect(UPI_ID_REGEX.test('9876543210@upi')).toBe(true);
      expect(UPI_ID_REGEX.test('msrsolutions@hdfcbank')).toBe(true);
    });

    it('approves valid 50/50 payment milestone settings', () => {
      const valid = {
        payeeName: 'InfiKnit Apparel Private Limited',
        upiId: 'infiknit@icici',
        paymentInstructions:
          'Scan the verified UPI QR on your invoice. Enter UTR in dashboard.',
        advancePercentage: 50,
        balancePercentage: 50
      };

      const parsed = paymentSettingsSchema.safeParse(valid);
      expect(parsed.success).toBe(true);
    });
  });

  describe('2. Live Admin Endpoints, UPI QR Management & RBAC Protection', () => {
    let adminCookie = '';
    let customerCookie = '';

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

    it('authenticates Customer and verifies RBAC rejection on admin payment settings', async () => {
      const res = await fetch('http://localhost:3001/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testCustomerEmail,
          password: testCustomerPassword
        })
      });

      expect(res.status).toBe(200);
      const setCookies = res.headers.get('set-cookie');
      customerCookie = setCookies!
        .split(',')
        .map((c) => c.split(';')[0].trim())
        .join('; ');

      // Customer tries to access admin payment settings -> Must be 403 Forbidden
      const settingsRes = await fetch('http://localhost:3001/api/v1/admin/payment-settings', {
        headers: { Cookie: customerCookie }
      });
      expect(settingsRes.status).toBe(403);
    });

    it('retrieves operations overview with real database queries', async () => {
      // Ensure an active order exists for overview testing
      const count = await prisma.order.count();
      if (count === 0) {
        let testBiz = await prisma.business.findFirst();
        if (!testBiz) {
          testBiz = await prisma.business.create({
            data: {
              companyName: 'Test Operations Business',
              businessType: 'PRIVATE_LIMITED',
              addressLine1: 'Test Address',
              city: 'Tirupur',
              state: 'Tamil Nadu',
              postalCode: '641601',
              country: 'India',
              verificationStatus: 'APPROVED'
            }
          });
        }

        await prisma.order.create({
          data: {
            orderNumber: 'ORD-2026-TEST01',
            businessId: testBiz.id,
            catalogueType: 'SAMPLE',
            orderStatus: 'ORDER_RECEIVED',
            paymentStatus: 'UNPAID',
            totalQuantity: 50,
            subtotal: 22500,
            taxTotal: 1125,
            grandTotal: 23625,
            advanceAmount: 11812.5,
            balanceAmount: 11812.5,
            shippingAddressLine1: '12 Tirupur Garment Park',
            shippingCity: 'Tirupur',
            shippingState: 'Tamil Nadu',
            shippingPostalCode: '641601'
          }
        });
      }

      const res = await fetch('http://localhost:3001/api/v1/admin/overview', {
        headers: { Cookie: adminCookie }
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.stats).toBeDefined();

      // In Phase 7, pending payments is a REAL DB query that returns 0 (until Phase 8)
      expect(json.data.stats.pendingPayments).toBe(0);
      expect(json.data.stats.activeOrders).toBeGreaterThanOrEqual(1);
      expect(json.data.recentOrders.length).toBeGreaterThan(0);
    });

    it('updates payment settings (Payee Name, UPI ID, 50/50 splits)', async () => {
      const updatePayload = {
        payeeName: 'InfiKnit Apparel Private Limited',
        upiId: 'infiknit@icici',
        paymentInstructions:
          'Scan the official UPI QR code on your invoice. Production starts after advance verification.',
        advancePercentage: 50,
        balancePercentage: 50
      };

      const putRes = await fetch('http://localhost:3001/api/v1/admin/payment-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookie
        },
        body: JSON.stringify(updatePayload)
      });

      expect(putRes.status).toBe(200);
      const putJson = await putRes.json();
      expect(putJson.success).toBe(true);

      // Verify persistence via GET
      const getRes = await fetch('http://localhost:3001/api/v1/admin/payment-settings', {
        headers: { Cookie: adminCookie }
      });
      expect(getRes.status).toBe(200);
      const getJson = await getRes.json();
      expect(getJson.data.payeeName).toBe(updatePayload.payeeName);
      expect(getJson.data.upiId).toBe(updatePayload.upiId);
      expect(getJson.data.advancePercentage).toBe(50);
      expect(getJson.data.balancePercentage).toBe(50);
    });

    it('uploads a valid square PNG UPI QR code and creates active version', async () => {
      // Create a valid 400x400 square PNG buffer in memory
      // PNG Signature (8 bytes) + IHDR Chunk (25 bytes)
      const pngHeader = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, // PNG Signature
        0x00, 0x00, 0x00, 0x0d, // IHDR length = 13
        0x49, 0x48, 0x44, 0x52, // "IHDR"
        0x00, 0x00, 0x01, 0x90, // width = 400
        0x00, 0x00, 0x01, 0x90, // height = 400
        0x08, 0x02, 0x00, 0x00, 0x00, // bit depth 8, truecolor, no compression
        0x5c, 0x73, 0xa1, 0xa0 // CRC
      ]);

      const blob = new Blob([pngHeader], { type: 'image/png' });
      const formData = new FormData();
      formData.append('file', blob, 'infiknit-upi-qr.png');

      const res = await fetch('http://localhost:3001/api/v1/admin/payment-settings/qr', {
        method: 'POST',
        headers: { Cookie: adminCookie },
        body: formData
      });

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.version).toBeGreaterThanOrEqual(1);
      expect(json.data.width).toBe(400);
      expect(json.data.height).toBe(400);
    });

    it('serves active QR preview image binary with proper content type', async () => {
      const res = await fetch('http://localhost:3001/api/v1/admin/payment-settings/qr/preview', {
        headers: { Cookie: adminCookie }
      });

      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toContain('image/png');
      const bytes = await res.arrayBuffer();
      expect(bytes.byteLength).toBeGreaterThan(0);
    });

    it('retrieves QR version history list', async () => {
      const res = await fetch('http://localhost:3001/api/v1/admin/payment-settings/qr/versions', {
        headers: { Cookie: adminCookie }
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.length).toBeGreaterThanOrEqual(1);
      expect(json.data[0].isActive).toBe(true);
    });

    it('allows Admin to query order management table and audit logs', async () => {
      const ordersRes = await fetch('http://localhost:3001/api/v1/admin/orders', {
        headers: { Cookie: adminCookie }
      });

      expect(ordersRes.status).toBe(200);
      const ordersJson = await ordersRes.json();
      expect(ordersJson.success).toBe(true);
      expect(ordersJson.data.length).toBeGreaterThan(0);

      const auditRes = await fetch('http://localhost:3001/api/v1/admin/audit-logs', {
        headers: { Cookie: adminCookie }
      });

      expect(auditRes.status).toBe(200);
      const auditJson = await auditRes.json();
      expect(auditJson.success).toBe(true);
      expect(auditJson.data.length).toBeGreaterThan(0);
    });
  });
});
