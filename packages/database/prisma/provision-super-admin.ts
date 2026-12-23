import readline from 'readline';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const PERMISSIONS = [
  { slug: 'businesses:view', module: 'businesses', action: 'view', description: 'View business registrations and profiles' },
  { slug: 'businesses:approve', module: 'businesses', action: 'approve', description: 'Approve or reject business registrations' },
  { slug: 'businesses:edit', module: 'businesses', action: 'edit', description: 'Edit business profile and credit settings' },
  { slug: 'users:view', module: 'users', action: 'view', description: 'View user accounts' },
  { slug: 'users:create', module: 'users', action: 'create', description: 'Create internal user accounts' },
  { slug: 'users:edit', module: 'users', action: 'edit', description: 'Edit user accounts and statuses' },
  { slug: 'users:delete', module: 'users', action: 'delete', description: 'Deactivate or remove user accounts' },
  { slug: 'roles:view', module: 'roles', action: 'view', description: 'View roles and permission matrices' },
  { slug: 'roles:edit', module: 'roles', action: 'edit', description: 'Modify role permission assignments' },
  { slug: 'products:view', module: 'products', action: 'view', description: 'View product catalogues and variants' },
  { slug: 'products:create', module: 'products', action: 'create', description: 'Create new catalogue products' },
  { slug: 'products:edit', module: 'products', action: 'edit', description: 'Edit catalogue products and price tiers' },
  { slug: 'products:delete', module: 'products', action: 'delete', description: 'Remove or unpublish products' },
  { slug: 'designs:view', module: 'designs', action: 'view', description: 'View custom design submissions and proofs' },
  { slug: 'designs:create', module: 'designs', action: 'create', description: 'Submit custom artwork briefs' },
  { slug: 'designs:approve', module: 'designs', action: 'approve', description: 'Approve or lock design proofs' },
  { slug: 'designs:edit', module: 'designs', action: 'edit', description: 'Upload new proof versions and revisions' },
  { slug: 'quotations:view', module: 'quotations', action: 'view', description: 'View formal quotations' },
  { slug: 'quotations:create', module: 'quotations', action: 'create', description: 'Generate new itemized quotations' },
  { slug: 'quotations:edit', module: 'quotations', action: 'edit', description: 'Modify quotations before sending' },
  { slug: 'quotations:approve', module: 'quotations', action: 'approve', description: 'Accept or reject formal quotations' },
  { slug: 'orders:view', module: 'orders', action: 'view', description: 'View orders and order histories' },
  { slug: 'orders:create', module: 'orders', action: 'create', description: 'Place sample or bulk orders' },
  { slug: 'orders:edit', module: 'orders', action: 'edit', description: 'Update order progress and state transitions' },
  { slug: 'orders:approve', module: 'orders', action: 'approve', description: 'Authorize production or dispatch transitions' },
  { slug: 'payments:view', module: 'payments', action: 'view', description: 'View payment records and UTR submissions' },
  { slug: 'payments:create', module: 'payments', action: 'create', description: 'Submit UTR numbers and payment receipts' },
  { slug: 'payments:approve', module: 'payments', action: 'approve', description: 'Verify received payments against bank ledger' },
  { slug: 'invoices:view', module: 'invoices', action: 'view', description: 'View and download invoices' },
  { slug: 'invoices:create', module: 'invoices', action: 'create', description: 'Generate and send sequential invoices' },
  { slug: 'settings:view', module: 'settings', action: 'view', description: 'View website and payment settings' },
  { slug: 'settings:edit', module: 'settings', action: 'edit', description: 'Edit settings and upload UPI QR codes' },
  { slug: 'reports:view', module: 'reports', action: 'view', description: 'View business and sales reports' },
  { slug: 'reports:export', module: 'reports', action: 'export', description: 'Export report data to CSV' },
  { slug: 'audit:view', module: 'audit', action: 'view', description: 'View immutable system audit logs' },
  { slug: 'banners:view', module: 'banners', action: 'view', description: 'View homepage promotional banners' },
  { slug: 'banners:create', module: 'banners', action: 'create', description: 'Upload new homepage banners' },
  { slug: 'banners:edit', module: 'banners', action: 'edit', description: 'Reorder, update, or toggle banners' },
  { slug: 'banners:delete', module: 'banners', action: 'delete', description: 'Soft delete promotional banners' },
  { slug: 'leads_b2b:view', module: 'leads_b2b', action: 'view', description: 'View B2B business enquiries and leads' },
  { slug: 'leads_b2b:edit', module: 'leads_b2b', action: 'edit', description: 'Update B2B lead status, notes, and follow-ups' },
  { slug: 'leads_b2b:delete', module: 'leads_b2b', action: 'delete', description: 'Soft delete B2B leads' },
  { slug: 'leads_b2b:export', module: 'leads_b2b', action: 'export', description: 'Export B2B leads to formula-safe CSV' },
  { slug: 'leads_b2c:view', module: 'leads_b2c', action: 'view', description: 'View B2C retail/individual enquiries' },
  { slug: 'leads_b2c:edit', module: 'leads_b2c', action: 'edit', description: 'Update B2C lead status, notes, and follow-ups' },
  { slug: 'leads_b2c:delete', module: 'leads_b2c', action: 'delete', description: 'Soft delete B2C leads' },
  { slug: 'leads_b2c:export', module: 'leads_b2c', action: 'export', description: 'Export B2C leads to formula-safe CSV' }
];

