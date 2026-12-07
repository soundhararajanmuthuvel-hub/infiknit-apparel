'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { RefreshCw, Eye } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';

export default function AdminB2CEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any | null>(null);

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(search ? { search } : {});
      const res = await fetch(`/api/v1/admin/b2c-enquiries?${params.toString()}`);
      const json = await res.json();
      if (json.success) setEnquiries(json.data.enquiries || []);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { loadEnquiries(); }, [loadEnquiries]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-brand-border pb-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-brand-gold font-bold">Enquiry Pipeline</p>
          <h1 className="text-2xl font-display font-bold text-brand-navy">B2C Enquiries</h1>
        </div>
        <Button variant="outline" size="sm" onClick={loadEnquiries} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>Refresh</Button>
      </div>

      <div className="bg-white border border-brand-border rounded-xs p-3">
        <Input placeholder="Search by reference #, name, or email..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="bg-white border border-brand-border rounded-xs shadow-xs overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-canvas border-b border-brand-border text-[11px] font-bold uppercase text-brand-muted">
              <th className="py-3 px-4">Reference #</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Email / Phone</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {loading ? (
              <tr><td colSpan={6} className="py-12 text-center text-brand-muted">Loading B2C enquiries...</td></tr>
            ) : enquiries.length === 0 ? (
              <tr><td colSpan={6} className="py-12 text-center text-brand-muted">No B2C enquiries found.</td></tr>
            ) : (
              enquiries.map((eq) => (
                <tr key={eq.id} className="hover:bg-canvas/50">
                  <td className="py-3 px-4 font-mono font-bold text-brand-navy">{eq.referenceNumber}</td>
                  <td className="py-3 px-4 font-semibold text-brand-navy">{eq.fullName}</td>
                  <td className="py-3 px-4">{eq.email} • {eq.phone}</td>
                  <td className="py-3 px-4 text-brand-muted">{new Date(eq.createdAt).toLocaleDateString()}</td>
                  <td className="py-3 px-4"><Badge variant="neutral" size="sm">{eq.status?.name || 'New'}</Badge></td>
                  <td className="py-3 px-4 text-right">
                    <Button variant="outline" size="sm" onClick={() => setSelected(eq)} leftIcon={<Eye className="w-3.5 h-3.5" />}>View</Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title={selected ? `B2C Enquiry ${selected.referenceNumber}` : 'Details'} maxWidth="lg">
        {selected && (
          <div className="space-y-3 text-xs">
            <div><strong>Customer:</strong> {selected.fullName} ({selected.email}, {selected.phone})</div>
            <pre className="whitespace-pre-wrap font-sans p-3 bg-brand-canvas border border-brand-border rounded-xs">{selected.message}</pre>
          </div>
        )}
      </Modal>
    </div>
  );
}
