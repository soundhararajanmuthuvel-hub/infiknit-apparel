'use client';

import React, { useState } from 'react';
import Image from 'next/image';

export interface ProductGalleryProps {
  images: Array<{
    url: string;
    altText?: string | null;
    isPrimary?: boolean;
  }>;
  title: string;
}

export const ProductGallery: React.FC<ProductGalleryProps> = ({ images, title }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const displayImages = images && images.length > 0
    ? images
    : [{ url: '/catalog/stitch_asset_2.jpg', altText: title, isPrimary: true }];

  const currentImage = displayImages[selectedIndex] || displayImages[0];

  return (
    <div className="space-y-4">
      {/* Large Main Showcase Image */}
      <div className="relative aspect-[4/5] w-full rounded-xs overflow-hidden bg-brand-surface-alt border border-brand-border shadow-sm group">
        <Image
          src={currentImage.url}
          alt={currentImage.altText || title}
          fill
          priority
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          sizes="(max-width: 1024px) 100vw, 550px"
        />
      </div>

      {/* Thumbnails Row */}
      {displayImages.length > 1 && (
        <div className="flex items-center gap-3 overflow-x-auto pb-2">
          {displayImages.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`relative w-20 h-24 rounded-xs overflow-hidden border-2 transition-all shrink-0 ${
                selectedIndex === idx
                  ? 'border-brand-gold shadow-xs ring-1 ring-brand-gold'
                  : 'border-brand-border opacity-70 hover:opacity-100'
              }`}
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