function promptText(rl: readline.Interface, question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => resolve(answer.trim()));
  });
}

function promptHidden(rl: readline.Interface, question: string): Promise<string> {
  if (!process.stdin.isTTY) {
    return promptText(rl, question);
  }
  return new Promise((resolve) => {
    process.stdout.write(question);
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();

    let value = '';
    const onData = (chunk: Buffer) => {
      const char = chunk.toString('utf8');
      if (char === '\r' || char === '\n' || char === '\u0004') {
        stdin.setRawMode(Boolean(wasRaw));
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        resolve(value);
      } else if (char === '\u0003') {
        process.exit(1);
      } else if (char === '\u007f' || char === '\b') {
        if (value.length > 0) value = value.slice(0, -1);
      } else {
        value += char;
      }
    };
    stdin.on('data', onData);
  });
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('Error: DATABASE_URL environment variable is required.');
    process.exit(1);
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const fullName = await promptText(rl, 'Super Admin Full Name: ');
    const phone = await promptText(rl, 'Super Admin Phone: ');
    const emailInput = await promptText(rl, 'Super Admin Email [soundhararajanmuthuvel@gmail.com]: ');
    const email = (emailInput || 'soundhararajanmuthuvel@gmail.com').toLowerCase();

    const password = await promptHidden(rl, 'Super Admin Password (hidden, min 16 chars): ');
    rl.close();

    if (!fullName || !phone || !email.includes('@') || password.length < 16) {
      console.error('Error: Valid name, phone, email, and password (min 16 chars) are required.');
      process.exit(1);
    }

    const existingSuperAdmin = await prisma.userRole.findFirst({
      where: { role: { name: 'SUPER_ADMIN' } }
    });
    if (existingSuperAdmin) {
      console.error('Error: A SUPER_ADMIN account already exists. Provisioning refused.');
      process.exit(1);
    }

    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email }, { phone }] }
    });
    if (existingUser) {
      console.error('Error: A user with this email or phone already exists.');
      process.exit(1);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const created = await prisma.$transaction(async (tx) => {
      const role = await tx.role.upsert({
        where: { name: 'SUPER_ADMIN' },
        update: {},
        create: {
          name: 'SUPER_ADMIN',
          description: 'Full system administrator'
        }
      });

      for (const perm of PERMISSIONS) {
        const pRecord = await tx.permission.upsert({
          where: { slug: perm.slug },
          update: { module: perm.module, action: perm.action, description: perm.description },
          create: perm
        });
        await tx.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: pRecord.id } },
          update: {},
          create: { roleId: role.id, permissionId: pRecord.id }
        });
      }

      const user = await tx.user.create({
        data: {
          email,
          phone,
          fullName,
          passwordHash,
          isActive: true
        }
      });

      await tx.userRole.create({
        data: {
          userId: user.id,
          roleId: role.id
        }
      });

      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: 'SUPER_ADMIN_PROVISIONED',
          module: 'AUTH',
          recordId: user.id,
          details: JSON.stringify({ email, role: 'SUPER_ADMIN' })
        }
      });

      return user;
    }, { maxWait: 10000, timeout: 30000 });

    console.log(`Super Admin provisioned successfully: ${created.email} (ID: ${created.id})`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Provisioning failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
