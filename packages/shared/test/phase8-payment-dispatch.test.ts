import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@infiknit/database';
import bcrypt from 'bcrypt';

describe('Phase 8: Invoicing, UPI Payment Verification and Dispatch Management (Addendum A)', () => {
  let adminCookie = '';
  let customerCookie = '';
  let otherCustomerCookie = '';
  let customerBusinessId = '';
  let otherBusinessId = '';
  let testUserId = '';
  let otherUserId = '';
  let orderId = '';
  let orderNumber = '';
  let invoiceId = '';
  let invoiceNumber = '';
  let advanceAmount = 0;
  let balanceAmount = 0;
  let grandTotal = 0;
  let advancePaymentId = '';
  let balancePaymentId = '';

  const testCustomerEmail = 'test_phase8_customer@knittech.in';
  const otherCustomerEmail = 'test_phase8_other@knittech.in';
  const testPassword = 'TestPassword123!';

  beforeAll(async () => {
    // 1. Create primary test business and customer user
    const customerRole = await prisma.role.findUnique({ where: { name: 'CUSTOMER_ADMIN' } });

    const biz1 = await prisma.business.create({
      data: {
        companyName: 'Phase 8 Test Garments Ltd',
        businessType: 'PRIVATE_LIMITED',
        addressLine1: '12 Tirupur Garment Park',
        city: 'Tirupur',
        state: 'Tamil Nadu',
        postalCode: '641601',
        country: 'India',
        verificationStatus: 'APPROVED',
        verifiedAt: new Date()
      }
    });
    customerBusinessId = biz1.id;

    const pwHash = await bcrypt.hash(testPassword, 10);
    const user1 = await prisma.user.create({
      data: {
        email: testCustomerEmail,
        passwordHash: pwHash,
        fullName: 'Phase 8 Customer Admin',
        phone: '+919876543290',
        businessId: biz1.id,
        isActive: true,
        isEmailVerified: true
      }
    });
    testUserId = user1.id;

    if (customerRole) {
      await prisma.userRole.create({
        data: { userId: user1.id, roleId: customerRole.id }
      });
    }

    // 2. Create second test customer for Anti-IDOR checks
    const biz2 = await prisma.business.create({
      data: {
        companyName: 'Phase 8 Competitor Ltd',
        businessType: 'PRIVATE_LIMITED',
        addressLine1: '88 Textile Road',
        city: 'Coimbatore',
        state: 'Tamil Nadu',
        postalCode: '641001',
        country: 'India',
        verificationStatus: 'APPROVED',
        verifiedAt: new Date()
      }
    });
    otherBusinessId = biz2.id;

    const user2 = await prisma.user.create({
      data: {
        email: otherCustomerEmail,
        passwordHash: pwHash,
        fullName: 'Phase 8 Competitor Admin',
        phone: '+919876543291',
        businessId: biz2.id,
        isActive: true,
        isEmailVerified: true
      }
    });
    otherUserId = user2.id;

    if (customerRole) {
      await prisma.userRole.create({
        data: { userId: user2.id, roleId: customerRole.id }
      });
    }

    // 3. Ensure Payment Settings has payee name and UPI ID configured
    await prisma.websiteSetting.upsert({
      where: { key: 'PAYEE_NAME' },
      update: { value: 'InfiKnit Apparel Private Limited' },
      create: { key: 'PAYEE_NAME', value: 'InfiKnit Apparel Private Limited' }
    });
    await prisma.websiteSetting.upsert({
      where: { key: 'UPI_ID' },
      update: { value: 'infiknit@upi' },
      create: { key: 'UPI_ID', value: 'infiknit@upi' }
    });
  });

  afterAll(async () => {
    // Clean up test data created during this suite
    try {
      await prisma.payment.deleteMany({ where: { businessId: { in: [customerBusinessId, otherBusinessId] } } });
      await prisma.invoice.deleteMany({ where: { businessId: { in: [customerBusinessId, otherBusinessId] } } });
      await prisma.orderStatusHistory.deleteMany({ where: { order: { businessId: { in: [customerBusinessId, otherBusinessId] } } } });
      await prisma.orderItem.deleteMany({ where: { order: { businessId: { in: [customerBusinessId, otherBusinessId] } } } });
      await prisma.order.deleteMany({ where: { businessId: { in: [customerBusinessId, otherBusinessId] } } });
      await prisma.userRole.deleteMany({ where: { userId: { in: [testUserId, otherUserId] } } });
      await prisma.user.deleteMany({ where: { id: { in: [testUserId, otherUserId] } } });
      await prisma.business.deleteMany({ where: { id: { in: [customerBusinessId, otherBusinessId] } } });
      await prisma.websiteSetting.updateMany({
        where: { key: { in: ['PAYEE_NAME', 'UPI_ID'] } },
        data: { value: '' }
      });
    } catch {}
  });

  // Valid 400x400 PNG header fixture
  const pngHeader = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, // PNG Signature
    0x00, 0x00, 0x00, 0x0d, // IHDR length = 13
    0x49, 0x48, 0x44, 0x52, // "IHDR"
    0x00, 0x00, 0x01, 0x90, // width = 400
    0x00, 0x00, 0x01, 0x90, // height = 400
    0x08, 0x02, 0x00, 0x00, 0x00, // bit depth 8, truecolor
    0x5c, 0x73, 0xa1, 0xa0 // CRC
  ]);

  describe('1. Authentication and Order Placement', () => {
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
      expect(setCookies).toBeTruthy();
      adminCookie = setCookies!
        .split(',')
        .map((c) => c.split(';')[0].trim())
        .join('; ');
    });

    it('authenticates Customer', async () => {
      const res = await fetch('http://localhost:3001/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testCustomerEmail,
          password: testPassword
        })
      });

      expect(res.status).toBe(200);
      const setCookies = res.headers.get('set-cookie');
      expect(setCookies).toBeTruthy();
      customerCookie = setCookies!
        .split(',')
        .map((c) => c.split(';')[0].trim())
        .join('; ');

      const meRes = await fetch('http://localhost:3001/api/v1/auth/me', {
        headers: { Cookie: customerCookie }
      });
      const meJson = await meRes.json();
      expect(meJson.success).toBe(true);
      customerBusinessId = meJson.data.business?.id;
      expect(customerBusinessId).toBeTruthy();
    });

    it('authenticates a second Customer for Anti-IDOR testing', async () => {
      const res = await fetch('http://localhost:3001/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: otherCustomerEmail,
          password: testPassword
        })
      });

      if (res.status === 200) {
        const setCookies = res.headers.get('set-cookie');
        otherCustomerCookie = setCookies!
          .split(',')
          .map((c) => c.split(';')[0].trim())
          .join('; ');
      }
    });

    it('uploads an active UPI QR code to ensure active asset on disk', async () => {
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
      expect(json.data.isActive).toBe(true);
    });

    it('places a 50-piece Sample Order for invoicing', async () => {
      // Fetch sample products
      const catRes = await fetch('http://localhost:3001/api/v1/catalogue?type=SAMPLE', {
        headers: { Cookie: customerCookie }
      });
      const catJson = await catRes.json();
      expect(catJson.success).toBe(true);
      const product = Array.isArray(catJson.data) ? catJson.data[0] : catJson.data?.products?.[0];
      expect(product).toBeDefined();

      const v1 = product.variants[0];
      const v2 = product.variants[1] || v1;
      const orderPayload = {
        catalogueType: 'SAMPLE',
        productId: product.id,
        items: [
          { size: v1.size, color: v1.colorName, quantity: 25 },
          { size: v2.size, color: v2.colorName, quantity: 25 }
        ],
        shippingAddressLine1: '42 Commercial Ring Road',
        shippingCity: 'Bengaluru',
        shippingState: 'Karnataka',
        shippingPostalCode: '560001'
      };

      const orderRes = await fetch('http://localhost:3001/api/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: customerCookie
        },
        body: JSON.stringify(orderPayload)
      });

      expect(orderRes.status).toBe(201);
      const orderJson = await orderRes.json();
      expect(orderJson.success).toBe(true);
      orderId = orderJson.data.id;
      orderNumber = orderJson.data.orderNumber;
      grandTotal = Number(orderJson.data.grandTotal);
      advanceAmount = Number(orderJson.data.advanceAmount);
      balanceAmount = Number(orderJson.data.balanceAmount);

      expect(orderId).toBeTruthy();
      expect(orderNumber).toMatch(/^ORD-\d{4}-\d{4}$/);
      expect(grandTotal).toBeGreaterThan(0);
      expect(advanceAmount + balanceAmount).toBe(grandTotal);
    });
  });

  describe('2. Tax Invoice Generation with Frozen UPI Snapshot', () => {
    it('generates sequential INV-YYYY-XXXX invoice with immutable UPI credentials', async () => {
      const res = await fetch('http://localhost:3001/api/v1/admin/invoices/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookie
        },
        body: JSON.stringify({ orderId })
      });

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.invoiceNumber).toMatch(/^INV-\d{4}-\d{4}$/);
      expect(json.data.orderId).toBe(orderId);
      expect(json.data.status).toBe('ISSUED');

      // Verify immutable snapshot fields
      expect(json.data.snapshotPayeeName).toBeTruthy();
      expect(json.data.snapshotUpiId).toContain('@');
      expect(json.data.snapshotInstructions).toBeTruthy();
      expect(json.data.snapshotAdvancePercentage).toBe(50);
      expect(json.data.snapshotBalancePercentage).toBe(50);
      expect(Number(json.data.totalAmount)).toBe(grandTotal);

      invoiceId = json.data.id;
      invoiceNumber = json.data.invoiceNumber;
    });

    it('updates order status to ADVANCE_PAYMENT_PENDING upon invoice issue', async () => {
      const res = await fetch(`http://localhost:3001/api/v1/orders/${orderId}`, {
        headers: { Cookie: customerCookie }
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.orderStatus).toBe('ADVANCE_PAYMENT_PENDING');
      expect(json.data.invoices).toBeDefined();
      expect(json.data.invoices.length).toBeGreaterThanOrEqual(1);
    });

    it('prevents generating duplicate invoices for the same order', async () => {
      const res = await fetch('http://localhost:3001/api/v1/admin/invoices/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookie
        },
        body: JSON.stringify({ orderId })
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/invoice already exists/i);
    });
  });

  describe('3. Customer Invoices Retrieval, Snapshot QR Streaming & Anti-IDOR', () => {
    it('allows customer to list invoices for their own business', async () => {
      const res = await fetch('http://localhost:3001/api/v1/invoices', {
        headers: { Cookie: customerCookie }
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.invoices.length).toBeGreaterThanOrEqual(1);
      const matched = json.data.invoices.find((i: any) => i.id === invoiceId);
      expect(matched).toBeDefined();
      expect(matched.invoiceNumber).toBe(invoiceNumber);
    });

    it('allows customer to retrieve detailed invoice view with order line items', async () => {
      const res = await fetch(`http://localhost:3001/api/v1/invoices/${invoiceId}`, {
        headers: { Cookie: customerCookie }
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.id).toBe(invoiceId);
      expect(json.data.order.items.length).toBe(2);
      expect(json.data.snapshotPayeeName).toBeTruthy();
      expect(json.data.snapshotUpiId).toBeTruthy();
    });

    it('streams frozen snapshot UPI QR code binary to authenticated client', async () => {
      const res = await fetch(`http://localhost:3001/api/v1/invoices/${invoiceId}/qr`, {
        headers: { Cookie: customerCookie }
      });

      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toContain('image/png');
      const bytes = await res.arrayBuffer();
      expect(bytes.byteLength).toBeGreaterThan(0);
    });

    if (otherCustomerCookie) {
      it('enforces Anti-IDOR: cross-business invoice query returns HTTP 404', async () => {
        const res = await fetch(`http://localhost:3001/api/v1/invoices/${invoiceId}`, {
          headers: { Cookie: otherCustomerCookie }
        });
        expect(res.status).toBe(404);
      });

      it('enforces Anti-IDOR: cross-business invoice QR streaming returns HTTP 404', async () => {
        const res = await fetch(`http://localhost:3001/api/v1/invoices/${invoiceId}/qr`, {
          headers: { Cookie: otherCustomerCookie }
        });
        expect(res.status).toBe(404);
      });
    }
  });

  describe('4. Customer UTR Submission & Payment Audit Records', () => {
    const testUtr = `UTR${Date.now().toString().slice(-8)}`;

    it('accepts customer UTR submission with multipart screenshot receipt', async () => {
      const blob = new Blob([pngHeader], { type: 'image/png' });
      const formData = new FormData();
      formData.append('invoiceId', invoiceId);
      formData.append('orderId', orderId);
      formData.append('enteredAmount', advanceAmount.toString());
      formData.append('utrNumber', testUtr);
      formData.append('paymentDate', new Date().toISOString().split('T')[0]);
      formData.append('notes', 'Advance milestone 50% paid via corporate ICICI netbanking');
      formData.append('receipt', blob, 'advance_receipt.png');

      const res = await fetch('http://localhost:3001/api/v1/payments/utr', {
        method: 'POST',
        headers: { Cookie: customerCookie },
        body: formData
      });

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.utrNumber).toBe(testUtr);
      expect(json.data.status).toBe('PENDING_VERIFICATION');
      expect(Number(json.data.enteredAmount)).toBe(advanceAmount);

      advancePaymentId = json.data.id;
      expect(advancePaymentId).toBeTruthy();
    });

    it('rejects duplicate UTR submission for the same invoice', async () => {
      const blob = new Blob([pngHeader], { type: 'image/png' });
      const formData = new FormData();
      formData.append('invoiceId', invoiceId);
      formData.append('orderId', orderId);
      formData.append('enteredAmount', advanceAmount.toString());
      formData.append('utrNumber', testUtr); // Duplicate
      formData.append('paymentDate', new Date().toISOString().split('T')[0]);
      formData.append('receipt', blob, 'receipt.png');

      const res = await fetch('http://localhost:3001/api/v1/payments/utr', {
        method: 'POST',
        headers: { Cookie: customerCookie },
        body: formData
      });

      expect(res.status).toBe(409);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/already.*submitted/i);
    });

    it('streams uploaded payment receipt binary privately with session check', async () => {
      const res = await fetch(`http://localhost:3001/api/v1/payments/${advancePaymentId}/receipt`, {
        headers: { Cookie: customerCookie }
      });

      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toContain('image/png');
      const bytes = await res.arrayBuffer();
      expect(bytes.byteLength).toBeGreaterThan(0);
    });
  });

  describe('5. Admin Payment Verification & Milestone Auto-Transitions', () => {
    it('allows Admin to list payments filtered by PENDING_VERIFICATION', async () => {
      const res = await fetch('http://localhost:3001/api/v1/admin/payments?status=PENDING_VERIFICATION', {
        headers: { Cookie: adminCookie }
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      const found = json.data.payments.find((p: any) => p.id === advancePaymentId);
      expect(found).toBeDefined();
    });

    it('admin verifies Advance Payment and reconciles invoice & order status', async () => {
      const res = await fetch(`http://localhost:3001/api/v1/admin/payments/${advancePaymentId}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookie
        },
        body: JSON.stringify({
          action: 'VERIFY',
          verifiedAmount: advanceAmount
        })
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.payment.status).toBe('VERIFIED');
      expect(json.data.invoice.status).toBe('PARTIALLY_PAID');
      expect(Number(json.data.invoice.advancePaid)).toBe(advanceAmount);

      // Verify order auto-transitions to PRODUCTION_PROCESSING
      expect(json.data.order.orderStatus).toBe('PRODUCTION_PROCESSING');
      expect(json.data.order.paymentStatus).toBe('ADVANCE_PAID');
    });
  });

  describe('6. Dispatch Gate Enforcement (Addendum A Compliance)', () => {
    it('rejects consignment dispatch with HTTP 409 when full payment is unpaid', async () => {
      const res = await fetch(`http://localhost:3001/api/v1/admin/orders/${orderId}/dispatch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookie
        },
        body: JSON.stringify({
          trackingCourier: 'Blue Dart Express',
          trackingNumber: 'BLUEDART-123456789'
        })
      });

      expect(res.status).toBe(409);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/Dispatch requires verified full payment.*remaining unpaid/i);
    });
  });

  describe('7. Balance Settlement & Dispatch Gate Release', () => {
    it('advances order through production to BALANCE_PAYMENT_PENDING', async () => {
      // Transition from PRODUCTION_PROCESSING -> PROCESSING_COMPLETED
      const step1 = await fetch(`http://localhost:3001/api/v1/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookie
        },
        body: JSON.stringify({
          targetStatus: 'PROCESSING_COMPLETED',
          reason: 'Knitting, cutting, stitching and QC completed.'
        })
      });
      expect(step1.status).toBe(200);

      // Transition from PROCESSING_COMPLETED -> BALANCE_PAYMENT_PENDING
      const step2 = await fetch(`http://localhost:3001/api/v1/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookie
        },
        body: JSON.stringify({
          targetStatus: 'BALANCE_PAYMENT_PENDING',
          reason: 'Packaging finished. Awaiting 50% balance settlement.'
        })
      });
      expect(step2.status).toBe(200);
    });

    it('customer submits Balance Payment UTR and receipt', async () => {
      const balanceUtr = `BAL${Date.now().toString().slice(-8)}`;
      const blob = new Blob([pngHeader], { type: 'image/png' });
      const formData = new FormData();
      formData.append('invoiceId', invoiceId);
      formData.append('orderId', orderId);
      formData.append('enteredAmount', balanceAmount.toString());
      formData.append('utrNumber', balanceUtr);
      formData.append('paymentDate', new Date().toISOString().split('T')[0]);
      formData.append('notes', 'Balance milestone 50% paid');
      formData.append('receipt', blob, 'balance_receipt.png');

      const res = await fetch('http://localhost:3001/api/v1/payments/utr', {
        method: 'POST',
        headers: { Cookie: customerCookie },
        body: formData
      });

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.success).toBe(true);
      balancePaymentId = json.data.id;
      expect(balancePaymentId).toBeTruthy();
    });

    it('admin verifies Balance Payment and order becomes FULLY_PAID', async () => {
      const res = await fetch(`http://localhost:3001/api/v1/admin/payments/${balancePaymentId}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookie
        },
        body: JSON.stringify({
          action: 'VERIFY',
          verifiedAmount: balanceAmount
        })
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.invoice.status).toBe('PAID');
      expect(Number(json.data.invoice.balancePaid)).toBe(balanceAmount);

      // Order is now FULLY_PAID
      expect(json.data.order.orderStatus).toBe('FULLY_PAID');
      expect(json.data.order.paymentStatus).toBe('FULLY_PAID');
    });

    it('releases consignment dispatch now that full payment is verified', async () => {
      // Create and approve QualityInspection first (mandatory QC gate)
      const qcCreate = await fetch('http://localhost:3001/api/v1/admin/quality-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ orderId, quantityInspected: 50, quantityPassed: 50, quantityRejected: 0, remarks: 'QA passed' })
      });
      const qcJson = await qcCreate.json();
      if (qcJson?.data?.id) {
        await fetch(`http://localhost:3001/api/v1/admin/quality-control/${qcJson.data.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
          body: JSON.stringify({ status: 'APPROVED' })
        });
      }

      const res = await fetch(`http://localhost:3001/api/v1/admin/orders/${orderId}/dispatch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookie
        },
        body: JSON.stringify({
          trackingCourier: 'Blue Dart Express',
          trackingNumber: 'BLUEDART-847291039',
          dispatchNotes: '5 sealed export cartons handed to Blue Dart logistics.'
        })
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.orderStatus).toBe('DISPATCHED');
      expect(json.data.trackingCourier).toBe('Blue Dart Express');
      expect(json.data.trackingNumber).toBe('BLUEDART-847291039');
      expect(json.data.dispatchedAt).toBeTruthy();
    });

    it('customer verifies live Consignment Tracking in their order view', async () => {
      const res = await fetch(`http://localhost:3001/api/v1/orders/${orderId}`, {
        headers: { Cookie: customerCookie }
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.orderStatus).toBe('DISPATCHED');
      expect(json.data.trackingCourier).toBe('Blue Dart Express');
      expect(json.data.trackingNumber).toBe('BLUEDART-847291039');
      expect(json.data.dispatchedAt).toBeTruthy();
    });
  });
});
