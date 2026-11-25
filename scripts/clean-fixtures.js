const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('================================================================');
  console.log('  PURGING ALL FIXTURE DATA, APEX TEST RECORDS & STORAGE FILES');
  console.log('================================================================\n');

  // 1. Purge storage files
  const storageDirs = [
    'storage/infiknit_uploads/qr',
    'storage/infiknit_uploads/receipts',
    'storage/infiknit_uploads/invoices',
    'storage/infiknit_uploads/techpacks'
  ];

  for (const sDir of storageDirs) {
    const fullPath = path.resolve(sDir);
    if (fs.existsSync(fullPath)) {
      const files = fs.readdirSync(fullPath);
      for (const file of files) {
        const filePath = path.join(fullPath, file);
        if (fs.statSync(filePath).isFile()) {
          fs.unlinkSync(filePath);
          console.log(`✓ Deleted storage fixture file: ${sDir}/${file}`);
        }
      }
    }
  }

  // 2. Clean database records
  console.log('\nCleaning DB records...');

  // Payments and Invoices
  await prisma.payment.deleteMany({});
  console.log('✓ Purged Payment records');

  await prisma.invoice.deleteMany({});
  console.log('✓ Purged Invoice records');

  await prisma.paymentQrAsset.deleteMany({});
  console.log('✓ Purged PaymentQrAsset records');

  // Orders
  await prisma.orderStatusHistory.deleteMany({});
  await prisma.orderItem.deleteMany({});
  await prisma.order.deleteMany({});
  console.log('✓ Purged Order & OrderItem records');

  // Quotations & Design requests
  await prisma.quotationItem.deleteMany({});
  await prisma.quotation.deleteMany({});
  await prisma.designProof.deleteMany({});
  await prisma.designArtworkFile.deleteMany({});
  await prisma.designSubmission.deleteMany({});
  console.log('✓ Purged Quotation & DesignSubmission records');

  // Reset UPI settings to empty string
  await prisma.websiteSetting.updateMany({
    where: { key: { in: ['PAYEE_NAME', 'UPI_ID'] } },
    data: { value: '' }
  });
  console.log('✓ Reset PAYEE_NAME and UPI_ID in WebsiteSetting to blank strings');

  // Clean Apex and test users
  const testUsers = await prisma.user.findMany({
    where: {
      OR: [
        { email: 'contact@apexretail.in' },
        { email: { contains: 'buyer_' } },
        { email: { contains: 'partner_' } },
        { email: { contains: 'competitor_' } },
        { email: { contains: 'other_' } }
      ]
    }
  });

  for (const u of testUsers) {
    await prisma.userRole.deleteMany({ where: { userId: u.id } });
    await prisma.auditLog.deleteMany({ where: { userId: u.id } });
    await prisma.user.delete({ where: { id: u.id } });
  }
  console.log(`✓ Deleted ${testUsers.length} test users including contact@apexretail.in`);

  // Clean test businesses
  const deletedBiz = await prisma.business.deleteMany({
    where: {
      OR: [
        { id: 'apex-retail-garments-seed-id' },
        { companyName: { contains: 'Apex' } },
        { companyName: { contains: 'Test' } }
      ]
    }
  });
  console.log(`✓ Deleted ${deletedBiz.count} test businesses (including Apex Retail Garments Ltd)`);

  console.log('\n================================================================');
  console.log('  FIXTURE CLEANUP COMPLETE');
  console.log('================================================================');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
