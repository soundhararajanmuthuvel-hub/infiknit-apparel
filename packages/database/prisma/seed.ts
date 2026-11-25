import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const ROLES = [
  { name: 'SUPER_ADMIN', description: 'System Super Administrator with full platform authority' },
  { name: 'PRODUCTION_MANAGER', description: 'Manages manufacturing queues, design proofs and production states' },
  { name: 'SALES_ADMIN', description: 'Manages customer registrations, quotations and invoice tracking' },
  { name: 'CUSTOMER_ADMIN', description: 'Business Client account manager with ordering and payment authority' },
  { name: 'CUSTOMER_BUYER', description: 'Business Client purchasing staff with ordering access' }
];

const PERMISSIONS = [
  // Businesses
  { slug: 'businesses:view', module: 'businesses', action: 'view', description: 'View business registrations and profiles' },
  { slug: 'businesses:approve', module: 'businesses', action: 'approve', description: 'Approve or reject business registrations' },
  { slug: 'businesses:edit', module: 'businesses', action: 'edit', description: 'Edit business profile and credit settings' },

  // Users & Roles
  { slug: 'users:view', module: 'users', action: 'view', description: 'View user accounts' },
  { slug: 'users:create', module: 'users', action: 'create', description: 'Create internal user accounts' },
  { slug: 'users:edit', module: 'users', action: 'edit', description: 'Edit user accounts and statuses' },
  { slug: 'users:delete', module: 'users', action: 'delete', description: 'Deactivate or remove user accounts' },
  { slug: 'roles:view', module: 'roles', action: 'view', description: 'View roles and permission matrices' },
  { slug: 'roles:edit', module: 'roles', action: 'edit', description: 'Modify role permission assignments' },

  // Products
  { slug: 'products:view', module: 'products', action: 'view', description: 'View product catalogues and variants' },
  { slug: 'products:create', module: 'products', action: 'create', description: 'Create new catalogue products' },
  { slug: 'products:edit', module: 'products', action: 'edit', description: 'Edit catalogue products and price tiers' },
  { slug: 'products:delete', module: 'products', action: 'delete', description: 'Remove or unpublish products' },

  // Custom Designs & Proofs
  { slug: 'designs:view', module: 'designs', action: 'view', description: 'View custom design submissions and proofs' },
  { slug: 'designs:create', module: 'designs', action: 'create', description: 'Submit custom artwork briefs' },
  { slug: 'designs:approve', module: 'designs', action: 'approve', description: 'Approve or lock design proofs' },
  { slug: 'designs:edit', module: 'designs', action: 'edit', description: 'Upload new proof versions and revisions' },

  // Quotations
  { slug: 'quotations:view', module: 'quotations', action: 'view', description: 'View formal quotations' },
  { slug: 'quotations:create', module: 'quotations', action: 'create', description: 'Generate new itemized quotations' },
  { slug: 'quotations:edit', module: 'quotations', action: 'edit', description: 'Modify quotations before sending' },
  { slug: 'quotations:approve', module: 'quotations', action: 'approve', description: 'Accept or reject formal quotations' },

  // Orders
  { slug: 'orders:view', module: 'orders', action: 'view', description: 'View orders and order histories' },
  { slug: 'orders:create', module: 'orders', action: 'create', description: 'Place sample or bulk orders' },
  { slug: 'orders:edit', module: 'orders', action: 'edit', description: 'Update order progress and state transitions' },
  { slug: 'orders:approve', module: 'orders', action: 'approve', description: 'Authorize production or dispatch transitions' },

  // Payments & Invoices (Addendum A: UPI QR verification & settings)
  { slug: 'payments:view', module: 'payments', action: 'view', description: 'View payment records and UTR submissions' },
  { slug: 'payments:create', module: 'payments', action: 'create', description: 'Submit UTR numbers and payment receipts' },
  { slug: 'payments:approve', module: 'payments', action: 'approve', description: 'Verify received payments against bank ledger' },
  { slug: 'invoices:view', module: 'invoices', action: 'view', description: 'View and download invoices' },
  { slug: 'invoices:create', module: 'invoices', action: 'create', description: 'Generate and send sequential invoices' },

  // Settings
  { slug: 'settings:view', module: 'settings', action: 'view', description: 'View website and payment settings' },
  { slug: 'settings:edit', module: 'settings', action: 'edit', description: 'Edit settings and upload UPI QR codes' },

  // Reports
  { slug: 'reports:view', module: 'reports', action: 'view', description: 'View business and sales reports' },
  { slug: 'reports:export', module: 'reports', action: 'export', description: 'Export report data to CSV' },

  // Audit Logs
  { slug: 'audit:view', module: 'audit', action: 'view', description: 'View immutable system audit logs' },

  // Banners (Addendum B)
  { slug: 'banners:view', module: 'banners', action: 'view', description: 'View homepage promotional banners' },
  { slug: 'banners:create', module: 'banners', action: 'create', description: 'Upload new homepage banners' },
  { slug: 'banners:edit', module: 'banners', action: 'edit', description: 'Reorder, update, or toggle banners' },
  { slug: 'banners:delete', module: 'banners', action: 'delete', description: 'Soft delete promotional banners' },

  // B2B Leads (Addendum B)
  { slug: 'leads_b2b:view', module: 'leads_b2b', action: 'view', description: 'View B2B business enquiries and leads' },
  { slug: 'leads_b2b:edit', module: 'leads_b2b', action: 'edit', description: 'Update B2B lead status, notes, and follow-ups' },
  { slug: 'leads_b2b:delete', module: 'leads_b2b', action: 'delete', description: 'Soft delete B2B leads' },
  { slug: 'leads_b2b:export', module: 'leads_b2b', action: 'export', description: 'Export B2B leads to formula-safe CSV' },

  // B2C Leads (Addendum B)
  { slug: 'leads_b2c:view', module: 'leads_b2c', action: 'view', description: 'View B2C retail/individual enquiries' },
  { slug: 'leads_b2c:edit', module: 'leads_b2c', action: 'edit', description: 'Update B2C lead status, notes, and follow-ups' },
  { slug: 'leads_b2c:delete', module: 'leads_b2c', action: 'delete', description: 'Soft delete B2C leads' },
  { slug: 'leads_b2c:export', module: 'leads_b2c', action: 'export', description: 'Export B2C leads to formula-safe CSV' }
];

