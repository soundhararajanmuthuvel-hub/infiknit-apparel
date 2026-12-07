'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { RefreshCw, Truck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';

export default function AdminTrackingPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadTracking = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(search ? { search } : {});
      const res = await fetch(`/api/v1/admin/tracking?${params.toString()}`);
      const json = await res.json();
      if (json.success) setOrders(json.data.orders || []);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { loadTracking(); }, [loadTracking]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-brand-border pb-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-brand-gold font-bold">Logistics</p>
          <h1 className="text-2xl font-display font-bold text-brand-navy">Consignment Tracking</h1>
          <p className="text-xs text-brand-muted">Dispatch requires full verified payment, courier name, and AWB tracking number.</p>
        </div>
        <Button variant="outline" size="sm" onClick={loadTracking} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>Refresh</Button>
      </div>

      <div className="bg-white border border-brand-border rounded-xs p-3">
        <Input placeholder="Search by order #, AWB, courier, or company..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="bg-white border border-brand-border rounded-xs shadow-xs overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-canvas border-b border-brand-border text-[11px] font-bold uppercase text-brand-muted">
              <th className="py-3 px-4">Order #</th>
              <th className="py-3 px-4">Business</th>
              <th className="py-3 px-4">Courier</th>
              <th className="py-3 px-4">AWB / Tracking #</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {loading ? (
              <tr><td colSpan={6} className="py-12 text-center text-brand-muted">Loading tracking...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={6} className="py-12 text-center text-brand-muted">No orders found.</td></tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id} className="hover:bg-canvas/50">
                  <td className="py-3 px-4 font-mono font-bold text-brand-navy">{o.orderNumber}</td>
                  <td className="py-3 px-4">{o.business?.companyName || '—'}</td>
                  <td className="py-3 px-4">{o.trackingCourier || '—'}</td>
                  <td className="py-3 px-4 font-mono">{o.trackingNumber || '—'}</td>
                  <td className="py-3 px-4"><Badge variant={o.orderStatus === 'DISPATCHED' ? 'success' : 'neutral'} size="sm">{o.orderStatus}</Badge></td>
                  <td className="py-3 px-4 text-right">
                    <Link href="/admin/orders">
                      <Button variant="outline" size="sm" leftIcon={<Truck className="w-3.5 h-3.5" />}>Manage</Button>
                    </Link>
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
