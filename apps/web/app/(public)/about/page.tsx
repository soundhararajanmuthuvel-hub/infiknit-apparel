import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  CheckCircle2,
  Layers,
  ShieldCheck,
  Sparkles,
  Boxes,
  Package,
  Compass
} from 'lucide-react';
import { Button } from '@/components/ui/Button';

export const metadata = {
  title: 'About Us | InfiKnit Apparels — B2B Knitted Apparel Manufacturing',
  description:
    'InfiKnit Apparels is a B2B knitted apparel manufacturing partner offering 50-piece sample development and 500+ MOQ bulk production.'
};

const CATEGORIES = [
  {
    title: 'Menswear',
    image: '/catalog/stitch_asset_2.jpg',
    items: ['Polo T-shirts', 'Casual T-shirts', 'Knitwear', 'Custom apparel']
  },
  {
    title: 'Womenswear',
    image: '/catalog/stitch_asset_3.jpg',
    items: ['Fashion knitwear', 'Tops', 'Custom garments']
  },
  {
    title: 'Kidswear',
    image: '/catalog/stitch_asset_4.jpg',
    items: ["Children's knitted apparel", 'Casual clothing', 'Custom collections']
  },
  {
    title: 'Corporate & Workwear',
    image: '/catalog/stitch_asset_5.jpg',
    items: ['Corporate uniforms', 'Workwear', 'Custom-branded apparel']
  },
  {
    title: 'Private Label Apparel',
    image: '/catalog/stitch_asset_6.jpg',
    items: ['Brand-specific garments', 'Custom labels', 'Custom packaging options']
  }
];

const STAGES = [
  {
    num: '01',
    title: 'Product Development',
    desc: 'Understanding customer requirements, garment designs and specifications.'
  },
  {
    num: '02',
    title: 'Yarn & Fabric Selection',
    desc: 'Selecting appropriate fabric and material specifications for the product.'
  },
  {
    num: '03',
    title: 'Knitting & Fabric Processing',
    desc: 'Developing knitted fabric according to the approved requirements.'
  },
  {
    num: '04',
    title: 'Garment Manufacturing',
    desc: 'Cutting, stitching and garment construction.'
  },
  {
    num: '05',
    title: 'Quality Inspection',
    desc: 'Checking garment specifications, workmanship and finishing.'
  },
  {
    num: '06',
    title: 'Packing & Dispatch',
    desc: 'Preparing approved finished garments for dispatch.'
  }
];

const CAPABILITIES = [
  'Custom apparel development',
  'Fabric and GSM specifications',
  'Custom colours and garment details',
  'Branding and labelling options',
  'Size and colour configurations',
  'Bulk manufacturing enquiries',
  'Sample development'
];

const BENEFITS = [
  {
    title: 'Custom Apparel Solutions',
    desc: 'Tailored knitted garment development aligned with your brand brief and technical specifications.'
  },
  {
    title: 'Clear Manufacturing Specifications',
    desc: 'Structured fabric, GSM, sizing, and colourway documentation before production begins.'
  },
  {
    title: 'Sample-to-Bulk Workflow',
    desc: 'Evaluate physical quality with 50-piece sample runs before scaling to 500+ MOQ bulk production.'
  },
  {
    title: 'Private Label Opportunities',
    desc: 'Custom neck labels, hangtags, and brand-specific packaging options for growing labels.'
  },
  {
    title: 'Quality-Focused Production',
    desc: 'Specification checks, workmanship review, and finishing inspection across every stage.'
  },
  {
    title: 'Business-Oriented Support',
    desc: 'Dedicated B2B coordination from initial enquiry and quotation through dispatch.'
  }
];

