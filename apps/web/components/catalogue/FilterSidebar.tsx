'use client';

import React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Filter, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface FilterSidebarProps {
  categories?: Array<{ id: string; name: string; slug: string }>;
  materials?: Array<{ id: string; name: string; code?: string | null }>;
}

export const FilterSidebar: React.FC<FilterSidebarProps> = ({ categories = [], materials = [] }) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentCategory = searchParams.get('category') || '';
  const currentAudience = searchParams.get('audience') || '';
  const currentMaterial = searchParams.get('material') || '';
  const currentSort = searchParams.get('sort') || 'newest';
  const currentQ = searchParams.get('q') || '';

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.set('page', '1');
    router.push(`?${params.toString()}`);
  };

  const clearAllFilters = () => {
    router.push('/shop');
  };

  const hasActiveFilters = Boolean(currentCategory || currentAudience || currentMaterial || currentQ);

  const audiences = [
    { label: 'All Audiences', value: '' },
    { label: 'Men', value: 'MEN' },
    { label: 'Women', value: 'WOMEN' },
    { label: 'Boys', value: 'BOYS' },
    { label: 'Girls', value: 'GIRLS' }
  ];

  const defaultCategories = [
    { label: 'All Categories', value: '' },
    { label: 'Polo T-Shirts', value: 'polo' },
    { label: 'Crewneck T-Shirts', value: 'crewneck' },
    { label: 'Heavy Oversized Tees', value: 'oversized' },
    { label: 'Corporate Uniforms', value: 'uniforms' },
    { label: 'Hoodies & Fleece', value: 'hoodie' }
  ];

  return (
    <aside className="w-full lg:w-64 bg-white border border-brand-border rounded-xs p-5 space-y-6 shrink-0 h-fit">
      <div className="flex items-center justify-between pb-3 border-b border-brand-border">
        <div className="flex items-center gap-2 text-brand-navy">
          <Filter className="w-4 h-4 text-brand-gold" />
          <h3 className="font-serif font-bold text-base">Filter Catalogue</h3>
        </div>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="text-[11px] text-brand-gold hover:underline flex items-center gap-1 font-medium"
          >
            <X className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Audience Filter */}
      <div className="space-y-2">
        <label className="text-[11px] font-mono uppercase tracking-wider text-brand-slate block">
          Audience
        </label>
        <div className="space-y-1">
          {audiences.map((aud) => (
            <button
              key={aud.value}
              onClick={() => updateParam('audience', aud.value)}
              className={`w-full text-left px-2.5 py-1.5 text-xs rounded-xs transition-colors flex items-center justify-between ${
                currentAudience === aud.value
                  ? 'bg-brand-navy text-brand-gold font-semibold'
                  : 'text-brand-slate hover:bg-brand-surface-alt hover:text-brand-navy'
              }`}
            >
              <span>{aud.label}</span>
              {currentAudience === aud.value && <span className="w-1.5 h-1.5 rounded-full bg-brand-gold" />}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter */}
      <div className="space-y-2">
        <label className="text-[11px] font-mono uppercase tracking-wider text-brand-slate block">
          Garment Category
        </label>
        <div className="space-y-1">
          {categories.length > 0
            ? categories.map((cat) => (
                <button
                  key={cat.slug}
                  onClick={() => updateParam('category', currentCategory === cat.slug ? '' : cat.slug)}
                  className={`w-full text-left px-2.5 py-1.5 text-xs rounded-xs transition-colors flex items-center justify-between ${
                    currentCategory === cat.slug
                      ? 'bg-brand-navy text-brand-gold font-semibold'
                      : 'text-brand-slate hover:bg-brand-surface-alt hover:text-brand-navy'
                  }`}
                >
                  <span>{cat.name}</span>
                  {currentCategory === cat.slug && <span className="w-1.5 h-1.5 rounded-full bg-brand-gold" />}
                </button>
              ))
            : defaultCategories.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => updateParam('category', cat.value)}
                  className={`w-full text-left px-2.5 py-1.5 text-xs rounded-xs transition-colors flex items-center justify-between ${
                    currentCategory === cat.value
                      ? 'bg-brand-navy text-brand-gold font-semibold'
                      : 'text-brand-slate hover:bg-brand-surface-alt hover:text-brand-navy'
                  }`}
                >
                  <span>{cat.label}</span>
                  {currentCategory === cat.value && <span className="w-1.5 h-1.5 rounded-full bg-brand-gold" />}
                </button>
              ))}
        </div>
      </div>

      {/* Fabric / Material Filter */}
      <div className="space-y-2">
        <label className="text-[11px] font-mono uppercase tracking-wider text-brand-slate block">
          Fabric &amp; Composition
        </label>
        <select
          value={currentMaterial}
          onChange={(e) => updateParam('material', e.target.value)}
          className="w-full text-xs bg-brand-surface-alt border border-brand-border rounded-xs px-2.5 py-2 text-brand-navy focus:outline-none focus:border-brand-gold"
        >
          <option value="">All Fabrics</option>
          <option value="Cotton">100% Combed Ringspun Cotton</option>
          <option value="Pima">Luxury Pima Cotton</option>
          <option value="Pique">Double Pique Knit</option>
          <option value="Fleece">Heavyweight French Terry &amp; Fleece</option>
        </select>
      </div>

      {/* Sorting */}
      <div className="space-y-2">
        <label className="text-[11px] font-mono uppercase tracking-wider text-brand-slate block">
          Sort Catalogue
        </label>
        <select
          value={currentSort}
          onChange={(e) => updateParam('sort', e.target.value)}
          className="w-full text-xs bg-brand-surface-alt border border-brand-border rounded-xs px-2.5 py-2 text-brand-navy focus:outline-none focus:border-brand-gold"
        >
          <option value="newest">Newest Releases</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="title_asc">Name: A to Z</option>
        </select>
      </div>
    </aside>
  );
};
