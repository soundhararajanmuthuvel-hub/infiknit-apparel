import React from 'react';
import Link from 'next/link';
import { prisma } from '@infiknit/database';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { formatINR } from '@infiknit/shared';

export const metadata = {
  title: 'Sample Products Catalogue | Exactly 50 Pieces | InfiKnit Apparel',
  description: 'Physical sampling products for verified businesses. Total quantity across all sizes and colors must equal exactly 50 pieces.'
};

export const revalidate = 0; // dynamic

export default async function SampleCataloguePage() {
  const products = await prisma.product.findMany({
    where: {
      catalogueType: 'SAMPLE',
      isPublished: true
    },
    include: {
      variants: {
        where: { isActive: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      {/* Catalogue Header */}
      <div className="space-y-4 max-w-3xl">
        <div className="flex items-center gap-2">
          <Badge variant="gold">Separate Catalogue</Badge>
          <span className="text-xs font-mono font-bold text-[#8C6B28] bg-[#FAF5EB] px-2.5 py-1 rounded-xs border border-[#E8D5B5]">
            RULE: EXACTLY 50 PCS
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold text-brand-navy tracking-tight">
          Sample Products Catalogue
        </h1>
        <p className="text-sm text-brand-slate leading-relaxed">
          Order authentic factory samples before committing to large-scale production. Evaluate fabric handfeel, stitching tolerances, shrinkage rates, and sizing across your team.
        </p>
      </div>

      {/* Mandatory Rule Callout */}
      <Alert variant="warning" title="Strict Sample Quantity Enforcement">
        The total quantity selected across all sizes and colors in a sample order must equal <strong>EXACTLY 50 pieces</strong>. Orders with fewer or more than 50 pieces cannot be submitted. Sample fees are credited towards your subsequent bulk production run.
      </Alert>

      {/* Product Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {products.map((p) => {
          const availableSizes = [...new Set(p.variants.map((v) => v.size))];
          const availableColors = [...new Set(p.variants.map((v) => v.colorName))];

          return (
            <Card key={p.id} className="flex flex-col justify-between hover:border-brand-gold/60 transition-colors">
              <CardHeader>
                <div className="flex items-center justify-between pb-2">
                  <span className="text-xs font-bold font-mono text-[#8C6B28] bg-[#FAF5EB] px-2 py-0.5 rounded-xs border border-[#E8D5B5]">
                    {p.gsm} GSM
                  </span>
                  <span className="text-xs font-semibold text-brand-navy">
                    {formatINR(p.basePrice.toString())} <span className="text-brand-slate font-normal">/ pc</span>
                  </span>
                </div>
                <CardTitle className="text-lg">{p.title}</CardTitle>
                <CardDescription className="line-clamp-2">
                  {p.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="space-y-2 text-xs border-t border-brand-border pt-3">
                  <div className="flex justify-between text-brand-navy">
                    <span className="text-brand-slate">Composition:</span>
                    <span className="font-medium text-right">{p.fabricComposition}</span>
                  </div>
                  <div className="flex justify-between text-brand-navy">
                    <span className="text-brand-slate">Available Sizes:</span>
                    <span className="font-medium">{availableSizes.join(', ') || 'Standard Sizes'}</span>
                  </div>
                  <div className="flex justify-between text-brand-navy">
                    <span className="text-brand-slate">Colors:</span>
                    <span className="font-medium">{availableColors.join(', ') || 'Custom Dyed'}</span>
                  </div>
                </div>

                <div className="pt-2">
                  <Link href={`/catalogue/${p.slug}`} className="w-full">
                    <Button variant="primary" size="md" className="w-full" rightIcon={<ArrowRight className="w-4 h-4" />}>
                      Configure 50-Pc Breakdown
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
