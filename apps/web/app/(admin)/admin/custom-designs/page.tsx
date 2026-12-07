'use client';

import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export default function AdminCustomDesignsPage() {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadDesigns() {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/custom-designs');
      const json = await res.json();
      if (json.success) setSubmissions(json.data.submissions || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadDesigns(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-brand-border pb-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-brand-gold font-bold">Production Gate</p>
          <h1 className="text-2xl font-display font-bold text-brand-navy">Custom Design Submissions</h1>
          <p className="text-xs text-brand-muted">Artwork files are privately stored. Production remains gated until proof approval.</p>
        </div>
        <Button variant="outline" size="sm" onClick={loadDesigns} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>Refresh</Button>
      </div>

      <div className="bg-white border border-brand-border rounded-xs shadow-xs overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-canvas border-b border-brand-border text-[11px] font-bold uppercase text-brand-muted">
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4">Business</th>
              <th className="py-3 px-4">Files</th>
              <th className="py-3 px-4">Proofs</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {loading ? (
              <tr><td colSpan={5} className="py-12 text-center text-brand-muted">Loading custom designs...</td></tr>
            ) : submissions.length === 0 ? (
              <tr><td colSpan={5} className="py-12 text-center text-brand-muted">No custom design submissions yet.</td></tr>
            ) : (
              submissions.map((s) => (
                <tr key={s.id} className="hover:bg-canvas/50">
                  <td className="py-3 px-4 font-semibold text-brand-navy">{s.title}</td>
                  <td className="py-3 px-4">{s.business?.companyName || '—'}</td>
                  <td className="py-3 px-4 font-mono">{s.artworkFiles?.length ?? 0}</td>
                  <td className="py-3 px-4 font-mono">{s.proofs?.length ?? 0}</td>
                  <td className="py-3 px-4"><Badge variant="gold" size="sm">{s.status}</Badge></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
