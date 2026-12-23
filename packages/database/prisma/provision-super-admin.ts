import readline from 'readline';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function promptText(rl: readline.Interface, question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => resolve(answer.trim()));
  });
}

function promptHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(question);
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    if (stdin.isTTY) stdin.setRawMode(true);
    stdin.resume();

    let value = '';
    const onData = (chunk: Buffer) => {
      const char = chunk.toString('utf8');
      if (char === '\r' || char === '\n' || char === '\u0004') {
        if (stdin.isTTY) stdin.setRawMode(Boolean(wasRaw));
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

    const password = await promptHidden('Super Admin Password (hidden, min 10 chars): ');
    rl.close();

    if (!fullName || !phone || !email.includes('@') || password.length < 10) {
      console.error('Error: Valid name, phone, email, and password (min 10 chars) are required.');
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
    });

    console.log(`Super Admin provisioned successfully: ${created.email} (ID: ${created.id})`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Provisioning failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
