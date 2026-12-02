'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Alert } from '@/components/ui/Alert';
import { ArrowUpFromLine } from 'lucide-react';

const REASONS = [
  'Production Usage',
  'Dispatch',
  'Damaged Goods',
  'Sample Allocation',
  'Internal Use',
  'Other'
];

export default function StockOutPage() {
  const [variants, setVariants] = useState<any[]>([]);
  const [variantId, setVariantId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState(REASONS[0]);
  const [referenceNumber, setReferenceNumber] = useState('');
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAlert(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/admin/inventory/stock-out', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId, quantity, reason, referenceNumber, notes })
      });
      const json = await res.json();
      if (json.success) {
        setAlert({ type: 'success', message: `Stock Out recorded. Remaining available quantity: ${json.data.stock.availableQty}` });
        setQuantity('');
        setReferenceNumber('');
        setNotes('');
      } else {
        setAlert({ type: 'error', message: json.error || 'Failed to record Stock Out.' });
      }
    } catch {
      setAlert({ type: 'error', message: 'Network error recording Stock Out.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="border-b border-brand-border pb-4">
        <p className="text-[11px] uppercase tracking-widest text-brand-gold font-bold">Inventory Management</p>
        <h1 className="text-2xl font-display font-bold text-brand-navy">Stock Out (Issue Stock)</h1>
        <p className="text-xs text-brand-muted">Issue stock from warehouse. Negative stock is strictly prevented.</p>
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
                {v.productTitle} — {v.sku} ({v.size} / {v.colorName}) [Avail: {v.availableQty}]
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-brand-navy mb-1">Quantity to Issue *</label>
            <Input type="number" min="1" required value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="e.g. 25" />
          </div>
          <div>
            <label className="block font-semibold text-brand-navy mb-1">Reason *</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full h-9 px-3 border border-brand-border rounded-xs bg-white text-brand-navy"
            >
              {REASONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block font-semibold text-brand-navy mb-1">Reference Number</label>
          <Input value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} placeholder="ORD-2026-001 or Dispatch Ref" />
        </div>

        <div>
          <label className="block font-semibold text-brand-navy mb-1">Notes</label>
          <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Additional details..." />
        </div>

        <Button type="submit" variant="primary" isLoading={submitting} leftIcon={<ArrowUpFromLine className="w-4 h-4" />}>
          Confirm Stock Out
        </Button>
      </form>
    </div>
  );
}
