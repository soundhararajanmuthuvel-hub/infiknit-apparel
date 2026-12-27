'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Trash2, ShoppingBag, ArrowRight } from 'lucide-react';

export interface B2BCartItem {
  productId: string;
  variantId?: string;
  productTitle: string;
  slug: string;
  orderType?: 'SAMPLE' | 'BULK';
  colorName: string;
  size: string;
  quantity: number;
  unitPrice: number;
  priceAdjustment?: number;
}

const CART_KEY = 'infiknit_b2b_cart';

export default function B2BCartPage() {
  const router = useRouter();
  const [items, setItems] = useState<B2BCartItem[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [shippingAddressLine1, setShippingAddressLine1] = useState('');
  const [shippingAddressLine2, setShippingAddressLine2] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingState, setShippingState] = useState('');
  const [shippingPostalCode, setShippingPostalCode] = useState('');
  const [serverPricing, setServerPricing] = useState<{
    effectiveUnitPrice: number;
    subtotal: number;
    gstRatePercent: number;
    gstAmount: number;
    grandTotal: number;
    advanceAmount: number;
    balanceAmount: number;
  } | null>(null);
  const idempotencyKeyRef = React.useRef<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      setItems([]);
    }
    fetch('/api/v1/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const b = json?.data?.business;
        if (!b) return;
        if (b.addressLine1) setShippingAddressLine1(b.addressLine1);
        if (b.addressLine2) setShippingAddressLine2(b.addressLine2);
        if (b.city) setShippingCity(b.city);
        if (b.state) setShippingState(b.state);
        if (b.postalCode) setShippingPostalCode(b.postalCode);
      })
      .catch(() => {});
  }, []);

  // Reset idempotency key whenever cart contents or shipping details change
  useEffect(() => {
    idempotencyKeyRef.current = null;
  }, [items, shippingAddressLine1, shippingAddressLine2, shippingCity, shippingState, shippingPostalCode]);

  const productIds = Array.from(new Set(items.map((it) => it.productId)));
  const orderTypes = Array.from(new Set(items.map((it) => it.orderType).filter(Boolean))) as Array<'SAMPLE' | 'BULK'>;
  const activeOrderType: 'SAMPLE' | 'BULK' | null =
    orderTypes.length === 1 ? orderTypes[0] : null;
  const hasMixedOrderTypes = orderTypes.length > 1;
  const hasMixedProducts = productIds.length > 1;
  const totalQty = items.reduce((s, it) => s + it.quantity, 0);

  // Recalculate tier pricing & GST via server whenever items change
  useEffect(() => {
    if (
      items.length === 0 ||
      hasMixedProducts ||
      hasMixedOrderTypes ||
      !activeOrderType ||
      items.some((it) => !it.variantId)
    ) {
      setServerPricing(null);
      return;
    }

    let cancelled = false;
    fetch('/api/v1/catalogue/validate-cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: productIds[0],
        orderType: activeOrderType,
        items: items.map((it) => ({
          variantId: it.variantId,
          quantity: it.quantity
        }))
      })
    })
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        if (json?.success && json.data) {
          setServerPricing({
            effectiveUnitPrice: json.data.effectiveUnitPrice,
            subtotal: json.data.subtotal,
            gstRatePercent: json.data.gstRatePercent,
            gstAmount: json.data.gstAmount,
            grandTotal: json.data.grandTotal,
            advanceAmount: json.data.advanceAmount,
            balanceAmount: json.data.balanceAmount
          });
        } else {
          setServerPricing(null);
        }
      })
      .catch(() => {
        if (!cancelled) setServerPricing(null);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, activeOrderType, hasMixedOrderTypes, hasMixedProducts]);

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

  const localSubtotal = items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
  const localAvgUnit = totalQty > 0 ? localSubtotal / totalQty : 0;
  const localGstRate = localAvgUnit <= 1000 ? 5 : 12;
  const localGst = Number(((localSubtotal * localGstRate) / 100).toFixed(2));
  const localGrandTotal = Number((localSubtotal + localGst).toFixed(2));
  const localAdvance = Number((localGrandTotal * 0.5).toFixed(2));
  const localBalance = Number((localGrandTotal - localAdvance).toFixed(2));

  const subtotal = serverPricing ? serverPricing.subtotal : localSubtotal;
  const gstRatePercent = serverPricing ? serverPricing.gstRatePercent : localGstRate;
  const gst = serverPricing ? serverPricing.gstAmount : localGst;
  const grandTotal = serverPricing ? serverPricing.grandTotal : localGrandTotal;
  const advance = serverPricing ? serverPricing.advanceAmount : localAdvance;
  const balance = serverPricing ? serverPricing.balanceAmount : localBalance;

  const handlePlaceOrder = async () => {
    setError('');
    if (items.length === 0) {
      setError('Your cart is empty.');
      return;
    }
    if (hasMixedProducts) {
      setError('Each order currently supports a single product. Please remove other products and place separate orders.');
      return;
    }
    if (hasMixedOrderTypes) {
      setError('Cannot mix SAMPLE and BULK items in the same order. Please keep a single order type.');
      return;
    }
    if (!activeOrderType) {
      setError('Cart items are missing order type (SAMPLE or BULK). Please re-add them from the product page.');
      return;
    }
    if (activeOrderType === 'SAMPLE' && totalQty !== 50) {
      setError(`SAMPLE orders must equal exactly 50 pieces. Current total: ${totalQty}.`);
      return;
    }
    if (activeOrderType === 'BULK' && totalQty < 500) {
      setError(`BULK orders must be at least 500 pieces (MOQ). Current total: ${totalQty}.`);
      return;
    }
    if (
      shippingAddressLine1.trim().length < 5 ||
      shippingCity.trim().length < 2 ||
      shippingState.trim().length < 2 ||
      !/^[0-9]{6}$/.test(shippingPostalCode.trim())
    ) {
      setError('Please enter a complete shipping address (valid 6-digit postal code).');
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }

    setPlacing(true);
    try {
      const res = await fetch('/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          catalogueType: activeOrderType,
          productId: productIds[0],
          items: items.map((it) => ({
            color: it.colorName,
            size: it.size,
            quantity: it.quantity
          })),
          shippingAddressLine1: shippingAddressLine1.trim(),
          shippingAddressLine2: shippingAddressLine2.trim() || undefined,
          shippingCity: shippingCity.trim(),
          shippingState: shippingState.trim(),
          shippingPostalCode: shippingPostalCode.trim(),
          idempotencyKey: idempotencyKeyRef.current
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to place order.');
        return;
      }
      idempotencyKeyRef.current = null;
      localStorage.removeItem(CART_KEY);
      window.dispatchEvent(new Event('infiknit-cart-updated'));
      const invoiceId = json.proformaInvoice?.id || json.data?.invoices?.[0]?.id;
      const orderId = json.data?.id;
      if (invoiceId) {
        router.push(`/invoices/${invoiceId}`);
      } else if (orderId) {
        router.push(`/orders/${orderId}`);
      } else {
        router.push('/orders');
      }
    } catch {
      setError('Network error while placing order. Please retry safely.');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[#101D2B]">B2B Order Cart</h1>
          <p className="text-sm text-slate-600">
            Review your selected colors, sizes, and quantities before placing your order.
            {activeOrderType ? ` (${activeOrderType})` : ''}
          </p>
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
          <Link href="/shop" className="inline-block rounded-lg bg-[#C5A04A] px-4 py-2 text-sm font-semibold text-[#101D2B]">
            Browse Catalogue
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
                  <tr key={`${it.productId}-${it.colorName}-${it.size}-${idx}`}>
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
            <div className="flex justify-between"><span>GST ({gstRatePercent}%)</span><span>₹{gst.toFixed(2)}</span></div>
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
                <p className="text-xs font-medium text-[#101D2B]">Shipping Address</p>
                <input
                  type="text"
                  placeholder="Address line 1 *"
                  value={shippingAddressLine1}
                  onChange={(e) => setShippingAddressLine1(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Address line 2 (optional)"
                  value={shippingAddressLine2}
                  onChange={(e) => setShippingAddressLine2(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="City *"
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="State *"
                    value={shippingState}
                    onChange={(e) => setShippingState(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <input
                  type="text"
                  placeholder="6-digit Postal Code *"
                  value={shippingPostalCode}
                  onChange={(e) => setShippingPostalCode(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs"
                />
                <p className="text-[11px] text-slate-600">Final pricing and GST are recalculated server-side on submission.</p>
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
