import React from 'react';
import { ProductCard } from './ProductCard';

export interface ProductGridProps {
  products: any[];
  showPrices?: boolean;
}

export const ProductGrid: React.FC<ProductGridProps> = ({ products, showPrices = false }) => {
  if (!products || products.length === 0) {
    return (
      <div className="text-center py-16 bg-white border border-brand-border rounded-xs p-8 space-y-3">
        <p className="font-serif text-lg text-brand-navy">No products found matching your criteria</p>
        <p className="text-xs text-brand-slate font-light">
          Try clearing selected filters or browse all garment collections.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} showPrices={showPrices} />
      ))}
    </div>
  );
};
