import React from 'react';
import Link from 'next/link';
import { Shield, Layers, Factory, CheckCircle2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export const metadata = {
  title: 'About InfiKnit Apparel | Industrial Knitwear Manufacturing',
  description: 'Learn about InfiKnit Apparel, our textile engineering standards, yarn sourcing, and B2B apparel production capabilities.'
};

export default function AboutPage() {
  return (
    <div className="space-y-16 sm:space-y-24 py-12 sm:py-16">
      {/* Page Header */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
        <span className="text-xs font-semibold tracking-wider text-brand-gold uppercase">
          Textile Engineering &amp; Tailoring
        </span>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold text-brand-navy tracking-tight max-w-3xl mx-auto">
          Industrial Custom Apparel Built for Demanding Brands
        </h1>
        <p className="text-base text-brand-slate max-w-2xl mx-auto leading-relaxed">
          InfiKnit Apparel delivers end-to-end knitwear manufacturing for private labels, institutional uniforms, and high-volume corporate clients across India.
        </p>
      </section>

      {/* Core Manufacturing Capabilities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 bg-brand-surface border border-brand-border rounded-sm space-y-3">
            <div className="w-10 h-10 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center">
              <Layers className="w-5 h-5 text-brand-gold" />
            </div>
            <h3 className="text-base font-semibold text-brand-navy">Premium Yarn Sourcing</h3>
            <p className="text-xs text-brand-slate leading-relaxed">
              We work with 100% combed compact cotton, ring-spun carded yarns, high-twist French terry, and double-knit pique fabrics ranging from 180 GSM to 450 GSM.
            </p>
          </div>

          <div className="p-6 bg-brand-surface border border-brand-border rounded-sm space-y-3">
            <div className="w-10 h-10 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center">
              <Factory className="w-5 h-5 text-brand-gold" />
            </div>
            <h3 className="text-base font-semibold text-brand-navy">High-Capacity Knitting</h3>
            <p className="text-xs text-brand-slate leading-relaxed">
              Circular knitting machines capable of tight gauge weaves, controlled loop construction, and strict dimensional stability before dyeing.
            </p>
          </div>

          <div className="p-6 bg-brand-surface border border-brand-border rounded-sm space-y-3">
            <div className="w-10 h-10 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center">
              <Shield className="w-5 h-5 text-brand-gold" />
            </div>
            <h3 className="text-base font-semibold text-brand-navy">Color Fastness &amp; Dyeing</h3>
            <p className="text-xs text-brand-slate leading-relaxed">
              AZO-free eco-reactive dyeing with high wash and rub fastness ratings (Grade 4+), low pilling finishes, and silicone softeners.
            </p>
          </div>

          <div className="p-6 bg-brand-surface border border-brand-border rounded-sm space-y-3">
            <div className="w-10 h-10 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-brand-gold" />
            </div>
            <h3 className="text-base font-semibold text-brand-navy">B2B Gate Security</h3>
            <p className="text-xs text-brand-slate leading-relaxed">
              Mandatory design proof sign-offs, zero-tolerance quantity rules (50 exact samples, 500 bulk MOQ), and locked revision histories.
            </p>
          </div>
        </div>
      </section>

      {/* Production Process Timeline */}
      <section className="bg-brand-surface-alt/60 py-16 border-y border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-semibold text-brand-navy tracking-tight">
              Our 5-Stage B2B Lifecycle
            </h2>
            <p className="text-xs sm:text-sm text-brand-slate">
              How InfiKnit guarantees consistency from initial tech pack to delivery dock.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 text-left">
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold text-brand-gold">STAGE 01</span>
              <h4 className="text-sm font-semibold text-brand-navy">Business Onboarding</h4>
              <p className="text-xs text-brand-slate leading-relaxed">
                Verification of business registration and tax credentials before quotation issuance.
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-mono font-bold text-brand-gold">STAGE 02</span>
              <h4 className="text-sm font-semibold text-brand-navy">Design Proof &amp; Lock</h4>
              <p className="text-xs text-brand-slate leading-relaxed">
                Factory proof generation (v1..vN). Production is locked until client approves the latest revision.
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-mono font-bold text-brand-gold">STAGE 03</span>
              <h4 className="text-sm font-semibold text-brand-navy">Advance Clearance</h4>
              <p className="text-xs text-brand-slate leading-relaxed">
                50% advance payment verified via UTR reference before fabric knitting begins.
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-mono font-bold text-brand-gold">STAGE 04</span>
              <h4 className="text-sm font-semibold text-brand-navy">Factory Processing</h4>
              <p className="text-xs text-brand-slate leading-relaxed">
                Knitting, cutting, high-density print/embroidery, finishing, and individual polybag packaging.
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-mono font-bold text-brand-gold">STAGE 05</span>
              <h4 className="text-sm font-semibold text-brand-navy">Balance &amp; Dispatch</h4>
              <p className="text-xs text-brand-slate leading-relaxed">
                Final 50% balance verified before goods leave our factory with tracked commercial dispatch.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Box */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <h2 className="text-2xl sm:text-3xl font-semibold text-brand-navy tracking-tight">
          Ready to Initiate Your Production Run?
        </h2>
        <p className="text-sm text-brand-slate max-w-xl mx-auto">
          Apply for an approved business account to request custom quotations and sample runs.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/register">
            <Button size="lg" variant="primary" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Apply for Business Account
            </Button>
          </Link>
          <Link href="/contact">
            <Button size="lg" variant="outline">
              Speak with Production Team
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
