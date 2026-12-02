import React from 'react';
import { Card } from '@/components/ui/Card';

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  trend?: string;
  variant?: 'default' | 'gold' | 'navy';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  variant = 'default'
}) => {
  const variantStyles = {
    default: 'bg-white border-brand-border text-brand-navy',
    gold: 'bg-[#FAF5EB] border-brand-gold/40 text-brand-navy',
    navy: 'bg-[#101E30] border-[#1E2C3F] text-brand-canvas'
  };

  return (
    <Card className={`p-5 rounded-xs border shadow-xs transition-all hover:shadow-md ${variantStyles[variant]}`}>
      <div className="flex items-center justify-between">
        <span className={`text-[11px] font-mono uppercase tracking-wider ${variant === 'navy' ? 'text-brand-gold' : 'text-brand-slate'}`}>
          {title}
        </span>
        {icon && (
          <div className={`p-2 rounded-xs ${variant === 'navy' ? 'bg-[#19273C] text-brand-gold' : 'bg-brand-surface-alt text-brand-navy'}`}>
            {icon}
          </div>
        )}
      </div>
      <div className="mt-3">
        <span className="font-serif text-3xl font-bold tracking-tight block">
          {value}
        </span>
        {subtitle && (
          <p className={`text-xs mt-1 font-light ${variant === 'navy' ? 'text-brand-canvas/70' : 'text-brand-slate'}`}>
            {subtitle}
          </p>
        )}
      </div>
    </Card>
  );
};
