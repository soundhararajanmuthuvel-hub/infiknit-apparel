'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X, ArrowRight, ChevronDown, Search, Lock, UserPlus, LogOut, LayoutDashboard, Package, FileText, Receipt, ShoppingCart } from 'lucide-react';
import { isInternalStaff } from '@infiknit/shared';
import { Button } from '@/components/ui/Button';
import { CreateAccountModal } from '@/components/auth/CreateAccountModal';

interface NavUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  business?: {
    verificationStatus?: string;
  } | null;
}

export const PublicNavbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [productsDropdownOpen, setProductsDropdownOpen] = useState(false);
  const [createAccountOpen, setCreateAccountOpen] = useState(false);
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
  const [user, setUser] = useState<NavUser | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileDropdownRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  const isActive = (path: string) => {
    if (path === '/') return pathname === '/';
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  useEffect(() => {
    let active = true;
    async function loadSession() {
      try {
        const res = await fetch('/api/v1/auth/me', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (active && json.success && json.data) {
            setUser(json.data);
            setCreateAccountOpen(false);
          } else if (active) {
            setUser(null);
          }
        } else if (active) {
          setUser(null);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setAuthLoaded(true);
      }
    }
    loadSession();
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/v1/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setProfileMenuOpen(false);
      setMobileMenuOpen(false);
      router.push('/');
      router.refresh();
    }
  };

  const getInitials = (name: string) =>
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase())
      .join('') || 'U';

  const getRoleLinks = (role: string) => {
    if (isInternalStaff(role)) {
      return [
        { label: 'Admin Dashboard', href: '/admin', icon: LayoutDashboard },
        { label: 'Orders', href: '/admin/orders', icon: Package },
        { label: 'Invoices', href: '/admin/invoices', icon: Receipt }
      ];
    }
    if (role === 'RESELLER') {
      return [
        { label: 'Reseller Portal', href: '/reseller', icon: LayoutDashboard },
        { label: 'Reseller Catalog', href: '/reseller/catalog', icon: Package }
      ];
    }
    return [
      { label: 'My Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { label: 'Create Enquiry', href: '/custom-design', icon: FileText },
      { label: 'My Orders', href: '/orders', icon: Package },
      { label: 'My Quotations', href: '/quotations', icon: FileText },
      { label: 'My Invoices', href: '/invoices', icon: Receipt }
    ];
  };

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProductsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
      setMobileMenuOpen(false);
    }
  };

  const productCategories = [
    { label: 'All Garment Lines', href: '/shop' },
    { label: "Men's Knitwear & Polos", href: '/shop?audience=MEN' },
    { label: "Women's Fine Gauge", href: '/shop?audience=WOMEN' },
    { label: "Boys' Premium Casuals", href: '/shop?audience=BOYS' },
    { label: "Girls' Everyday Knits", href: '/shop?audience=GIRLS' },
    { label: 'Pima & Mercerized Polos', href: '/shop?category=polo' },
    { label: 'Heavy Oversized Tees', href: '/shop?category=oversized' },
    { label: 'Corporate Uniforms', href: '/shop?category=uniforms' },
    { label: 'Custom Silhouettes', href: '/custom-design' }
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-[#101E30] text-brand-canvas shadow-lg border-b border-[#1E2C3F]">
      {/* Main Header Bar */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 xl:px-4 2xl:px-8">
        <div className="flex items-center justify-between h-20 gap-2 lg:gap-3">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-3 shrink-0 focus:outline-none focus:ring-2 focus:ring-brand-gold rounded-xs"
          >
            <div className="relative w-36 sm:w-40 h-11 flex items-center">
              <Image
                src="/brand/logo.png"
                alt="InfiKnit Apparel Logo"
                width={160}
                height={40}
                className="object-contain w-full h-full invert mix-blend-screen"
                priority
              />
            </div>
          </Link>

          {/* 3. Search Bar (Desktop 2XL+) */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden 2xl:flex w-44 shrink-0 relative items-center"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search fabrics, GSM, apparel styles..."
              className="w-full bg-[#19273C] border border-[#2B3B52] rounded-xs py-2 pl-9 pr-3 text-xs text-brand-canvas placeholder-brand-canvas/50 focus:outline-none focus:border-brand-gold focus:ring-1 focus:ring-brand-gold transition-colors"
            />
            <Search className="w-4 h-4 text-brand-canvas/50 absolute left-3 pointer-events-none" />
          </form>

          {/* Desktop Navigation Links */}
          <nav className="hidden min-[1360px]:flex items-center gap-3 2xl:gap-5 text-xs tracking-wider" aria-label="Main Navigation">
            <Link
              href="/"
              className={`text-xs uppercase tracking-wider font-semibold transition-colors focus:outline-none focus:ring-1 focus:ring-brand-gold rounded-xs px-1 py-1 ${
                isActive('/')
                  ? 'text-brand-gold border-b-2 border-brand-gold pb-0.5'
                  : 'text-brand-canvas/90 hover:text-brand-gold'
              }`}
            >
              Home
            </Link>

            {/* Products Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setProductsDropdownOpen(!productsDropdownOpen)}
                className={`text-xs uppercase tracking-wider font-semibold transition-colors flex items-center gap-1 focus:outline-none focus:ring-1 focus:ring-brand-gold rounded-xs px-1 py-1 ${
                  isActive('/shop')
                    ? 'text-brand-gold border-b-2 border-brand-gold pb-0.5'
                    : 'text-brand-canvas/90 hover:text-brand-gold'
                }`}
                aria-expanded={productsDropdownOpen}
                aria-haspopup="true"
              >
                <span>Products</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    productsDropdownOpen ? 'rotate-180 text-brand-gold' : 'text-brand-canvas/60'
                  }`}
                />
              </button>

              {productsDropdownOpen && (
                <div className="absolute top-full left-0 mt-2 w-56 bg-[#101E30] border border-[#2B3B52] rounded-xs shadow-2xl py-2 z-50 animate-in fade-in-50 zoom-in-95 duration-150">
                  {productCategories.map((cat) => (
                    <Link
                      key={cat.label}
                      href={cat.href}
                      onClick={() => setProductsDropdownOpen(false)}
                      className="block px-4 py-2 text-xs font-medium text-brand-canvas/90 hover:bg-[#19273C] hover:text-brand-gold transition-colors border-l-2 border-transparent hover:border-brand-gold"
                    >
                      {cat.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link
              href="/catalogue/sample"
              className={`text-xs uppercase tracking-wider font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus:ring-1 focus:ring-brand-gold rounded-xs px-1 py-1 ${
                isActive('/catalogue/sample')
                  ? 'text-brand-gold border-b-2 border-brand-gold pb-0.5'
                  : 'text-brand-canvas/90 hover:text-brand-gold'
              }`}
            >
              <span>Sample</span>
              <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold rounded-xs bg-brand-gold text-brand-navy whitespace-nowrap">
                50 PCS
              </span>
            </Link>

            <Link
              href="/catalogue/bulk"
              className={`text-xs uppercase tracking-wider font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus:ring-1 focus:ring-brand-gold rounded-xs px-1 py-1 ${
                isActive('/catalogue/bulk')
                  ? 'text-brand-gold border-b-2 border-brand-gold pb-0.5'
                  : 'text-brand-canvas/90 hover:text-brand-gold'
              }`}
            >
              <span>Bulk</span>
              <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold rounded-xs bg-[#19273C] text-brand-gold border border-brand-gold/30 whitespace-nowrap">
                500+ MOQ
              </span>
            </Link>

            <Link
              href="/custom-design"
              className={`text-xs uppercase tracking-wider font-semibold transition-colors whitespace-nowrap focus:outline-none focus:ring-1 focus:ring-brand-gold rounded-xs px-1 py-1 ${
                isActive('/custom-design')
                  ? 'text-brand-gold border-b-2 border-brand-gold pb-0.5'
                  : 'text-brand-canvas/90 hover:text-brand-gold'
              }`}
            >
              Custom Apparel
            </Link>

            <Link
              href="/uniform-customization"
              className={`text-xs uppercase tracking-wider font-semibold transition-colors whitespace-nowrap focus:outline-none focus:ring-1 focus:ring-brand-gold rounded-xs px-1 py-1 ${
                isActive('/uniform-customization')
                  ? 'text-brand-gold border-b-2 border-brand-gold pb-0.5'
                  : 'text-brand-canvas/90 hover:text-brand-gold'
              }`}
            >
              Uniforms
            </Link>

            <Link
              href="/about"
              className={`text-xs uppercase tracking-wider font-semibold transition-colors whitespace-nowrap focus:outline-none focus:ring-1 focus:ring-brand-gold rounded-xs px-1 py-1 ${
                isActive('/about')
                  ? 'text-brand-gold border-b-2 border-brand-gold pb-0.5'
                  : 'text-brand-canvas/90 hover:text-brand-gold'
              }`}
            >
              About Us
            </Link>

            <Link
              href="/contact"
              className={`text-xs uppercase tracking-wider font-semibold transition-colors focus:outline-none focus:ring-1 focus:ring-brand-gold rounded-xs px-1 py-1 ${
                isActive('/contact')
                  ? 'text-brand-gold border-b-2 border-brand-gold pb-0.5'
                  : 'text-brand-canvas/90 hover:text-brand-gold'
              }`}
            >
              Contact
            </Link>
          </nav>

          {/* 4. Client Login & 5. Business Registration OR Authenticated Profile Dropdown */}
          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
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
            {authLoaded && user ? (
              <div className="relative" ref={profileDropdownRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm bg-[#19273C] border border-[#2B3B52] hover:border-brand-gold text-brand-canvas transition-colors"
                >
                  <span className="w-6 h-6 rounded-full bg-brand-gold text-brand-navy text-[11px] font-bold flex items-center justify-center">
                    {getInitials(user.fullName)}
                  </span>
                  <span className="text-xs font-semibold max-w-[130px] truncate">
                    {user.fullName}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-brand-gold" />
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-56 bg-white border border-brand-border rounded-sm shadow-xl py-1.5 z-50 text-brand-navy"
                  >
                    <div className="px-3.5 py-2 border-b border-brand-border">
                      <p className="text-xs font-bold truncate">{user.fullName}</p>
                      <p className="text-[11px] text-brand-slate truncate">{user.email}</p>
                    </div>
                    {getRoleLinks(user.role).map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          role="menuitem"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium hover:bg-brand-surface transition-colors"
                        >
                          <Icon className="w-3.5 h-3.5 text-brand-gold" />
                          {item.label}
                        </Link>
                      );
                    })}
                    <div className="border-t border-brand-border mt-1 pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link href="/login" className="focus:outline-none focus:ring-2 focus:ring-brand-gold rounded-xs">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-brand-canvas hover:text-brand-gold hover:bg-[#19273C] border border-[#2B3B52] text-xs"
                    leftIcon={<Lock className="w-3.5 h-3.5 text-brand-gold" />}
                  >
                    Client Login
                  </Button>
                </Link>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setCreateAccountOpen(true)}
                  className="text-brand-navy font-bold text-xs bg-brand-gold hover:bg-[#B0883E] shadow-sm"
                  leftIcon={<UserPlus className="w-3.5 h-3.5" />}
                >
                  Register Business
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex min-[1360px]:hidden items-center gap-2">
            <Link href="/login" className="sm:hidden p-1.5 text-brand-canvas hover:text-brand-gold">
              <Lock className="w-5 h-5 text-brand-gold" />
            </Link>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-brand-canvas hover:text-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold rounded-xs"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-[#101E30] border-t border-[#1E2C3F] px-4 pt-4 pb-6 space-y-4">
          {/* Mobile Search */}
          <form onSubmit={handleSearchSubmit} className="relative w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search fabrics, GSM, styles..."
              className="w-full bg-[#19273C] border border-[#2B3B52] rounded-xs py-2 pl-9 pr-3 text-xs text-brand-canvas placeholder-brand-canvas/50 focus:outline-none focus:border-brand-gold"
            />
            <Search className="w-4 h-4 text-brand-canvas/50 absolute left-3 top-2.5 pointer-events-none" />
          </form>

          {/* Navigation Links */}
          <nav className="flex flex-col space-y-1.5 text-xs font-semibold uppercase tracking-wider" aria-label="Mobile Navigation">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`py-2 px-3 rounded-xs transition-colors ${
                isActive('/') ? 'text-brand-gold bg-[#19273C]' : 'text-brand-canvas/90 hover:text-brand-gold'
              }`}
            >
              Home
            </Link>

            {/* Mobile Categories Accordion */}
            <div className="border-t border-b border-[#1E2C3F] py-2 my-1">
              <span className="block px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-brand-gold">
                Garment Lines &amp; Categories
              </span>
              <div className="grid grid-cols-2 gap-1 px-2 pt-1">
                {productCategories.map((cat) => (
                  <Link
                    key={cat.label}
                    href={cat.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-[11px] py-1.5 px-2 rounded-xs text-brand-canvas/80 hover:bg-[#19273C] hover:text-brand-gold transition-colors"
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </div>

            <Link
              href="/catalogue/sample"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center justify-between py-2 px-3 rounded-xs transition-colors ${
                isActive('/catalogue/sample') ? 'text-brand-gold bg-[#19273C]' : 'text-brand-canvas/90 hover:text-brand-gold'
              }`}
            >
              <span>Sample Catalogue</span>
              <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold rounded-xs bg-brand-gold text-brand-navy">
                50 PCS EXACT
              </span>
            </Link>

            <Link
              href="/catalogue/bulk"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center justify-between py-2 px-3 rounded-xs transition-colors ${
                isActive('/catalogue/bulk') ? 'text-brand-gold bg-[#19273C]' : 'text-brand-canvas/90 hover:text-brand-gold'
              }`}
            >
              <span>Bulk Catalogue</span>
              <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold rounded-xs bg-[#19273C] text-brand-gold border border-brand-gold/30">
                500+ MOQ
              </span>
            </Link>

            <Link
              href="/custom-design"
              onClick={() => setMobileMenuOpen(false)}
              className={`py-2 px-3 rounded-xs transition-colors ${
                isActive('/custom-design') ? 'text-brand-gold bg-[#19273C]' : 'text-brand-canvas/90 hover:text-brand-gold'
              }`}
            >
              Custom Apparel Manufacturing
            </Link>

            <Link
              href="/about"
              onClick={() => setMobileMenuOpen(false)}
              className={`py-2 px-3 rounded-xs transition-colors ${
                isActive('/about') ? 'text-brand-gold bg-[#19273C]' : 'text-brand-canvas/90 hover:text-brand-gold'
              }`}
            >
              Factory &amp; Capabilities
            </Link>

            <Link
              href="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className={`py-2 px-3 rounded-xs transition-colors ${
                isActive('/contact') ? 'text-brand-gold bg-[#19273C]' : 'text-brand-canvas/90 hover:text-brand-gold'
              }`}
            >
              Contact Us
            </Link>
          </nav>

          {/* Auth Actions in Mobile */}
          {authLoaded && user ? (
            <div className="pt-2 border-t border-[#1E2C3F] space-y-2">
              <div className="px-2 py-1.5 flex items-center gap-2.5 text-brand-canvas">
                <span className="w-7 h-7 rounded-full bg-brand-gold text-brand-navy text-xs font-bold flex items-center justify-center">
                  {getInitials(user.fullName)}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{user.fullName}</p>
                  <p className="text-[11px] text-gray-400 truncate">{user.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {getRoleLinks(user.role).map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2 px-2 text-xs font-semibold text-brand-canvas bg-[#19273C] border border-[#2B3B52] rounded-xs hover:text-brand-gold"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2 text-xs font-bold text-red-400 bg-[#19273C] border border-red-900/40 rounded-xs hover:bg-red-950/30"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="pt-2 border-t border-[#1E2C3F] grid grid-cols-2 gap-3">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 text-xs font-semibold text-brand-canvas bg-[#19273C] border border-[#2B3B52] rounded-xs hover:text-brand-gold"
              >
                Client Login
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCreateAccountOpen(true);
                }}
                className="w-full text-center py-2 text-xs font-bold text-brand-navy bg-brand-gold rounded-xs hover:bg-[#B0883E]"
              >
                Register Business
              </button>
            </div>
          )}
        </div>
      )}
      <CreateAccountModal isOpen={createAccountOpen} onClose={() => setCreateAccountOpen(false)} />
    </header>
  );
};
