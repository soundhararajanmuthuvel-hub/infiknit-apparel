'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CommissionCalculator } from '@/components/reseller/CommissionCalculator';

interface CustomerItem {
  id: string;
  customerName: string;
  businessName: string;
  email: string;
}

interface ProductItem {
  id: string;
  name: string;
  skuPrefix: string;
  applicablePrice: number;
  basePrice: number;
}

const SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;

export default function CreateResellerEnquiryPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [resellerCustomerId, setResellerCustomerId] = useState('');
  const [productId, setProductId] = useState('');
  const [orderType, setOrderType] = useState<'SAMPLE' | 'BULK'>('BULK');
  const [sizeBreakdown, setSizeBreakdown] = useState<Record<string, number>>({
    S: 100,
    M: 150,
    L: 150,
    XL: 50,
    XXL: 50
  });
  const [fabricPreferences, setFabricPreferences] = useState('100% Combed Cotton, 220 GSM');
  const [colorSpecifications, setColorSpecifications] = useState('Navy Blue with Gold Embroidery');
  const [instructions, setInstructions] = useState('');
  const [commissionType, setCommissionType] = useState<'PERCENTAGE' | 'FIXED_AMOUNT'>('PERCENTAGE');
  const [commissionValue, setCommissionValue] = useState<number>(10);

  useEffect(() => {
    Promise.all([
      fetch('/api/v1/reseller/customers').then((r) => r.json()),
      fetch('/api/v1/reseller/catalog').then((r) => r.json())
    ])
      .then(([custRes, prodRes]) => {
        if (custRes.success && Array.isArray(custRes.data)) {
          setCustomers(custRes.data);
          if (custRes.data[0]) setResellerCustomerId(custRes.data[0].id);
        }
        if (prodRes.success && Array.isArray(prodRes.data)) {
          setProducts(prodRes.data);
          if (prodRes.data[0]) setProductId(prodRes.data[0].id);
        }
      })
      .catch(() => setError('Failed to load customers or catalogue.'))
      .finally(() => setLoading(false));
  }, []);

  const totalQuantity = Object.values(sizeBreakdown).reduce((sum, v) => sum + (Number(v) || 0), 0);
  const selectedProduct = products.find((p) => p.id === productId);
  const wholesaleUnitPrice = selectedProduct ? Number(selectedProduct.applicablePrice ?? selectedProduct.basePrice) : 0;

  const handleOrderTypeChange = (next: 'SAMPLE' | 'BULK') => {
    setOrderType(next);
    if (next === 'SAMPLE') {
      setSizeBreakdown({ S: 10, M: 15, L: 15, XL: 5, XXL: 5 });
    } else {
      setSizeBreakdown({ S: 100, M: 150, L: 150, XL: 50, XXL: 50 });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!resellerCustomerId || !productId) {
      setError('Please select both a customer and a product.');
      return;
    }
    if (orderType === 'SAMPLE' && totalQuantity !== 50) {
      setError('Sample orders must be exactly 50 pieces.');
      return;
    }
    if (orderType === 'BULK' && totalQuantity < 500) {
      setError('Bulk orders require a minimum of 500 pieces.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/reseller/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resellerCustomerId,
          productId,
          orderType,
          totalQuantity,
          sizeBreakdown,
          fabricPreferences,
          colorSpecifications,
          instructions,
          commissionType,
          commissionValue
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to submit enquiry.');
        return;
      }
      setSuccess('Reseller enquiry submitted successfully. Redirecting...');
      setTimeout(() => router.push('/reseller/dashboard'), 1200);
    } catch {
      setError('Network error while submitting enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-sm text-slate-600">Loading enquiry form...</div>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#101E30]">Create Reseller Enquiry</h1>
          <p className="text-sm text-slate-600">
            Submit a B2B enquiry on behalf of your customer with a proposed commission.
          </p>
        </div>
        <Link href="/reseller/customers" className="text-sm font-medium text-[#101E30] underline">
          Manage Customers
        </Link>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {success && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">End Customer *</label>
              <select
                value={resellerCustomerId}
                onChange={(e) => setResellerCustomerId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              >
                <option value="">Select customer...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.businessName} ({c.customerName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Product *</label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              >
                <option value="">Select product...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (₹{Number(p.applicablePrice ?? p.basePrice).toFixed(2)}/pc)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Order Type *</label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => handleOrderTypeChange('SAMPLE')}
                className={`rounded-lg border px-4 py-2 text-sm font-medium ${
                  orderType === 'SAMPLE' ? 'border-[#101E30] bg-[#101E30] text-white' : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                Sample (50 pcs)
              </button>
              <button
                type="button"
                onClick={() => handleOrderTypeChange('BULK')}
                className={`rounded-lg border px-4 py-2 text-sm font-medium ${
                  orderType === 'BULK' ? 'border-[#101E30] bg-[#101E30] text-white' : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                Bulk (500+ pcs)
              </button>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700">Size-wise Quantity Breakdown *</label>
              <span className="text-xs font-semibold text-[#101E30]">Total: {totalQuantity} pcs</span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {SIZES.map((sz) => (
                <div key={sz}>
                  <label className="mb-1 block text-center text-xs text-slate-500">{sz}</label>
                  <input
                    type="number"
                    min={0}
                    value={sizeBreakdown[sz] ?? 0}
                    onChange={(e) =>
                      setSizeBreakdown((prev) => ({ ...prev, [sz]: Math.max(0, Number(e.target.value) || 0) }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-center text-sm"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Fabric Preferences *</label>
              <input
                type="text"
                value={fabricPreferences}
                onChange={(e) => setFabricPreferences(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Color Specifications *</label>
              <input
                type="text"
                value={colorSpecifications}
                onChange={(e) => setColorSpecifications(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Customization & Instructions</label>
            <textarea
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Logo placement, printing method, packaging notes..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Proposed Commission Type</label>
              <select
                value={commissionType}
                onChange={(e) => setCommissionType(e.target.value as 'PERCENTAGE' | 'FIXED_AMOUNT')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED_AMOUNT">Fixed Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Proposed Commission Value ({commissionType === 'PERCENTAGE' ? '%' : '₹'})
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={commissionValue}
                onChange={(e) => setCommissionValue(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#101E30] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1a2f4a] disabled:opacity-50"
          >
            {submitting ? 'Submitting Enquiry...' : 'Submit Reseller Enquiry'}
          </button>
        </div>

        <div className="space-y-4">
          <CommissionCalculator
            wholesaleSubtotal={Number((wholesaleUnitPrice * totalQuantity).toFixed(2))}
          />
        </div>
      </form>
    </div>
  );
}