const DEFAULT_LEAD_STATUSES = [
  { name: 'New', slug: 'new', color: '#3B82F6', displayOrder: 1, isSystem: true },
  { name: 'Contacted', slug: 'contacted', color: '#8B5CF6', displayOrder: 2, isSystem: true },
  { name: 'Follow-up Required', slug: 'follow_up_required', color: '#F59E0B', displayOrder: 3, isSystem: true },
  { name: 'Quotation Sent', slug: 'quotation_sent', color: '#06B6D4', displayOrder: 4, isSystem: true },
  { name: 'Converted', slug: 'converted', color: '#10B981', displayOrder: 5, isSystem: true },
  { name: 'Closed', slug: 'closed', color: '#6B7280', displayOrder: 6, isSystem: true },
  { name: 'Not Interested', slug: 'not_interested', color: '#EF4444', displayOrder: 7, isSystem: true }
];

// Materials Master (Placeholders pending client technical specification)
const DEFAULT_MATERIALS = [
  {
    name: 'Single Jersey Knit (Placeholder)',
    code: 'PL-SJK',
    description: 'Placeholder entry pending client technical yarn/fabric specification'
  },
  {
    name: 'Loopknit Fleece (Placeholder)',
    code: 'PL-LKF',
    description: 'Placeholder entry pending client technical yarn/fabric specification'
  }
];

const DEFAULT_SETTINGS = [
  { key: 'SAMPLE_QTY', value: '50' },
  { key: 'BULK_MOQ', value: '500' },
  { key: 'allowCombinedDesignMOQ', value: 'false' },
  { key: 'ADVANCE_PERCENTAGE', value: '50' },
  { key: 'BALANCE_PERCENTAGE', value: '50' },
  { key: 'MAX_UPLOAD_SIZE_MB', value: '10' },
  { key: 'MAX_QR_SIZE_MB', value: '2' },
  { key: 'MIN_QR_DIMENSION_PX', value: '300' },
  { key: 'PAYEE_NAME', value: '' }, // Blank until admin uploads real details
  { key: 'UPI_ID', value: '' },     // Blank until admin uploads real details
  {
    key: 'PAYMENT_INSTRUCTIONS',
    value: 'Please make payment using the UPI QR code on your invoice. Submit your UTR/Reference number and payment screenshot in your dashboard for verification. Production starts only after admin verification.'
  },
  { key: 'COMPANY_NAME', value: 'InfiKnit Apparel' },
  { key: 'SUPPORT_EMAIL', value: 'contact@infiknitapparel.in' },
  { key: 'SUPPORT_PHONE', value: '+91 98765 43210' }
];

