'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface FollowUpLead {
  id: string;
  referenceNumber: string;
  fullName: string;
  phone: string;
  followUpDate?: string | null;
  notes?: string | null;
}

export default function MarketingFollowUpsPage() {
  const [leads, setLeads] = useState<FollowUpLead[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFollowUps = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/marketing/leads?limit=100');
      const json = await res.json();
      if (json.success) {
        const withDates = (json.data.leads || []).filter((l: FollowUpLead) => Boolean(l.followUpDate));
        setLeads(withDates);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFollowUps();
  }, [fetchFollowUps]);

  const markCompleted = async (id: string) => {
    await fetch(`/api/v1/admin/marketing/leads/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markFollowUpCompleted: true })
    });
    fetchFollowUps();
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#101F30]">Follow-ups</h1>
        <p className="text-sm text-gray-600">Scheduled, today&apos;s, and overdue lead follow-ups.</p>
      </div>
      <div className="bg-white border rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b text-xs uppercase text-gray-600">
            <tr>
              <th className="p-3">Ref</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Follow-up Date</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={5} className="p-6 text-center text-gray-500">Loading follow-ups...</td></tr>
            ) : leads.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center text-gray-500">No scheduled follow-ups.</td></tr>
            ) : (
              leads.map((l) => (
                <tr key={l.id} className="hover:bg-gray-50">
                  <td className="p-3 font-semibold text-[#101F30]">{l.referenceNumber}</td>
                  <td className="p-3">{l.fullName}</td>
                  <td className="p-3">{l.phone}</td>
                  <td className="p-3">{l.followUpDate ? new Date(l.followUpDate).toLocaleDateString() : '-'}</td>
                  <td className="p-3 text-right">
                    <Button size="sm" onClick={() => markCompleted(l.id)} className="bg-green-700 hover:bg-green-800 text-white text-xs">
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Mark Done
                    </Button>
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
