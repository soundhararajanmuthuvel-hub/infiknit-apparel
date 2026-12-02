'use client';

import React, { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { RefreshCw, CheckCircle } from 'lucide-react';

export default function LowStockAlertsPage() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadAlerts() {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/inventory/alerts');
      const json = await res.json();
      if (json.success) setAlerts(json.data.alerts || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAlerts();
  }, []);

  async function markReviewed(stockId: string) {
    await fetch('/api/v1/admin/inventory/alerts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stockId, markReviewed: true })
    });
    loadAlerts();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-brand-border pb-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-brand-gold font-bold">Inventory Management</p>
          <h1 className="text-2xl font-display font-bold text-brand-navy">Low Stock Alerts</h1>
          <p className="text-xs text-brand-muted">Variants at or below their configured minimum stock threshold.</p>
        </div>
        <Button variant="outline" size="sm" onClick={loadAlerts} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
          Refresh
        </Button>
      </div>

      <div className="bg-white border border-brand-border rounded-xs shadow-xs overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-canvas border-b border-brand-border text-[11px] font-bold uppercase tracking-wider text-brand-muted">
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">SKU</th>
              <th className="py-3 px-4">Size / Colour</th>
              <th className="py-3 px-4 text-right">Available</th>
              <th className="py-3 px-4 text-right">Min Threshold</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border text-xs">
            {loading ? (
              <tr><td colSpan={7} className="py-12 text-center text-brand-muted">Loading alerts...</td></tr>
            ) : alerts.length === 0 ? (
              <tr><td colSpan={7} className="py-12 text-center text-brand-muted">No low-stock alerts at this time.</td></tr>
            ) : (
              alerts.map((a) => (
                <tr key={a.stockId} className="hover:bg-canvas/50">
                  <td className="py-3 px-4 font-semibold text-brand-navy">{a.productTitle}</td>
                  <td className="py-3 px-4 font-mono text-[11px]">{a.sku}</td>
                  <td className="py-3 px-4">{a.size} • {a.colorName}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-brand-navy">{a.availableQty}</td>
                  <td className="py-3 px-4 text-right font-mono text-brand-muted">{a.minStockLevel}</td>
                  <td className="py-3 px-4">
                    <Badge variant={a.status === 'OUT_OF_STOCK' ? 'danger' : 'warning'} size="sm">
                      {a.status === 'OUT_OF_STOCK' ? 'Out of Stock' : 'Low Stock'}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {a.alertReviewedAt ? (
                      <span className="text-[11px] text-green-700 inline-flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" /> Reviewed
                      </span>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => markReviewed(a.stockId)}>
                        Mark Reviewed
                      </Button>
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
