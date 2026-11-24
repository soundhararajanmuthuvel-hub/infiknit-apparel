import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Palette, Scissors, Layers, CheckCircle2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';

export const metadata = {
  title: 'Custom Manufacturing | InfiKnit Apparel',
  description: 'B2B custom apparel manufacturing. Submit custom tech packs, Pantone colors, and artwork for sampling (50 pcs) or bulk production (500+ MOQ).'
};

export default function CustomDesignPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      {/* Header */}
      <div className="max-w-3xl space-y-3">
        <div className="flex items-center gap-2">
          <Badge variant="gold">B2B Custom Production</Badge>
          <span className="text-xs font-mono font-bold text-brand-navy bg-brand-surface-alt px-2.5 py-1 rounded-xs border border-brand-border">
            TECH PACK TO FACTORY
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold text-brand-navy tracking-tight">
          Custom Garment Manufacturing &amp; Embellishment
        </h1>
        <p className="text-sm text-brand-slate leading-relaxed">
          Full-package private label development. Upload your CAD drawings, vector artwork, embroidery stitch files, and measurement specs for factory tooling.
        </p>
      </div>

      <Alert variant="info" title="Custom Order Workflow Requirements">
        All custom design orders require an approved business account. Custom sampling is subject to the <strong>50-piece exact rule</strong>; full bulk production requires an MOQ of <strong>at least 500 pieces per design</strong>. Factory production will not commence until the digital design proof is locked and approved.
      </Alert>

      {/* Embellishment & Manufacturing Techniques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="p-6 bg-brand-surface border border-brand-border rounded-sm space-y-3">
          <div className="w-10 h-10 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center">
            <Palette className="w-5 h-5 text-brand-gold" />
          </div>
          <h3 className="text-base font-semibold text-brand-navy">Screen &amp; Digital Printing</h3>
          <p className="text-xs text-brand-slate leading-relaxed">
            Plastisol, water-based discharge, high-density puff, reflective inks, and direct-to-garment (DTG) printing with Pantone color matching.
          </p>
        </div>

        <div className="p-6 bg-brand-surface border border-brand-border rounded-sm space-y-3">
          <div className="w-10 h-10 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center">
            <Scissors className="w-5 h-5 text-brand-gold" />
          </div>
          <h3 className="text-base font-semibold text-brand-navy">High-Density Embroidery</h3>
          <p className="text-xs text-brand-slate leading-relaxed">
            Multi-head Tajima embroidery machines for 3D foam puff embroidery, flat satin stitch, chain stitch, and felt appliqué patches.
          </p>
        </div>

        <div className="p-6 bg-brand-surface border border-brand-border rounded-sm space-y-3">
          <div className="w-10 h-10 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center">
            <Layers className="w-5 h-5 text-brand-gold" />
          </div>
          <h3 className="text-base font-semibold text-brand-navy">Custom Trims &amp; Labeling</h3>
          <p className="text-xs text-brand-slate leading-relaxed">
            Damask woven neck labels, satin wash care tags, custom die-cut hangtags, engraved drawcord aglets, and customized polybags.
          </p>
        </div>
      </div>

      {/* CTA Box */}
      <div className="p-8 bg-brand-surface border border-brand-border rounded-sm shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1 text-center md:text-left">
          <h3 className="text-lg font-semibold text-brand-navy">Submit Your Tech Pack or Request a Quotation</h3>
          <p className="text-xs text-brand-slate">
            Registered businesses can submit vector PDFs and receive itemized quotations within 24 hours.
          </p>
        </div>

        <div className="flex gap-3">
          <Link href="/register">
            <Button variant="primary" size="md" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              Register Business Account
            </Button>
          </Link>
          <Link href="/contact">
            <Button variant="outline" size="md">
              Contact Production Team
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
