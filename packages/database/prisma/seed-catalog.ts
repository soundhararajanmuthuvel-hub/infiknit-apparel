import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const SAMPLE_PRODUCTS = [
  {
    title: 'Classic Crewneck T-Shirt (Sample)',
    slug: 'classic-crewneck-tshirt-sample',
    catalogueType: 'SAMPLE',
    description: 'Precision engineered 100% combed compact cotton jersey. Designed for pre-production fit, shrinkage, and fabric weight testing.',
    fabricComposition: '100% Combed Compact Cotton',
    gsm: 220,
    basePrice: 450.00,
    isPublished: true,
    variants: [
      { sku: 'SMP-TEE-BLK-S', size: 'S', colorName: 'Jet Black', colorHex: '#191A1C' },
      { sku: 'SMP-TEE-BLK-M', size: 'M', colorName: 'Jet Black', colorHex: '#191A1C' },
      { sku: 'SMP-TEE-BLK-L', size: 'L', colorName: 'Jet Black', colorHex: '#191A1C' },
      { sku: 'SMP-TEE-BLK-XL', size: 'XL', colorName: 'Jet Black', colorHex: '#191A1C' },
      { sku: 'SMP-TEE-WHT-M', size: 'M', colorName: 'Optic White', colorHex: '#FFFFFF' },
      { sku: 'SMP-TEE-NVY-L', size: 'L', colorName: 'Navy Blue', colorHex: '#0B1325' }
    ]
  },
  {
    title: 'Heavyweight Pullover Hoodie (Sample)',
    slug: 'heavyweight-pullover-hoodie-sample',
    catalogueType: 'SAMPLE',
    description: 'Premium 380 GSM brushed fleece with double-layered hood and ribbed side panels. Ideal for team fit trials and embroidery verification.',
    fabricComposition: '80% Cotton / 20% Polyester Low-Shrink Fleece',
    gsm: 380,
    basePrice: 950.00,
    isPublished: true,
    variants: [
      { sku: 'SMP-HOD-BLK-M', size: 'M', colorName: 'Charcoal Black', colorHex: '#191A1C' },
      { sku: 'SMP-HOD-BLK-L', size: 'L', colorName: 'Charcoal Black', colorHex: '#191A1C' },
      { sku: 'SMP-HOD-HGY-XL', size: 'XL', colorName: 'Heather Grey', colorHex: '#9D9FA2' }
    ]
  },
  {
    title: 'Corporate Pique Polo (Sample)',
    slug: 'corporate-pique-polo-sample',
    catalogueType: 'SAMPLE',
    description: 'Double-lacoste knit pique with flat-knit collar and cuffs. Tailored for corporate executive uniform sampling.',
    fabricComposition: '100% Ring-Spun Combed Cotton Pique',
    gsm: 240,
    basePrice: 550.00,
    isPublished: true,
    variants: [
      { sku: 'SMP-POL-NVY-M', size: 'M', colorName: 'Deep Navy', colorHex: '#0B1325' },
      { sku: 'SMP-POL-NVY-L', size: 'L', colorName: 'Deep Navy', colorHex: '#0B1325' },
      { sku: 'SMP-POL-WHT-L', size: 'L', colorName: 'Crisp White', colorHex: '#FFFFFF' }
    ]
  }
];

