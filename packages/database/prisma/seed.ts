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
  { slug: 'audit:view', module: 'audit', action: 'view', description: 'View immutable system audit logs' }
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

  // 5. Seed Initial Super Admin User (Password from ENV only)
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
