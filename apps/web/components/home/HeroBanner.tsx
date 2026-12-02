import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Sparkles, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export const HeroBanner: React.FC = () => {
  return (
    <section className="relative bg-[#101E30] text-brand-canvas overflow-hidden border-b border-[#1E2C3F]">
      {/* Background Micro Grid */}
      <div className="absolute inset-0 bg-[radial-gradient(#C59B4B_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.06] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#101E30] via-[#101E30]/95 to-[#19273C]/80 pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Editorial Headline & Actions */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 bg-[#FAF5EB]/10 text-brand-gold border border-brand-gold/30 rounded-xs text-xs font-semibold tracking-wider uppercase backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5 text-brand-gold" />
              <span>Global B2B Textile &amp; Knitwear Atelier</span>
            </div>

            <div className="space-y-4">
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-brand-canvas leading-[1.08] tracking-tight">
                CRAFTED FOR <br />
                <span className="italic font-normal text-brand-gold">YOUR BRAND.</span>
              </h1>
              <p className="text-base sm:text-lg text-brand-canvas/90 max-w-xl leading-relaxed font-light">
                Premium Custom Apparel Manufacturing for Growing Businesses.
              </p>
              <p className="text-xs sm:text-sm text-brand-canvas/60 max-w-lg leading-relaxed">
                From proprietary ringspun knits to enterprise volume delivery. Strict sample calibration at exactly 50 pieces and commercial production scaling from 500+ pieces MOQ.
              </p>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
              <Link href="/shop">
                <Button
                  size="lg"
                  variant="secondary"
                  className="w-full sm:w-auto text-brand-navy font-bold px-8 bg-brand-gold hover:bg-[#B0883E] shadow-md text-xs uppercase tracking-wider"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Explore Collection
                </Button>
              </Link>
              <Link href="/contact?type=BULK">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto border-brand-canvas/30 text-brand-canvas hover:bg-brand-canvas/10 hover:text-white text-xs uppercase tracking-wider"
                >
                  Request Bulk Quote
                </Button>
              </Link>
            </div>

            {/* Authority Indicators */}
            <div className="pt-4 flex flex-wrap items-center gap-6 text-xs text-brand-canvas/60 font-medium">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-brand-gold" />
                <span>ISO 9001:2015 Registered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-brand-gold" />
                <span>OEKO-TEX Class I Certified</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-brand-gold" />
                <span>Direct Mill Sourcing</span>
              </div>
            </div>
          </div>

          {/* Right Column: Campaign Editorial Hero Visual */}
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/5] w-full rounded-md overflow-hidden shadow-2xl border border-[#2B3B52] bg-[#19273C]">
              <Image
                src="/catalog/stitch_asset_2.jpg"
                alt="Editorial knitwear atelier showcase"
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 480px"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#101E30]/90 via-transparent to-transparent opacity-80" />

              {/* Floating Mill Telemetry Tag */}
              <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xs bg-[#101E30]/90 backdrop-blur-md border border-brand-canvas/10 shadow-lg flex items-center justify-between text-brand-canvas">
                <div className="space-y-0.5">
                  <span className="text-[10px] tracking-widest text-brand-gold uppercase font-mono font-semibold block">
                    Verified Sample Blank
                  </span>
                  <span className="text-sm font-serif font-bold text-white block">
                    IK-220 Heavyweight Pima
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-mono text-sm font-bold text-brand-gold block">
                    240 GSM
                  </span>
                  <span className="text-[10px] text-brand-canvas/70 font-light block">
                    Zero-Twist Ringspun
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
