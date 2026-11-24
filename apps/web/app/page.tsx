import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Shield, Layers, Factory, Ruler } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';

export default function HomePage() {
  return (
    <div className="space-y-16 sm:space-y-24 pb-16">
      {/* Hero Section */}
      <section className="relative pt-12 sm:pt-20 pb-16 sm:pb-24 bg-gradient-to-b from-brand-surface to-brand-canvas border-b border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FAF5EB] text-[#8C6B28] border border-[#E8D5B5] rounded-full text-xs font-semibold tracking-wide uppercase">
            <Shield className="w-3.5 h-3.5 text-[#8C6B28]" />
            <span>Official B2B Manufacturing Platform</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-brand-navy max-w-4xl mx-auto leading-tight">
            Precision Custom Apparel &amp; Knitwear Manufacturing
          </h1>

          <p className="text-base sm:text-lg text-brand-slate max-w-2xl mx-auto leading-relaxed">
            Engineered exclusively for corporate brands, private labels, and verified business buyers. Strictly enforced sample runs and industrial volume bulk manufacturing.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link href="/register">
              <Button size="lg" variant="primary" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Apply for Business Account
              </Button>
            </Link>
            <Link href="/custom-design">
              <Button size="lg" variant="outline">
                Submit Custom Design Brief
              </Button>
            </Link>
          </div>

          {/* Process Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-12 max-w-5xl mx-auto text-left">
            <div className="p-5 bg-brand-surface border border-brand-border rounded-sm shadow-xs space-y-2">
              <div className="w-8 h-8 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center font-bold text-sm">
                1
              </div>
              <h4 className="font-semibold text-brand-navy text-sm">Verified B2B Onboarding</h4>
              <p className="text-xs text-brand-slate leading-relaxed">
                Registration requires manual admin business verification before orders can be placed.
              </p>
            </div>

            <div className="p-5 bg-brand-surface border border-brand-border rounded-sm shadow-xs space-y-2">
              <div className="w-8 h-8 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center font-bold text-sm">
                2
              </div>
              <h4 className="font-semibold text-brand-navy text-sm">Design Proof Approval Gate</h4>
              <p className="text-xs text-brand-slate leading-relaxed">
                Every custom order requires client sign-off on the latest proof version before production begins.
              </p>
            </div>

            <div className="p-5 bg-brand-surface border border-brand-border rounded-sm shadow-xs space-y-2">
              <div className="w-8 h-8 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center font-bold text-sm">
                3
              </div>
              <h4 className="font-semibold text-brand-navy text-sm">Milestone Payment Security</h4>
              <p className="text-xs text-brand-slate leading-relaxed">
                50% advance unlocks factory production; 50% balance cleared before final goods dispatch.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* The Two Distinct Catalogues */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-semibold text-brand-navy tracking-tight">
            Two Segregated Catalogues
          </h2>
          <p className="text-sm text-brand-slate max-w-xl mx-auto">
            Sample products and bulk production orders operate under independent technical specifications and quantity rules.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Sample Catalogue Card */}
          <Card className="flex flex-col justify-between hover:border-brand-gold/60 transition-colors">
            <CardHeader>
              <div className="flex items-center justify-between">
                <Badge variant="gold">Physical Sampling</Badge>
                <span className="text-xs font-mono font-bold text-[#8C6B28] bg-[#FAF5EB] px-2.5 py-1 rounded-xs border border-[#E8D5B5]">
                  EXACTLY 50 PCS
                </span>
              </div>
              <CardTitle className="text-xl pt-2">Sample Products Catalogue</CardTitle>
              <CardDescription>
                Designed for pre-production quality, fabric drape, and fit verification across your team.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2 text-xs text-brand-navy/80">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Total quantity across all sizes &amp; colors must equal exactly 50 pieces</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Full access to factory fabric compositions (Combed Cotton, Terry, Pique)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Sample fees credited towards subsequent bulk production runs</span>
                </li>
              </ul>
              <div className="pt-4 border-t border-brand-border">
                <Link href="/catalogue/sample" className="w-full">
                  <Button variant="primary" size="md" className="w-full">
                    Explore Sample Catalogue
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Bulk Catalogue Card */}
          <Card className="flex flex-col justify-between hover:border-brand-gold/60 transition-colors">
            <CardHeader>
              <div className="flex items-center justify-between">
                <Badge variant="neutral">Volume Production</Badge>
                <span className="text-xs font-mono font-bold text-brand-navy bg-brand-surface-alt px-2.5 py-1 rounded-xs border border-brand-border">
                  MOQ 500+ PCS
                </span>
              </div>
              <CardTitle className="text-xl pt-2">Bulk Production Catalogue</CardTitle>
              <CardDescription>
                High-capacity industrial manufacturing with tiered volume pricing and custom branding.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2 text-xs text-brand-navy/80">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Minimum Order Quantity of at least 500 pieces per design run</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Tiered volume discounts (500-999, 1000-2499, 2500+ pieces)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Custom woven neck labels, screen printing, high-density embroidery</span>
                </li>
              </ul>
              <div className="pt-4 border-t border-brand-border">
                <Link href="/catalogue/bulk" className="w-full">
                  <Button variant="primary" size="md" className="w-full">
                    Explore Bulk Catalogue
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Design System & Base Component Verification Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pt-8 border-t border-brand-border">
        <div className="space-y-1">
          <Badge variant="info">Phase 1 Design System Harness</Badge>
          <h3 className="text-lg font-semibold text-brand-navy">Base UI Component Token Verification</h3>
          <p className="text-xs text-brand-slate">
            Clean rendering across 375px (mobile), 768px (tablet), and 1280px (desktop) viewports.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-brand-surface border border-brand-border rounded-sm space-y-2">
            <h5 className="text-xs font-semibold uppercase tracking-wider text-brand-slate">Buttons</h5>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="primary">Primary</Button>
              <Button size="sm" variant="secondary">Secondary</Button>
              <Button size="sm" variant="outline">Outline</Button>
            </div>
          </div>

          <div className="p-4 bg-brand-surface border border-brand-border rounded-sm space-y-2">
            <h5 className="text-xs font-semibold uppercase tracking-wider text-brand-slate">Badges</h5>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="success">Approved</Badge>
              <Badge variant="warning">Pending</Badge>
              <Badge variant="info">In Production</Badge>
              <Badge variant="danger">Rejected</Badge>
            </div>
          </div>

          <div className="p-4 bg-brand-surface border border-brand-border rounded-sm space-y-2">
            <h5 className="text-xs font-semibold uppercase tracking-wider text-brand-slate">Brand Colors</h5>
            <div className="flex gap-2">
              <div className="w-8 h-8 rounded-xs bg-brand-navy border border-black title='brand-navy'" />
              <div className="w-8 h-8 rounded-xs bg-brand-gold border border-brand-gold-hover title='brand-gold'" />
              <div className="w-8 h-8 rounded-xs bg-brand-canvas border border-brand-border title='brand-canvas'" />
              <div className="w-8 h-8 rounded-xs bg-brand-surface-alt border border-brand-border title='brand-surface-alt'" />
            </div>
          </div>

          <div className="p-4 bg-brand-surface border border-brand-border rounded-sm space-y-2">
            <h5 className="text-xs font-semibold uppercase tracking-wider text-brand-slate">Typography</h5>
            <p className="text-xs text-brand-navy font-bold">Lato Sans 700</p>
            <p className="text-xs text-brand-slate">Lato Sans 400 Regular</p>
            <p className="text-xs font-mono text-brand-navy">Consolas 012345</p>
          </div>
        </div>

        <Alert variant="info" title="Zero Retail Checkout Notice">
          InfiKnit Apparel operates strictly as a B2B manufacturer. Guest purchasing, retail shopping carts, and single-unit orders are disabled.
        </Alert>
      </section>
    </div>
  );
}
