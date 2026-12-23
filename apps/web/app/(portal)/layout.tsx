'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Boxes,
  Palette,
  FileCheck,
  FileText,
  ShoppingCart,
  CreditCard,
  Receipt,
  Truck,
  Building2,
  Settings,
  LogOut,
  User,
  ShieldAlert,
  Menu,
  X,
  Store
} from 'lucide-react';

interface PortalUser {
  userId: string;
  fullName: string;
  email: string;
  role: string;
  business?: {
    id: string;
    companyName: string;
    verificationStatus: string;
  } | null;
}

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<PortalUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const syncCart = () => {
      try {
        const raw = localStorage.getItem('infiknit_b2b_cart');
        const parsed = raw ? JSON.parse(raw) : [];
        setCartCount(Array.isArray(parsed) ? parsed.length : 0);
      } catch {
        setCartCount(0);
      }
    };
    syncCart();
    window.addEventListener('storage', syncCart);
    window.addEventListener('infiknit-cart-updated', syncCart);
    return () => {
      window.removeEventListener('storage', syncCart);
      window.removeEventListener('infiknit-cart-updated', syncCart);
    };
  }, []);

  useEffect(() => {
    async function loadMe() {
      try {
        const res = await fetch('/api/v1/auth/me');
        if (!res.ok) {
          router.push('/login');
          return;
        }
        const data = await res.json();
        if (data.success) {
          setUser(data.data);
        } else {
          router.push('/login');
        }
      } catch (err) {
        console.error('Failed to load user profile:', err);
        router.push('/login');
      } finally {
        setLoading(false);
      }
    }
    loadMe();
  }, [router]);

  async function handleLogout() {
    try {
      await fetch('/api/v1/auth/logout', { method: 'POST' });
    } finally {
      router.push('/login');
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-canvas flex items-center justify-center">
        <div className="flex items-center gap-3 text-brand-navy">
          <div className="w-5 h-5 border-2 border-brand-gold border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono font-semibold uppercase tracking-wider">
            Loading Client Portal...
          </span>
        </div>
      </div>
    );
  }

  const isPending = user?.business?.verificationStatus === 'PENDING_APPROVAL';

  const sidebarLinks = [
    { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Products', href: '/shop', icon: Store },
    { label: 'Sample Orders', href: '/catalogue/sample', icon: Package, badge: '50 Pcs' },
    { label: 'Bulk Orders', href: '/catalogue/bulk', icon: Boxes, badge: '500+' },
    { label: 'Custom Designs', href: '/custom-design', icon: Palette },
    { label: 'Design Proofs', href: '/quotations', icon: FileCheck },
    { label: 'Quotations', href: '/quotations', icon: FileText },
    { label: 'Orders', href: '/orders', icon: ShoppingCart },
    { label: 'Payments', href: '/invoices', icon: CreditCard },
    { label: 'Invoices', href: '/invoices', icon: Receipt },
    { label: 'Tracking', href: '/orders', icon: Truck },
    { label: 'Business Profile', href: '/business-profile', icon: Building2 },
    { label: 'Settings', href: '/settings', icon: Settings }
  ];

  return (
    <div className="min-h-screen bg-brand-canvas flex flex-col font-sans">
      {/* Top Header */}
      <header className="bg-[#101E30] text-brand-canvas border-b border-[#1E2C3F] sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-1.5 text-brand-canvas hover:text-brand-gold rounded-xs"
              aria-label="Toggle Portal Sidebar"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link href="/dashboard" className="flex items-center gap-3">
              <div className="relative w-8 h-8 rounded bg-white p-0.5 flex items-center justify-center overflow-hidden">
                <Image
                  src="/brand/extracted_logo.jpg"
                  alt="InfiKnit Apparel Logo"
                  width={32}
                  height={32}
                  className="object-contain"
                />
              </div>
              <div className="flex flex-col">
                <span className="font-serif font-bold text-base tracking-wide text-white leading-none">
                  INFIKNIT
                </span>
                <span className="text-[9px] tracking-widest text-brand-gold font-mono uppercase mt-0.5">
                  B2B CLIENT PORTAL
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/cart"
              aria-label="B2B Order Cart"
              className="relative flex items-center justify-center p-2 rounded-sm text-brand-canvas hover:text-brand-gold transition-colors"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C5A04A] text-[#101D2B] text-[10px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-semibold text-white leading-tight">
                {user?.fullName}
              </span>
              <span className="text-[10px] text-brand-canvas/60 truncate max-w-[180px]">
                {user?.business?.companyName || user?.email}
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xs text-xs font-semibold text-brand-canvas/80 hover:text-white hover:bg-[#19273C] border border-[#2B3B52] transition-colors flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5 text-brand-gold" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Portal View with Fixed Sidebar Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full flex gap-8 items-start">
        {/* Desktop Sidebar (Section 4 Specification) */}
        <aside className="hidden lg:block w-64 bg-white border border-brand-border rounded-xs shadow-xs p-4 shrink-0 sticky top-24 space-y-6">
          <div className="px-2 py-1 border-b border-brand-border pb-3">
            <span className="text-[10px] font-mono uppercase tracking-widest text-brand-gold block">
              Enterprise Buyer
            </span>
            <p className="font-serif font-bold text-sm text-brand-navy truncate">
              {user?.business?.companyName || 'Business Client'}
            </p>
          </div>

          <nav className="space-y-1" aria-label="Customer Portal Navigation">
            {sidebarLinks.map((item) => {
              const Icon = item.icon;
              const isCurrent = pathname === item.href;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`flex items-center justify-between px-3 py-2 rounded-xs text-xs font-medium transition-colors ${
                    isCurrent
                      ? 'bg-brand-navy text-brand-gold font-semibold shadow-xs'
                      : 'text-brand-slate hover:bg-brand-surface-alt hover:text-brand-navy'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${isCurrent ? 'text-brand-gold' : 'text-brand-slate'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold rounded-xs bg-[#FAF5EB] text-brand-gold border border-brand-gold/30">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-black/50 flex">
            <div className="w-72 bg-white h-full p-5 overflow-y-auto space-y-4">
              <div className="flex items-center justify-between border-b border-brand-border pb-3">
                <span className="font-serif font-bold text-base text-brand-navy">Portal Navigation</span>
                <button onClick={() => setMobileMenuOpen(false)} className="p-1">
                  <X className="w-5 h-5 text-brand-slate" />
                </button>
              </div>
              <nav className="space-y-1">
                {sidebarLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2 text-xs text-brand-navy hover:bg-brand-surface-alt rounded-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 text-brand-gold" />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && (
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 bg-brand-surface-alt text-brand-navy rounded-xs">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>
            <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 min-w-0">
          {isPending && (
            <div className="mb-6 bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-xs flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-700 flex-shrink-0" />
                <span>
                  <strong>Account Approval Pending:</strong> Your business profile is under manual admin verification. Sample and bulk ordering will activate immediately once approved.
                </span>
              </div>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