const BULK_PRODUCTS = [
  {
    title: 'Custom Brand Crewneck T-Shirt (Bulk)',
    slug: 'custom-brand-crewneck-tshirt-bulk',
    catalogueType: 'BULK',
    description: 'Industrial manufacturing run. Features custom neck labels, silicone-wash finish, double-needle hem, and customized pantone matching.',
    fabricComposition: '100% Combed Compact Cotton',
    gsm: 220,
    basePrice: 280.00,
    isPublished: true,
    variants: [
      { sku: 'BLK-TEE-BLK-S', size: 'S', colorName: 'Jet Black', colorHex: '#191A1C' },
      { sku: 'BLK-TEE-BLK-M', size: 'M', colorName: 'Jet Black', colorHex: '#191A1C' },
      { sku: 'BLK-TEE-BLK-L', size: 'L', colorName: 'Jet Black', colorHex: '#191A1C' },
      { sku: 'BLK-TEE-BLK-XL', size: 'XL', colorName: 'Jet Black', colorHex: '#191A1C' },
      { sku: 'BLK-TEE-BLK-2XL', size: '2XL', colorName: 'Jet Black', colorHex: '#191A1C' },
      { sku: 'BLK-TEE-WHT-M', size: 'M', colorName: 'Optic White', colorHex: '#FFFFFF' },
      { sku: 'BLK-TEE-NVY-L', size: 'L', colorName: 'Navy Blue', colorHex: '#0B1325' }
    ],
    tiers: [
      { minQuantity: 500, maxQuantity: 999, unitPrice: 280.00 },
      { minQuantity: 1000, maxQuantity: 2499, unitPrice: 250.00 },
      { minQuantity: 2500, maxQuantity: null, unitPrice: 220.00 }
    ]
  },
  {
    title: 'Industrial Heavyweight Fleece Hoodie (Bulk)',
    slug: 'industrial-heavyweight-fleece-hoodie-bulk',
    catalogueType: 'BULK',
    description: 'Commercial scale manufacturing of 380-420 GSM fleece hoodies. Heavy gauge drawcords, custom metal eyelets, pouch pocket, and high-density screen printing.',
    fabricComposition: '80% Combed Cotton / 20% Polyester',
    gsm: 380,
    basePrice: 650.00,
    isPublished: true,
    variants: [
      { sku: 'BLK-HOD-BLK-S', size: 'S', colorName: 'Jet Black', colorHex: '#191A1C' },
      { sku: 'BLK-HOD-BLK-M', size: 'M', colorName: 'Jet Black', colorHex: '#191A1C' },
      { sku: 'BLK-HOD-BLK-L', size: 'L', colorName: 'Jet Black', colorHex: '#191A1C' },
      { sku: 'BLK-HOD-BLK-XL', size: 'XL', colorName: 'Jet Black', colorHex: '#191A1C' }
    ],
    tiers: [
      { minQuantity: 500, maxQuantity: 999, unitPrice: 650.00 },
      { minQuantity: 1000, maxQuantity: 2499, unitPrice: 590.00 },
      { minQuantity: 2500, maxQuantity: null, unitPrice: 540.00 }
    ]
  },
  {
    title: 'Executive Pique Uniform Polo (Bulk)',
    slug: 'executive-pique-uniform-polo-bulk',
    catalogueType: 'BULK',
    description: 'Institutional volume corporate polo shirts with custom embroidery, reinforced shoulder seams, and mother-of-pearl or laser-engraved buttons.',
    fabricComposition: '100% Combed Cotton Pique',
    gsm: 240,
    basePrice: 380.00,
    isPublished: true,
    variants: [
      { sku: 'BLK-POL-NVY-S', size: 'S', colorName: 'Deep Navy', colorHex: '#0B1325' },
      { sku: 'BLK-POL-NVY-M', size: 'M', colorName: 'Deep Navy', colorHex: '#0B1325' },
      { sku: 'BLK-POL-NVY-L', size: 'L', colorName: 'Deep Navy', colorHex: '#0B1325' },
      { sku: 'BLK-POL-NVY-XL', size: 'XL', colorName: 'Deep Navy', colorHex: '#0B1325' }
    ],
    tiers: [
      { minQuantity: 500, maxQuantity: 999, unitPrice: 380.00 },
      { minQuantity: 1000, maxQuantity: 2499, unitPrice: 340.00 },
      { minQuantity: 2500, maxQuantity: null, unitPrice: 310.00 }
    ]
  }
];

async function seedCatalog() {
  console.log('Seeding initial sample and bulk catalogue products...');

  for (const p of SAMPLE_PRODUCTS) {
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        title: p.title,
        slug: p.slug,
        catalogueType: p.catalogueType,
        description: p.description,
        fabricComposition: p.fabricComposition,
        gsm: p.gsm,
        basePrice: p.basePrice,
        isPublished: p.isPublished
      }
    });

    for (const v of p.variants) {
      await prisma.productVariant.upsert({
        where: { sku: v.sku },
        update: {},
        create: {
          productId: product.id,
          sku: v.sku,
          size: v.size,
          colorName: v.colorName,
          colorHex: v.colorHex
        }
      });
    }
  }

  for (const p of BULK_PRODUCTS) {
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        title: p.title,
        slug: p.slug,
        catalogueType: p.catalogueType,
        description: p.description,
        fabricComposition: p.fabricComposition,
        gsm: p.gsm,
        basePrice: p.basePrice,
        isPublished: p.isPublished
      }
    });

    for (const v of p.variants) {
      await prisma.productVariant.upsert({
        where: { sku: v.sku },
        update: {},
        create: {
          productId: product.id,
          sku: v.sku,
          size: v.size,
          colorName: v.colorName,
          colorHex: v.colorHex
        }
      });
    }

    if (p.tiers) {
      for (const t of p.tiers) {
        await prisma.quantityPriceTier.create({
          data: {
            productId: product.id,
            minQuantity: t.minQuantity,
            maxQuantity: t.maxQuantity,
            unitPrice: t.unitPrice
          }
        });
      }
    }
  }

  console.log('✓ Sample & Bulk catalogues populated.');
}

seedCatalog()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
