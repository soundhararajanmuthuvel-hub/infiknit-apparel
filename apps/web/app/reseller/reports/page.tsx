'use client';

import React, { useEffect, useState } from 'react';

interface ResellerReportData {
  totalCustomers: number;
  totalEnquiries: number;
  acceptedQuotations: number;
  activeOrders: number;
  completedOrders: number;
  wholesalePurchases: number;
  proposedCommission: number;
  approvedCommission: number;
  earnedCommission: number;
  settledCommission: number;
}

export default function ResellerReportsPage() {
  const [data, setData] = useState<ResellerReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/reseller/reports')
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setData(res.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-sm text-slate-600">Loading your reports...</div>;
  if (!data) return <div className="p-8 text-sm text-red-600">Unable to load reports.</div>;

  const cards = [
    { label: 'My Customers', value: data.totalCustomers },
    { label: 'My Enquiries', value: data.totalEnquiries },
    { label: 'Accepted Quotations', value: data.acceptedQuotations },
    { label: 'Active Orders', value: data.activeOrders },
    { label: 'Completed Orders', value: data.completedOrders },
    { label: 'Wholesale Purchases', value: `₹${data.wholesalePurchases.toLocaleString('en-IN')}` },
    { label: 'Approved Commission', value: `₹${data.approvedCommission.toLocaleString('en-IN')}` },
    { label: 'Settled Commission', value: `₹${data.settledCommission.toLocaleString('en-IN')}` }
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#101E30]">Reseller Commission & Order Reports</h1>
        <p className="text-sm text-slate-600">Summary of your customers, orders, and commission lifecycle.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs uppercase text-slate-500">{c.label}</p>
            <p className="mt-2 text-2xl font-semibold text-[#101E30]">{c.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
