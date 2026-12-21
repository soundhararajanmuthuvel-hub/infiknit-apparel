'use client';

import React, { useEffect, useState } from 'react';

interface AdminReportData {
  totalResellers: number;
  pendingResellers: number;
  activeResellers: number;
  totalCustomers: number;
  totalEnquiries: number;
  totalWholesaleSales: number;
  totalOrders: number;
  proposedCommission: number;
  approvedCommission: number;
  earnedCommission: number;
  settledCommission: number;
}

export default function AdminResellerReportsPage() {
  const [data, setData] = useState<AdminReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/admin/reseller-reports')
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setData(res.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-sm text-slate-600">Loading reseller reports...</div>;
  if (!data) return <div className="p-8 text-sm text-red-600">Unable to load reports.</div>;

  const cards = [
    { label: 'Total Resellers', value: data.totalResellers },
    { label: 'Active Resellers', value: data.activeResellers },
    { label: 'Pending Applications', value: data.pendingResellers },
    { label: 'Reseller Customers', value: data.totalCustomers },
    { label: 'Reseller Enquiries', value: data.totalEnquiries },
    { label: 'Total Wholesale Sales', value: `₹${data.totalWholesaleSales.toLocaleString('en-IN')}` },
    { label: 'Approved Commission', value: `₹${data.approvedCommission.toLocaleString('en-IN')}` },
    { label: 'Settled Commission', value: `₹${data.settledCommission.toLocaleString('en-IN')}` }
  ];

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#101E30]">Admin Reseller Reports</h1>
        <p className="text-sm text-slate-600">Live wholesale sales, reseller activity, and commission accounting.</p>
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