export default function AboutPage() {
  return (
    <div className="bg-[#F8F6F0] text-[#101F30]">
      {/* Hero Section */}
      <section className="relative w-full h-[320px] sm:h-[420px] lg:h-[450px] bg-[#101F30] overflow-hidden">
        <Image
          src="/brand/about-facility.jpg"
          alt="InfiKnit Apparels manufacturing facility"
          fill
          className="object-cover object-center"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#101F30]/60 via-[#101F30]/45 to-[#101F30]/75 flex flex-col items-center justify-center text-center px-4">
          <span className="text-[11px] sm:text-xs font-mono font-bold uppercase tracking-widest text-[#C9A04B] mb-2">
            OUR MANUFACTURING FACILITY
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-[#F8F6F0] leading-tight max-w-3xl">
            Built for Quality. Designed for Your Brand.
          </h1>
          <p className="mt-3 text-xs sm:text-sm text-[#F8F6F0]/90 max-w-2xl leading-relaxed">
            Discover the manufacturing foundation behind InfiKnit Apparels and our commitment to knitted apparel solutions.
          </p>
        </div>
      </section>

      {/* Section 1 — Company Introduction */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="relative h-72 sm:h-88 rounded-xs overflow-hidden border border-[#E2DFD8] shadow-sm">
              <Image
                src="/catalog/stitch_asset_7.jpg"
                alt="Knitted fabric and garment craftsmanship"
                fill
                className="object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-7 space-y-4">
            <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#C9A04B]">
              Who We Are
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#101F30]">
              Dedicated B2B Knitted Apparel Manufacturing
            </h2>
            <p className="text-sm text-[#101F30]/80 leading-relaxed">
              We specialise in knitted apparel manufacturing, bringing together product development, garment customisation and production capabilities to support businesses looking to create and grow their own clothing collections.
            </p>
            <p className="text-sm text-[#101F30]/80 leading-relaxed">
              From initial design concepts to finished garments, our focus is on product quality, consistent specifications and reliable manufacturing coordination. We work with businesses that value thoughtful design, dependable production and long-term manufacturing partnerships.
            </p>
          </div>
        </div>
      </section>

      {/* Section 2 — What We Manufacture */}
      <section className="bg-white border-y border-[#E2DFD8] py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#C9A04B]">
              What We Manufacture
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#101F30]">
              Manufacturing Solutions for Every Brand.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {CATEGORIES.map((cat) => (
              <div
                key={cat.title}
                className="bg-[#F8F6F0] border border-[#E2DFD8] rounded-xs overflow-hidden hover:border-[#C9A04B] transition-colors flex flex-col"
              >
                <div className="relative h-44 w-full">
                  <Image src={cat.image} alt={cat.title} fill className="object-cover" />
                </div>
                <div className="p-4 space-y-2 flex-1">
                  <h3 className="text-sm font-bold text-[#101F30]">{cat.title}</h3>
                  <ul className="space-y-1 text-xs text-[#101F30]/75">
                    {cat.items.map((item) => (
                      <li key={item} className="flex items-center gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-[#C9A04B]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3 — Our Manufacturing Approach */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-10">
        <div className="max-w-2xl space-y-2">
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#C9A04B]">
            Our Manufacturing Approach
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#101F30]">
            From Concept to Finished Garment.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {STAGES.map((stage) => (
            <div
              key={stage.num}
              className="bg-white border border-[#E2DFD8] rounded-xs p-6 space-y-2.5 shadow-xs hover:border-[#C9A04B] transition-colors"
            >
              <span className="inline-block font-mono text-xs font-bold text-[#C9A04B] bg-[#101F30] px-2.5 py-1 rounded-xs">
                {stage.num}
              </span>
              <h3 className="text-base font-bold text-[#101F30]">{stage.title}</h3>
              <p className="text-xs text-[#101F30]/75 leading-relaxed">{stage.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4 & 5 — Capabilities & Quality Commitment */}
      <section className="bg-[#101F30] text-white py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#C9A04B]">
              Our Manufacturing Capabilities
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white">
              Built Around Your Brand Requirements.
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              {CAPABILITIES.map((cap) => (
                <li key={cap} className="flex items-center gap-2 text-white/90">
                  <CheckCircle2 className="w-4 h-4 text-[#C9A04B] shrink-0" />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#19273C] border border-[#C9A04B]/30 rounded-xs p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-[#C9A04B]">
              <ShieldCheck className="w-5 h-5" />
              <span className="text-xs font-mono font-bold uppercase tracking-widest">
                Our Quality Commitment
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-serif font-bold text-white">
              Quality in Every Detail.
            </h3>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              At InfiKnit Apparels, we understand that every garment represents our customer&apos;s brand. We place importance on clear product specifications, sample evaluation, production coordination and quality checks throughout the manufacturing process.
            </p>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              Our goal is to help businesses receive apparel that meets their agreed requirements and brand expectations.
            </p>
          </div>
        </div>
      </section>

      {/* Section 6 — Sample vs Bulk Business Model */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-10">
        <div className="max-w-2xl space-y-2">
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#C9A04B]">
            Our Business Model
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#101F30]">
            Flexible Sampling. Scalable Production.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E2DFD8] rounded-xs p-6 sm:p-8 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#C9A04B]">
                Sample Manufacturing
              </span>
              <Package className="w-5 h-5 text-[#101F30]" />
            </div>
            <div className="text-2xl font-bold text-[#101F30]">Exactly 50 Pieces</div>
            <ul className="space-y-2 text-xs text-[#101F30]/80">
              <li>• Pre-production product evaluation</li>
              <li>• Design and specification confirmation</li>
              <li>• Sample enquiry workflow</li>
            </ul>
            <Link href="/catalogue/sample" className="inline-block pt-2">
              <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Explore Sample Catalogue
              </Button>
            </Link>
          </div>

          <div className="bg-[#101F30] text-white border border-[#C9A04B]/40 rounded-xs p-6 sm:p-8 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#C9A04B]">
                Bulk Manufacturing
              </span>
              <Boxes className="w-5 h-5 text-[#C9A04B]" />
            </div>
            <div className="text-2xl font-bold text-white">Minimum 500 Pieces</div>
            <ul className="space-y-2 text-xs text-white/80">
              <li>• Commercial production enquiries</li>
              <li>• Custom product specifications</li>
              <li>• Private-label manufacturing enquiries</li>
            </ul>
            <Link href="/catalogue/bulk" className="inline-block pt-2">
              <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Explore Bulk Catalogue
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Section 7 — Why Choose InfiKnit */}
      <section className="bg-white border-y border-[#E2DFD8] py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#C9A04B]">
              Why Choose InfiKnit
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#101F30]">
              A Manufacturing Partner That Understands Your Brand.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {BENEFITS.map((b) => (
              <div key={b.title} className="bg-[#F8F6F0] border border-[#E2DFD8] rounded-xs p-5 space-y-2">
                <div className="flex items-center gap-2 text-[#101F30]">
                  <Sparkles className="w-4 h-4 text-[#C9A04B]" />
                  <h3 className="text-sm font-bold">{b.title}</h3>
                </div>
                <p className="text-xs text-[#101F30]/75 leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 8 — Partnership CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="bg-[#101F30] text-white rounded-xs p-8 sm:p-12 text-center space-y-5 border border-[#C9A04B]/30">
          <Compass className="w-8 h-8 text-[#C9A04B] mx-auto" />
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white">
            Let&apos;s Build Your Next Apparel Collection.
          </h2>
          <p className="text-xs sm:text-sm text-white/80 max-w-2xl mx-auto leading-relaxed">
            Whether you are launching a new clothing label, expanding an existing collection or sourcing custom apparel for your business, InfiKnit Apparels is ready to discuss your manufacturing requirements.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/contact">
              <Button variant="secondary" size="md" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Request a Bulk Quote
              </Button>
            </Link>
            <Link href="/shop">
              <Button variant="outline" size="md" className="border-white/30 text-white hover:bg-white/10" leftIcon={<Layers className="w-4 h-4" />}>
                Explore Our Products
              </Button>
            </Link>
            <Link href="/contact">
              <Button variant="outline" size="md" className="border-white/30 text-white hover:bg-white/10">
                Contact Our Team
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
