'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Search, Eye, RefreshCw, FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';

export default function AdminB2BEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [statuses, setStatuses] = useState<any[]>([]);
  const [summary, setSummary] = useState({ total: 0, newCount: 0, underReview: 0, quotationSent: 0, converted: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusId, setStatusId] = useState('');
  const [selected, setSelected] = useState<any | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [newStatusId, setNewStatusId] = useState('');
  const [saving, setSaving] = useState(false);

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        ...(search ? { search } : {}),
        ...(statusId ? { statusId } : {})
      });
      const res = await fetch(`/api/v1/admin/b2b-enquiries?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setEnquiries(json.data.enquiries || []);
        setStatuses(json.data.statuses || []);
        setSummary(json.data.summary || { total: 0, newCount: 0, underReview: 0, quotationSent: 0, converted: 0 });
      }
    } finally {
      setLoading(false);
    }
  }, [search, statusId]);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  async function handleUpdateEnquiry(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch('/api/v1/admin/b2b-enquiries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enquiryId: selected.id,
          statusId: newStatusId || selected.statusId,
          note: noteInput
        })
      });
      const json = await res.json();
      if (json.success) {
        setNoteInput('');
        setSelected(null);
        loadEnquiries();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border pb-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-brand-gold font-bold">Enquiry Pipeline</p>
          <h1 className="text-2xl font-display font-bold text-brand-navy">B2B Enquiries</h1>
          <p className="text-xs text-brand-muted">Review incoming B2B sourcing enquiries, update status, and prepare formal quotations.</p>
        </div>
        <Button variant="outline" size="sm" onClick={loadEnquiries} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total Enquiries', value: summary.total },
          { label: 'New', value: summary.newCount },
          { label: 'Under Review', value: summary.underReview },
          { label: 'Quotation Sent', value: summary.quotationSent },
          { label: 'Converted', value: summary.converted }
        ].map((c) => (
          <div key={c.label} className="bg-white border border-brand-border rounded-xs p-3.5 shadow-xs">
            <div className="text-[10px] uppercase font-bold tracking-wider text-brand-muted">{c.label}</div>
            <div className="mt-1.5 text-xl font-bold text-brand-navy">{loading ? '—' : c.value}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white border border-brand-border rounded-xs p-3 flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[220px]">
          <Input
            placeholder="Search by enquiry #, company, or contact..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          value={statusId}
          onChange={(e) => setStatusId(e.target.value)}
          className="h-9 px-3 text-xs border border-brand-border rounded-xs bg-white text-brand-navy"
        >
          <option value="">All Statuses</option>
          {statuses.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-brand-border rounded-xs shadow-xs overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-canvas border-b border-brand-border text-[11px] font-bold uppercase tracking-wider text-brand-muted">
              <th className="py-3 px-4">Enquiry #</th>
              <th className="py-3 px-4">Company</th>
              <th className="py-3 px-4">Contact</th>
              <th className="py-3 px-4">Email / Phone</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border text-xs">
            {loading ? (
              <tr><td colSpan={7} className="py-12 text-center text-brand-muted">Loading B2B enquiries...</td></tr>
            ) : enquiries.length === 0 ? (
              <tr><td colSpan={7} className="py-12 text-center text-brand-muted">No B2B enquiries have been received yet.</td></tr>
            ) : (
              enquiries.map((eq) => (
                <tr key={eq.id} className="hover:bg-canvas/50">
                  <td className="py-3 px-4 font-mono font-bold text-brand-navy">{eq.referenceNumber}</td>
                  <td className="py-3 px-4 font-semibold text-brand-navy">{eq.businessName || '—'}</td>
                  <td className="py-3 px-4 text-brand-navy">{eq.fullName}</td>
                  <td className="py-3 px-4">
                    <div className="text-brand-navy">{eq.email}</div>
                    <div className="text-[11px] text-brand-muted">{eq.phone}</div>
                  </td>
                  <td className="py-3 px-4 text-brand-muted whitespace-nowrap">
                    {new Date(eq.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant="neutral" size="sm">{eq.status?.name || 'New'}</Badge>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => { setSelected(eq); setNewStatusId(eq.statusId); }}
                        leftIcon={<Eye className="w-3.5 h-3.5" />}
                      >
                        View
                      </Button>
                      <Link href="/admin/quotations">
                        <Button variant="secondary" size="sm" leftIcon={<FileText className="w-3.5 h-3.5" />}>
                          Quote
                        </Button>
                      </Link>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Enquiry Detail Modal */}
      <Modal
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `Enquiry ${selected.referenceNumber}` : 'Enquiry Details'}
        maxWidth="2xl"
      >
        {selected && (
          <form onSubmit={handleUpdateEnquiry} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 bg-brand-canvas border border-brand-border rounded-xs">
              <div><span className="text-brand-muted">Company:</span> <strong className="text-brand-navy">{selected.businessName || '—'}</strong></div>
              <div><span className="text-brand-muted">Contact:</span> <strong className="text-brand-navy">{selected.fullName}</strong></div>
              <div><span className="text-brand-muted">Email:</span> <strong className="text-brand-navy">{selected.email}</strong></div>
              <div><span className="text-brand-muted">Phone:</span> <strong className="text-brand-navy">{selected.phone}</strong></div>
            </div>

            <div>
              <div className="font-semibold text-brand-navy mb-1">Enquiry Brief / Message</div>
              <pre className="whitespace-pre-wrap font-sans p-3 bg-white border border-brand-border rounded-xs text-brand-navy max-h-48 overflow-y-auto">
                {selected.message}
              </pre>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-brand-navy mb-1">Update Status</label>
                <select
                  value={newStatusId}
                  onChange={(e) => setNewStatusId(e.target.value)}
                  className="w-full h-9 px-3 border border-brand-border rounded-xs bg-white text-brand-navy"
                >
                  {statuses.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-brand-navy mb-1">Add Internal Admin Note</label>
              <Textarea rows={2} value={noteInput} onChange={(e) => setNoteInput(e.target.value)} placeholder="Internal follow-up or sourcing note..." />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setSelected(null)}>Close</Button>
              <Button type="submit" variant="secondary" isLoading={saving}>Save Update</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
