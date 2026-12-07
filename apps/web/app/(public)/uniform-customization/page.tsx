import React from 'react';
import Link from 'next/link';
import { ArrowRight, Package, Boxes, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { UniformEnquiryForm } from '@/components/uniform/UniformEnquiryForm';

export const metadata = {
  title: 'Uniform Customization | InfiKnit Apparels — B2B Uniform Manufacturing',
  description:
    'Custom uniform manufacturing for businesses: Corporate, Staff, Industrial Workwear, Hospitality, Institutional, and Event Uniforms.'
};

const CATEGORIES = [
  { title: 'Corporate Uniforms', desc: 'Branded polos, shirts, and knitwear for corporate teams.' },
  { title: 'Staff Uniforms', desc: 'Consistent, durable daily-wear uniforms for retail and operations.' },
  { title: 'Industrial Workwear', desc: 'Heavy-duty knitted and workwear garments built for daily use.' },
  { title: 'Hospitality Uniforms', desc: 'Clean, presentable uniforms for hotels, cafes, and service teams.' },
  { title: 'School & Institutional Uniforms', desc: 'Standardized sizing and colourways for institutions.' },
  { title: 'Promotional & Event Uniforms', desc: 'Custom-branded apparel for corporate events and campaigns.' }
];

export default function UniformCustomizationPage() {
  return (
    <div className="bg-[#F8F6F0] text-[#101F30] pb-16">
      {/* Hero */}
      <section className="bg-[#101F30] text-white py-14 sm:py-20 border-b border-[#C9A04B]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <span className="inline-block px-3 py-1 bg-[#19273C] border border-[#C9A04B]/40 rounded-xs text-[10px] font-mono font-bold uppercase tracking-widest text-[#C9A04B]">
            B2B Uniform Program
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-white max-w-3xl leading-tight">
            Custom Uniform Manufacturing for Your Business
          </h1>
          <p className="text-sm sm:text-base text-white/80 max-w-2xl leading-relaxed">
            Explore customised uniform solutions tailored to your organisation&apos;s requirements, identity and team.
          </p>
        </div>
      </section>

      {/* Uniform Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
        <div className="space-y-1">
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#C9A04B]">Supported Programs</span>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#101F30]">Uniform Categories</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {CATEGORIES.map((c) => (
            <div key={c.title} className="bg-white border border-[#E2DFD8] rounded-xs p-5 space-y-2 shadow-xs">
              <h3 className="text-base font-bold text-[#101F30]">{c.title}</h3>
              <p className="text-xs text-[#101F30]/75 leading-relaxed">{c.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Sample vs Bulk */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2DFD8] rounded-xs p-6 space-y-2">
          <div className="flex items-center justify-between text-[#C9A04B] font-mono text-xs font-bold uppercase">
            <span>Sample Uniform Run</span>
            <Package className="w-5 h-5 text-[#101F30]" />
          </div>
          <div className="text-xl font-bold text-[#101F30]">Exactly 50 Pieces</div>
          <p className="text-xs text-[#101F30]/75">Evaluate fabric, fit, and logo embroidery before bulk rollout.</p>
        </div>
        <div className="bg-[#101F30] text-white border border-[#C9A04B]/40 rounded-xs p-6 space-y-2">
          <div className="flex items-center justify-between text-[#C9A04B] font-mono text-xs font-bold uppercase">
            <span>Bulk Uniform Production</span>
            <Boxes className="w-5 h-5 text-[#C9A04B]" />
          </div>
          <div className="text-xl font-bold text-white">Minimum 500 Pieces</div>
          <p className="text-xs text-white/80">Scalable commercial uniform manufacturing with custom branding.</p>
        </div>
      </section>

      {/* Uniform Enquiry Form */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <div className="flex items-center gap-2 text-[#101F30]">
          <ShieldCheck className="w-5 h-5 text-[#C9A04B]" />
          <h2 className="text-2xl font-serif font-bold">Request a Uniform Manufacturing Quote</h2>
        </div>
        <UniformEnquiryForm />
        <div className="text-center pt-4">
          <Link href="/catalogue/bulk">
            <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Browse Bulk Catalogue
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
