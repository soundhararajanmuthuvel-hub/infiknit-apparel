import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@infiknit/database';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProductGallery } from '@/components/catalogue/ProductGallery';
import { ProductConfigurator } from '@/components/catalogue/ProductConfigurator';
import { ShieldCheck, Ruler, Layers, CheckCircle2, MessageSquare, ArrowRight, Sparkles } from 'lucide-react';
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
      category: true,
      material: true,
      images: {
        orderBy: { sortOrder: 'asc' }
      },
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

  const defaultImage = isSample
    ? '/catalog/stitch_asset_2.jpg'
    : '/catalog/stitch_asset_7.jpg';

  const displayImages = product.images.length > 0
    ? product.images.map((img: { url: string; altText: string | null; isPrimary: boolean }) => ({
        url: img.url,
        altText: img.altText,
        isPrimary: img.isPrimary
      }))
    : [{ url: defaultImage, altText: product.title, isPrimary: true }];

  const availableSizes = Array.from(new Set(product.variants.map((v: { size: string }) => v.size)));
  const availableColors = Array.from(new Set(product.variants.map((v: { colorName: string }) => v.colorName)));

  const productCode = product.slug.slice(0, 12).toUpperCase();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-brand-slate" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand-navy">Home</Link>
        <span className="text-brand-border">/</span>
        <Link href="/shop" className="hover:text-brand-navy">Products</Link>
        <span className="text-brand-border">/</span>
        <Link href={isSample ? '/catalogue/sample' : '/catalogue/bulk'} className="hover:text-brand-navy">
          {isSample ? 'Sample Catalogue' : 'Bulk Catalogue'}
        </Link>
        <span className="text-brand-border">/</span>
        <span className="text-brand-navy font-semibold truncate max-w-xs">{product.title}</span>
      </nav>

      {/* Product Main Display Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Column: Image Gallery with Thumbnails */}
        <div className="lg:col-span-6">
          <ProductGallery images={displayImages} title={product.title} />
        </div>

        {/* Right Column: Product Specs & Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F0F7F8] text-[#0F4C5C]">
                {isSample ? 'Sample Catalogue' : 'Bulk Production'}
              </span>
              <span className="text-xs font-mono font-bold text-[#111827] bg-[#F8FAFC] px-2.5 py-1 rounded border border-[#E5E7EB]">
                {isSample ? 'EXACTLY 50 PCS' : 'MOQ 500+ PCS'}
              </span>
              <span className="text-[11px] font-mono text-[#6B7280]">
                CODE: {productCode}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight">
              {product.title}
            </h1>

            <p className="text-sm text-[#6B7280] leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Key Specifications Grid */}
          <div className="grid grid-cols-2 gap-4 border-t border-b border-brand-border py-4 text-xs">
            <div className="space-y-1">
              <span className="text-brand-slate uppercase tracking-wider text-[11px] font-mono">Fabric Weight</span>
              <p className="font-mono font-bold text-base text-brand-navy">{product.gsm} GSM</p>
            </div>
            <div className="space-y-1">
              <span className="text-brand-slate uppercase tracking-wider text-[11px] font-mono">Composition</span>
              <p className="font-semibold text-brand-navy truncate">{product.fabricComposition}</p>
            </div>
          </div>

          {/* Available Sizes & Colours */}
          <div className="space-y-3">
            {availableSizes.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-brand-slate block">
                  Available Sizing Blocks
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {availableSizes.map((sz) => (
                    <span
                      key={sz}
                      className="px-2.5 py-1 text-xs font-mono font-semibold bg-white border border-brand-border rounded-xs text-brand-navy"
                    >
                      {sz}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {availableColors.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-brand-slate block">
                  Calibrated Mill Colours
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {availableColors.map((col) => (
                    <span
                      key={col}
                      className="px-2.5 py-1 text-xs font-medium bg-brand-surface-alt border border-brand-border rounded-xs text-brand-navy"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Volume Price Schedule (For Bulk) */}
          {!isSample && product.priceTiers.length > 0 && (
            <div className="space-y-2 border-t border-brand-border pt-4">
              <span className="text-[11px] font-mono uppercase tracking-wider text-brand-slate block">
                Tiered Volume Pricing (MOQ 500+)
              </span>
              <div className="border border-brand-border rounded-xs overflow-hidden text-xs">
                <div className="bg-brand-surface-alt px-4 py-2 font-semibold text-brand-slate border-b border-brand-border flex justify-between">
                  <span>Order Quantity Tier</span>
                  <span>Unit Rate (Excl. Tax)</span>
                </div>
                <div className="divide-y divide-brand-border bg-white">
                  {product.priceTiers.map((tier) => (
                    <div key={tier.id} className="px-4 py-2 flex justify-between text-brand-navy font-mono">
                      <span>
                        {tier.minQuantity}
                        {tier.maxQuantity ? ` - ${tier.maxQuantity}` : '+'} units
                      </span>
                      <span className="font-bold text-brand-gold">{formatINR(tier.unitPrice.toString())}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Primary Action Buttons */}
          <div className="space-y-2.5 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link href={`/contact?product=${encodeURIComponent(product.title)}&type=BULK`} className="w-full">
                <Button
                  variant="primary"
                  size="md"
                  className="w-full justify-center bg-[#101E30] hover:bg-brand-gold hover:text-brand-navy text-xs uppercase tracking-wider font-bold py-2.5 shadow-sm"
                  leftIcon={<MessageSquare className="w-4 h-4" />}
                >
                  Enquire Now
                </Button>
              </Link>
              <Link href="/contact?type=BULK" className="w-full">
                <Button
                  variant="secondary"
                  size="md"
                  className="w-full justify-center bg-brand-gold hover:bg-[#B0883E] text-brand-navy text-xs uppercase tracking-wider font-bold py-2.5"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Request Bulk Quote
                </Button>
              </Link>
            </div>
            <Link href="/catalogue/sample" className="block w-full">
              <Button
                variant="outline"
                size="md"
                className="w-full justify-center text-xs uppercase tracking-wider border-brand-border text-brand-navy hover:bg-brand-surface-alt"
              >
                Order Pre-Production Sample Run (50 Pcs)
              </Button>
            </Link>
          </div>

          {/* Customization Options Strip */}
          <div className="p-4 bg-brand-surface-alt border border-brand-border rounded-xs space-y-2 text-xs">
            <div className="flex items-center gap-2 text-brand-gold font-semibold uppercase text-[11px] tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Customization &amp; Private Label Options</span>
            </div>
            <p className="text-brand-slate font-light leading-relaxed">
              Compatible with custom neck tags, wash care labels, high-density screen printing, puff prints, embroidery, and individual branded polybag packaging.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Size/Color Breakdown Configurator (Preserved Working Feature) */}
      <div className="pt-8 border-t border-brand-border space-y-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-brand-gold block mb-1">
            Order Configuration
          </span>
          <h3 className="font-serif text-2xl font-semibold text-brand-navy">
            Configure Size &amp; Quantity Matrix
          </h3>
          <p className="text-xs text-brand-slate font-light mt-0.5">
            {isSample
              ? 'Select your variant quantities. Total aggregate quantity must equal exactly 50 pieces.'
              : 'Select your variant quantities. Total aggregate quantity must equal at least 500 pieces (MOQ).'}
          </p>
        </div>

        <ProductConfigurator
          product={{
            id: product.id,
            slug: product.slug,
            title: product.title,
            catalogueType: product.catalogueType,
            basePrice: product.basePrice.toString(),
            variants: product.variants.map((v) => ({
              id: v.id,
              sku: v.sku,
              size: v.size,
              colorName: v.colorName,
              colorHex: v.colorHex,
              priceAdjustment: Number(v.priceAdjustment)
            })),
            priceTiers: product.priceTiers.map((t) => ({
              id: t.id,
              orderType: t.orderType,
              size: t.size,
              minQuantity: t.minQuantity,
              maxQuantity: t.maxQuantity,
              unitPrice: t.unitPrice.toString()
            }))
          }}
        />
      </div>
    </div>
  );
}
