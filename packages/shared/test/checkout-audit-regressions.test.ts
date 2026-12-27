import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@infiknit/database';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

const BASE_URL = 'http://127.0.0.1:3001';

async function login(email: string, password: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  expect(res.status).toBe(200);
  return (res.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ');
}

function hasOverlappingPricingRanges(
  rows: Array<{ orderType: string; size: string; minQuantity: number; maxQuantity: number | null }>
): boolean {
  for (let a = 0; a < rows.length; a++) {
    for (let b = a + 1; b < rows.length; b++) {
      const ra = rows[a];
      const rb = rows[b];
      if (ra.orderType !== rb.orderType) continue;
      if (ra.size.trim().toUpperCase() !== rb.size.trim().toUpperCase()) continue;
      const aMax = ra.maxQuantity ?? Number.POSITIVE_INFINITY;
      const bMax = rb.maxQuantity ?? Number.POSITIVE_INFINITY;
      if (ra.minQuantity <= bMax && rb.minQuantity <= aMax) return true;
    }
  }
  return false;
}

describe('B2B Checkout Audit Regressions (Findings 1–7)', () => {
  const suffix = Date.now();
  const pw = 'AuditTestPass2026!';
  let bizAId = '';
  let bizBId = '';
  let userAId = '';
  let userBId = '';
  let cookieA = '';
  let cookieB = '';
  let publishedProdId = '';
  let unpublishedProdId = '';
  let highGstProdId = '';
  let activeVarMId = '';
  let inactiveVarId = '';
  let designId = '';
  let quotationId = '';

  const address = {
    shippingAddressLine1: '10 Industrial Estate',
    shippingCity: 'Tiruppur',
    shippingState: 'Tamil Nadu',
    shippingPostalCode: '641604'
  };

  beforeAll(async () => {
    const hash = await bcrypt.hash(pw, 10);
    const customerRole = await prisma.role.findUnique({ where: { name: 'CUSTOMER_ADMIN' } });
    if (!customerRole) throw new Error('CUSTOMER_ADMIN role missing');

    const bizA = await prisma.business.create({
      data: {
        companyName: `Audit Biz A ${suffix}`,
        gstin: '33AAAAA0000A1Z5',
        businessType: 'RETAILER',
        addressLine1: '10 Industrial Estate',
        city: 'Tiruppur',
        state: 'Tamil Nadu',
        postalCode: '641604',
        verificationStatus: 'APPROVED'
      }
    });
    const bizB = await prisma.business.create({
      data: {
        companyName: `Audit Biz B ${suffix}`,
        gstin: '33BBBBB0000B1Z5',
        businessType: 'RETAILER',
        addressLine1: '20 Export Park',
        city: 'Coimbatore',
        state: 'Tamil Nadu',
        postalCode: '641001',
        verificationStatus: 'APPROVED'
      }
    });
    bizAId = bizA.id;
    bizBId = bizB.id;

    const emailA = `audit-a-${suffix}@test.local`;
    const emailB = `audit-b-${suffix}@test.local`;
    const userA = await prisma.user.create({
      data: {
        fullName: 'Audit Buyer A',
        email: emailA,
        phone: '+919900000001',
        passwordHash: hash,
        businessId: bizAId,
        isActive: true,
        userRoles: { create: { roleId: customerRole.id } }
      }
    });
    const userB = await prisma.user.create({
      data: {
        fullName: 'Audit Buyer B',
        email: emailB,
        phone: '+919900000002',
        passwordHash: hash,
        businessId: bizBId,
        isActive: true,
        userRoles: { create: { roleId: customerRole.id } }
      }
    });
    userAId = userA.id;
    userBId = userB.id;

    cookieA = await login(emailA, pw);
    cookieB = await login(emailB, pw);

    const publishedProd = await prisma.product.create({
      data: {
        catalogueType: 'SAMPLE',
        title: `Audit Published Tee ${suffix}`,
        slug: `audit-pub-tee-${suffix}`,
        description: 'Published product for checkout audit regression testing.',
        fabricComposition: '100% Cotton',
        gsm: 220,
        basePrice: 300,
        isPublished: true,
        variants: {
          create: [
            {
              sku: `AUD-M-${suffix}`,
              size: 'M',
              colorName: 'Navy Blue',
              colorHex: '#101E30',
              priceAdjustment: 25,
              isActive: true
            },
            {
              sku: `AUD-L-OFF-${suffix}`,
              size: 'L',
              colorName: 'Charcoal',
              colorHex: '#222222',
              priceAdjustment: 0,
              isActive: false
            }
          ]
        },
        priceTiers: {
          create: [
            { orderType: 'SAMPLE', size: 'S-XL', minQuantity: 50, maxQuantity: 50, unitPrice: 200 },
            { orderType: 'BULK', size: 'S-XL', minQuantity: 500, maxQuantity: 999, unitPrice: 150 }
          ]
        }
      },
      include: { variants: true }
    });
    publishedProdId = publishedProd.id;
    activeVarMId = publishedProd.variants.find((v) => v.isActive)!.id;
    inactiveVarId = publishedProd.variants.find((v) => !v.isActive)!.id;

    const unpublishedProd = await prisma.product.create({
      data: {
        catalogueType: 'SAMPLE',
        title: `Audit Draft Tee ${suffix}`,
        slug: `audit-draft-tee-${suffix}`,
        description: 'Unpublished draft product.',
        fabricComposition: '100% Cotton',
        gsm: 180,
        basePrice: 200,
        isPublished: false,
        variants: {
          create: [
            { sku: `AUD-DRF-${suffix}`, size: 'M', colorName: 'White', colorHex: '#FFFFFF', isActive: true }
          ]
        }
      }
    });
    unpublishedProdId = unpublishedProd.id;

    const highGstProd = await prisma.product.create({
      data: {
        catalogueType: 'SAMPLE',
        title: `Audit High GST Jacket ${suffix}`,
        slug: `audit-high-gst-${suffix}`,
        description: 'Product above INR 1000 unit price to verify 12% GST.',
        fabricComposition: 'Cotton Fleece',
        gsm: 380,
        basePrice: 1200,
        isPublished: true,
        variants: {
          create: [
            { sku: `AUD-JKT-${suffix}`, size: 'L', colorName: 'Black', colorHex: '#111111', isActive: true }
          ]
        }
      }
    });
    highGstProdId = highGstProd.id;

    const design = await prisma.designSubmission.create({
      data: {
        businessId: bizAId,
        userId: userAId,
        garmentType: 'Custom Polo',
        orderType: 'SAMPLE',
        fabricPreferences: 'Pique',
        colorSpecifications: 'Navy Blue',
        sizeBreakdown: JSON.stringify({ M: 50 }),
        totalQuantity: 50,
        status: 'APPROVED'
      }
    });
    designId = design.id;

    const quotation = await prisma.quotation.create({
      data: {
        quotationNumber: `QT-AUD-${suffix}`,
        businessId: bizAId,
        designSubmissionId: designId,
        subtotal: 20000,
        taxRatePercent: 5,
        taxTotal: 1000,
        grandTotal: 21000,
        status: 'ACCEPTED',
        validUntil: new Date(Date.now() + 86400000),
        items: {
          create: [{ description: 'Custom Polo (50 pcs)', quantity: 50, unitPrice: 400, totalPrice: 20000 }]
        }
      }
    });
    quotationId = quotation.id;
  });

  afterAll(async () => {
    await prisma.order.deleteMany({ where: { businessId: { in: [bizAId, bizBId] } } });
    await prisma.quotation.deleteMany({ where: { id: quotationId } });
    await prisma.designSubmission.deleteMany({ where: { id: designId } });
    await prisma.product.deleteMany({ where: { id: { in: [publishedProdId, unpublishedProdId, highGstProdId] } } });
    await prisma.userRole.deleteMany({ where: { userId: { in: [userAId, userBId] } } });
    await prisma.auditLog.deleteMany({ where: { userId: { in: [userAId, userBId] } } });
    await prisma.user.deleteMany({ where: { id: { in: [userAId, userBId] } } });
    await prisma.business.deleteMany({ where: { id: { in: [bizAId, bizBId] } } });
  });

  it('rejects unpublished products in validate-cart and orders with 404', async () => {
    const draftVar = await prisma.productVariant.findFirst({ where: { productId: unpublishedProdId } });
    const vcRes = await fetch(`${BASE_URL}/api/v1/catalogue/validate-cart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: unpublishedProdId,
        orderType: 'SAMPLE',
        items: [{ variantId: draftVar!.id, quantity: 50 }]
      })
    });
    expect(vcRes.status).toBe(404);

    const ordRes = await fetch(`${BASE_URL}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        catalogueType: 'SAMPLE',
        productId: unpublishedProdId,
        items: [{ size: 'M', color: 'White', quantity: 50 }],
        ...address
      })
    });
    expect(ordRes.status).toBe(404);
  });

  it('rejects unknown and inactive variants in validate-cart and orders with 400', async () => {
    const vcInactive = await fetch(`${BASE_URL}/api/v1/catalogue/validate-cart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: publishedProdId,
        orderType: 'SAMPLE',
        items: [{ variantId: inactiveVarId, quantity: 50 }]
      })
    });
    expect(vcInactive.status).toBe(400);

    const ordUnknown = await fetch(`${BASE_URL}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        catalogueType: 'SAMPLE',
        productId: publishedProdId,
        items: [{ size: 'XXS', color: 'Ghost', quantity: 50 }],
        ...address
      })
    });
    expect(ordUnknown.status).toBe(400);

    const ordInactive = await fetch(`${BASE_URL}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        catalogueType: 'SAMPLE',
        productId: publishedProdId,
        items: [{ size: 'L', color: 'Charcoal', quantity: 50 }],
        ...address
      })
    });
    expect(ordInactive.status).toBe(400);
  });

  it('applies non-zero variant priceAdjustment consistently and ignores tampered client prices', async () => {
    const vcRes = await fetch(`${BASE_URL}/api/v1/catalogue/validate-cart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: publishedProdId,
        orderType: 'SAMPLE',
        items: [{ variantId: activeVarMId, quantity: 50 }]
      })
    });
    expect(vcRes.status).toBe(200);
    const vcJson = await vcRes.json();
    // 50 * (200 tier + 25 adjustment) = 11250; 5% GST = 562.50; grandTotal = 11812.50
    expect(vcJson.data.subtotal).toBe(11250);
    expect(vcJson.data.gstRatePercent).toBe(5);
    expect(vcJson.data.gstAmount).toBe(562.5);
    expect(vcJson.data.grandTotal).toBe(11812.5);

    const idemKey = crypto.randomUUID();
    const ordRes = await fetch(`${BASE_URL}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        catalogueType: 'SAMPLE',
        productId: publishedProdId,
        items: [{ size: 'M', color: 'Navy Blue', quantity: 50, unitPrice: 1 }],
        unitPrice: 1,
        subtotal: 1,
        grandTotal: 1,
        idempotencyKey: idemKey,
        ...address
      })
    });
    expect(ordRes.status).toBe(201);
    const ordJson = await ordRes.json();
    expect(Number(ordJson.data.subtotal)).toBe(11250);
    expect(Number(ordJson.data.taxTotal)).toBe(562.5);
    expect(Number(ordJson.data.grandTotal)).toBe(11812.5);
    expect(Number(ordJson.data.items[0].unitPriceSnapshot)).toBe(225);

    // Retry with same idempotencyKey returns existing order without duplicating
    const retryRes = await fetch(`${BASE_URL}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        catalogueType: 'SAMPLE',
        productId: publishedProdId,
        items: [{ size: 'M', color: 'Navy Blue', quantity: 50 }],
        idempotencyKey: idemKey,
        ...address
      })
    });
    expect(retryRes.status).toBe(200);
    const retryJson = await retryRes.json();
    expect(retryJson.data.id).toBe(ordJson.data.id);

    // Cross-business reuse of same idempotencyKey MUST return 409 without leaking order details
    const crossRes = await fetch(`${BASE_URL}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieB },
      body: JSON.stringify({
        catalogueType: 'SAMPLE',
        productId: publishedProdId,
        items: [{ size: 'M', color: 'Navy Blue', quantity: 50 }],
        idempotencyKey: idemKey,
        ...address
      })
    });
    expect(crossRes.status).toBe(409);
    const crossJson = await crossRes.json();
    expect(crossJson.data).toBeUndefined();
  });

  it('handles concurrent submissions with distinct keys without orderNumber collisions', async () => {
    const [r1, r2] = await Promise.all([
      fetch(`${BASE_URL}/api/v1/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({
          catalogueType: 'SAMPLE',
          productId: publishedProdId,
          items: [{ size: 'M', color: 'Navy Blue', quantity: 50 }],
          idempotencyKey: crypto.randomUUID(),
          ...address
        })
      }),
      fetch(`${BASE_URL}/api/v1/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieB },
        body: JSON.stringify({
          catalogueType: 'SAMPLE',
          productId: publishedProdId,
          items: [{ size: 'M', color: 'Navy Blue', quantity: 50 }],
          idempotencyKey: crypto.randomUUID(),
          ...address
        })
      })
    ]);
    expect(r1.status).toBe(201);
    expect(r2.status).toBe(201);
    const j1 = await r1.json();
    const j2 = await r2.json();
    expect(j1.data.orderNumber).not.toBe(j2.data.orderNumber);
  });

  it('applies 12% GST when unit price exceeds INR 1,000', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        catalogueType: 'SAMPLE',
        productId: highGstProdId,
        items: [{ size: 'L', color: 'Black', quantity: 50 }],
        idempotencyKey: crypto.randomUUID(),
        ...address
      })
    });
    expect(res.status).toBe(201);
    const json = await res.json();
    // 50 * 1200 = 60000; 12% GST = 7200; grandTotal = 67200
    expect(Number(json.data.subtotal)).toBe(60000);
    expect(Number(json.data.taxTotal)).toBe(7200);
    expect(Number(json.data.grandTotal)).toBe(67200);
  });

  it('rejects custom-design order when quantity mismatches accepted quotation', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        catalogueType: 'BULK',
        customDesignId: designId,
        items: [{ size: 'M', color: 'Black', quantity: 500 }],
        idempotencyKey: crypto.randomUUID(),
        ...address
      })
    });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain('quotation quantity');
  });

  it('detects overlapping pricing matrix CSV ranges and prevents SAMPLE/BULK overlap confusion', () => {
    expect(
      hasOverlappingPricingRanges([
        { orderType: 'BULK', size: 'S-XL', minQuantity: 500, maxQuantity: 999 },
        { orderType: 'BULK', size: 'S-XL', minQuantity: 900, maxQuantity: 1500 }
      ])
    ).toBe(true);

    expect(
      hasOverlappingPricingRanges([
        { orderType: 'BULK', size: 'S-XL', minQuantity: 500, maxQuantity: 999 },
        { orderType: 'BULK', size: 'XXL', minQuantity: 500, maxQuantity: 999 },
        { orderType: 'SAMPLE', size: 'S-XL', minQuantity: 50, maxQuantity: 50 }
      ])
    ).toBe(false);
  });
});
