import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { prisma } from '@infiknit/database';
import {
  ArrowRight,
  ShieldCheck,
  Layers,
  Sparkles,
  Scissors,
  CheckCircle2,
  Clock,
  Award,
  Factory,
  Package,
  Boxes,
  Truck,
  MessageSquare,
  HelpCircle
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { HeroBanner } from '@/components/home/HeroBanner';
import { DynamicHeroBanner } from '@/components/home/DynamicHeroBanner';
import { ManufacturingBenefits } from '@/components/home/ManufacturingBenefits';
import { CategoryCard } from '@/components/home/CategoryCard';
import { ProductCard } from '@/components/catalogue/ProductCard';

export const revalidate = 0; // dynamic server-rendered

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

  // Query published products for Featured Showcase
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

  // 8 Core Categories
  const categories = [
    {
      title: "Men's Knitwear & Polos",
      code: '01 / Menswear',
      subtitle: 'Crewnecks, Polos & Outerwear',
      href: '/shop?audience=MEN',
      badge: '180–240 GSM',
      image: '/catalog/stitch_asset_3.jpg'
    },
    {
      title: "Women's Fine Gauge Apparel",
      code: '02 / Womenswear',
      subtitle: 'Fitted Tees, Polos & Fleece',
      href: '/shop?audience=WOMEN',
      badge: '160–220 GSM',
      image: '/catalog/stitch_asset_4.jpg'
    },
    {
      title: "Boys' Premium Casuals",
      code: '03 / Junior Line',
      subtitle: 'Durable Everyday Knitwear',
      href: '/shop?audience=BOYS',
      badge: '220–280 GSM',
      image: '/catalog/stitch_asset_5.jpg'
    },
    {
      title: "Girls' Everyday Knits",
      code: '04 / Youth Line',
      subtitle: 'Soft Cotton Staples & Coordinates',
      href: '/shop?audience=GIRLS',
      badge: '200–260 GSM',
      image: '/catalog/stitch_asset_6.jpg'
    },
    {
      title: 'Pima & Mercerized Polos',
      code: '05 / Mercerized',
      subtitle: '220–260 GSM Pique Knit',
      href: '/shop?category=polo',
      badge: '210–230 GSM',
      image: '/catalog/stitch_asset_7.jpg'
    },
    {
      title: 'Heavy Oversized T-Shirts',
      code: '06 / Heavyweight',
      subtitle: 'Heavyweight 240+ GSM Jersey',
      href: '/shop?category=oversized',
      badge: '240–300 GSM',
      image: '/catalog/stitch_asset_8.jpg'
    },
    {
      title: 'Corporate Uniforms & Workwear',
      code: '07 / Enterprise',
      subtitle: 'Workwear & Institutional Apparel',
      href: '/shop?category=uniforms',
      badge: '200–260 GSM',
      image: '/catalog/stitch_asset_9.jpg'
    },
    {
      title: 'Fully Custom Knit Silhouettes',
      code: '08 / Bespoke Spec',
      subtitle: 'Full Tech Pack Manufacturing',
      href: '/custom-design',
      badge: 'Fully Custom',
      image: '/catalog/stitch_asset_10.jpg'
    }
  ];

  const manufacturingSteps = [
    {
      step: '01',
      title: 'Yarn Spinning & Knitting',
      desc: 'Sourcing 100% combed ringspun cotton and high-filament modal, circular knitted into single jersey, interlock, pique, and French terry.'
    },
    {
      step: '02',
      title: 'Eco-Reactive Dyeing',
      desc: 'OEKO-TEX certified reactive dyeing with bio-polishing and silicone softening for zero shrinkage and long-lasting colour fastness.'
    },
    {
      step: '03',
      title: 'Laser Cutting & Flatlock',
      desc: 'CNC pattern cutting for microscopic grain alignment and computer-guided 4-needle 6-thread flatlock stitching.'
    },
    {
      step: '04',
      title: 'Embellishment & Branding',
      desc: 'High-density screen printing, puff prints, tonal embroidery, and ultrasonic woven label application.'
    },
    {
      step: '05',
      title: 'AQL 2.5 Quality Inspection',
      desc: 'Independent 4-point fabric audits, dimensional tolerance testing, and needle detection before iron pressing.'
    },
    {
      step: '06',
      title: 'Packing & Direct Dispatch',
      desc: 'Individual biodegradable polybags, barcoded outer master cartons, and direct freight dispatch with tracking telemetry.'
    }
  ];

  const whyChooseUs = [
    {
      icon: <Factory className="w-5 h-5 text-brand-gold" />,
      title: 'Vertical Integrated Facility',
      desc: 'Complete control from raw yarn to finished garment packaging inside our Tamil Nadu manufacturing hub.'
    },
    {
      icon: <Award className="w-5 h-5 text-brand-gold" />,
      title: 'Certified International Quality',
      desc: 'Strict ISO 9001:2015 and OEKO-TEX Standard 100 compliance ensuring non-toxic, skin-safe, export-grade textiles.'
    },
    {
      icon: <Clock className="w-5 h-5 text-brand-gold" />,
      title: 'Predictable Production Lead Times',
      desc: 'Pre-production samples delivered in 10-14 days; commercial bulk orders fulfilled in 21-30 business days.'
    },
    {
      icon: <ShieldCheck className="w-5 h-5 text-brand-gold" />,
      title: 'Transparent Milestone Billing',
      desc: 'Verified 50% advance upon digital proof approval and 50% balance settlement upon production completion.'
    }
  ];

  return (
    <div className="space-y-12 sm:space-y-16 pb-16 bg-brand-canvas">
      {/* 7-10. LARGE PREMIUM HERO BANNER */}
      <DynamicHeroBanner banners={activeBanners} />

      {/* 11. MANUFACTURING BENEFITS STRIP */}
      <ManufacturingBenefits />

      {/* 12-13. EXPLORE OUR COLLECTIONS (MEN / WOMEN / BOYS / GIRLS / SPECIALTY) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-brand-border pb-4">
          <div className="space-y-1">
            <span className="text-xs font-bold font-mono tracking-widest uppercase text-brand-gold">
              Bespoke Mill Lines
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif text-brand-navy">
              Explore Our Collections
            </h2>
            <p className="text-xs sm:text-sm text-brand-slate font-light">
              Dedicated manufacturing categories engineered for international private labels, fashion houses, and corporate buyers.
            </p>
          </div>
          <Link
            href="/shop"
            className="text-xs font-semibold text-brand-navy hover:text-brand-gold flex items-center gap-1.5 transition-colors"
          >
            <span>Complete Mill Catalogue</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat) => (
            <CategoryCard
              key={cat.title}
              title={cat.title}
              code={cat.code}
              subtitle={cat.subtitle}
              href={cat.href}
              badge={cat.badge}
              image={cat.image}
            />
          ))}
        </div>
      </section>

      {/* 14. FEATURED APPAREL PRODUCTS */}
      {featuredProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-brand-border pb-4">
            <div className="space-y-1">
              <span className="text-xs font-bold font-mono tracking-widest uppercase text-brand-gold">
                Curated Mill Blanks
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif text-brand-navy">
                Featured Apparel Products
              </h2>
              <p className="text-xs sm:text-sm text-brand-slate font-light">
                Standardized production silhouettes ready for client tech pack customization.
              </p>
            </div>
            <Link
              href="/shop"
              className="text-xs font-semibold text-brand-navy hover:text-brand-gold flex items-center gap-1.5 transition-colors"
            >
              <span>View All Products</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} showPrices={false} />
            ))}
          </div>
        </section>
      )}

      {/* 15. CUSTOM APPAREL MANUFACTURING SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#101E30] text-brand-canvas rounded-xs border border-[#1E2C3F] p-8 sm:p-12 shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-brand-gold/15 text-brand-gold border border-brand-gold/30 rounded-xs text-[11px] font-semibold tracking-wider uppercase">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Bespoke OEM / ODM Atelier</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl text-brand-canvas leading-tight">
                Custom Apparel Manufacturing <br />
                <span className="italic font-normal text-brand-gold">From Concept to Finished Shipment</span>
              </h2>
              <p className="text-xs sm:text-sm text-brand-canvas/80 leading-relaxed font-light max-w-2xl">
                Have an original tech pack or proprietary cut? We build bespoke garments from ground up: specialized knitting patterns, custom collar rib gauges, individualized wash effects, and custom trims crafted exclusively for your label.
              </p>
              <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-brand-canvas/70">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-brand-gold" />
                  <span>Pattern Calibration &amp; 3D Grading</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-brand-gold" />
                  <span>Custom Pantone Color Lab Dips</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-brand-gold" />
                  <span>Woven Labels &amp; Branded Packaging</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3 justify-center">
              <Link href="/custom-design" className="w-full">
                <Button
                  variant="secondary"
                  size="lg"
                  className="w-full justify-center bg-brand-gold text-brand-navy font-bold hover:bg-[#B0883E] text-xs uppercase tracking-wider shadow-md"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Submit Tech Pack Brief
                </Button>
              </Link>
              <Link href="/contact?type=MANUFACTURING" className="w-full">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full justify-center border-brand-canvas/30 text-brand-canvas hover:bg-brand-canvas/10 text-xs uppercase tracking-wider"
                >
                  Schedule Technical Call
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 16. PRIVATE LABEL MANUFACTURING SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-brand-gold">
            Enterprise Solutions
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif text-brand-navy">
            Private Label Manufacturing Programs
          </h2>
          <p className="text-xs sm:text-sm text-brand-slate font-light">
            Turnkey OEM garment solutions designed for established fashion brands, corporate uniforms, and retail chains.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-white border border-brand-border rounded-xs space-y-3 shadow-xs hover:border-brand-gold transition-colors">
            <span className="text-xs font-mono font-bold text-brand-gold block">PROGRAM 01</span>
            <h4 className="font-serif font-bold text-lg text-brand-navy">Fashion &amp; Streetwear Brands</h4>
            <p className="text-xs text-brand-slate leading-relaxed font-light">
              Heavyweight 240–380 GSM combed cottons, boxy drop-shoulder fits, dense collar ribbings, vintage bio-washes, and luxury streetwear silhouettes.
            </p>
            <div className="pt-2 text-[11px] font-mono text-brand-navy font-semibold">
              Min Volume: 500 pcs/style
            </div>
          </div>

          <div className="p-6 bg-white border border-brand-border rounded-xs space-y-3 shadow-xs hover:border-brand-gold transition-colors">
            <span className="text-xs font-mono font-bold text-brand-gold block">PROGRAM 02</span>
            <h4 className="font-serif font-bold text-lg text-brand-navy">Corporate &amp; Executive Uniforms</h4>
            <p className="text-xs text-brand-slate leading-relaxed font-light">
              Mercerized pique knit polos, institutional blazers, wrinkle-resistant performance blends, and tonal corporate chest embroidery.
            </p>
            <div className="pt-2 text-[11px] font-mono text-brand-navy font-semibold">
              Min Volume: 500 pcs/style
            </div>
          </div>

          <div className="p-6 bg-white border border-brand-border rounded-xs space-y-3 shadow-xs hover:border-brand-gold transition-colors">
            <span className="text-xs font-mono font-bold text-brand-gold block">PROGRAM 03</span>
            <h4 className="font-serif font-bold text-lg text-brand-navy">Retail Chains &amp; Private Labels</h4>
            <p className="text-xs text-brand-slate leading-relaxed font-light">
              High-volume continuous manufacturing runs, standardized size distribution curves, custom heat-transfer neck labels, and carton barcoding.
            </p>
            <div className="pt-2 text-[11px] font-mono text-brand-navy font-semibold">
              Scale Volume: 2,500+ pcs/month
            </div>
          </div>
        </div>
      </section>

      {/* 17. SAMPLE AND BULK ORDER INFORMATION (DUAL RULES ARCHITECTURE) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-brand-gold">
            Source of Truth
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif text-brand-navy">
            Segregated Sample vs Bulk Orders
          </h2>
          <p className="text-xs sm:text-sm text-brand-slate font-light">
            Physical calibration and commercial volume production operate under separate quantity rules and workflows.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Sample Order Card */}
          <Card className="flex flex-col justify-between hover:border-brand-gold/60 transition-all shadow-sm bg-white">
            <CardHeader>
              <div className="flex items-center justify-between pb-2">
                <Badge variant="gold">Pre-Production Sampling</Badge>
                <span className="text-xs font-mono font-bold text-[#8C6B28] bg-[#FAF5EB] px-2.5 py-1 rounded-xs border border-[#E8D5B5]">
                  RULE: EXACTLY 50 PCS
                </span>
              </div>
              <CardTitle className="text-2xl font-serif">Sample Products Catalogue</CardTitle>
              <CardDescription>
                Designed for pre-production fabric evaluation, fit testing across sizing blocks, and brand approval.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              <ul className="space-y-2.5 text-xs text-brand-navy">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Total aggregate quantity across all sizes &amp; colors must equal exactly 50 pieces</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Authentic factory garment specs (GSM, stitching, pre-shrunk fabric)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Sampling fees credited towards subsequent bulk production orders</span>
                </li>
              </ul>
              <div className="pt-4 border-t border-brand-border">
                <Link href="/catalogue/sample" className="w-full">
                  <Button variant="primary" size="md" className="w-full justify-center bg-[#101E30] hover:bg-brand-gold hover:text-brand-navy text-xs uppercase tracking-wider font-semibold" rightIcon={<ArrowRight className="w-4 h-4" />}>
                    Explore Sample Catalogue (50 Pcs)
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Bulk Order Card */}
          <Card className="flex flex-col justify-between hover:border-brand-gold/60 transition-all shadow-sm bg-white">
            <CardHeader>
              <div className="flex items-center justify-between pb-2">
                <Badge variant="neutral">Commercial Manufacturing</Badge>
                <span className="text-xs font-mono font-bold text-brand-navy bg-brand-surface-alt px-2.5 py-1 rounded-xs border border-brand-border">
                  MOQ: AT LEAST 500 PCS
                </span>
              </div>
              <CardTitle className="text-2xl font-serif">Bulk Production Catalogue</CardTitle>
              <CardDescription>
                Commercial volume manufacturing with tiered quantity discounts, custom woven labels, and full branding.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              <ul className="space-y-2.5 text-xs text-brand-navy">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Minimum Order Quantity of 500 pieces per design run strictly enforced</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Tiered volume price schedules (500–999, 1000–2499, 2500+ units)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Custom private-label neck tags, wash care labels, and individual polybags</span>
                </li>
              </ul>
              <div className="pt-4 border-t border-brand-border">
                <Link href="/catalogue/bulk" className="w-full">
                  <Button variant="primary" size="md" className="w-full justify-center bg-[#101E30] hover:bg-brand-gold hover:text-brand-navy text-xs uppercase tracking-wider font-semibold" rightIcon={<ArrowRight className="w-4 h-4" />}>
                    Explore Bulk Production (500+ MOQ)
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* 18. MANUFACTURING PROCESS */}
      <section className="bg-white border-y border-brand-border py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-mono font-bold tracking-widest uppercase text-brand-gold">
              Factory Workflow
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif text-brand-navy">
              Our 6-Stage Manufacturing Process
            </h2>
            <p className="text-xs sm:text-sm text-brand-slate font-light">
              From raw fiber spinning to container dispatch, every garment passes our rigorous quality checkpoints.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {manufacturingSteps.map((s) => (
              <div key={s.step} className="p-6 bg-brand-surface-alt/40 border border-brand-border rounded-xs space-y-2 relative group hover:border-brand-gold transition-colors">
                <span className="text-xs font-mono font-bold text-brand-gold block">
                  STAGE {s.step}
                </span>
                <h4 className="font-serif font-bold text-base text-brand-navy">
                  {s.title}
                </h4>
                <p className="text-xs text-brand-slate leading-relaxed font-light">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 19. WHY CHOOSE INFIKNIT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-brand-gold">
            Direct Mill Advantage
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif text-brand-navy">
            Why Growing Brands Choose InfiKnit
          </h2>
          <p className="text-xs sm:text-sm text-brand-slate font-light">
            We bridge the gap between boutique flexibility and large-scale industrial textile efficiency.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {whyChooseUs.map((w, idx) => (
            <div key={idx} className="p-6 bg-white border border-brand-border rounded-xs space-y-3 shadow-xs hover:border-brand-gold transition-colors">
              <div className="p-2.5 bg-brand-surface-alt rounded-xs inline-block">
                {w.icon}
              </div>
              <h4 className="font-serif font-bold text-base text-brand-navy">
                {w.title}
              </h4>
              <p className="text-xs text-brand-slate font-light leading-relaxed">
                {w.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 20. CONTACT AND ENQUIRY CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#101E30] text-brand-canvas rounded-xs p-8 sm:p-12 border border-[#1E2C3F] flex flex-col md:flex-row items-center justify-between gap-8 shadow-xl">
          <div className="space-y-3 max-w-xl">
            <span className="text-xs font-mono font-bold tracking-widest uppercase text-brand-gold">
              Get Started Today
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif text-brand-canvas leading-tight">
              Ready to Manufacture Your Brand&apos;s Next Apparel Line?
            </h2>
            <p className="text-xs sm:text-sm text-brand-canvas/80 leading-relaxed font-light">
              Connect with our apparel production specialists for instant quotation estimates, fabric swatches, or factory visits.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            <Link href="/contact?type=BULK">
              <Button
                variant="secondary"
                size="lg"
                className="w-full sm:w-auto justify-center bg-brand-gold text-brand-navy font-bold hover:bg-[#B0883E] text-xs uppercase tracking-wider"
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Request Bulk Quotation
              </Button>
            </Link>
            <Link href="/contact">
              <Button
                variant="outline"
                size="lg"
                className="w-full sm:w-auto justify-center border-brand-canvas/30 text-brand-canvas hover:bg-brand-canvas/10 text-xs uppercase tracking-wider"
              >
                General Inquiry
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
