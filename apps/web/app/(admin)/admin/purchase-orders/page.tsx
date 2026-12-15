'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Download, CheckCircle2, XCircle, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface PurchaseOrderItem {
  id: string;
  poNumber: string;
  poDate: string;
  fileName: string;
  status: string;
  reviewNotes?: string | null;
  createdAt: string;
  business?: { id: string; companyName: string };
  quotation?: { id: string; quotationNumber: string; grandTotal: string };
  submittedBy?: { fullName: string; email: string };
}

export default function AdminPurchaseOrdersPage() {
  const [items, setItems] = useState<PurchaseOrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchPOs = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== 'ALL') qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());
      const res = await fetch(`/api/v1/admin/purchase-orders?${qs.toString()}`);
      const json = await res.json();
      if (json.success) {
        setItems(json.data || []);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    fetchPOs();
  }, [fetchPOs]);

  const handleReview = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    let reviewNotes = '';
    if (status === 'REJECTED') {
      reviewNotes = window.prompt('Enter mandatory rejection reason:')?.trim() || '';
      if (!reviewNotes) {
        setFeedback({ type: 'error', message: 'Rejection reason is required.' });
        return;
      }
    }
    setFeedback(null);
    const res = await fetch(`/api/v1/admin/purchase-orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, reviewNotes })
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setFeedback({ type: 'error', message: json.error || 'Failed to update Purchase Order.' });
    } else {
      setFeedback({ type: 'success', message: json.message });
      fetchPOs();
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101F30]">Customer Purchase Orders</h1>
          <p className="text-sm text-gray-600">Review, download, and explicitly approve or reject customer POs.</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              placeholder="Search PO, company, quote..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 text-sm border rounded-md bg-white"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm border rounded-md bg-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      {feedback && (
        <div className={`p-3 rounded-md text-sm border ${feedback.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          {feedback.message}
        </div>
      )}

      <div className="bg-white border rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b text-xs uppercase text-gray-600">
            <tr>
              <th className="p-3">PO Number</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Quotation</th>
              <th className="p-3">PO Date</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-gray-500">Loading Purchase Orders...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-gray-500">No Purchase Orders found.</td></tr>
            ) : (
              items.map((po) => (
                <tr key={po.id} className="hover:bg-gray-50">
                  <td className="p-3 font-semibold text-[#101F30]">{po.poNumber}</td>
                  <td className="p-3">{po.business?.companyName || '-'}</td>
                  <td className="p-3">{po.quotation?.quotationNumber || '-'}</td>
                  <td className="p-3">{new Date(po.poDate).toLocaleDateString()}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      po.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                      po.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {po.status}
                    </span>
                  </td>
                  <td className="p-3 text-right space-x-2 whitespace-nowrap">
                    <a
                      href={`/api/v1/purchase-orders/${po.id}/file`}
                      className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium border rounded hover:bg-gray-100"
                    >
                      <Download className="w-3.5 h-3.5 mr-1" />
                      Download
                    </a>
                    {po.status === 'SUBMITTED' && (
                      <>
                        <Button size="sm" onClick={() => handleReview(po.id, 'APPROVED')} className="bg-green-700 hover:bg-green-800 text-white text-xs">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Approve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleReview(po.id, 'REJECTED')} className="border-red-300 text-red-700 text-xs">
                          <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                        </Button>
                      </>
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
