'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { LayoutDashboard, Users, Package, FileText, ShoppingCart, Building2 } from 'lucide-react';

export default function ResellerDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [customerCount, setCustomerCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const [dashRes, custRes] = await Promise.all([
          fetch('/api/v1/reseller/dashboard', { cache: 'no-store' }),
          fetch('/api/v1/reseller/customers', { cache: 'no-store' })
        ]);
        const dashJson = await dashRes.json();
        if (!dashRes.ok || !dashJson.success) {
          setError(dashJson.error || 'Failed to load reseller dashboard.');
        } else {
          setStats(dashJson.data);
        }
        if (custRes.ok) {
          const custJson = await custRes.json();
          setCustomerCount(custJson.data?.length || 0);
        }
      } catch {
        setError('Network error loading reseller dashboard.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div className="p-6 text-sm text-brand-slate">Loading Reseller Dashboard...</div>;
  if (error) return <div className="p-6 text-sm text-red-600">{error}</div>;

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="border-b border-brand-border pb-4">
        <h1 className="text-xl font-bold text-brand-navy flex items-center gap-2">
          <LayoutDashboard className="w-5 h-5 text-brand-gold" />
          Reseller Partner Dashboard
        </h1>
        <p className="text-xs text-brand-slate mt-1">
          Manage your customers, wholesale enquiries, and orders with InfiKnit Apparel.
        </p>
      </div>

      {/* Quick Navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        <Link href="/reseller/dashboard" className="p-3 bg-[#101F30] text-white font-semibold rounded-sm flex items-center gap-2">
          <LayoutDashboard className="w-4 h-4 text-brand-gold" /> Dashboard
        </Link>
        <Link href="/reseller/customers" className="p-3 bg-white border border-brand-border hover:border-brand-gold font-semibold text-brand-navy rounded-sm flex items-center gap-2">
          <Users className="w-4 h-4 text-brand-gold" /> My Customers
        </Link>
        <Link href="/reseller/catalog" className="p-3 bg-white border border-brand-border hover:border-brand-gold font-semibold text-brand-navy rounded-sm flex items-center gap-2">
          <Package className="w-4 h-4 text-brand-gold" /> Product Catalogue
        </Link>
        <Link href="/quotations" className="p-3 bg-white border border-brand-border hover:border-brand-gold font-semibold text-brand-navy rounded-sm flex items-center gap-2">
          <FileText className="w-4 h-4 text-brand-gold" /> Quotations
        </Link>
        <Link href="/orders" className="p-3 bg-white border border-brand-border hover:border-brand-gold font-semibold text-brand-navy rounded-sm flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-brand-gold" /> Orders
        </Link>
        <Link href="/business-profile" className="p-3 bg-white border border-brand-border hover:border-brand-gold font-semibold text-brand-navy rounded-sm flex items-center gap-2">
          <Building2 className="w-4 h-4 text-brand-gold" /> Business Profile
        </Link>
      </div>

      {/* Real DB Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-brand-border p-4 rounded-sm">
          <p className="text-xs text-brand-slate uppercase">Total Customers</p>
          <p className="text-2xl font-bold text-brand-navy mt-1">{customerCount}</p>
        </div>
        <div className="bg-white border border-brand-border p-4 rounded-sm">
          <p className="text-xs text-brand-slate uppercase">Total Enquiries</p>
          <p className="text-2xl font-bold text-brand-navy mt-1">{stats?.totalEnquiries ?? 0}</p>
        </div>
        <div className="bg-white border border-brand-border p-4 rounded-sm">
          <p className="text-xs text-brand-slate uppercase">Active Orders</p>
          <p className="text-2xl font-bold text-brand-navy mt-1">{stats?.activeOrders ?? 0}</p>
        </div>
        <div className="bg-white border border-brand-border p-4 rounded-sm">
          <p className="text-xs text-brand-slate uppercase">Pending Payments</p>
          <p className="text-2xl font-bold text-amber-700 mt-1">{stats?.pendingPayments ?? 0}</p>
        </div>
      </div>
    </div>
  );
}
