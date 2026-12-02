'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Mail, Phone, MapPin, Shield } from 'lucide-react';

export const PublicFooter: React.FC = () => {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="bg-[#101E30] text-brand-canvas pt-16 pb-12 border-t border-[#1E2C3F]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          {/* Brand Column */}
          <div className="space-y-4">
            <div className="relative w-40 h-10 bg-white p-1 rounded-xs inline-block">
              <Image
                src="/brand/extracted_logo.jpg"
                alt="InfiKnit Apparel Logo"
                width={160}
                height={40}
                className="object-contain"
              />
            </div>
            <p className="text-xs text-brand-canvas/70 leading-relaxed">
              Industrial custom apparel and premium knitwear manufacturing for corporate enterprises, private labels, and institutional buyers.
            </p>
            <div className="flex items-center gap-2 text-xs text-brand-gold font-medium pt-2">
              <Shield className="w-4 h-4 text-brand-gold" />
              <span>Strict B2B Verified Ordering</span>
            </div>
          </div>

          {/* Catalogues Column */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-brand-gold uppercase tracking-widest">
              B2B Catalogues
            </h4>
            <ul className="space-y-2 text-xs text-brand-canvas/80">
              <li>
                <Link href="/shop" className="hover:text-brand-gold transition-colors flex items-center justify-between">
                  <span>Shop All Products</span>
                  <span className="text-[10px] bg-brand-gold text-brand-navy px-1.5 py-0.5 rounded-xs font-bold">All</span>
                </Link>
              </li>
              <li>
                <Link href="/catalogue/sample" className="hover:text-brand-gold transition-colors flex items-center justify-between">
                  <span>Sample Products</span>
                  <span className="text-[10px] bg-brand-navy-light px-1.5 py-0.5 rounded-xs text-brand-gold font-bold">50 Pcs Exact</span>
                </Link>
              </li>
              <li>
                <Link href="/catalogue/bulk" className="hover:text-brand-gold transition-colors flex items-center justify-between">
                  <span>Bulk Products</span>
                  <span className="text-[10px] bg-brand-navy-light px-1.5 py-0.5 rounded-xs text-brand-canvas/60 font-bold">500+ MOQ</span>
                </Link>
              </li>
              <li>
                <Link href="/custom-design" className="hover:text-brand-gold transition-colors">
                  Custom Artwork Manufacturing
                </Link>
              </li>
              <li>
                <Link href="/quotations" className="hover:text-brand-gold transition-colors">
                  Client Quotations
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Links Column */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-brand-gold uppercase tracking-widest">
              Business Portal
            </h4>
            <ul className="space-y-2 text-xs text-brand-canvas/80">
              <li>
                <Link href="/register" className="hover:text-brand-gold transition-colors">
                  Business Registration
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-brand-gold transition-colors">
                  Client Dashboard Login
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-brand-gold transition-colors">
                  Manufacturing Capabilities
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-brand-gold transition-colors">
                  Direct Inquiries
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-brand-gold uppercase tracking-widest">
              Official Inquiries
            </h4>
            <ul className="space-y-2 text-xs text-brand-canvas/80">
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-brand-gold flex-shrink-0 mt-0.5" />
                <span>fiveelementsinternational@gmail.com</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-brand-gold flex-shrink-0 mt-0.5" />
                <span>Contact details to be confirmed by client</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-brand-gold flex-shrink-0 mt-0.5" />
                <span>Tamil Nadu, India</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Strip */}
        <div className="mt-12 pt-8 border-t border-brand-navy-light flex flex-col sm:flex-row items-center justify-between text-xs text-brand-canvas/60 gap-4">
          <p>
            &copy; {new Date().getFullYear()} InfiKnit Apparel. All rights reserved. B2B Commercial Manufacturing.
          </p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-brand-gold transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-brand-gold transition-colors">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
