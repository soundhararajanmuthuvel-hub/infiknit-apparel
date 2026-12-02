import React from 'react';
import { Layers, CheckCircle2, ShieldCheck, Cpu } from 'lucide-react';

export const ManufacturingBenefits: React.FC = () => {
  const benefits = [
    {
      icon: <Layers className="w-5 h-5 text-brand-gold" />,
      title: 'Yarn Composition',
      subtitle: '100% Combed Ringspun & French Terry (180–320 GSM)'
    },
    {
      icon: <CheckCircle2 className="w-5 h-5 text-brand-gold" />,
      title: 'Exact Sample Calibration',
      subtitle: 'Strict 50-Pc Pre-Production Calibration Protocol'
    },
    {
      icon: <Cpu className="w-5 h-5 text-brand-gold" />,
      title: 'Commercial Volume Scale',
      subtitle: '500-Pc Commercial Production MOQ for Private Labels'
    },
    {
      icon: <ShieldCheck className="w-5 h-5 text-brand-gold" />,
      title: 'AQL 2.5 Inspection Gate',
      subtitle: 'Pre-Production Tech Pack Signoff & Multi-Stage Quality Audit'
    }
  ];

  return (
    <section aria-label="Manufacturing Benefits" className="bg-[#101E30] border-b border-[#1E2C3F] py-6 text-brand-canvas">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {benefits.map((b, idx) => (
            <div key={idx} className="flex items-start gap-3.5 p-3 rounded-xs bg-[#19273C]/50 border border-[#2B3B52]/40">
              <div className="p-2 bg-[#101E30] border border-brand-gold/30 rounded-xs shrink-0">
                {b.icon}
              </div>
              <div className="space-y-0.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-brand-gold">
                  {b.title}
                </h4>
                <p className="text-[11px] text-brand-canvas/75 font-light leading-snug">
                  {b.subtitle}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
