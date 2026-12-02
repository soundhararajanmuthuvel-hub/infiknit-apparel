'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Search, Layers, RefreshCw } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export default function StockOverviewPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [size, setSize] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadStock = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        ...(search ? { search } : {}),
        ...(status ? { status } : {}),
        ...(size ? { size } : {})
      });
      const res = await fetch(`/api/v1/admin/inventory/stock?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setItems(json.data.items);
        setTotalPages(json.data.pagination.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, status, size]);

  useEffect(() => {
    loadStock();
  }, [loadStock]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border pb-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-brand-gold font-bold">Inventory Management</p>
          <h1 className="text-2xl font-display font-bold text-brand-navy">Stock Overview</h1>
          <p className="text-xs text-brand-muted">Variant-level inventory: Physical Stock = Available + Reserved.</p>
        </div>
        <Button variant="outline" size="sm" onClick={loadStock} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-brand-border rounded-xs p-3 flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px]">
          <Input
            placeholder="Search by product name or SKU..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select
          value={size}
          onChange={(e) => { setSize(e.target.value); setPage(1); }}
          className="h-9 px-3 text-xs border border-brand-border rounded-xs bg-white text-brand-navy"
        >
          <option value="">All Sizes</option>
          {['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="h-9 px-3 text-xs border border-brand-border rounded-xs bg-white text-brand-navy"
        >
          <option value="">All Statuses</option>
          <option value="IN_STOCK">In Stock</option>
          <option value="LOW_STOCK">Low Stock</option>
          <option value="OUT_OF_STOCK">Out of Stock</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-brand-border rounded-xs shadow-xs overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-canvas border-b border-brand-border text-[11px] font-bold uppercase tracking-wider text-brand-muted">
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">SKU</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Size</th>
              <th className="py-3 px-4">Colour</th>
              <th className="py-3 px-4 text-right">Available</th>
              <th className="py-3 px-4 text-right">Reserved</th>
              <th className="py-3 px-4 text-right">Total</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border text-xs">
            {loading ? (
              <tr><td colSpan={9} className="py-12 text-center text-brand-muted">Loading stock...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={9} className="py-12 text-center text-brand-muted">No variants found.</td></tr>
            ) : (
              items.map((item) => (
                <tr key={item.variantId} className="hover:bg-canvas/50">
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xs border border-brand-border bg-brand-canvas overflow-hidden flex items-center justify-center shrink-0">
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt={item.productTitle} className="w-full h-full object-cover" />
                        ) : (
                          <Layers className="w-4 h-4 text-brand-navy/30" />
                        )}
                      </div>
                      <div>
                        <div className="font-semibold text-brand-navy">{item.productTitle}</div>
                        <div className="text-[10px] font-mono text-brand-muted">/{item.productSlug}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-brand-navy">{item.sku}</td>
                  <td className="py-2.5 px-4 text-brand-muted">{item.categoryName}</td>
                  <td className="py-2.5 px-4 font-semibold text-brand-navy">{item.size}</td>
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full border border-black/20" style={{ backgroundColor: item.colorHex }} />
                      <span>{item.colorName}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-brand-navy">{item.availableQty}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-brand-muted">{item.reservedQty}</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-brand-navy">{item.totalQty}</td>
                  <td className="py-2.5 px-4">
                    <Badge
                      variant={item.stockStatus === 'IN_STOCK' ? 'success' : item.stockStatus === 'LOW_STOCK' ? 'warning' : 'danger'}
                      size="sm"
                    >
                      {item.stockStatus === 'IN_STOCK' ? 'In Stock' : item.stockStatus === 'LOW_STOCK' ? 'Low Stock' : 'Out of Stock'}
                    </Badge>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs">
          <span className="text-brand-muted">Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  );
}
