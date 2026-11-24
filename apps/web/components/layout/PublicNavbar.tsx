'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, X, ArrowRight, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export const PublicNavbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-brand-surface/95 backdrop-blur-sm border-b border-brand-border">
      {/* Top B2B Announcement Strip */}
      <div className="bg-brand-navy text-brand-canvas px-4 py-1.5 text-xs font-medium text-center flex items-center justify-center gap-2 tracking-wide">
        <ShieldCheck className="w-3.5 h-3.5 text-brand-gold" />
        <span>B2B Manufacturing Platform &bull; Samples: Exactly 50 pcs &bull; Bulk MOQ: 500 pcs</span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative w-44 h-12 flex items-center">
              <Image
                src="/brand/extracted_logo.jpg"
                alt="InfiKnit Apparel Logo"
                width={176}
                height={48}
                className="object-contain"
                priority
              />
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-8">
            <Link
              href="/"
              className="text-sm font-medium text-brand-navy hover:text-brand-gold transition-colors tracking-wide"
            >
              Home
            </Link>
            <Link
              href="/catalogue/sample"
              className="text-sm font-medium text-brand-navy hover:text-brand-gold transition-colors tracking-wide flex items-center gap-1.5"
            >
              <span>Sample Catalogue</span>
              <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#FAF5EB] text-[#8C6B28] border border-[#E8D5B5] rounded-xs">
                50 PCS
              </span>
            </Link>
            <Link
              href="/catalogue/bulk"
              className="text-sm font-medium text-brand-navy hover:text-brand-gold transition-colors tracking-wide flex items-center gap-1.5"
            >
              <span>Bulk Catalogue</span>
              <span className="px-1.5 py-0.5 text-[10px] font-bold bg-brand-surface-alt text-brand-slate border border-brand-border rounded-xs">
                500+ MOQ
              </span>
            </Link>
            <Link
              href="/custom-design"
              className="text-sm font-medium text-brand-navy hover:text-brand-gold transition-colors tracking-wide"
            >
              Custom Manufacturing
            </Link>
            <Link
              href="/about"
              className="text-sm font-medium text-brand-navy hover:text-brand-gold transition-colors tracking-wide"
            >
              About
            </Link>
            <Link
              href="/contact"
              className="text-sm font-medium text-brand-navy hover:text-brand-gold transition-colors tracking-wide"
            >
              Contact
            </Link>
          </nav>

          {/* Auth Action CTAs */}
          <div className="hidden sm:flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Client Login
              </Button>
            </Link>
            <Link href="/register">
              <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                Business Registration
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-brand-navy hover:text-brand-gold focus:outline-none"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-brand-surface border-b border-brand-border px-4 pt-3 pb-6 space-y-4">
          <nav className="flex flex-col space-y-3">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="text-base font-medium text-brand-navy hover:text-brand-gold py-1"
            >
              Home
            </Link>
            <Link
              href="/catalogue/sample"
              onClick={() => setMobileMenuOpen(false)}
              className="text-base font-medium text-brand-navy hover:text-brand-gold py-1 flex items-center justify-between"
            >
              <span>Sample Catalogue</span>
              <span className="text-xs font-semibold bg-[#FAF5EB] text-[#8C6B28] px-2 py-0.5 rounded-xs">
                50 PCS EXACT
              </span>
            </Link>
            <Link
              href="/catalogue/bulk"
              onClick={() => setMobileMenuOpen(false)}
              className="text-base font-medium text-brand-navy hover:text-brand-gold py-1 flex items-center justify-between"
            >
              <span>Bulk Catalogue</span>
              <span className="text-xs font-semibold bg-brand-surface-alt text-brand-slate px-2 py-0.5 rounded-xs">
                500+ MOQ
              </span>
            </Link>
            <Link
              href="/custom-design"
              onClick={() => setMobileMenuOpen(false)}
              className="text-base font-medium text-brand-navy hover:text-brand-gold py-1"
            >
              Custom Manufacturing
            </Link>
            <Link
              href="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="text-base font-medium text-brand-navy hover:text-brand-gold py-1"
            >
              About
            </Link>
            <Link
              href="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className="text-base font-medium text-brand-navy hover:text-brand-gold py-1"
            >
              Contact
            </Link>
          </nav>

          <div className="pt-4 border-t border-brand-border flex flex-col gap-2.5">
            <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="w-full">
              <Button variant="outline" size="md" className="w-full">
                Client Login
              </Button>
            </Link>
            <Link href="/register" onClick={() => setMobileMenuOpen(false)} className="w-full">
              <Button variant="primary" size="md" className="w-full justify-center">
                Business Registration
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
