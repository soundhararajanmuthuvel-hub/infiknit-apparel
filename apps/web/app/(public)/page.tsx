import React from 'react';
import Link from 'next/link';
import { prisma } from '@infiknit/database';
import {
  ArrowRight,
  ShieldCheck,
  Factory,
  Package,
  Boxes,
  Truck,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { DynamicHeroBanner } from '@/components/home/DynamicHeroBanner';
import { ProductCard } from '@/components/catalogue/ProductCard';

export const revalidate = 0;

export default async function HomePage() {
  let activeBanners: any[] = [];
  try {
    activeBanners = await prisma.banner.findMany({
      where: { isEnabled: true, isDeleted: false },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }]
    });
  } catch (err) {
    console.error('Failed to load active banners:', err);
  }

  let featuredProducts: any[] = [];
  try {
    featuredProducts = await prisma.product.findMany({
      where: { isPublished: true },
      include: {
        category: true,
        material: true,
        variants: { where: { isActive: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        priceTiers: { orderBy: { minQuantity: 'asc' } }
      },
      orderBy: { createdAt: 'desc' },
      take: 4
    });
  } catch (err) {
    console.error('Failed to load featured products:', err);
  }

  const trustPillars = [
    { icon: Factory, title: 'Made in Tiruppur', desc: 'Direct knitwear manufacturing from India’s apparel hub.' },
    { icon: ShieldCheck, title: 'Quality Control', desc: 'Explicit batch QC inspection before any order dispatches.' },
    { icon: Sparkles, title: 'Ethical Manufacturing', desc: 'Responsible B2B production standards and transparent specs.' },
    { icon: Truck, title: 'Fast Dispatch', desc: 'Tracked pan-India and export-ready logistics.' }
  ];

  return (
    <div className="bg-white text-[#111827]">
      {activeBanners.length > 0 ? (
        <DynamicHeroBanner banners={activeBanners} />
      ) : (
        <section className="border-b border-[#E5E7EB] bg-[#F8FAFC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-7 space-y-6">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0F4C5C]">
                  Tiruppur, Tamil Nadu • Strictly B2B Apparel Manufacturing
                </p>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#111827] leading-[1.1]">
                  Precision Knitwear &amp; Custom Apparel. Built for Your Brand.
                </h1>
                <p className="text-base sm:text-lg text-[#6B7280] leading-relaxed max-w-2xl">
                  Partner directly with InfiKnit Apparel for 50-piece sample runs and 500+ MOQ bulk production. Register your business for wholesale pricing, color × size matrix ordering, and dedicated QC.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    href="/register"
                    className="inline-flex items-center px-6 py-3 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0c3d4a] transition-colors shadow-sm"
                  >
                    Request Access
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                  <Link
                    href="/shop"
                    className="inline-flex items-center px-6 py-3 rounded-lg border border-[#D1D5DB] bg-white text-[#111827] text-sm font-semibold hover:bg-[#F9FAFB] transition-colors"
                  >
                    Browse Catalog
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 sm:p-8 shadow-sm space-y-5">
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#0F4C5C]">
                      Manufacturing Tracks
                    </span>
                    <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-[#F0F7F8] text-[#0F4C5C]">
                      Direct Factory
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-4">
                      <p className="text-xs font-semibold text-[#6B7280] uppercase">Sample Run</p>
                      <p className="text-2xl font-bold text-[#111827] mt-1">50 pcs</p>
                      <p className="text-xs text-[#6B7280] mt-1">Exact fit &amp; fabric calibration</p>
                    </div>
                    <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-4">
                      <p className="text-xs font-semibold text-[#6B7280] uppercase">Bulk MOQ</p>
                      <p className="text-2xl font-bold text-[#111827] mt-1">500+</p>
                      <p className="text-xs text-[#6B7280] mt-1">Tiered volume pricing</p>
                    </div>
                  </div>
                  <ul className="space-y-2.5 text-xs text-[#374151] pt-1">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0F4C5C] shrink-0" />
                      <span>Color × Size matrix ordering with live GST breakdown</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0F4C5C] shrink-0" />
                      <span>50% advance / 50% balance verified UPI milestones</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0F4C5C] shrink-0" />
                      <span>Batch quality control before pan-India dispatch</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Trust Pillars */}
      <section className="border-b border-[#E5E7EB] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {trustPillars.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-[#F0F7F8] text-[#0F4C5C] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-[#111827]">{item.title}</h2>
                    <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sample vs Bulk Ordering */}
      <section className="bg-[#F8FAFC] border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0F4C5C]">Order Architecture</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-2">
              Two Dedicated Manufacturing Tracks
            </h2>
            <p className="text-sm text-[#6B7280] mt-2">
              Sample and Bulk orders are strictly separated to guarantee production accuracy and pricing integrity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F4C5C] bg-[#F0F7F8] px-3 py-1 rounded-full">
                  <Package className="w-3.5 h-3.5" /> Sample Catalogue
                </span>
                <span className="text-sm font-bold text-[#111827]">Exactly 50 Pieces</span>
              </div>
              <h3 className="text-xl font-bold text-[#111827]">Evaluate Fabric, Fit &amp; Finish</h3>
              <p className="text-sm text-[#6B7280] leading-relaxed">
                Ideal for brands and corporate buyers validating GSM, stitching, and sizing before committing to bulk production.
              </p>
              <ul className="space-y-2 text-xs text-[#374151] pt-2">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#0F4C5C]" /> Fixed total of exactly 50 pieces</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#0F4C5C]" /> Color × size matrix configuration</li>
              </ul>
              <div className="pt-3">
                <Link href="/catalogue/sample" className="inline-flex items-center text-sm font-semibold text-[#0F4C5C] hover:underline">
                  Explore Sample Catalogue <ArrowRight className="w-4 h-4 ml-1.5" />
                </Link>
              </div>
            </div>

            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F4C5C] bg-[#F0F7F8] px-3 py-1 rounded-full">
                  <Boxes className="w-3.5 h-3.5" /> Bulk Production
                </span>
                <span className="text-sm font-bold text-[#111827]">Minimum 500 Pieces</span>
              </div>
              <h3 className="text-xl font-bold text-[#111827]">Commercial Wholesale Manufacturing</h3>
              <p className="text-sm text-[#6B7280] leading-relaxed">
                Tiered wholesale pricing, custom branding, dedicated QC inspection, and offline UPI QR milestone settlement.
              </p>
              <ul className="space-y-2 text-xs text-[#374151] pt-2">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#0F4C5C]" /> Minimum Order Quantity (MOQ) of 500 pieces</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#0F4C5C]" /> Approved business pricing &amp; GST invoicing</li>
              </ul>
              <div className="pt-3">
                <Link href="/catalogue/bulk" className="inline-flex items-center text-sm font-semibold text-[#0F4C5C] hover:underline">
                  Explore Bulk Catalogue <ArrowRight className="w-4 h-4 ml-1.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      {featuredProducts.length > 0 && (
        <section className="bg-white border-b border-[#E5E7EB]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
            <div className="flex items-end justify-between mb-10 gap-4 flex-wrap">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0F4C5C]">Featured Styles</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-2">Latest Manufacturing Catalogue</h2>
              </div>
              <Link href="/shop" className="inline-flex items-center text-sm font-semibold text-[#0F4C5C] hover:underline">
                View Full Catalogue <ArrowRight className="w-4 h-4 ml-1.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
