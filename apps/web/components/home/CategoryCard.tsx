import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';

export interface CategoryCardProps {
  title: string;
  code: string;
  subtitle: string;
  href: string;
  badge: string;
  image: string;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({
  title,
  code,
  subtitle,
  href,
  badge,
  image
}) => {
  return (
    <Link
      href={href}
      className="group relative rounded-xs overflow-hidden bg-brand-surface-alt border border-brand-border shadow-xs hover:shadow-md transition-all duration-300 flex flex-col"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-brand-navy/5">
        <Image
          src={image}
          alt={title}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 300px"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-navy/85 via-brand-navy/20 to-transparent opacity-60 group-hover:opacity-75 transition-opacity" />
        <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-xs text-brand-navy text-[11px] font-mono font-semibold uppercase tracking-wider shadow-xs">
          {badge}
        </div>
      </div>
      <div className="p-4 flex-1 flex flex-col justify-between bg-white border-t border-brand-border">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-brand-slate block mb-1">
            {code}
          </span>
          <h3 className="text-sm sm:text-base font-serif font-semibold text-brand-navy group-hover:text-brand-gold transition-colors leading-snug">
            {title}
          </h3>
          <p className="text-[11px] text-brand-slate/80 font-light mt-0.5 truncate">
            {subtitle}
          </p>
        </div>
        <div className="mt-4 pt-3 border-t border-brand-border/40 flex items-center justify-between text-xs text-brand-slate">
          <span className="text-[11px] font-medium">MOQ: 50 / 500 Pcs</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-gold group-hover:translate-x-1 transition-transform">
            <span>Explore Line</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
};
