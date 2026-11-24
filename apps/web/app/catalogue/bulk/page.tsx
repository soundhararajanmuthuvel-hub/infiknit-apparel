import React from 'react';
import Link from 'next/link';
import { prisma } from '@infiknit/database';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { ArrowRight, Layers } from 'lucide-react';
import { formatINR } from '@infiknit/shared';

export const metadata = {
  title: 'Bulk Products Catalogue | Minimum 500 Pieces MOQ | InfiKnit Apparel',
  description: 'Industrial volume manufacturing for corporate brands and private labels. Minimum order quantity: 500 pieces per design run.'
};

export const revalidate = 0; // dynamic

export default async function BulkCataloguePage() {
  const products = await prisma.product.findMany({
    where: {
      catalogueType: 'BULK',
      isPublished: true
    },
    include: {
      variants: {
        where: { isActive: true }
      },
      priceTiers: {
        orderBy: { minQuantity: 'asc' }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      {/* Catalogue Header */}
      <div className="space-y-4 max-w-3xl">
        <div className="flex items-center gap-2">
          <Badge variant="neutral">Volume Manufacturing</Badge>
          <span className="text-xs font-mono font-bold text-brand-navy bg-brand-surface-alt px-2.5 py-1 rounded-xs border border-brand-border">
            MOQ: AT LEAST 500 PCS
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold text-brand-navy tracking-tight">
          Bulk Production Catalogue
        </h1>
        <p className="text-sm text-brand-slate leading-relaxed">
          High-capacity commercial manufacturing with multi-tier volume discounts, custom woven labels, and comprehensive decoration options.
        </p>
      </div>

      {/* Mandatory Rule Callout */}
      <Alert variant="info" title="Minimum Order Quantity (MOQ) Requirement">
        Bulk manufacturing orders require a minimum aggregate quantity of <strong>500 pieces per design run</strong>. Submissions below 500 units are strictly rejected by the production gate. Different designs cannot be combined to meet the MOQ.
      </Alert>

      {/* Product Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {products.map((p) => {
          const availableSizes = [...new Set(p.variants.map((v) => v.size))];

          return (
            <Card key={p.id} className="flex flex-col justify-between hover:border-brand-gold/60 transition-colors">
              <CardHeader>
                <div className="flex items-center justify-between pb-2">
                  <span className="text-xs font-bold font-mono text-brand-slate bg-brand-surface-alt px-2 py-0.5 rounded-xs border border-brand-border">
                    {p.gsm} GSM
                  </span>
                  <span className="text-xs font-semibold text-brand-navy">
                    From {formatINR(p.basePrice.toString())} <span className="text-brand-slate font-normal">/ pc</span>
                  </span>
                </div>
                <CardTitle className="text-lg">{p.title}</CardTitle>
                <CardDescription className="line-clamp-2">
                  {p.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Volume Tiers Table */}
                {p.priceTiers.length > 0 && (
                  <div className="border border-brand-border rounded-sm overflow-hidden text-xs">
                    <div className="bg-brand-surface-alt/70 px-3 py-1.5 font-semibold text-brand-slate border-b border-brand-border flex justify-between">
                      <span>Volume Tier</span>
                      <span>Unit Price</span>
                    </div>
                    <div className="divide-y divide-brand-border">
                      {p.priceTiers.map((tier) => (
                        <div key={tier.id} className="px-3 py-1.5 flex justify-between text-brand-navy">
                          <span>
                            {tier.minQuantity}
                            {tier.maxQuantity ? ` - ${tier.maxQuantity}` : '+'} pcs
                          </span>
                          <span className="font-semibold">{formatINR(tier.unitPrice.toString())}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2 text-xs border-t border-brand-border pt-3">
                  <div className="flex justify-between text-brand-navy">
                    <span className="text-brand-slate">Composition:</span>
                    <span className="font-medium text-right">{p.fabricComposition}</span>
                  </div>
                  <div className="flex justify-between text-brand-navy">
                    <span className="text-brand-slate">Available Sizes:</span>
                    <span className="font-medium">{availableSizes.join(', ') || 'XS to 3XL'}</span>
                  </div>
                  <div className="flex justify-between text-brand-navy">
                    <span className="text-brand-slate">Branding:</span>
                    <span className="font-medium">Screen Print / Embroidery / Tags</span>
                  </div>
                </div>

                <div className="pt-2">
                  <Link href={`/catalogue/${p.slug}`} className="w-full">
                    <Button variant="primary" size="md" className="w-full" rightIcon={<ArrowRight className="w-4 h-4" />}>
                      Configure Bulk Run (500+ MOQ)
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
