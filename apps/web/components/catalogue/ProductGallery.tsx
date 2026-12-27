'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Layers } from 'lucide-react';

export interface ProductGalleryProps {
  images: Array<{
    url: string;
    altText?: string | null;
    isPrimary?: boolean;
  }>;
  title: string;
}

export const ProductGallery: React.FC<ProductGalleryProps> = ({ images, title }) => {
  const validImages = (images || []).filter((img) => Boolean(img?.url));
  const initialPrimaryIndex = validImages.findIndex((img) => img.isPrimary);
  const [selectedIndex, setSelectedIndex] = useState(
    initialPrimaryIndex >= 0 ? initialPrimaryIndex : 0
  );

  const currentImage = validImages[selectedIndex] || validImages[0];

  return (
    <div className="space-y-4">
      {/* Large Main Showcase Image */}
      <div className="relative aspect-[4/5] w-full rounded-xs overflow-hidden bg-brand-surface-alt border border-brand-border shadow-sm group flex items-center justify-center">
        {currentImage ? (
          <Image
            src={currentImage.url}
            alt={currentImage.altText || title}
            fill
            priority
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            sizes="(max-width: 1024px) 100vw, 550px"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-brand-slate/50 p-8 text-center">
            <Layers className="w-16 h-16 mb-3 stroke-[1.2]" />
            <span className="text-xs font-mono tracking-wider uppercase font-semibold text-brand-navy/60">
              InfiKnit Apparel
            </span>
            <span className="text-xs text-brand-slate mt-1">
              Product photography coming soon
            </span>
          </div>
        )}
      </div>

      {/* Thumbnails Row */}
      {validImages.length > 1 && (
        <div className="flex items-center gap-3 overflow-x-auto pb-2">
          {validImages.map((img, idx) => (
            <button
              key={`${img.url}-${idx}`}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`relative w-20 h-24 rounded-xs overflow-hidden border-2 transition-all shrink-0 ${
                selectedIndex === idx
                  ? 'border-brand-gold shadow-xs ring-1 ring-brand-gold'
                  : 'border-brand-border opacity-70 hover:opacity-100'
              }`}
              aria-label={`View image ${idx + 1} of ${title}`}
            >
              <Image
                src={img.url}
                alt={img.altText || `${title} thumbnail ${idx + 1}`}
                fill
                className="object-cover"
                sizes="80px"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