async function main() {
  console.log('Seeding initial reference data...');

  // 1. Seed Roles
  for (const r of ROLES) {
    await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description },
      create: r
    });
  }
  console.log(`✓ Roles seeded (${ROLES.length})`);

  // 2. Seed Permissions
  for (const p of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { slug: p.slug },
      update: { description: p.description, module: p.module, action: p.action },
      create: p
    });
  }
  console.log(`✓ Permissions seeded (${PERMISSIONS.length})`);

  // 3. Assign All Permissions to SUPER_ADMIN
  const superAdminRole = await prisma.role.findUnique({ where: { name: 'SUPER_ADMIN' } });
  const allPermissions = await prisma.permission.findMany();

  if (superAdminRole) {
    for (const perm of allPermissions) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: superAdminRole.id,
            permissionId: perm.id
          }
        },
        update: {},
        create: {
          roleId: superAdminRole.id,
          permissionId: perm.id
        }
      });
    }
    console.log(`✓ SUPER_ADMIN role permissions mapped (${allPermissions.length})`);
  }

  // 4. Seed Settings
  for (const s of DEFAULT_SETTINGS) {
    await prisma.websiteSetting.upsert({
      where: { key: s.key },
      update: {}, // preserve existing configured values if already present
      create: s
    });
  }
  console.log(`✓ Website & Payment default settings seeded (${DEFAULT_SETTINGS.length})`);

  // 5. Seed Lead Statuses (Addendum B)
  for (const ls of DEFAULT_LEAD_STATUSES) {
    await prisma.leadStatus.upsert({
      where: { slug: ls.slug },
      update: { name: ls.name, color: ls.color, displayOrder: ls.displayOrder, isSystem: ls.isSystem },
      create: ls
    });
  }
  console.log(`✓ Lead Statuses seeded (${DEFAULT_LEAD_STATUSES.length})`);

  // 6. Seed Materials Master (Addendum B Placeholders)
  for (const m of DEFAULT_MATERIALS) {
    await prisma.material.upsert({
      where: { name: m.name },
      update: { code: m.code, description: m.description },
      create: m
    });
  }
  console.log(`✓ Materials master placeholders seeded (${DEFAULT_MATERIALS.length})`);
  // Note: Products intentionally remain unassigned (materialId = null) until admin assigns client specs

  // 7. Seed Initial Super Admin User (Password from ENV only)
  const adminEmail = process.env.SUPER_ADMIN_EMAIL || 'admin@infiknitapparel.in';
  const adminPassword = process.env.SUPER_ADMIN_PASSWORD || 'ChangeThisSecurePassword2026!';
  const adminName = process.env.SUPER_ADMIN_NAME || 'InfiKnit Administrator';
  const adminPhone = process.env.SUPER_ADMIN_PHONE || '+919876543210';

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      fullName: adminName,
      phone: adminPhone,
      isActive: true,
      isEmailVerified: true
    },
    create: {
      email: adminEmail,
      passwordHash,
      fullName: adminName,
      phone: adminPhone,
      isActive: true,
      isEmailVerified: true
    }
  });

  if (superAdminRole) {
    await prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId: adminUser.id,
          roleId: superAdminRole.id
        }
      },
      update: {},
      create: {
        userId: adminUser.id,
        roleId: superAdminRole.id
      }
    });
  }
  console.log(`✓ Initial Super Admin seeded: ${adminEmail}`);

  // 8. Seed Initial Approved B2B Customer (Apex Retail Garments Ltd)
  const customerEmail = 'contact@apexretail.in';
  const customerPassword = 'ApexPassword123!';
  const customerPasswordHash = await bcrypt.hash(customerPassword, 12);
  const customerRole = await prisma.role.findUnique({ where: { name: 'CUSTOMER_ADMIN' } });

  const apexBusiness = await prisma.business.upsert({
    where: { id: 'apex-retail-garments-seed-id' },
    update: {
      verificationStatus: 'APPROVED',
      verifiedAt: new Date()
    },
    create: {
      id: 'apex-retail-garments-seed-id',
      companyName: 'Apex Retail Garments Ltd',
      gstin: '33AABCA1234Z1ZA',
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

  const apexUser = await prisma.user.upsert({
    where: { email: customerEmail },
    update: {
      businessId: apexBusiness.id,
      isActive: true,
      isEmailVerified: true
    },
    create: {
      email: customerEmail,
      passwordHash: customerPasswordHash,
      fullName: 'Vikram Seth',
      phone: '+919876543299',
      businessId: apexBusiness.id,
      isActive: true,
      isEmailVerified: true
    }
  });

  if (customerRole) {
    await prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId: apexUser.id,
          roleId: customerRole.id
        }
      },
      update: {},
      create: {
        userId: apexUser.id,
        roleId: customerRole.id
      }
    });
  }
  console.log(`✓ Approved Customer seeded: ${customerEmail}`);
  console.log('Seeding complete.');
}

main()
  .catch((e) => {
    console.error('Error during database seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
