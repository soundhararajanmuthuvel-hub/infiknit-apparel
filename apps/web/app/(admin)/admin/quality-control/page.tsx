'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface QcItem {
  id: string;
  inspectionRef: string;
  inspectionDate: string;
  quantityInspected: number;
  quantityPassed: number;
  quantityRejected: number;
  remarks?: string | null;
  status: string;
  order?: {
    id: string;
    orderNumber: string;
    business?: { companyName: string };
  };
  inspector?: { fullName: string };
}

export default function AdminQualityControlPage() {
  const [items, setItems] = useState<QcItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchQc = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter !== 'ALL' ? `?status=${statusFilter}` : '';
      const res = await fetch(`/api/v1/admin/quality-control${qs}`);
      const json = await res.json();
      if (json.success) setItems(json.data || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchQc();
  }, [fetchQc]);

  const handleDecision = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setFeedback(null);
    const res = await fetch(`/api/v1/admin/quality-control/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setFeedback({ type: 'error', message: json.error || 'Failed to update QC record.' });
    } else {
      setFeedback({ type: 'success', message: json.message });
      fetchQc();
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101F30]">Quality Control</h1>
          <p className="text-sm text-gray-600">Inspect production batches and approve or reject before dispatch.</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border rounded-md bg-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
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
              <th className="p-3">QC Ref</th>
              <th className="p-3">Order</th>
              <th className="p-3">Customer</th>
              <th className="p-3 text-right">Inspected</th>
              <th className="p-3 text-right">Passed</th>
              <th className="p-3 text-right">Rejected</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={8} className="p-6 text-center text-gray-500">Loading Quality Inspections...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={8} className="p-6 text-center text-gray-500">No quality inspections found.</td></tr>
            ) : (
              items.map((qc) => (
                <tr key={qc.id} className="hover:bg-gray-50">
                  <td className="p-3 font-semibold text-[#101F30]">{qc.inspectionRef}</td>
                  <td className="p-3">{qc.order?.orderNumber || '-'}</td>
                  <td className="p-3">{qc.order?.business?.companyName || '-'}</td>
                  <td className="p-3 text-right">{qc.quantityInspected}</td>
                  <td className="p-3 text-right text-green-700 font-medium">{qc.quantityPassed}</td>
                  <td className="p-3 text-right text-red-600 font-medium">{qc.quantityRejected}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      qc.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                      qc.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {qc.status}
                    </span>
                  </td>
                  <td className="p-3 text-right space-x-2 whitespace-nowrap">
                    {qc.status === 'PENDING' && (
                      <>
                        <Button size="sm" onClick={() => handleDecision(qc.id, 'APPROVED')} className="bg-green-700 hover:bg-green-800 text-white text-xs">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Approve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleDecision(qc.id, 'REJECTED')} className="border-red-300 text-red-700 text-xs">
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
