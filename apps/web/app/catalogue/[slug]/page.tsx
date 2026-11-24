import React from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@infiknit/database';
import { Badge } from '@/components/ui/Badge';
import { ProductConfigurator } from '@/components/catalogue/ProductConfigurator';
import { ShieldCheck, Ruler, Layers, CheckCircle2 } from 'lucide-react';
import { formatINR } from '@infiknit/shared';

interface ProductDetailPageProps {
  params: { slug: string };
}

export const revalidate = 0;

export async function generateMetadata({ params }: ProductDetailPageProps) {
  const product = await prisma.product.findUnique({
    where: { slug: params.slug }
  });
  if (!product) return { title: 'Product Not Found | InfiKnit Apparel' };

  return {
    title: `${product.title} | InfiKnit Apparel`,
    description: product.description.slice(0, 150)
  };
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const product = await prisma.product.findUnique({
    where: { slug: params.slug },
    include: {
      variants: {
        where: { isActive: true }
      },
      priceTiers: {
        orderBy: { minQuantity: 'asc' }
      }
    }
  });

  if (!product || !product.isPublished) {
    notFound();
  }

  const isSample = product.catalogueType === 'SAMPLE';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      {/* Product Header */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <Badge variant={isSample ? 'gold' : 'neutral'}>
              {isSample ? 'Sample Catalogue' : 'Bulk Production'}
            </Badge>
            <span className="text-xs font-mono font-bold text-brand-navy bg-brand-surface-alt px-2.5 py-1 rounded-xs border border-brand-border">
              {isSample ? 'EXACTLY 50 PCS' : 'MOQ 500+ PCS'}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-semibold text-brand-navy tracking-tight">
            {product.title}
          </h1>

          <p className="text-sm text-brand-slate leading-relaxed">
            {product.description}
          </p>

          <div className="grid grid-cols-2 gap-4 border-t border-b border-brand-border py-4 text-xs">
            <div className="space-y-1">
              <span className="text-brand-slate uppercase tracking-wider">Fabric Weight</span>
              <p className="font-mono font-bold text-base text-brand-navy">{product.gsm} GSM</p>
            </div>
            <div className="space-y-1">
              <span className="text-brand-slate uppercase tracking-wider">Composition</span>
              <p className="font-semibold text-brand-navy">{product.fabricComposition}</p>
            </div>
          </div>

          {/* Volume Tiers (for Bulk) */}
          {!isSample && product.priceTiers.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-brand-slate">
                Volume Price Schedule
              </h4>
              <div className="border border-brand-border rounded-sm overflow-hidden text-xs">
                <div className="bg-brand-surface-alt/70 px-4 py-2 font-semibold text-brand-slate border-b border-brand-border flex justify-between">
                  <span>Order Quantity</span>
                  <span>Price per Piece</span>
                </div>
                <div className="divide-y divide-brand-border">
                  {product.priceTiers.map((tier) => (
                    <div key={tier.id} className="px-4 py-2 flex justify-between text-brand-navy">
                      <span>
                        {tier.minQuantity}
                        {tier.maxQuantity ? ` - ${tier.maxQuantity}` : '+'} units
                      </span>
                      <span className="font-mono font-bold">{formatINR(tier.unitPrice.toString())}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Manufacturing Standards & Compliance */}
        <div className="p-6 bg-brand-surface border border-brand-border rounded-sm space-y-5">
          <h3 className="text-base font-semibold text-brand-navy border-b border-brand-border pb-3">
            Manufacturing &amp; Quality Specifications
          </h3>

          <ul className="space-y-3 text-xs text-brand-navy/80">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>
                <strong>Fabric Pre-Shrunk:</strong> Compact-washed to control dimensional shrinkage within &plusmn;3%.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>
                <strong>Stitching Tolerance:</strong> 10-12 stitches per inch with 4-thread overlock safety seams.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>
                <strong>Branding &amp; Decoration:</strong> Compatible with direct screen print, high-density puff, and custom woven tags.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>
                <strong>Packaging:</strong> Individual polybag packaging with master carton packing slips.
              </span>
            </li>
          </ul>

          <div className="p-4 bg-brand-surface-alt/80 rounded-sm space-y-1">
            <p className="text-xs font-semibold text-brand-navy">Pre-Production Proof Guarantee</p>
            <p className="text-xs text-brand-slate leading-relaxed">
              Before cutting or printing, a formal factory design proof (v1) is uploaded to your portal for approval. Manufacturing is locked until you approve.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Size/Color Breakdown Configurator */}
      <ProductConfigurator
        product={{
          id: product.id,
          title: product.title,
          catalogueType: product.catalogueType,
          basePrice: product.basePrice.toString(),
          variants: product.variants.map((v) => ({
            id: v.id,
            sku: v.sku,
            size: v.size,
            colorName: v.colorName,
            colorHex: v.colorHex
          })),
          priceTiers: product.priceTiers.map((t) => ({
            id: t.id,
            minQuantity: t.minQuantity,
            maxQuantity: t.maxQuantity,
            unitPrice: t.unitPrice.toString()
          }))
        }}
      />
    </div>
  );
}
