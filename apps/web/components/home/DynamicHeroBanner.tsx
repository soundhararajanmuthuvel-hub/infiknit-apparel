'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HeroBanner } from './HeroBanner';

interface BannerItem {
  id: string;
  title: string;
  imageUrl: string;
  altText: string;
  buttonLabel?: string | null;
  buttonLink?: string | null;
}

export const DynamicHeroBanner: React.FC<{ banners: BannerItem[] }> = ({ banners }) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (banners.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [banners.length, paused]);

  if (!banners || banners.length === 0) {
    return <HeroBanner />;
  }

  const current = banners[index] || banners[0];

  const imageEl = (
    <img
      src={current.imageUrl}
      alt={current.altText || current.title}
      className="w-full h-auto max-h-[640px] object-contain mx-auto block"
    />
  );

  return (
    <section
      className="relative w-full bg-[#101E30] overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative w-full">
        {current.buttonLink ? (
          <Link href={current.buttonLink} className="block w-full">
            {imageEl}
          </Link>
        ) : (
          imageEl
        )}

        {banners.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous banner"
              onClick={() => setIndex((prev) => (prev - 1 + banners.length) % banners.length)}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-[#101E30]/70 text-white hover:bg-[#101E30]"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Next banner"
              onClick={() => setIndex((prev) => (prev + 1) % banners.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-[#101E30]/70 text-white hover:bg-[#101E30]"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="absolute bottom-3 right-6 z-10 flex items-center gap-1.5">
              {banners.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={`Go to banner ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={`h-2 rounded-full transition-all ${i === index ? 'w-6 bg-[#C59B4B]' : 'w-2 bg-white/50'}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
