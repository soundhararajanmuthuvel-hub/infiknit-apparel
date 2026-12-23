'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Trash2, ShoppingBag, ArrowRight } from 'lucide-react';

export interface B2BCartItem {
  productId: string;
  productTitle: string;
  slug: string;
  colorName: string;
  size: string;
  quantity: number;
  unitPrice: number;
}

const CART_KEY = 'infiknit_b2b_cart';

export default function B2BCartPage() {
  const router = useRouter();
  const [items, setItems] = useState<B2BCartItem[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      setItems([]);
    }
  }, []);

  const saveItems = (next: B2BCartItem[]) => {
    setItems(next);
    localStorage.setItem(CART_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('infiknit-cart-updated'));
  };

  const updateQty = (idx: number, qty: number) => {
    const next = items.map((it, i) => (i === idx ? { ...it, quantity: Math.max(1, qty) } : it));
    saveItems(next);
  };

  const removeItem = (idx: number) => {
    saveItems(items.filter((_, i) => i !== idx));
  };

  const totalQty = items.reduce((s, it) => s + it.quantity, 0);
  const subtotal = items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
  const gst = Number((subtotal * 0.05).toFixed(2));
  const grandTotal = Number((subtotal + gst).toFixed(2));
  const advance = Number((grandTotal * 0.5).toFixed(2));
  const balance = Number((grandTotal - advance).toFixed(2));

  const handlePlaceOrder = async () => {
    setError('');
    if (totalQty !== 50 && totalQty < 500) {
      setError('Total order quantity must be exactly 50 pcs (Sample) or at least 500 pcs (Bulk).');
      return;
    }
    setPlacing(true);
    try {
      const res = await fetch('/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderType: totalQty === 50 ? 'SAMPLE' : 'BULK',
          items: items.map((it) => ({
            productId: it.productId,
            colorName: it.colorName,
            size: it.size,
            quantity: it.quantity
          }))
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to place order.');
        return;
      }
      localStorage.removeItem(CART_KEY);
      window.dispatchEvent(new Event('infiknit-cart-updated'));
      const invoiceId = json.proformaInvoice?.id || json.data?.invoices?.[0]?.id;
      if (invoiceId) {
        router.push(`/invoices/${invoiceId}`);
      } else {
        router.push('/orders');
      }
    } catch {
      setError('Network error while placing order.');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[#101D2B]">B2B Order Cart</h1>
          <p className="text-sm text-slate-600">Review your selected colors, sizes, and quantities before placing your order.</p>
        </div>
        <Link href="/shop" className="text-sm font-medium text-[#101D2B] underline">
          Continue Browsing
        </Link>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center space-y-3">
          <ShoppingBag className="mx-auto h-8 w-8 text-slate-400" />
          <p className="text-sm text-slate-600">Your B2B cart is empty.</p>
          <Link href="/catalogue/mens-plain-round-neck-t-shirt" className="inline-block rounded-lg bg-[#C5A04A] px-4 py-2 text-sm font-semibold text-[#101D2B]">
            Configure Men&apos;s Plain Round Neck T-Shirt
          </Link>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-[#F8F7F3] text-xs uppercase text-[#101D2B]">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Color</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3 text-right">Quantity</th>
                  <th className="px-4 py-3 text-right">Unit Price</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((it, idx) => (
                  <tr key={`${it.productId}-${it.colorName}-${it.size}`}>
                    <td className="px-4 py-3 font-medium text-[#101D2B]">{it.productTitle}</td>
                    <td className="px-4 py-3">{it.colorName}</td>
                    <td className="px-4 py-3">{it.size}</td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        min={1}
                        value={it.quantity}
                        onChange={(e) => updateQty(idx, Number(e.target.value) || 1)}
                        className="w-20 rounded border border-slate-300 px-2 py-1 text-right text-sm"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">₹{it.unitPrice.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right font-medium">₹{(it.quantity * it.unitPrice).toFixed(2)}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => removeItem(idx)} className="text-slate-400 hover:text-red-600" aria-label="Remove item">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-2 text-sm max-w-md ml-auto">
            <div className="flex justify-between"><span>Total Quantity</span><span className="font-medium">{totalQty} pcs</span></div>
            <div className="flex justify-between"><span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between"><span>GST (5%)</span><span>₹{gst.toFixed(2)}</span></div>
            <div className="flex justify-between border-t pt-2 font-semibold text-[#101D2B] text-base"><span>Grand Total</span><span>₹{grandTotal.toFixed(2)}</span></div>
            <div className="flex justify-between text-xs text-slate-600 pt-1"><span>50% Advance</span><span>₹{advance.toFixed(2)}</span></div>
            <div className="flex justify-between text-xs text-slate-600"><span>50% Balance</span><span>₹{balance.toFixed(2)}</span></div>

            {!confirming ? (
              <button
                onClick={() => setConfirming(true)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#C5A04A] px-4 py-2.5 text-sm font-semibold text-[#101D2B] hover:bg-[#b5913d]"
              >
                PROCEED TO PLACE ORDER <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <div className="mt-4 space-y-2 border-t pt-3">
                <p className="text-xs text-slate-600">Confirm order details to generate your Proforma Invoice.</p>
                <button
                  onClick={handlePlaceOrder}
                  disabled={placing}
                  className="w-full rounded-lg bg-[#101D2B] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {placing ? 'Placing Order...' : 'PLACE ORDER'}
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
