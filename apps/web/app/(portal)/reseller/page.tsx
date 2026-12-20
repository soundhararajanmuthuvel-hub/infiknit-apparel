'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, FileText, ShoppingCart, CreditCard, Truck } from 'lucide-react';

export default function ResellerDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/reseller/dashboard')
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setData(j.data);
        else setError(j.error || 'Access denied or pending approval.');
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="p-8 text-sm text-red-600">{error}</div>;
  if (!data) return <div className="p-8 text-sm text-gray-500">Loading Reseller Dashboard...</div>;

  const cards = [
    { label: 'Pending Quotations', value: data.pendingQuotations, icon: FileText, href: '/quotations' },
    { label: 'Confirmed Orders', value: data.confirmedOrders, icon: ShoppingCart, href: '/orders' },
    { label: 'In Production', value: data.inProductionOrders, icon: Package, href: '/orders' },
    { label: 'Dispatched Orders', value: data.dispatchedOrders, icon: Truck, href: '/orders' },
    { label: 'Verified Payments', value: `₹${Number(data.verifiedPaymentsTotal).toFixed(2)}`, icon: CreditCard, href: '/invoices' },
    { label: 'Outstanding Balance', value: `₹${Number(data.outstandingBalance).toFixed(2)}`, icon: CreditCard, href: '/invoices' }
  ];

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101F30]">Reseller Portal</h1>
          <p className="text-sm text-gray-600">Wholesale catalog, quotations, orders, and verified payments.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/reseller/catalog" className="px-4 py-2 text-xs font-semibold rounded bg-[#101F30] text-white">Wholesale Catalog</Link>
          <Link href="/quotations" className="px-4 py-2 text-xs font-semibold rounded border bg-white text-[#101F30]">Quotations</Link>
          <Link href="/orders" className="px-4 py-2 text-xs font-semibold rounded border bg-white text-[#101F30]">Orders</Link>
          <Link href="/invoices" className="px-4 py-2 text-xs font-semibold rounded border bg-white text-[#101F30]">Invoices</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} href={c.href} className="bg-white border rounded-xl p-5 shadow-sm hover:border-[#C9A04B] flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold">{c.label}</p>
                <p className="text-2xl font-bold text-[#101F30] mt-1">{c.value}</p>
              </div>
              <Icon className="w-6 h-6 text-[#C9A04B]" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
