'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, Filter, RotateCcw, ArrowUpDown } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ShopFilterParams, buildShopUrl } from '@infiknit/shared';

export interface ShopFilterBarProps {
  currentFilters: ShopFilterParams;
  categories: Array<{ id: string; name: string; slug: string }>;
  materials: string[];
  sizes: string[];
  colors: string[];
}

export const ShopFilterBar: React.FC<ShopFilterBarProps> = ({
  currentFilters,
  categories,
  materials,
  sizes,
  colors
}) => {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState(currentFilters.q || '');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const applyFilter = (key: keyof ShopFilterParams, value: any) => {
    const updated = {
      ...currentFilters,
      [key]: value || undefined,
      page: 1 // reset to page 1 on filter change
    };
    router.push(buildShopUrl(updated));
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilter('q', searchQuery.trim() || undefined);
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    router.push('/shop');
  };

  const hasActiveFilters = Boolean(
    (currentFilters.catalogueType && currentFilters.catalogueType !== 'ALL') ||
      currentFilters.category ||
      currentFilters.material ||
      currentFilters.size ||
      currentFilters.color ||
      currentFilters.q ||
      (currentFilters.sort && currentFilters.sort !== 'newest')
  );

  return (
    <div className="bg-white border border-brand-border rounded-xs shadow-xs p-4 sm:p-5 space-y-4">
      {/* Top Search & Filter Bar */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        {/* Search Input Form */}
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-lg">
          <Input
            type="text"
            placeholder="Search products by title or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pr-20 pl-9"
          />
          <Search className="w-4 h-4 text-brand-slate absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  applyFilter('q', undefined);
                }}
                className="p-1 text-brand-slate hover:text-brand-navy"
                aria-label="Clear search text"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <Button type="submit" variant="primary" size="sm" className="h-7 px-2.5 text-xs">
              Search
            </Button>
          </div>
        </form>

        {/* Catalogue Type Quick Segmented Controls */}
        <div className="flex items-center gap-1 bg-brand-surface-alt p-1 rounded-xs border border-brand-border overflow-x-auto">
          <button
            type="button"
            onClick={() => applyFilter('catalogueType', 'ALL')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xs transition-colors whitespace-nowrap focus:outline-none ${
              !currentFilters.catalogueType || currentFilters.catalogueType === 'ALL'
                ? 'bg-white text-brand-navy shadow-xs border border-brand-border'
                : 'text-brand-slate hover:text-brand-navy'
            }`}
          >
            All Catalogues
          </button>
          <button
            type="button"
            onClick={() => applyFilter('catalogueType', 'SAMPLE')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xs transition-colors whitespace-nowrap flex items-center gap-1.5 focus:outline-none ${
              currentFilters.catalogueType === 'SAMPLE'
                ? 'bg-[#FAF5EB] text-[#8C6B28] border border-[#E8D5B5] shadow-xs'
                : 'text-brand-slate hover:text-brand-navy'
            }`}
          >
            <span>Samples</span>
            <span className="text-[10px] px-1 bg-white/70 rounded-xs">50 pcs</span>
          </button>
          <button
            type="button"
            onClick={() => applyFilter('catalogueType', 'BULK')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xs transition-colors whitespace-nowrap flex items-center gap-1.5 focus:outline-none ${
              currentFilters.catalogueType === 'BULK'
                ? 'bg-brand-navy text-brand-canvas shadow-xs'
                : 'text-brand-slate hover:text-brand-navy'
            }`}
          >
            <span>Bulk Production</span>
            <span className="text-[10px] px-1 bg-white/20 rounded-xs">500+ MOQ</span>
          </button>
        </div>

        {/* Mobile Toggle Button */}
        <div className="flex lg:hidden justify-between items-center pt-1 border-t border-brand-border lg:border-t-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
            leftIcon={<Filter className="w-3.5 h-3.5" />}
          >
            {mobileFilterOpen ? 'Hide Filters' : 'Refine Filters'}
          </Button>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearAllFilters}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              className="text-xs text-brand-slate"
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Detailed Select Filters (Desktop or Expanded Mobile) */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-brand-border ${mobileFilterOpen ? 'block' : 'hidden lg:grid'}`}>
        {/* Category Filter */}
        {categories.length > 0 && (
          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-brand-slate">
              Category
            </label>
            <select
              value={currentFilters.category || ''}
              onChange={(e) => applyFilter('category', e.target.value)}
              className="w-full h-9 px-2.5 py-1 text-xs bg-white text-brand-navy border border-brand-border rounded-xs focus:outline-none focus:ring-1 focus:ring-brand-gold"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Fabric / Material Filter */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-brand-slate">
            Fabric / Material
          </label>
          <select
            value={currentFilters.material || ''}
            onChange={(e) => applyFilter('material', e.target.value)}
            className="w-full h-9 px-2.5 py-1 text-xs bg-white text-brand-navy border border-brand-border rounded-xs focus:outline-none focus:ring-1 focus:ring-brand-gold"
          >
            <option value="">All Materials</option>
            {materials.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* Size Filter */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-brand-slate">
            Size
          </label>
          <select
            value={currentFilters.size || ''}
            onChange={(e) => applyFilter('size', e.target.value)}
            className="w-full h-9 px-2.5 py-1 text-xs bg-white text-brand-navy border border-brand-border rounded-xs focus:outline-none focus:ring-1 focus:ring-brand-gold"
          >
            <option value="">All Sizes</option>
            {sizes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Color Filter */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-brand-slate">
            Color
          </label>
          <select
            value={currentFilters.color || ''}
            onChange={(e) => applyFilter('color', e.target.value)}
            className="w-full h-9 px-2.5 py-1 text-xs bg-white text-brand-navy border border-brand-border rounded-xs focus:outline-none focus:ring-1 focus:ring-brand-gold"
          >
            <option value="">All Colors</option>
            {colors.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Sort Filter */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-brand-slate flex items-center gap-1">
            <ArrowUpDown className="w-3 h-3" />
            <span>Sort By</span>
          </label>
          <select
            value={currentFilters.sort || 'newest'}
            onChange={(e) => applyFilter('sort', e.target.value)}
            className="w-full h-9 px-2.5 py-1 text-xs bg-white text-brand-navy border border-brand-border rounded-xs focus:outline-none focus:ring-1 focus:ring-brand-gold"
          >
            <option value="newest">Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="title_asc">Title: A-Z</option>
          </select>
        </div>
      </div>

      {/* Active Filter Chips & Clear Action */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-brand-border text-xs">
          <span className="text-brand-slate font-medium">Active filters:</span>

          {currentFilters.catalogueType && currentFilters.catalogueType !== 'ALL' && (
            <span className="inline-flex items-center gap-1 bg-brand-surface-alt px-2 py-0.5 rounded-xs border border-brand-border">
              <span>Catalogue: {currentFilters.catalogueType}</span>
              <button
                type="button"
                onClick={() => applyFilter('catalogueType', 'ALL')}
                className="hover:text-brand-navy"
                aria-label="Remove catalogue filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {currentFilters.q && (
            <span className="inline-flex items-center gap-1 bg-brand-surface-alt px-2 py-0.5 rounded-xs border border-brand-border">
              <span>Query: &quot;{currentFilters.q}&quot;</span>
              <button
                type="button"
                onClick={() => applyFilter('q', undefined)}
                className="hover:text-brand-navy"
                aria-label="Remove search query"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {currentFilters.material && (
            <span className="inline-flex items-center gap-1 bg-brand-surface-alt px-2 py-0.5 rounded-xs border border-brand-border">
              <span>Fabric: {currentFilters.material}</span>
              <button
                type="button"
                onClick={() => applyFilter('material', undefined)}
                className="hover:text-brand-navy"
                aria-label="Remove material filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {currentFilters.size && (
            <span className="inline-flex items-center gap-1 bg-brand-surface-alt px-2 py-0.5 rounded-xs border border-brand-border">
              <span>Size: {currentFilters.size}</span>
              <button
                type="button"
                onClick={() => applyFilter('size', undefined)}
                className="hover:text-brand-navy"
                aria-label="Remove size filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {currentFilters.color && (
            <span className="inline-flex items-center gap-1 bg-brand-surface-alt px-2 py-0.5 rounded-xs border border-brand-border">
              <span>Color: {currentFilters.color}</span>
              <button
                type="button"
                onClick={() => applyFilter('color', undefined)}
                className="hover:text-brand-navy"
                aria-label="Remove color filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          <button
            type="button"
            onClick={clearAllFilters}
            className="text-brand-gold hover:underline font-semibold ml-auto flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Clear all filters</span>
          </button>
        </div>
      )}
    </div>
  );
};
