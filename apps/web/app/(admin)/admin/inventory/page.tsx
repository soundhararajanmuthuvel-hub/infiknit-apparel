'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, Boxes, AlertTriangle, XCircle, TrendingUp, ArrowDownToLine, ArrowUpFromLine, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { formatINR } from '@infiknit/shared';

export default function InventoryDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  async function loadDashboard() {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/inventory/dashboard');
      const json = await res.json();
      if (json.success) setData(json.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const s = data?.summary || {
    totalProducts: 0,
    totalStockUnits: 0,
    availableStock: 0,
    reservedStock: 0,
    lowStockItems: 0,
    outOfStockItems: 0,
    stockValue: 0
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border pb-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-brand-gold font-bold">Inventory Management</p>
          <h1 className="text-2xl font-display font-bold text-brand-navy">Inventory Dashboard</h1>
          <p className="text-xs text-brand-muted">Real-time physical stock = Available + Reserved across all product variants.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadDashboard} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
          <Link href="/admin/inventory/stock-in">
            <Button variant="secondary" size="sm" leftIcon={<ArrowDownToLine className="w-3.5 h-3.5" />}>
              Stock In
            </Button>
          </Link>
          <Link href="/admin/inventory/stock-out">
            <Button variant="primary" size="sm" leftIcon={<ArrowUpFromLine className="w-3.5 h-3.5" />}>
              Stock Out
            </Button>
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: 'Total Products', value: s.totalProducts, icon: Package },
          { label: 'Total Stock Units', value: s.totalStockUnits, icon: Boxes },
          { label: 'Available Stock', value: s.availableStock, icon: TrendingUp },
          { label: 'Reserved Stock', value: s.reservedStock, icon: Boxes },
          { label: 'Low Stock Items', value: s.lowStockItems, icon: AlertTriangle },
          { label: 'Out of Stock', value: s.outOfStockItems, icon: XCircle },
          { label: 'Stock Value', value: formatINR(s.stockValue), icon: TrendingUp }
        ].map((card) => (
          <div key={card.label} className="bg-white border border-brand-border rounded-xs p-3.5 shadow-xs">
            <div className="flex items-center justify-between text-brand-muted text-[10px] uppercase font-bold tracking-wider">
              <span>{card.label}</span>
              <card.icon className="w-3.5 h-3.5 text-brand-gold" />
            </div>
            <div className="mt-2 text-lg font-bold text-brand-navy">{loading ? '—' : card.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock List */}
        <div className="bg-white border border-brand-border rounded-xs p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-brand-navy">Low & Out-of-Stock Variants</h2>
            <Link href="/admin/inventory/alerts" className="text-xs text-brand-gold font-semibold hover:underline">
              View All Alerts →
            </Link>
          </div>
          {!data?.lowStockList?.length ? (
            <p className="text-xs text-brand-muted py-6 text-center">No low-stock variants right now.</p>
          ) : (
            <div className="divide-y divide-brand-border text-xs">
              {data.lowStockList.map((item: any) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-brand-navy">{item.variant.product.title}</div>
                    <div className="text-[11px] font-mono text-brand-muted">
                      {item.variant.sku} • {item.variant.size} • {item.variant.colorName}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-brand-navy">{item.availableQty} avail</span>
                    <Badge variant={item.status === 'OUT_OF_STOCK' ? 'danger' : 'warning'} size="sm">
                      {item.status === 'OUT_OF_STOCK' ? 'Out of Stock' : 'Low Stock'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Stock Movements */}
        <div className="bg-white border border-brand-border rounded-xs p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-brand-navy">Recent Stock Movements</h2>
            <Link href="/admin/inventory/movements" className="text-xs text-brand-gold font-semibold hover:underline">
              Full History →
            </Link>
          </div>
          {!data?.recentMovements?.length ? (
            <p className="text-xs text-brand-muted py-6 text-center">No stock movements recorded yet.</p>
          ) : (
            <div className="divide-y divide-brand-border text-xs">
              {data.recentMovements.map((m: any) => (
                <div key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-brand-navy">{m.variant.product.title}</div>
                    <div className="text-[11px] text-brand-muted">
                      {m.variant.sku} • {m.reason || m.type}
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant={m.type === 'STOCK_IN' ? 'success' : m.type === 'STOCK_OUT' ? 'warning' : 'neutral'} size="sm">
                      {m.type} ({m.quantity})
                    </Badge>
                    <div className="text-[10px] text-brand-muted mt-0.5">
                      {m.previousQty} → {m.newQty}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
