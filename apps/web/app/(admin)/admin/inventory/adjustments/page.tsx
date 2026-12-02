'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Alert } from '@/components/ui/Alert';

export default function StockAdjustmentsPage() {
  const [variants, setVariants] = useState<any[]>([]);
  const [variantId, setVariantId] = useState('');
  const [newQuantity, setNewQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    fetch('/api/v1/admin/inventory/stock?limit=100')
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setVariants(j.data.items || []);
      });
  }, []);

  const selected = variants.find((v) => v.variantId === variantId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAlert(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/admin/inventory/adjustments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId, newQuantity, reason, notes })
      });
      const json = await res.json();
      if (json.success) {
        setAlert({ type: 'success', message: `Stock adjusted to ${json.data.stock.availableQty} units.` });
        setNewQuantity('');
        setReason('');
        setNotes('');
      } else {
        setAlert({ type: 'error', message: json.error || 'Failed to adjust stock.' });
      }
    } catch {
      setAlert({ type: 'error', message: 'Network error adjusting stock.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="border-b border-brand-border pb-4">
        <p className="text-[11px] uppercase tracking-widest text-brand-gold font-bold">Inventory Management</p>
        <h1 className="text-2xl font-display font-bold text-brand-navy">Stock Adjustments</h1>
        <p className="text-xs text-brand-muted">Correct physical inventory with a mandatory reason and full movement audit.</p>
      </div>

      {alert && <Alert variant={alert.type}>{alert.message}</Alert>}

      <form onSubmit={handleSubmit} className="bg-white border border-brand-border rounded-xs p-5 space-y-4 text-xs shadow-xs">
        <div>
          <label className="block font-semibold text-brand-navy mb-1">Product Variant *</label>
          <select
            required
            value={variantId}
            onChange={(e) => setVariantId(e.target.value)}
            className="w-full h-9 px-3 border border-brand-border rounded-xs bg-white text-brand-navy"
          >
            <option value="">Select a variant...</option>
            {variants.map((v) => (
              <option key={v.variantId} value={v.variantId}>
                {v.productTitle} — {v.sku} ({v.size} / {v.colorName}) [Current Avail: {v.availableQty}]
              </option>
            ))}
          </select>
        </div>

        {selected && (
          <div className="p-3 bg-brand-canvas border border-brand-border rounded-xs flex items-center justify-between">
            <span className="text-brand-muted">Current Available Stock:</span>
            <span className="font-mono font-bold text-brand-navy">{selected.availableQty} units</span>
          </div>
        )}

        <div>
          <label className="block font-semibold text-brand-navy mb-1">Corrected Available Quantity *</label>
          <Input type="number" min="0" required value={newQuantity} onChange={(e) => setNewQuantity(e.target.value)} placeholder="e.g. 50" />
        </div>

        <div>
          <label className="block font-semibold text-brand-navy mb-1">Adjustment Reason *</label>
          <Input required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Physical cycle count reconciliation" />
        </div>

        <div>
          <label className="block font-semibold text-brand-navy mb-1">Notes</label>
          <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Additional context..." />
        </div>

        <Button type="submit" variant="secondary" isLoading={submitting}>
          Confirm Adjustment
        </Button>
      </form>
    </div>
  );
}
