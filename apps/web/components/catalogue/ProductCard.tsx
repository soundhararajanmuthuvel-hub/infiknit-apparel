import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { getCatalogueBadgeInfo, formatProductPrice } from '@infiknit/shared';
import { ArrowRight, MessageSquare, Layers, Ruler, Palette } from 'lucide-react';

export interface ProductCardProps {
  product: {
    id: string;
    title: string;
    slug: string;
    catalogueType: string;
    description: string;
    fabricComposition: string;
    gsm: number;
    basePrice: number | string | any;
    category?: { name: string; slug?: string } | null;
    material?: { name: string; id?: string; code?: string | null } | null;
    variants?: Array<{
      id: string;
      size: string;
      colorName: string;
      colorHex: string;
      isActive: boolean;
    }>;
    images?: Array<{
      url: string;
      altText?: string | null;
      isPrimary?: boolean;
    }>;
    priceTiers?: Array<{
      minQuantity: number;
      maxQuantity?: number | null;
      unitPrice: number | string | any;
    }>;
  };
  showPrices?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, showPrices = false }) => {
  const badgeInfo = getCatalogueBadgeInfo(product.catalogueType);
  const priceInfo = formatProductPrice(
    {
      basePrice: product.basePrice,
      catalogueType: product.catalogueType,
      priceTiers: product.priceTiers
    },
    showPrices
  );

  const primaryImage =
    product.images?.find((img) => img.isPrimary) || product.images?.[0];

  const activeVariants = product.variants?.filter((v) => v.isActive) || [];
  const sizes = Array.from(new Set(activeVariants.map((v) => v.size)));
  const colors = Array.from(new Set(activeVariants.map((v) => v.colorName)));

  const enquireUrl = `/contact?product=${encodeURIComponent(product.title)}&type=${encodeURIComponent(
    product.catalogueType
  )}`;

  return (
    <Card className="flex flex-col justify-between overflow-hidden border-brand-border hover:border-brand-gold/70 hover:shadow-lg transition-all duration-300 group">
      <div>
        {/* Product Image Area */}
        <Link href={`/catalogue/${product.slug}`} className="block relative aspect-[4/5] bg-brand-surface-alt overflow-hidden">
          {primaryImage?.url ? (
            <Image
              src={primaryImage.url}
              alt={primaryImage.altText || product.title}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-brand-slate/50 p-6 text-center bg-brand-surface-alt">
              <Layers className="w-12 h-12 mb-2 stroke-[1.2]" />
              <span className="text-xs font-mono tracking-wider uppercase font-semibold text-brand-navy/60">
                InfiKnit Apparel
              </span>
              <span className="text-[11px] text-brand-slate mt-0.5">
                Photo coming soon
              </span>
            </div>
          )}

          <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
            <span className={`px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-xs shadow-xs ${badgeInfo.badgeClass}`}>
              {badgeInfo.label}
            </span>
            <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-white/95 text-brand-navy rounded-xs shadow-xs">
              {product.gsm} GSM
            </span>
          </div>

          <div className="absolute top-3 right-3 z-10">
            <span className="px-2 py-0.5 text-[10px] font-bold bg-[#101E30]/80 backdrop-blur-xs text-brand-canvas rounded-xs uppercase tracking-wider">
              {product.catalogueType === 'SAMPLE' ? '50 Pcs' : '500+ MOQ'}
            </span>
          </div>
        </Link>

        {/* Content Area */}
        <CardContent className="p-5 space-y-4">
          <div>
            <div className="flex items-center justify-between text-[11px] text-brand-slate mb-1">
              <span className="font-mono uppercase tracking-wider">
                {product.category?.name || 'Knitwear'}
              </span>
              <span className="font-mono text-[10px] text-brand-gold">
                ID: {product.slug.slice(0, 10).toUpperCase()}
              </span>
            </div>
            <Link href={`/catalogue/${product.slug}`}>
              <h3 className="font-serif text-lg font-semibold text-brand-navy group-hover:text-brand-gold transition-colors line-clamp-1">
                {product.title}
              </h3>
            </Link>
            <p className="text-xs text-brand-slate line-clamp-2 mt-1 font-light leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Specifications Breakdown */}
          <div className="pt-3 border-t border-brand-border text-xs space-y-2">
            <div className="flex justify-between items-center text-brand-slate">
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-brand-slate/70" />
                <span>Fabric</span>
              </span>
              <span className="font-medium text-brand-navy truncate max-w-[160px]">
                {product.fabricComposition}
              </span>
            </div>

            {sizes.length > 0 && (
              <div className="flex justify-between items-center text-brand-slate">
                <span className="flex items-center gap-1.5">
                  <Ruler className="w-3.5 h-3.5 text-brand-slate/70" />
                  <span>Sizes</span>
                </span>
                <span className="font-mono text-[11px] font-medium text-brand-navy truncate max-w-[160px]">
                  {sizes.join(', ')}
                </span>
              </div>
            )}

            {colors.length > 0 && (
              <div className="flex justify-between items-center text-brand-slate">
                <span className="flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-brand-slate/70" />
                  <span>Colors</span>
                </span>
                <span className="font-medium text-brand-navy truncate max-w-[160px]">
                  {colors.slice(0, 3).join(', ')}
                  {colors.length > 3 ? ` +${colors.length - 3}` : ''}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </div>

      {/* Footer / Actions Area */}
      <div className="p-5 pt-0 space-y-3">
        {/* Pricing Display */}
        <div className="flex items-center justify-between border-t border-brand-border pt-3">
          <span className="text-xs text-brand-slate">Commercial Rate:</span>
          {priceInfo.isEnquiry ? (
            <span className="text-xs font-semibold text-brand-slate italic">
              {priceInfo.text}
            </span>
          ) : (
            <span className="text-sm font-bold font-mono text-brand-navy">
              {priceInfo.text}
            </span>
          )}
        </div>

        {/* Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Link href={enquireUrl} className="w-full">
            <Button
              variant="primary"
              size="sm"
              className="w-full justify-center text-xs bg-[#101E30] hover:bg-brand-gold hover:text-brand-navy transition-colors"
              leftIcon={<MessageSquare className="w-3.5 h-3.5" />}
            >
              Enquire Now
            </Button>
          </Link>
          <Link href={`/catalogue/${product.slug}`} className="w-full">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-center text-xs border-brand-border hover:bg-brand-surface-alt"
              rightIcon={<ArrowRight className="w-3 h-3" />}
            >
              View Details
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
};
