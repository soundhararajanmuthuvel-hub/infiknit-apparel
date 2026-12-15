'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BarChart3, Users, CalendarClock, IndianRupee, TrendingUp } from 'lucide-react';

interface DashboardData {
  totalLeads: number;
  newLeads: number;
  contactedLeads: number;
  qualifiedLeads: number;
  convertedLeads: number;
  lostLeads: number;
  pendingFollowUps: number;
  totalCampaignSpend: number;
  conversionRate: number;
  bySource: Record<string, number>;
  byCampaign: Record<string, number>;
}

export default function MarketingDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/admin/marketing/dashboard')
      .then((r) => r.json())
      .then((j) => { if (j.success) setData(j.data); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-6 text-sm text-gray-600">Loading Marketing Dashboard...</div>;
  if (!data) return <div className="p-6 text-sm text-red-600">Failed to load marketing metrics.</div>;

  const cards = [
    { label: 'Total Leads', value: data.totalLeads, icon: Users },
    { label: 'New Leads', value: data.newLeads, icon: Users },
    { label: 'Qualified Leads', value: data.qualifiedLeads, icon: TrendingUp },
    { label: 'Converted Leads', value: data.convertedLeads, icon: BarChart3 },
    { label: 'Pending Follow-ups', value: data.pendingFollowUps, icon: CalendarClock },
    { label: 'Campaign Spend', value: `₹${data.totalCampaignSpend.toFixed(2)}`, icon: IndianRupee },
    { label: 'Conversion Rate', value: `${data.conversionRate}%`, icon: TrendingUp }
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101F30]">Marketing Dashboard</h1>
          <p className="text-sm text-gray-600">Live lead, campaign, and conversion metrics from MySQL.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/marketing/leads" className="px-3 py-2 text-xs font-semibold rounded bg-[#101F30] text-white">Manage Leads</Link>
          <Link href="/admin/marketing/campaigns" className="px-3 py-2 text-xs font-semibold rounded border bg-white text-[#101F30]">Campaigns</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white border rounded-xl p-4 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold">{c.label}</p>
                <p className="text-2xl font-bold text-[#101F30] mt-1">{c.value}</p>
              </div>
              <Icon className="w-6 h-6 text-[#C9A04B]" />
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#101F30] uppercase">Leads by Source</h2>
          {Object.keys(data.bySource).length === 0 ? (
            <p className="text-xs text-gray-500">No leads recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {Object.entries(data.bySource).map(([source, count]) => (
                <div key={source} className="flex justify-between text-sm border-b pb-1">
                  <span>{source}</span>
                  <span className="font-semibold">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="bg-white border rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#101F30] uppercase">Leads by Campaign</h2>
          {Object.keys(data.byCampaign).length === 0 ? (
            <p className="text-xs text-gray-500">No campaign leads recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {Object.entries(data.byCampaign).map(([camp, count]) => (
                <div key={camp} className="flex justify-between text-sm border-b pb-1">
                  <span>{camp}</span>
                  <span className="font-semibold">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
