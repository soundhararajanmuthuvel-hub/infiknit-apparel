import { PrismaClient } from '@prisma/client';

const dbUrl = process.env.DATABASE_URL || '';
if (!dbUrl.endsWith('/infiknit_apparel_test')) {
  const dbName = dbUrl.split('/').pop()?.split('?')[0] || 'unknown';
  console.error(`REFUSING TO RUN: DATABASE_URL must point to infiknit_apparel_test (got database: ${dbName})`);
  process.exit(1);
}

const prisma = new PrismaClient();

async function main() {
  const catSample = await prisma.productCategory.upsert({
    where: { slug: 'test-sample-tees' },
    update: {},
    create: {
      name: 'Test Sample Tees',
      slug: 'test-sample-tees'
    }
  });

  const catBulk = await prisma.productCategory.upsert({
    where: { slug: 'test-bulk-polos' },
    update: {},
    create: {
      name: 'Test Bulk Polos',
      slug: 'test-bulk-polos'
    }
  });

  const sampleProd = await prisma.product.upsert({
    where: { slug: 'test-sample-crew-tee' },
    update: { isPublished: true },
    create: {
      title: 'Test Sample Crew Neck Tee',
      slug: 'test-sample-crew-tee',
      catalogueType: 'SAMPLE',
      category: { connect: { id: catSample.id } },
      fabricComposition: '100% Combed Cotton',
      gsm: 180,
      basePrice: 250,
      isPublished: true,
      description: 'Deterministic test sample product (50 pcs).'
    }
  });

  const bulkProd = await prisma.product.upsert({
    where: { slug: 'test-bulk-pique-polo' },
    update: { isPublished: true },
    create: {
      title: 'Test Bulk Pique Polo',
      slug: 'test-bulk-pique-polo',
      catalogueType: 'BULK',
      category: { connect: { id: catBulk.id } },
      fabricComposition: '100% Cotton Pique',
      gsm: 220,
      basePrice: 320,
      isPublished: true,
      description: 'Deterministic test bulk product (500+ MOQ).'
    }
  });

  const existingTier = await prisma.quantityPriceTier.findFirst({
    where: { productId: bulkProd.id, minQuantity: 500 }
  });
  if (!existingTier) {
    await prisma.quantityPriceTier.create({
      data: {
        productId: bulkProd.id,
        minQuantity: 500,
        maxQuantity: 1999,
        unitPrice: 300
      }
    });
  }

  const existingSampleVar = await prisma.productVariant.findFirst({ where: { productId: sampleProd.id } });
  if (!existingSampleVar) {
    await prisma.productVariant.create({
      data: {
        productId: sampleProd.id,
        sku: 'TST-SMP-BLK-M',
        colorName: 'Jet Black',
        colorHex: '#111827',
        size: 'M'
      }
    });
  }

  const existingBulkVar = await prisma.productVariant.findFirst({ where: { productId: bulkProd.id } });
  if (!existingBulkVar) {
    await prisma.productVariant.create({
      data: {
        productId: bulkProd.id,
        sku: 'TST-BLK-NVY-L',
        colorName: 'Navy',
        colorHex: '#101F30',
        size: 'L'
      }
    });
  }

  console.log('✓ Deterministic test fixtures seeded into infiknit_apparel_test.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
