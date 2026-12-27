import { describe, it, expect, beforeAll, afterAll } from 'vitest';

const BASE_URL = 'http://127.0.0.1:3001';

// Minimal valid 1x1 PNG buffer
const VALID_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

async function uploadTestPng(cookie: string, name: string): Promise<string> {
  const fd = new FormData();
  fd.append('files', new Blob([VALID_PNG], { type: 'image/png' }), name);
  const res = await fetch(`${BASE_URL}/api/v1/admin/products/upload`, {
    method: 'POST',
    headers: { Cookie: cookie },
    body: fd
  });
  expect(res.status).toBe(200);
  const json = await res.json();
  expect(json.success).toBe(true);
  expect(json.data.images).toHaveLength(1);
  return json.data.images[0].url;
}

describe('Product Image Management (Upload, Storage, DB, Retrieval & Auth)', () => {
  let adminCookie = '';
  let createdProductId = '';
  let createdSlug = '';
  let imageUrl1 = '';
  let imageUrl2 = '';
  let imageUrl3 = '';

  beforeAll(async () => {
    const loginRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.SUPER_ADMIN_EMAIL || 'admin@infiknitapparel.in',
        password: process.env.SUPER_ADMIN_PASSWORD || 'ChangeThisSecurePassword2026!'
      })
    });
    expect(loginRes.status).toBe(200);
    adminCookie = (loginRes.headers.getSetCookie?.() || [])
      .map((c) => c.split(';')[0])
      .join('; ');
  });

  afterAll(async () => {
    if (createdProductId) {
      await fetch(`${BASE_URL}/api/v1/admin/products/${createdProductId}`, {
        method: 'DELETE',
        headers: { Cookie: adminCookie }
      });
    }
  });

  it('rejects unauthenticated uploads with 401', async () => {
    const fd = new FormData();
    fd.append('files', new Blob([VALID_PNG], { type: 'image/png' }), 'unauth.png');
    const res = await fetch(`${BASE_URL}/api/v1/admin/products/upload`, {
      method: 'POST',
      body: fd
    });
    expect(res.status).toBe(401);
  });

  it('rejects invalid image signatures with 400', async () => {
    const fd = new FormData();
    fd.append('files', new Blob(['fake-image-content'], { type: 'image/png' }), 'fake.png');
    const res = await fetch(`${BASE_URL}/api/v1/admin/products/upload`, {
      method: 'POST',
      headers: { Cookie: adminCookie },
      body: fd
    });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error).toContain('signature');
  });

  it('rejects path traversal on image serving endpoint', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/products/images/..%2F..%2Fpackage.json`);
    expect([400, 404]).toContain(res.status);
  });

  it('uploads multiple valid PNGs and serves them privately from storage', async () => {
    imageUrl1 = await uploadTestPng(adminCookie, 'front.png');
    imageUrl2 = await uploadTestPng(adminCookie, 'back.png');
    imageUrl3 = await uploadTestPng(adminCookie, 'replace.png');

    expect(imageUrl1).toMatch(/^\/api\/v1\/products\/images\/prod-.*\.png$/);
    expect(imageUrl2).toMatch(/^\/api\/v1\/products\/images\/prod-.*\.png$/);

    const imgRes = await fetch(`${BASE_URL}${imageUrl1}`);
    expect(imgRes.status).toBe(200);
    expect(imgRes.headers.get('content-type')).toContain('image/png');
    const servedBytes = Buffer.from(await imgRes.arrayBuffer());
    expect(servedBytes.equals(VALID_PNG)).toBe(true);
  });

  it('associates uploaded images with a product and retrieves them in public catalogue API', async () => {
    createdSlug = `test-img-prod-${Date.now()}`;
    const createRes = await fetch(`${BASE_URL}/api/v1/admin/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        catalogueType: 'SAMPLE',
        title: 'Image Management Test Product',
        slug: createdSlug,
        description: 'Automated test product verifying product image upload and retrieval.',
        fabricComposition: '100% Cotton',
        gsm: 200,
        basePrice: 300,
        isPublished: true,
        variants: [
          {
            sku: `${createdSlug.toUpperCase()}-M`,
            size: 'M',
            colorName: 'Black',
            colorHex: '#111111',
            priceAdjustment: 0,
            isActive: true
          }
        ],
        tiers: [{ orderType: 'SAMPLE', size: 'S-XL', minQuantity: 50, maxQuantity: 50, unitPrice: 250 }],
        images: [
          { url: imageUrl1, altText: 'Front view', sortOrder: 0, isPrimary: true },
          { url: imageUrl2, altText: 'Back view', sortOrder: 1, isPrimary: false }
        ]
      })
    });
    expect(createRes.status).toBe(201);
    const createdJson = await createRes.json();
    createdProductId = createdJson.data.id;
    expect(createdJson.data.images).toHaveLength(2);

    const pubRes = await fetch(`${BASE_URL}/api/v1/catalogue/${createdSlug}`);
    expect(pubRes.status).toBe(200);
    const pubJson = await pubRes.json();
    expect(pubJson.data.images).toHaveLength(2);
    expect(pubJson.data.images[0].url).toBe(imageUrl1);
    expect(pubJson.data.images[0].isPrimary).toBe(true);
  });

  it('rejects unsafe image URLs on PATCH with 400', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/admin/products/${createdProductId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        images: [{ url: 'javascript:alert(1)', altText: 'Bad', sortOrder: 0, isPrimary: true }]
      })
    });
    expect(res.status).toBe(400);
  });

  it('normalizes primary selection, replaces image, and safely removes orphaned disk files', async () => {
    // Switch primary to second image and replace first image with imageUrl3
    const patchRes = await fetch(`${BASE_URL}/api/v1/admin/products/${createdProductId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        images: [
          { url: imageUrl3, altText: 'Replaced front', sortOrder: 0, isPrimary: true },
          { url: imageUrl2, altText: 'Back view', sortOrder: 1, isPrimary: true }
        ]
      })
    });
    expect(patchRes.status).toBe(200);
    const patchJson = await patchRes.json();
    const primaries = patchJson.data.images.filter((img: any) => img.isPrimary);
    expect(primaries).toHaveLength(1);
    expect(primaries[0].url).toBe(imageUrl3);

    // Removed imageUrl1 should be cleaned up from disk
    const removedRes = await fetch(`${BASE_URL}${imageUrl1}`);
    expect(removedRes.status).toBe(404);

    // Delete product and confirm remaining images are cleaned up from disk
    const delRes = await fetch(`${BASE_URL}/api/v1/admin/products/${createdProductId}`, {
      method: 'DELETE',
      headers: { Cookie: adminCookie }
    });
    expect(delRes.status).toBe(200);
    createdProductId = '';

    expect((await fetch(`${BASE_URL}${imageUrl2}`)).status).toBe(404);
    expect((await fetch(`${BASE_URL}${imageUrl3}`)).status).toBe(404);
  });
});
