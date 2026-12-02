import React from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';

export const AnnouncementBar: React.FC = () => {
  return (
    <aside aria-label="Announcement" className="bg-[#101E30] text-brand-canvas border-b border-[#191A1C] px-4 py-2 text-xs font-medium tracking-wide">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="hidden md:flex items-center gap-2 text-brand-gold">
          <Sparkles className="w-3.5 h-3.5" />
          <span className="uppercase tracking-wider font-semibold text-[11px]">
            Direct Mill Atelier &bull; Pre-Production Calibration
          </span>
        </div>

        <p className="mx-auto md:mx-0 text-center text-xs text-brand-canvas/90">
          <span>Premium Custom Apparel Manufacturing</span>
          <span className="text-brand-gold mx-2 font-light">|</span>
          <span>Sample Orders (Exactly 50 Pcs) &amp; Bulk Production (500+ Pcs MOQ)</span>
          <span className="text-brand-gold mx-2 font-light">|</span>
          <span className="text-brand-gold font-semibold">Direct B2B Sourcing</span>
        </p>

        <div className="hidden lg:flex items-center gap-4 text-[11px] text-brand-canvas/70">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-brand-gold" />
            <span>ISO 9001:2015</span>
          </div>
          <span className="text-brand-canvas/30">&bull;</span>
          <span>OEKO-TEX Standard 100</span>
        </div>
      </div>
    </aside>
  );
};
