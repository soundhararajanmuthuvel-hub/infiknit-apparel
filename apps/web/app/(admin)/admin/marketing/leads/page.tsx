'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Search, Plus, Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface LeadRow {
  id: string;
  referenceNumber: string;
  fullName: string;
  email: string;
  phone: string;
  businessName?: string | null;
  leadSource?: string | null;
  campaignName?: string | null;
  priority: string;
  followUpDate?: string | null;
  status?: { id: string; name: string; color: string };
}

export default function MarketingLeadsPage() {
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', businessName: '', leadSource: 'Website', campaignName: '' });
  const [feedback, setFeedback] = useState<string | null>(null);
  const [importRows, setImportRows] = useState<any[]>([]);
  const [importPreview, setImportPreview] = useState<any | null>(null);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (sourceFilter !== 'ALL') qs.set('source', sourceFilter);
      const res = await fetch(`/api/v1/admin/marketing/leads?${qs.toString()}`);
      const json = await res.json();
      if (json.success) setLeads(json.data.leads || []);
    } finally {
      setLoading(false);
    }
  }, [search, sourceFilter]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch('/api/v1/admin/marketing/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    const json = await res.json();
    if (json.success) {
      setShowAdd(false);
      setForm({ fullName: '', email: '', phone: '', businessName: '', leadSource: 'Website', campaignName: '' });
      setFeedback(json.message);
      fetchLeads();
    } else {
      setFeedback(json.error || 'Failed to add lead.');
    }
  };

  const handleExportCsv = () => {
    const header = ['Ref', 'Name', 'Email', 'Phone', 'Company', 'Source', 'Campaign', 'Status'];
    const rows = leads.map((l) => [
      l.referenceNumber, l.fullName, l.email, l.phone, l.businessName || '', l.leadSource || '', l.campaignName || '', l.status?.name || ''
    ]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `infiknit-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadTemplate = () => {
    const csv = 'fullName,email,phone,businessName,leadSource,campaignName,utmSource,utmMedium,utmCampaign\n"Anita Sharma","anita@example.com","+919876543210","Apex Uniforms","Facebook Ads","Summer Polo","facebook","cpc","summer_polo"';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'infiknit-leads-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFile = async (file?: File) => {
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) {
      setFeedback('CSV file must include a header row and at least one data row.');
      return;
    }
    const headers = lines[0].split(',').map((h) => h.replace(/^"|"$/g, '').trim().toLowerCase());
    const parsed = lines.slice(1).map((line) => {
      const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => { obj[h] = cols[i] || ''; });
      return {
        fullName: obj.fullname || obj.full_name || obj.name || '',
        email: obj.email || obj.email_address || '',
        phone: obj.phone || obj.phone_number || obj.mobile || '',
        businessName: obj.businessname || obj.company || obj.company_name || '',
        leadSource: obj.leadsource || obj.lead_source || obj.platform || 'Facebook Ads',
        campaignName: obj.campaignname || obj.campaign_name || '',
        utmSource: obj.utmsource || obj.utm_source || '',
        utmMedium: obj.utmmedium || obj.utm_medium || '',
        utmCampaign: obj.utmcampaign || obj.utm_campaign || ''
      };
    });
    setImportRows(parsed);
    const res = await fetch('/api/v1/admin/marketing/leads/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows: parsed, dryRun: true })
    });
    const json = await res.json();
    if (json.success) setImportPreview(json.data);
    else setFeedback(json.error || 'Failed to preview CSV.');
  };

  const handleConfirmImport = async () => {
    const res = await fetch('/api/v1/admin/marketing/leads/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows: importRows, dryRun: false, skipDuplicates: true })
    });
    const json = await res.json();
    setImportPreview(null);
    setImportRows([]);
    setFeedback(json.message || json.error || 'Import finished.');
    if (json.success) fetchLeads();
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101F30]">Marketing Leads</h1>
          <p className="text-sm text-gray-600">Manage leads from ads, social media, WhatsApp, and website enquiries.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button onClick={() => setShowAdd(!showAdd)} className="bg-[#101F30] text-white text-xs">
            <Plus className="w-4 h-4 mr-1" /> Add Lead
          </Button>
          <Button onClick={handleExportCsv} variant="outline" className="text-xs">
            <Download className="w-4 h-4 mr-1" /> Export CSV
          </Button>
          <Button onClick={handleDownloadTemplate} variant="outline" className="text-xs">
            <Download className="w-4 h-4 mr-1" /> CSV Template
          </Button>
          <label className="inline-flex items-center px-3 py-2 text-xs font-medium border rounded-md bg-white hover:bg-gray-50 cursor-pointer">
            <Upload className="w-4 h-4 mr-1" /> Import CSV
            <input type="file" accept=".csv" className="hidden" onChange={(e) => handleCsvFile(e.target.files?.[0])} />
          </label>
        </div>
      </div>

      {importPreview && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3 text-sm">
          <div className="font-semibold text-[#101F30]">
            CSV Import Preview: {importPreview.validCount} valid, {importPreview.duplicateCount} duplicates (skipped), {importPreview.failedCount} invalid
          </div>
          <div className="flex gap-2">
            <Button onClick={handleConfirmImport} className="bg-[#101F30] text-white text-xs">Confirm Import ({importPreview.validCount})</Button>
            <Button variant="outline" onClick={() => { setImportPreview(null); setImportRows([]); }} className="text-xs">Cancel</Button>
          </div>
        </div>
      )}

      {feedback && <div className="p-3 rounded bg-blue-50 border border-blue-200 text-sm text-blue-900">{feedback}</div>}

      {showAdd && (
        <form onSubmit={handleAddLead} className="bg-white border rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input required placeholder="Full Name *" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="border rounded px-3 py-2 text-sm" />
          <input required type="email" placeholder="Email *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="border rounded px-3 py-2 text-sm" />
          <input required placeholder="Phone *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="border rounded px-3 py-2 text-sm" />
          <input placeholder="Company Name" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="border rounded px-3 py-2 text-sm" />
          <select value={form.leadSource} onChange={(e) => setForm({ ...form, leadSource: e.target.value })} className="border rounded px-3 py-2 text-sm">
            {['Facebook Ads', 'Instagram Ads', 'Google Ads', 'WhatsApp', 'Website', 'Facebook Organic', 'Instagram Organic', 'LinkedIn', 'Referral', 'Direct', 'Other'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input placeholder="Campaign Name" value={form.campaignName} onChange={(e) => setForm({ ...form, campaignName: e.target.value })} className="border rounded px-3 py-2 text-sm" />
          <div className="sm:col-span-3 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button type="submit" className="bg-[#101F30] text-white">Save Lead</Button>
          </div>
        </form>
      )}

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
          <input placeholder="Search name, phone, email..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 pr-3 py-2 text-sm border rounded-md bg-white" />
        </div>
        <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="px-3 py-2 text-sm border rounded-md bg-white">
          <option value="ALL">All Sources</option>
          {['Facebook Ads', 'Instagram Ads', 'Google Ads', 'WhatsApp', 'Website', 'LinkedIn', 'Referral', 'Direct', 'Other'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="bg-white border rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b text-xs uppercase text-gray-600">
            <tr>
              <th className="p-3">Ref</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Contact</th>
              <th className="p-3">Source</th>
              <th className="p-3">Campaign</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-gray-500">Loading leads...</td></tr>
            ) : leads.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-gray-500">No leads found.</td></tr>
            ) : (
              leads.map((l) => (
                <tr key={l.id} className="hover:bg-gray-50">
                  <td className="p-3 font-semibold text-[#101F30]">{l.referenceNumber}</td>
                  <td className="p-3">
                    <div className="font-medium">{l.fullName}</div>
                    {l.businessName && <div className="text-xs text-gray-500">{l.businessName}</div>}
                  </td>
                  <td className="p-3 text-xs">
                    <div>{l.email}</div>
                    <div className="text-gray-500">{l.phone}</div>
                  </td>
                  <td className="p-3">{l.leadSource || 'Website'}</td>
                  <td className="p-3">{l.campaignName || '-'}</td>
                  <td className="p-3">
                    <span className="px-2 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-800">{l.status?.name || 'New'}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
