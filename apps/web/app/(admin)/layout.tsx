'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  Package,
  FileText,
  ShoppingCart,
  CreditCard,
  QrCode,
  ShieldCheck,
  History,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Layers,
  MessageSquare,
  Mail,
  Palette,
  Receipt,
  Truck,
  Settings as SettingsIcon,
  Sliders,
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import { hasPermission } from '@infiknit/shared';

interface AdminUser {
  userId: string;
  fullName: string;
  email: string;
  role: string;
  permissions: string[];
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const isRouteActive = (href: string) => {
    if (!pathname) return false;
    if (href === '/admin') return pathname === '/admin';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const toggleGroup = (groupKey: string) => {
    setExpandedGroups((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };
  const [pendingBusinessesCount, setPendingBusinessesCount] = useState<number | null>(null);

  useEffect(() => {
    async function loadAdminUser() {
      try {
        const res = await fetch('/api/v1/auth/me');
        if (!res.ok) {
          router.push('/login');
          return;
        }
        const data = await res.json();
        if (data.success) {
          const u: AdminUser = data.data;
          // Check if admin/staff role
          if (
            u.role !== 'SUPER_ADMIN' &&
            u.role !== 'SALES_ADMIN' &&
            u.role !== 'PRODUCTION_MANAGER'
          ) {
            router.push('/dashboard');
            return;
          }
          setUser(u);
        } else {
          router.push('/login');
        }
      } catch (err) {
        console.error('Failed to load admin profile:', err);
        router.push('/login');
      } finally {
        setLoading(false);
      }
    }
    loadAdminUser();
  }, [router]);

  useEffect(() => {
    if (!user) return;
    // Load pending businesses count if user has businesses:view permission
    if (user.role === 'SUPER_ADMIN' || hasPermission(user.permissions, 'businesses:view')) {
      fetch('/api/v1/admin/businesses?status=PENDING_APPROVAL&limit=1')
        .then(res => res.json())
        .then(data => {
          if (data.success && data.data?.pagination) {
            setPendingBusinessesCount(data.data.pagination.total);
          }
        })
        .catch(() => {});
    }
  }, [user]);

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
          <span className="text-sm font-medium">Authenticating admin workspace...</span>
        </div>
      </div>
    );
  }

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const perms = user?.permissions || [];

  const navItems = [
    {
      label: 'Dashboard',
      href: '/admin',
      icon: LayoutDashboard,
      visible: true
    },
    {
      label: 'Businesses',
      href: '/admin/businesses',
      icon: Building2,
      visible: isSuperAdmin || hasPermission(perms, 'businesses:view'),
      badge: pendingBusinessesCount && pendingBusinessesCount > 0 ? pendingBusinessesCount : undefined
    },
    {
      label: 'Products',
      href: '/admin/catalogue',
      icon: Package,
      visible: isSuperAdmin || hasPermission(perms, 'products:view')
    },
    {
      label: 'Inventory Management',
      href: '/admin/inventory',
      icon: Package,
      visible: isSuperAdmin || hasPermission(perms, 'inventory:view')
    },
    {
      label: '  • Stock Overview',
      href: '/admin/inventory/stock',
      icon: Layers,
      visible: isSuperAdmin || hasPermission(perms, 'inventory:view')
    },
    {
      label: '  • Stock In',
      href: '/admin/inventory/stock-in',
      icon: Layers,
      visible: isSuperAdmin || hasPermission(perms, 'inventory:receive')
    },
    {
      label: '  • Stock Out',
      href: '/admin/inventory/stock-out',
      icon: Layers,
      visible: isSuperAdmin || hasPermission(perms, 'inventory:issue')
    },
    {
      label: '  • Stock Adjustments',
      href: '/admin/inventory/adjustments',
      icon: Layers,
      visible: isSuperAdmin || hasPermission(perms, 'inventory:adjust')
    },
    {
      label: '  • Low Stock Alerts',
      href: '/admin/inventory/alerts',
      icon: Layers,
      visible: isSuperAdmin || hasPermission(perms, 'inventory:view')
    },
    {
      label: '  • Movement History',
      href: '/admin/inventory/movements',
      icon: Layers,
      visible: isSuperAdmin || hasPermission(perms, 'inventory:view')
    },
    {
      label: 'Categories',
      href: '/admin/categories',
      icon: Layers,
      visible: isSuperAdmin || hasPermission(perms, 'products:view')
    },
    {
      label: 'B2B Enquiries',
      href: '/admin/b2b-enquiries',
      icon: MessageSquare,
      visible: isSuperAdmin || hasPermission(perms, 'quotations:view')
    },
    {
      label: 'B2C Enquiries',
      href: '/admin/b2c-enquiries',
      icon: Mail,
      visible: isSuperAdmin || hasPermission(perms, 'quotations:view')
    },
    {
      label: 'Custom Designs',
      href: '/admin/custom-designs',
      icon: Palette,
      visible: isSuperAdmin || hasPermission(perms, 'quotations:view')
    },
    {
      label: 'Proforma Invoices',
      href: '/admin/proforma-invoices',
      icon: FileText,
      visible: isSuperAdmin || hasPermission(perms, 'quotations:view')
    },
    {
      label: 'Orders',
      href: '/admin/orders',
      icon: ShoppingCart,
      visible: isSuperAdmin || hasPermission(perms, 'orders:view')
    },
    {
      label: 'Payments',
      href: '/admin/payments',
      icon: CreditCard,
      visible: isSuperAdmin || hasPermission(perms, 'payments:view')
    },
    {
      label: 'Final Tax Invoices',
      href: '/admin/payments',
      icon: Receipt,
      visible: isSuperAdmin || hasPermission(perms, 'payments:view')
    },
    {
      label: 'Tracking',
      href: '/admin/tracking',
      icon: Truck,
      visible: isSuperAdmin || hasPermission(perms, 'orders:view')
    },
    {
      label: 'Banners',
      href: '/admin/banners',
      icon: Sliders,
      visible: isSuperAdmin || hasPermission(perms, 'banners:view')
    },
    {
      label: 'Settings',
      href: '/admin/payment-settings',
      icon: SettingsIcon,
      visible: isSuperAdmin || hasPermission(perms, 'settings:view')
    },
    {
      label: 'User Management',
      href: '/admin/users',
      icon: SettingsIcon,
      visible: isSuperAdmin || hasPermission(perms, 'users:view')
    },
    {
      label: 'Audit Logs',
      href: '/admin/audit-logs',
      icon: History,
      visible: isSuperAdmin || hasPermission(perms, 'audit:view')
    }
  ];

  const navGroups: Array<{
    key: string;
    label: string;
    items: typeof navItems;
  }> = [
    {
      key: 'SALES',
      label: 'SALES',
      items: navItems.filter((i) =>
        ['Dashboard', 'Businesses', 'B2B Enquiries', 'B2C Enquiries', 'Custom Designs', 'Proforma Invoices'].includes(i.label)
      )
    },
    {
      key: 'MARKETING',
      label: 'MARKETING',
      items: [
        { label: 'Marketing Dashboard', href: '/admin/marketing', icon: LayoutDashboard, visible: isSuperAdmin || hasPermission(perms, 'marketing:dashboard:view') },
        { label: 'Meta Ads', href: '/admin/marketing/meta', icon: Sliders, visible: isSuperAdmin || hasPermission(perms, 'marketing:campaigns:view') },
        { label: 'Leads', href: '/admin/marketing/leads', icon: MessageSquare, visible: isSuperAdmin || hasPermission(perms, 'marketing:leads:view') },
        { label: 'Campaigns', href: '/admin/marketing/campaigns', icon: Layers, visible: isSuperAdmin || hasPermission(perms, 'marketing:campaigns:view') },
        { label: 'Follow-ups', href: '/admin/marketing/follow-ups', icon: History, visible: isSuperAdmin || hasPermission(perms, 'marketing:leads:view') },
        { label: 'Reports', href: '/admin/marketing/reports', icon: FileText, visible: isSuperAdmin || hasPermission(perms, 'marketing:reports:view') }
      ]
    },
    {
      key: 'INVENTORY',
      label: 'INVENTORY',
      items: [
        ...navItems.filter((i) => ['Products', 'Categories'].includes(i.label)),
        { label: 'Stock Overview', href: '/admin/inventory/stock', icon: Layers, visible: isSuperAdmin || hasPermission(perms, 'inventory:view') },
        { label: 'Stock In', href: '/admin/inventory/stock-in', icon: Layers, visible: isSuperAdmin || hasPermission(perms, 'inventory:view') },
        { label: 'Stock Out', href: '/admin/inventory/stock-out', icon: Layers, visible: isSuperAdmin || hasPermission(perms, 'inventory:view') },
        { label: 'Stock Adjustments', href: '/admin/inventory/adjustments', icon: Sliders, visible: isSuperAdmin || hasPermission(perms, 'inventory:view') },
        { label: 'Low Stock Alerts', href: '/admin/inventory/alerts', icon: Layers, visible: isSuperAdmin || hasPermission(perms, 'inventory:view') },
        { label: 'Movement History', href: '/admin/inventory/movements', icon: History, visible: isSuperAdmin || hasPermission(perms, 'inventory:view') }
      ]
    },
    {
      key: 'FINANCE',
      label: 'FINANCE',
      items: navItems.filter((i) => ['Orders', 'Payments'].includes(i.label))
    },
    {
      key: 'OPERATIONS',
      label: 'OPERATIONS',
      items: navItems.filter((i) => ['Tracking'].includes(i.label))
    },
    {
      key: 'WEBSITE',
      label: 'WEBSITE',
      items: navItems.filter((i) => ['Banners', 'Settings'].includes(i.label))
    },
    {
      key: 'ADMINISTRATION',
      label: 'ADMINISTRATION',
      items: navItems.filter((i) => ['User Management', 'Audit Logs'].includes(i.label))
    }
  ];

  return (
    <div className="min-h-screen bg-[#F4F5F7] flex font-sans">
      {/* Dark Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 h-screen bg-brand-navy text-white flex flex-col transition-transform duration-200 md:sticky md:top-0 md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
          <Link href="/admin" className="flex items-center gap-3">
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
              <span className="font-heading font-bold text-sm tracking-wider text-white">
                INFIKNIT
              </span>
              <span className="text-[10px] tracking-wider text-brand-gold font-semibold uppercase -mt-0.5">
                ERP ADMIN
              </span>
            </div>
          </Link>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden text-gray-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-2 overflow-y-auto overflow-x-hidden">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter((item) => item.visible);
            if (visibleItems.length === 0) return null;
            const hasActiveChild = visibleItems.some((item) => isRouteActive(item.href));
            const isExpanded = expandedGroups[group.key] ?? hasActiveChild;

            return (
              <div key={group.key} className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-bold tracking-wider text-gray-400 hover:text-white uppercase"
                >
                  <span>{group.label}</span>
                  {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </button>
                {isExpanded && (
                  <div className="space-y-1">
                    {visibleItems.map((item) => {
                      const active = isRouteActive(item.href);
                      const Icon = item.icon;
                      return (
                        <Link
                          key={`${item.href}-${item.label}`}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center justify-between px-3.5 py-2 rounded-md text-xs font-semibold tracking-wide transition-colors ${
                            active
                              ? 'bg-brand-gold text-brand-navy font-bold'
                              : 'text-gray-300 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </div>
                          {item.badge !== undefined && (
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                                active
                                  ? 'bg-brand-navy text-white'
                                  : 'bg-amber-500 text-brand-navy'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* User Info & Footer */}
        <div className="p-4 border-t border-white/10 bg-black/20">
          <div className="flex items-center justify-between">
            <div className="truncate pr-2">
              <div className="text-xs font-semibold text-white truncate">
                {user?.fullName}
              </div>
              <div className="text-[10px] text-brand-gold font-medium tracking-wider uppercase truncate">
                {user?.role.replace('_', ' ')}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded text-gray-400 hover:text-red-400 hover:bg-white/5 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Container */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-16 bg-white border-b border-brand-border px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-md text-brand-navy hover:bg-gray-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs sm:text-sm font-semibold text-brand-navy">
              InfiKnit Administration Portal
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs text-brand-muted hover:text-brand-navy font-medium"
            >
              <span>View Public Store</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
