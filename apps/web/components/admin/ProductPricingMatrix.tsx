'use client';

import React, { useState } from 'react';
import { Plus, Trash2, Upload, Download } from 'lucide-react';

export interface PricingMatrixRow {
  id: string;
  orderType: 'SAMPLE' | 'BULK';
  minQuantity: number;
  maxQuantity: number | null;
  size: string;
  unitPrice: number;
  enabled: boolean;
}

interface ProductPricingMatrixProps {
  rows: PricingMatrixRow[];
  onChange: (rows: PricingMatrixRow[]) => void;
}

export const ProductPricingMatrix: React.FC<ProductPricingMatrixProps> = ({ rows, onChange }) => {
  const [csvError, setCsvError] = useState('');

  const addRow = () => {
    onChange([
      ...rows,
      {
        id: `tier-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderType: 'BULK',
        minQuantity: 500,
        maxQuantity: 999,
        size: 'S-XL',
        unitPrice: 160,
        enabled: true
      }
    ]);
  };

  const updateRow = (id: string, patch: Partial<PricingMatrixRow>) => {
    onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeRow = (id: string) => {
    onChange(rows.filter((r) => r.id !== id));
  };

  const exportCsv = () => {
    const header = 'order_type,min_quantity,max_quantity,size,unit_price';
    const lines = rows.map(
      (r) => `${r.orderType},${r.minQuantity},${r.maxQuantity ?? ''},${r.size},${r.unitPrice}`
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'product-pricing-matrix.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setCsvError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      setCsvError('CSV must include header and at least one pricing row.');
      return;
    }

    const parsed: PricingMatrixRow[] = [];
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      if (cols.length < 5) {
        errors.push(`Row ${i + 1}: expected 5 columns (order_type,min_quantity,max_quantity,size,unit_price).`);
        continue;
      }
      const [orderTypeRaw, minRaw, maxRaw, size, priceRaw] = cols;
      const orderType = orderTypeRaw.toUpperCase();
      if (orderType !== 'SAMPLE' && orderType !== 'BULK') {
        errors.push(`Row ${i + 1}: invalid order_type "${orderTypeRaw}".`);
        continue;
      }
      const minQuantity = Number(minRaw);
      const maxQuantity = maxRaw ? Number(maxRaw) : null;
      const unitPrice = Number(priceRaw);
      if (!Number.isInteger(minQuantity) || minQuantity <= 0 || !Number.isFinite(unitPrice) || unitPrice <= 0 || !size) {
        errors.push(`Row ${i + 1}: invalid quantity, size, or unit_price.`);
        continue;
      }
      parsed.push({
        id: `csv-${i}-${Date.now()}`,
        orderType,
        minQuantity,
        maxQuantity,
        size,
        unitPrice,
        enabled: true
      });
    }

    if (errors.length > 0) {
      setCsvError(errors.join(' '));
      return;
    }

    onChange(parsed);
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-[#F8F7F3] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-[#101D2B]">
          Product Pricing Matrix
        </h3>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-[#101D2B] hover:bg-slate-50">
            <Upload className="h-3.5 w-3.5" /> Import CSV
            <input type="file" accept=".csv,text/csv" onChange={handleCsvImport} className="hidden" />
          </label>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-[#101D2B] hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1 rounded bg-[#101D2B] px-2.5 py-1 text-xs font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Add Tier
          </button>
        </div>
      </div>

      {csvError && <div className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-700">{csvError}</div>}

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2">Order Type</th>
              <th className="px-3 py-2">Min Qty</th>
              <th className="px-3 py-2">Max Qty</th>
              <th className="px-3 py-2">Size</th>
              <th className="px-3 py-2">Unit Price (₹)</th>
              <th className="px-3 py-2">Enabled</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2">
                  <select
                    value={r.orderType}
                    onChange={(e) => updateRow(r.id, { orderType: e.target.value as 'SAMPLE' | 'BULK' })}
                    className="rounded border border-slate-300 px-2 py-1"
                  >
                    <option value="SAMPLE">SAMPLE</option>
                    <option value="BULK">BULK</option>
                  </select>
                </td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    min={1}
                    value={r.minQuantity}
                    onChange={(e) => updateRow(r.id, { minQuantity: Number(e.target.value) || 1 })}
                    className="w-20 rounded border border-slate-300 px-2 py-1"
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    min={1}
                    value={r.maxQuantity ?? ''}
                    placeholder="∞"
                    onChange={(e) => updateRow(r.id, { maxQuantity: e.target.value ? Number(e.target.value) : null })}
                    className="w-20 rounded border border-slate-300 px-2 py-1"
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="text"
                    value={r.size}
                    onChange={(e) => updateRow(r.id, { size: e.target.value })}
                    className="w-20 rounded border border-slate-300 px-2 py-1"
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    value={r.unitPrice}
                    onChange={(e) => updateRow(r.id, { unitPrice: Number(e.target.value) || 0 })}
                    className="w-24 rounded border border-slate-300 px-2 py-1"
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    checked={r.enabled}
                    onChange={(e) => updateRow(r.id, { enabled: e.target.checked })}
                  />
                </td>
                <td className="px-3 py-2 text-right">
                  <button type="button" onClick={() => removeRow(r.id)} className="text-slate-400 hover:text-red-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-4 text-center text-slate-500">
                  No pricing tiers configured. Add a tier or import CSV.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
