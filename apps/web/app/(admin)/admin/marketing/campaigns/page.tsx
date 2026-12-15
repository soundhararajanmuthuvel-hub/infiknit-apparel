'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface CampaignRow {
  id: string;
  name: string;
  platform: string;
  status: string;
  budget: string;
  actualSpend: string;
  impressions: number;
  clicks: number;
  leadsCount: number;
  conversionsCount: number;
  utmCampaign?: string | null;
}

export default function MarketingCampaignsPage() {
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', platform: 'Meta / Facebook', budget: '0', actualSpend: '0', utmCampaign: '' });

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/marketing/campaigns');
      const json = await res.json();
      if (json.success) setCampaigns(json.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/admin/marketing/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    const json = await res.json();
    if (json.success) {
      setShowAdd(false);
      setForm({ name: '', platform: 'Meta / Facebook', budget: '0', actualSpend: '0', utmCampaign: '' });
      fetchCampaigns();
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101F30]">Marketing Campaigns</h1>
          <p className="text-sm text-gray-600">Track manually entered ad spend, UTM campaigns, and conversions.</p>
        </div>
        <Button onClick={() => setShowAdd(!showAdd)} className="bg-[#101F30] text-white text-xs">
          <Plus className="w-4 h-4 mr-1" /> New Campaign
        </Button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="bg-white border rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input required placeholder="Campaign Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border rounded px-3 py-2 text-sm" />
          <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} className="border rounded px-3 py-2 text-sm">
            {['Meta / Facebook', 'Instagram', 'Google', 'LinkedIn', 'WhatsApp', 'Other'].map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <input placeholder="UTM Campaign" value={form.utmCampaign} onChange={(e) => setForm({ ...form, utmCampaign: e.target.value })} className="border rounded px-3 py-2 text-sm" />
          <input type="number" placeholder="Budget (₹)" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} className="border rounded px-3 py-2 text-sm" />
          <input type="number" placeholder="Actual Spend (₹)" value={form.actualSpend} onChange={(e) => setForm({ ...form, actualSpend: e.target.value })} className="border rounded px-3 py-2 text-sm" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button type="submit" className="bg-[#101F30] text-white">Save</Button>
          </div>
        </form>
      )}

      <div className="bg-white border rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b text-xs uppercase text-gray-600">
            <tr>
              <th className="p-3">Campaign</th>
              <th className="p-3">Platform</th>
              <th className="p-3">UTM</th>
              <th className="p-3 text-right">Budget</th>
              <th className="p-3 text-right">Spend</th>
              <th className="p-3 text-right">Leads</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={7} className="p-6 text-center text-gray-500">Loading campaigns...</td></tr>
            ) : campaigns.length === 0 ? (
              <tr><td colSpan={7} className="p-6 text-center text-gray-500">No campaigns recorded.</td></tr>
            ) : (
              campaigns.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="p-3 font-semibold text-[#101F30]">{c.name}</td>
                  <td className="p-3">{c.platform}</td>
                  <td className="p-3 text-xs text-gray-500">{c.utmCampaign || '-'}</td>
                  <td className="p-3 text-right">₹{Number(c.budget).toFixed(2)}</td>
                  <td className="p-3 text-right">₹{Number(c.actualSpend).toFixed(2)}</td>
                  <td className="p-3 text-right">{c.leadsCount}</td>
                  <td className="p-3"><span className="px-2 py-1 rounded-full text-xs font-semibold bg-gray-100">{c.status}</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
