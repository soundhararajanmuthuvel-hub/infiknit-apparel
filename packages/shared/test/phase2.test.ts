import { describe, it, expect } from 'vitest';
import { prisma } from '@infiknit/database';

describe('Phase 2: Public Website & Core APIs', () => {
  it('stores real contact inquiries in the database', async () => {
    await prisma.contactInquiry.deleteMany({ where: { email: 'pooja@garments.in' } });

    const testPayload = {
      name: 'Pooja Garments',
      email: 'pooja@garments.in',
      phone: '+919876543219',
      subject: 'Sample Order Inquiry',
      message: 'Requesting 50 sample hoodies for corporate client review.'
    };

    const res = await fetch('http://localhost:3001/api/v1/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testPayload)
    });

    const data = await res.json();
    expect(res.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.data.id).toBeDefined();

    // Verify in database directly
    const dbRecord = await prisma.contactInquiry.findUnique({
      where: { id: data.data.id }
    });
    expect(dbRecord).toBeDefined();
    expect(dbRecord?.email).toBe('pooja@garments.in');
    expect(dbRecord?.name).toBe('Pooja Garments');
  });

  it('rejects invalid contact submissions with clear field errors', async () => {
    const invalidPayload = {
      name: 'A', // too short
      email: 'not-an-email',
      message: 'short' // too short
    };

    const res = await fetch('http://localhost:3001/api/v1/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(invalidPayload)
    });

    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.errors).toBeDefined();
    expect(data.errors.email).toBeDefined();
    expect(data.errors.message).toBeDefined();
  });

  it('strictly segregates Sample and Bulk products via catalogue API', async () => {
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
  });

  it('registers a new business as PENDING_APPROVAL and blocks login until approved', async () => {
    // Clean up if existing
    const existing = await prisma.user.findUnique({
      where: { email: 'karan@zenithapparel.in' },
      include: { business: true }
    });
    if (existing) {
      await prisma.userRole.deleteMany({ where: { userId: existing.id } });
      await prisma.auditLog.deleteMany({ where: { userId: existing.id } });
      await prisma.user.delete({ where: { id: existing.id } });
      if (existing.businessId) {
        await prisma.business.delete({ where: { id: existing.businessId } });
      }
    }

    const testReg = {
      companyName: 'Zenith Apparel LLP',
      gstin: '33AABCT1234Z1ZA',
      businessType: 'LLP',
      contactPerson: 'Karan Mehra',
      email: 'karan@zenithapparel.in',
      phone: '+919876543211',
      password: 'SecurePassword123!',
      addressLine1: '45 Industrial Estate',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      postalCode: '641001',
      country: 'India'
    };

    const regRes = await fetch('http://localhost:3001/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testReg)
    });

    const regData = await regRes.json();
    expect(regRes.status).toBe(201);
    expect(regData.success).toBe(true);
    expect(regData.data.verificationStatus).toBe('PENDING_APPROVAL');

    // Verify in database
    const dbBusiness = await prisma.business.findUnique({
      where: { id: regData.data.businessId }
    });
    expect(dbBusiness).toBeDefined();
    expect(dbBusiness?.verificationStatus).toBe('PENDING_APPROVAL');

    // Attempt login while pending approval -> MUST RETURN 403
    const loginRes = await fetch('http://localhost:3001/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'karan@zenithapparel.in',
        password: 'SecurePassword123!'
      })
    });

    const loginData = await loginRes.json();
    expect(loginRes.status).toBe(403);
    expect(loginData.status).toBe('PENDING_APPROVAL');
    expect(loginData.error).toContain('pending admin verification');
  });
});
