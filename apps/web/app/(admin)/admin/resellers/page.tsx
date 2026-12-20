'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function AdminResellersPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const fetchResellers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== 'ALL') qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());
      const res = await fetch(`/api/v1/admin/resellers?${qs.toString()}`);
      const json = await res.json();
      if (json.success) setItems(json.data || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    fetchResellers();
  }, [fetchResellers]);

  const handleAction = async (businessId: string, action: 'APPROVE' | 'REJECT' | 'SUSPEND' | 'REACTIVATE') => {
    let reason = '';
    if (action === 'REJECT') {
      reason = window.prompt('Enter rejection reason:')?.trim() || '';
      if (!reason) return;
    }
    const res = await fetch('/api/v1/admin/resellers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ businessId, action, reason })
    });
    const json = await res.json();
    setFeedback(json.message || json.error);
    if (json.success) fetchResellers();
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101F30]">Reseller Management</h1>
          <p className="text-sm text-gray-600">Approve, reject, suspend, and manage reseller accounts.</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
            <input placeholder="Search company or city..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 pr-3 py-2 text-sm border rounded-md bg-white" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 text-sm border rounded-md bg-white">
            <option value="ALL">All Statuses</option>
            <option value="PENDING_APPROVAL">Pending Approval</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>
      </div>

      {feedback && <div className="p-3 rounded bg-blue-50 border border-blue-200 text-sm text-blue-900">{feedback}</div>}

      <div className="bg-white border rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b text-xs uppercase text-gray-600">
            <tr>
              <th className="p-3">Company</th>
              <th className="p-3">Contact</th>
              <th className="p-3">City</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={5} className="p-6 text-center text-gray-500">Loading resellers...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center text-gray-500">No resellers found.</td></tr>
            ) : (
              items.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="p-3 font-semibold text-[#101F30]">{r.companyName}</td>
                  <td className="p-3 text-xs">{r.users?.[0]?.fullName || '-'} ({r.users?.[0]?.email || '-'})</td>
                  <td className="p-3">{r.city}, {r.state}</td>
                  <td className="p-3"><span className="px-2 py-1 rounded-full text-xs font-semibold bg-gray-100">{r.verificationStatus}</span></td>
                  <td className="p-3 text-right space-x-2 whitespace-nowrap">
                    {r.verificationStatus === 'PENDING_APPROVAL' && (
                      <>
                        <Button size="sm" onClick={() => handleAction(r.id, 'APPROVE')} className="bg-green-700 text-white text-xs">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Approve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleAction(r.id, 'REJECT')} className="border-red-300 text-red-700 text-xs">
                          <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                        </Button>
                      </>
                    )}
                    {r.verificationStatus === 'APPROVED' && (
                      <Button size="sm" variant="outline" onClick={() => handleAction(r.id, 'SUSPEND')} className="text-xs">Suspend</Button>
                    )}
                    {r.verificationStatus === 'SUSPENDED' && (
                      <Button size="sm" onClick={() => handleAction(r.id, 'REACTIVATE')} className="bg-[#101F30] text-white text-xs">Reactivate</Button>
                    )}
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
