'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  FileText,
  Palette,
  CreditCard,
  Building2,
  LogOut,
  User,
  ShieldAlert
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
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="flex items-center gap-3 text-brand-navy">
          <div className="w-5 h-5 border-2 border-brand-gold border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium">Loading client portal...</span>
        </div>
      </div>
    );
  }

  const isPending = user?.business?.verificationStatus === 'PENDING_APPROVAL';

  return (
    <div className="min-h-screen bg-canvas flex flex-col font-sans">
      {/* Top Bar Navigation */}
      <header className="bg-brand-navy text-white border-b border-white/10 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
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
                <span className="font-heading font-bold text-base tracking-wide text-white">
                  INFIKNIT
                </span>
                <span className="text-[10px] tracking-wider text-brand-gold font-medium uppercase -mt-1">
                  B2B CLIENT PORTAL
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              <Link
                href="/dashboard"
                className={`px-3 py-2 rounded-md text-xs font-semibold uppercase tracking-wider transition-colors ${
                  pathname === '/dashboard'
                    ? 'bg-white/15 text-white'
                    : 'text-gray-300 hover:text-white hover:bg-white/5'
                }`}
              >
                Dashboard
              </Link>
              <Link
                href="/orders"
                className={`px-3 py-2 rounded-md text-xs font-semibold uppercase tracking-wider transition-colors ${
                  pathname.startsWith('/orders')
                    ? 'bg-white/15 text-white'
                    : 'text-gray-300 hover:text-white hover:bg-white/5'
                }`}
              >
                My Orders
              </Link>
              <Link
                href="/invoices"
                className={`px-3 py-2 rounded-md text-xs font-semibold uppercase tracking-wider transition-colors ${
                  pathname.startsWith('/invoices')
                    ? 'bg-white/15 text-white'
                    : 'text-gray-300 hover:text-white hover:bg-white/5'
                }`}
              >
                Invoices &amp; Pay
              </Link>
              <Link
                href="/catalogue/sample"
                className="px-3 py-2 rounded-md text-xs font-semibold uppercase tracking-wider text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
              >
                Sample Catalogue
              </Link>
              <Link
                href="/catalogue/bulk"
                className="px-3 py-2 rounded-md text-xs font-semibold uppercase tracking-wider text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
              >
                Bulk Catalogue
              </Link>
              <Link
                href="/quotations"
                className={`px-3 py-2 rounded-md text-xs font-semibold uppercase tracking-wider transition-colors ${
                  pathname === '/quotations'
                    ? 'bg-white/15 text-white'
                    : 'text-gray-300 hover:text-white hover:bg-white/5'
                }`}
              >
                Quotations
              </Link>
              <Link
                href="/custom-design"
                className="px-3 py-2 rounded-md text-xs font-semibold uppercase tracking-wider text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
              >
                Custom Inquiries
              </Link>
            </nav>
          </div>

          {/* User info & Sign out */}
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-semibold text-white">
                {user?.fullName || 'Business User'}
              </div>
              <div className="text-[11px] text-gray-400">
                {user?.business?.companyName || 'Corporate Client'}
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-white/10 hover:bg-red-500/20 text-gray-200 hover:text-red-300 transition-colors border border-white/10"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Account Verification Alert Banner (if pending) */}
      {isPending && (
        <div className="bg-amber-500/10 border-b border-amber-500/30 text-amber-900 px-4 py-3">
          <div className="max-w-7xl mx-auto flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
            <div className="text-xs sm:text-sm font-medium">
              <span className="font-semibold">Business Account Pending Verification:</span> Your
              registration is currently being verified by InfiKnit administrators. Sample and bulk
              ordering will be enabled as soon as your business credentials and GSTIN are verified.
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-brand-border bg-white py-4 text-center text-xs text-brand-muted">
        InfiKnit Apparel &copy; {new Date().getFullYear()}. Enterprise B2B Manufacturing Platform.
      </footer>
    </div>
  );
}
