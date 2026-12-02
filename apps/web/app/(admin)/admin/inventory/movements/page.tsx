'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { RefreshCw } from 'lucide-react';

export default function StockMovementsPage() {
  const [movements, setMovements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState('');

  const loadMovements = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '50', ...(type ? { type } : {}) });
      const res = await fetch(`/api/v1/admin/inventory/movements?${params.toString()}`);
      const json = await res.json();
      if (json.success) setMovements(json.data.movements || []);
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    loadMovements();
  }, [loadMovements]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border pb-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-brand-gold font-bold">Inventory Management</p>
          <h1 className="text-2xl font-display font-bold text-brand-navy">Stock Movement History</h1>
          <p className="text-xs text-brand-muted">Complete audit trail of every stock receipt, issue, and adjustment.</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="h-9 px-3 text-xs border border-brand-border rounded-xs bg-white text-brand-navy"
          >
            <option value="">All Movement Types</option>
            <option value="STOCK_IN">STOCK_IN</option>
            <option value="STOCK_OUT">STOCK_OUT</option>
            <option value="ADJUSTMENT">ADJUSTMENT</option>
          </select>
          <Button variant="outline" size="sm" onClick={loadMovements} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
        </div>
      </div>

      <div className="bg-white border border-brand-border rounded-xs shadow-xs overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-canvas border-b border-brand-border text-[11px] font-bold uppercase tracking-wider text-brand-muted">
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Product / SKU</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4 text-right">Qty</th>
              <th className="py-3 px-4 text-right">Prev → New</th>
              <th className="py-3 px-4">Reason / Ref</th>
              <th className="py-3 px-4">Admin</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border text-xs">
            {loading ? (
              <tr><td colSpan={7} className="py-12 text-center text-brand-muted">Loading movements...</td></tr>
            ) : movements.length === 0 ? (
              <tr><td colSpan={7} className="py-12 text-center text-brand-muted">No stock movements recorded yet.</td></tr>
            ) : (
              movements.map((m) => (
                <tr key={m.id} className="hover:bg-canvas/50">
                  <td className="py-2.5 px-4 text-brand-muted whitespace-nowrap">
                    {new Date(m.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="font-semibold text-brand-navy">{m.variant.product.title}</div>
                    <div className="text-[11px] font-mono text-brand-muted">{m.variant.sku}</div>
                  </td>
                  <td className="py-2.5 px-4">
                    <Badge variant={m.type === 'STOCK_IN' ? 'success' : m.type === 'STOCK_OUT' ? 'warning' : 'neutral'} size="sm">
                      {m.type}
                    </Badge>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-brand-navy">{m.quantity}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-brand-muted">
                    {m.previousQty} → {m.newQty}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="text-brand-navy">{m.reason || '—'}</div>
                    {m.referenceNumber && <div className="text-[10px] font-mono text-brand-muted">Ref: {m.referenceNumber}</div>}
                  </td>
                  <td className="py-2.5 px-4 text-brand-muted">{m.performedBy?.fullName || 'System'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
