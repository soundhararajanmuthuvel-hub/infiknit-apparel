/**
 * One-time creation of the first Super Admin.
 *
 *   railway ssh --service web
 *   cd /app && npx tsx apps/web/scripts/bootstrap-super-admin.ts
 *
 * Every detail is typed at a prompt. The password is never echoed, logged,
 * or read from arguments or environment variables. The script refuses to run
 * once a Super Admin exists or after it has succeeded once.
 */
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { ROLES } from '../../../packages/shared/src/constants/roles';
import { DEFAULT_ROLE_PERMISSIONS } from '../../../packages/shared/src/constants/permissions';
import { loginSchema, resetPasswordSchema } from '../../../packages/shared/src/schemas/auth.schema';
import { businessRegistrationSchema } from '../../../packages/shared/src/schemas/business.schema';

const MARKER_KEY = 'SUPER_ADMIN_BOOTSTRAPPED';
const BCRYPT_COST = 12;
const MIN_PASSWORD_LENGTH = 16;
const BCRYPT_MAX_BYTES = 72; // bcrypt silently ignores anything longer

/** An expected refusal whose message is safe to show. */
class Refusal extends Error {}

let hideInput = false;
const terminal = new Writable({
  write(chunk, encoding, done) {
    if (!hideInput) process.stdout.write(chunk, encoding);
    done();
  }
});

// historySize 0: the arrow keys must not bring a typed password back on screen.
const rl = createInterface({ input: process.stdin, output: terminal, terminal: true, historySize: 0 });

function cancel(): never {
  process.stdout.write('\nCancelled. Nothing was changed.\n');
  process.exit(130);
}

async function ask(prompt: string): Promise<string> {
  return (await rl.question(prompt)).trim();
}

async function askHidden(prompt: string): Promise<string> {
  process.stdout.write(prompt);
  hideInput = true;
  try {
    return await rl.question('');
  } finally {
    hideInput = false;
    process.stdout.write('\n');
  }
}

function passwordProblem(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_BYTES) return `Use at most ${BCRYPT_MAX_BYTES} bytes.`;
  // The same character rules the app applies to password resets.
  const result = resetPasswordSchema.safeParse({
    token: 'not-a-real-token',
    password,
    confirmPassword: password
  });
  return result.success ? null : result.error.issues[0].message;
}

async function assertNotProvisioned(db: Pick<PrismaClient, 'userRole' | 'websiteSetting'>) {
  if (await db.websiteSetting.findUnique({ where: { key: MARKER_KEY } })) {
    throw new Refusal('Super Admin provisioning has already been completed.');
  }
  if (await db.userRole.count({ where: { role: { name: ROLES.SUPER_ADMIN } } })) {
    throw new Refusal('A Super Admin account already exists.');
  }
}

async function provision(
  prisma: PrismaClient,
  input: { fullName: string; phone: string; email: string; passwordHash: string }
) {
  const slugs = DEFAULT_ROLE_PERMISSIONS[ROLES.SUPER_ADMIN];

  await prisma.$transaction(
    async (tx) => {
      await assertNotProvisioned(tx);

      // The unique key makes a second, concurrent run fail here and roll back.
      try {
        await tx.websiteSetting.create({ data: { key: MARKER_KEY, value: new Date().toISOString() } });
      } catch (error: any) {
        if (error?.code === 'P2002') throw new Refusal('Super Admin provisioning has already been completed.');
        throw error;
      }

      if (await tx.user.findUnique({ where: { email: input.email } })) {
        throw new Refusal('An account with this email already exists. It was not changed.');
      }

      const role = await tx.role.upsert({
        where: { name: ROLES.SUPER_ADMIN },
        update: {},
        create: { name: ROLES.SUPER_ADMIN, description: 'System Super Administrator with full platform authority' }
      });

      await tx.permission.createMany({
        data: slugs.map((slug) => {
          const split = slug.indexOf(':');
          return { slug, module: slug.slice(0, split), action: slug.slice(split + 1) };
        }),
        skipDuplicates: true
      });
      const permissions = await tx.permission.findMany({ where: { slug: { in: slugs } } });
      await tx.rolePermission.createMany({
        data: permissions.map((p) => ({ roleId: role.id, permissionId: p.id })),
        skipDuplicates: true
      });
      if ((await tx.rolePermission.count({ where: { roleId: role.id } })) !== slugs.length) {
        throw new Refusal('The SUPER_ADMIN role does not match the permissions defined in code.');
      }

      const user = await tx.user.create({
        data: { ...input, isActive: true, isEmailVerified: true }
      });
      await tx.userRole.create({ data: { userId: user.id, roleId: role.id } });
      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: 'bootstrap_super_admin',
          module: 'users',
          recordId: user.id,
          details: JSON.stringify({ email: user.email, roleId: role.id, permissionCount: slugs.length }),
          userAgent: 'bootstrap-super-admin script'
        }
      });
    },
    { timeout: 30_000 }
  );

  return slugs.length;
}

async function main(prisma: PrismaClient) {
  let database: string;
  try {
    const url = new URL(process.env.DATABASE_URL ?? '');
    database = `${url.pathname.slice(1)} at ${url.host}`;
  } catch {
    throw new Refusal('DATABASE_URL is missing or invalid.');
  }

  await assertNotProvisioned(prisma);
  console.log(`Creating the first Super Admin in database ${database}.\n`);

  const fullName = await ask('Admin name: ');
  if (fullName.length < 2 || fullName.length > 100) throw new Refusal('The name must be 2 to 100 characters.');

  const phone = businessRegistrationSchema.shape.phone.safeParse(await ask('Phone (10-14 digits, optional +): '));
  if (!phone.success) throw new Refusal(phone.error.issues[0].message);

  const email = loginSchema.shape.email.safeParse(await ask('Admin email: '));
  if (!email.success) throw new Refusal(email.error.issues[0].message);
  if (await prisma.user.findUnique({ where: { email: email.data } })) {
    throw new Refusal('An account with this email already exists. It was not changed.');
  }

  console.log(
    `\nGenerate a new password in a password manager (${MIN_PASSWORD_LENGTH}+ characters, upper and lower case, a number, a symbol). It will not be shown.`
  );
  let password = await askHidden('Password: ');
  const problem = passwordProblem(password);
  if (problem) throw new Refusal(problem);
  if ((await askHidden('Repeat password: ')) !== password) throw new Refusal('The passwords do not match.');

  if ((await ask(`\nType "create" to create ${email.data}: `)) !== 'create') cancel();

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  password = '';

  const count = await provision(prisma, { fullName, phone: phone.data, email: email.data, passwordHash });
  console.log(`\nCreated ${email.data} with the SUPER_ADMIN role (${count} permissions).`);
}

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error('Run this in an interactive terminal. Input cannot be piped in.');
  process.exit(1);
}
rl.on('SIGINT', cancel);

// No Prisma query or error logging: those messages can include the values being written.
const prisma = new PrismaClient({ log: [] });

main(prisma)
  .catch((error) => {
    // Never print an unexpected error object, only its code.
    const reason = error instanceof Refusal ? error.message : `Failed (${error?.code ?? error?.name ?? 'unknown error'}).`;
    console.error(`\n${reason} Nothing was changed.`);
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await prisma.$disconnect();
  });
