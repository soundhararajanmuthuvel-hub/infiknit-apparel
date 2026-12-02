import React from 'react';
import Link from 'next/link';
import { prisma } from '@infiknit/database';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { ShopProductCard } from '@/components/shop/ShopProductCard';
import { ShieldCheck, ChevronRight } from 'lucide-react';

export const metadata = {
  title: 'Sample Products Catalogue | Exactly 50 Pieces | InfiKnit Apparel',
  description:
    'Physical sampling products for verified businesses. Total quantity across all sizes and colors must equal exactly 50 pieces.'
};

export const revalidate = 0; // dynamic

export default async function SampleCataloguePage() {
  let products: any[] = [];
  try {
    products = await prisma.product.findMany({
      where: {
        catalogueType: 'SAMPLE',
        isPublished: true
      },
      include: {
        category: true,
        material: true,
        variants: {
          where: { isActive: true }
        },
        images: {
          orderBy: { sortOrder: 'asc' }
        },
        priceTiers: {
          orderBy: { minQuantity: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  } catch (error) {
    console.error('Failed to load sample products:', error);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-brand-slate" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand-navy">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/shop" className="hover:text-brand-navy">Catalogues</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-brand-navy font-semibold">Sample Catalogue</span>
      </nav>

      {/* Catalogue Header */}
      <div className="space-y-4 max-w-3xl">
        <div className="flex items-center gap-2">
          <Badge variant="gold">Physical Sampling Atelier</Badge>
          <span className="text-xs font-mono font-bold text-[#8C6B28] bg-[#FAF5EB] px-2.5 py-1 rounded-xs border border-[#E8D5B5]">
            RULE: EXACTLY 50 PCS
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-serif text-brand-navy tracking-tight">
          Sample Products Catalogue
        </h1>
        <p className="text-xs sm:text-sm text-brand-slate leading-relaxed font-light">
          Order authentic factory samples before committing to large-scale production. Evaluate fabric handfeel, stitching tolerances, shrinkage rates, and sizing distribution across your team.
        </p>
      </div>

      {/* Mandatory Rule Callout */}
      <Alert variant="warning" title="Strict Sample Quantity Enforcement">
        The total quantity selected across all sizes and colors in a sample order must equal <strong>EXACTLY 50 pieces</strong>. Orders with fewer or more than 50 pieces cannot be submitted. Sample fees are credited towards your subsequent bulk production run.
      </Alert>

      {/* Product Results Count */}
      <div className="flex items-center justify-between border-b border-brand-border pb-3 text-xs text-brand-slate">
        <span>Showing <strong>{products.length}</strong> verified sample products</span>
        <span className="font-mono text-brand-navy">Rule: 50 Pieces Exact</span>
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {products.map((p) => (
          <ShopProductCard key={p.id} product={p} showPrices={false} />
        ))}
      </div>
    </div>
  );
}
