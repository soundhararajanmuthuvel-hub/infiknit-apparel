import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Palette, Scissors, Layers, CheckCircle2, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { CustomDesignForm } from '@/components/custom-design/CustomDesignForm';
import { TechPackSubmissionForm } from '@/components/custom-design/TechPackSubmissionForm';

export const metadata = {
  title: 'Custom Apparel Manufacturing & Design Enquiry | InfiKnit Apparel',
  description:
    'B2B custom apparel manufacturing. Submit custom tech packs, Pantone colors, and artwork for sampling (50 pcs) or bulk production (500+ MOQ).'
};

export default function CustomDesignPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
      {/* 3.D Attractive Split-Screen Custom Design Enquiry */}
      <CustomDesignForm />

      {/* Authenticated Client Tech Pack System Portal */}
      <div className="space-y-6 pt-10 border-t border-brand-border">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="gold">Registered Client Portal</Badge>
            <span className="text-xs font-mono font-bold text-brand-navy bg-brand-surface-alt px-2.5 py-1 rounded-xs border border-brand-border">
              DIRECT PORTAL TOOLING
            </span>
          </div>
          <h3 className="text-2xl font-serif font-bold text-brand-navy">
            Existing Client Direct Tech Pack Submission
          </h3>
          <p className="text-xs text-brand-slate font-light leading-relaxed">
            Registered business clients can upload calibrated vector files, size breakdown matrices, and lock digital approval proofs directly to their order dashboard.
          </p>
        </div>

        <TechPackSubmissionForm />
      </div>

      {/* Embellishment & Manufacturing Capabilities */}
      <div className="space-y-6 pt-8 border-t border-brand-border">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-brand-gold block mb-1">
            Factory Standards
          </span>
          <h3 className="text-2xl font-serif font-bold text-brand-navy">
            Factory Manufacturing Capabilities
          </h3>
          <p className="text-xs text-brand-slate mt-1 font-light">
            Industrial machinery and processes deployed for high-precision apparel lines.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-white border border-brand-border rounded-xs space-y-3 shadow-xs">
            <div className="w-10 h-10 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center">
              <Palette className="w-5 h-5 text-brand-gold" />
            </div>
            <h4 className="font-serif font-bold text-base text-brand-navy">
              Printing &amp; Embellishments
            </h4>
            <p className="text-xs text-brand-slate leading-relaxed font-light">
              High-density plastisol, water-based discharge, silicone heat transfers, puff prints, and direct-to-garment (DTG) printing up to 12 colors.
            </p>
          </div>

          <div className="p-6 bg-white border border-brand-border rounded-xs space-y-3 shadow-xs">
            <div className="w-10 h-10 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center">
              <Scissors className="w-5 h-5 text-brand-gold" />
            </div>
            <h4 className="font-serif font-bold text-base text-brand-navy">
              Embroidery &amp; Badging
            </h4>
            <p className="text-xs text-brand-slate leading-relaxed font-light">
              Tajima multi-head computerized embroidery machines. 3D puff embroidery, tonal stitch logos, and laser-cut woven twill appliques.
            </p>
          </div>

          <div className="p-6 bg-white border border-brand-border rounded-xs space-y-3 shadow-xs">
            <div className="w-10 h-10 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center">
              <Layers className="w-5 h-5 text-brand-gold" />
            </div>
            <h4 className="font-serif font-bold text-base text-brand-navy">
              Custom Labels &amp; Trims
            </h4>
            <p className="text-xs text-brand-slate leading-relaxed font-light">
              Damask woven main labels, satin wash care labels, branded cotton drawcords with engraved metal aglets, and custom recycled hangtags.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
