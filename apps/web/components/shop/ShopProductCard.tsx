import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { getCatalogueBadgeInfo, formatProductPrice } from '@infiknit/shared';
import { ArrowRight, MessageSquare, Layers, Ruler, Palette } from 'lucide-react';

export interface ShopProductCardProps {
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
  showPrices: boolean;
}

export const ShopProductCard: React.FC<ShopProductCardProps> = ({ product, showPrices }) => {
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
    <Card className="flex flex-col justify-between overflow-hidden group hover:shadow-md hover:border-brand-gold/60 transition-all duration-200 bg-white">
      <div>
        {/* Product Image Container */}
        <div className="relative w-full h-56 bg-brand-surface-alt/80 border-b border-brand-border flex items-center justify-center overflow-hidden">
          {primaryImage?.url ? (
            <Image
              src={primaryImage.url}
              alt={primaryImage.altText || product.title}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-brand-slate/40 p-6 text-center">
              <Layers className="w-12 h-12 mb-2 stroke-[1.2]" />
              <span className="text-xs font-mono tracking-wider uppercase">InfiKnit Apparel</span>
            </div>
          )}

          {/* Type Badge */}
          <div className="absolute top-3 left-3 z-10">
            <span
              className={`inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-xs shadow-xs border ${badgeInfo.badgeClass}`}
            >
              {badgeInfo.label}
            </span>
          </div>

          {/* GSM Callout */}
          <div className="absolute top-3 right-3 z-10 bg-brand-navy/90 backdrop-blur-xs text-brand-canvas text-[11px] font-mono px-2 py-0.5 rounded-xs">
            {product.gsm} GSM
          </div>
        </div>

        <CardContent className="p-5 space-y-4">
          {/* Category & Title */}
          <div className="space-y-1.5">
            {product.category?.name && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-brand-slate">
                {product.category.name}
              </span>
            )}
            <Link
              href={`/catalogue/${product.slug}`}
              className="block group-hover:text-brand-gold transition-colors focus:outline-none focus:ring-1 focus:ring-brand-gold rounded-xs"
            >
              <h3 className="text-base font-semibold text-brand-navy line-clamp-1">
                {product.title}
              </h3>
            </Link>
            <p className="text-xs text-brand-slate line-clamp-2 leading-relaxed">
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
              className="w-full justify-center text-xs"
              leftIcon={<MessageSquare className="w-3.5 h-3.5" />}
            >
              Enquire
            </Button>
          </Link>
          <Link href={`/catalogue/${product.slug}`} className="w-full">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-center text-xs"
              rightIcon={<ArrowRight className="w-3 h-3" />}
            >
              Details
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
};
