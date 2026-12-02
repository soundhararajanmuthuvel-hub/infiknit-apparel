import React from 'react';
import Link from 'next/link';
import { prisma } from '@infiknit/database';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { ShopProductCard } from '@/components/shop/ShopProductCard';
import { ChevronRight } from 'lucide-react';

export const metadata = {
  title: 'Bulk Products Catalogue | Minimum 500 Pieces MOQ | InfiKnit Apparel',
  description:
    'Industrial volume manufacturing for corporate brands and private labels. Minimum order quantity: 500 pieces per design run.'
};

export const revalidate = 0; // dynamic

export default async function BulkCataloguePage() {
  let products: any[] = [];
  try {
    products = await prisma.product.findMany({
      where: {
        catalogueType: 'BULK',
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
    console.error('Failed to load bulk products:', error);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-brand-slate" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand-navy">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/shop" className="hover:text-brand-navy">Catalogues</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-brand-navy font-semibold">Bulk Production</span>
      </nav>

      {/* Catalogue Header */}
      <div className="space-y-4 max-w-3xl">
        <div className="flex items-center gap-2">
          <Badge variant="neutral">Volume Manufacturing</Badge>
          <span className="text-xs font-mono font-bold text-brand-navy bg-brand-surface-alt px-2.5 py-1 rounded-xs border border-brand-border">
            MOQ: AT LEAST 500 PCS
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-serif text-brand-navy tracking-tight">
          Bulk Production Catalogue
        </h1>
        <p className="text-xs sm:text-sm text-brand-slate leading-relaxed font-light">
          High-capacity commercial manufacturing with multi-tier volume discounts, custom woven labels, and comprehensive decoration options.
        </p>
      </div>

      {/* Mandatory Rule Callout */}
      <Alert variant="info" title="Minimum Order Quantity (MOQ) Requirement">
        Bulk manufacturing orders require a minimum aggregate quantity of <strong>500 pieces per design run</strong>. Submissions below 500 units are strictly rejected by the production gate. Different designs cannot be combined to meet the MOQ.
      </Alert>

      {/* Product Results Count */}
      <div className="flex items-center justify-between border-b border-brand-border pb-3 text-xs text-brand-slate">
        <span>Showing <strong>{products.length}</strong> bulk commercial products</span>
        <span className="font-mono text-brand-navy">MOQ: 500 Pieces Minimum</span>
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
