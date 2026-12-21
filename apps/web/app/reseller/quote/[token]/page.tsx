'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

interface PublicQuotation {
  id: string;
  quotationNumber: string;
  version: number;
  status: string;
  customerSubtotal: string | number;
  taxAmount: string | number;
  shippingAmount: string | number;
  grandTotal: string | number;
  terms: string | null;
  resellerBusiness: { companyName: string; city: string; state: string };
  resellerCustomer: { customerName: string; businessName: string };
}

export default function PublicResellerQuotePage() {
  const params = useParams<{ token: string }>();
  const [quote, setQuote] = useState<PublicQuotation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!params?.token) return;
    fetch(`/api/v1/reseller/quote/${params.token}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setQuote(res.data);
        else setError(res.error || 'Quotation unavailable.');
      })
      .catch(() => setError('Failed to load quotation.'))
      .finally(() => setLoading(false));
  }, [params?.token]);

  const submitDecision = async (decision: 'ACCEPT' | 'REJECT' | 'REQUEST_REVISION') => {
    if (!quote || !params?.token) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(`/api/v1/reseller/quote/${params.token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, version: quote.version, notes })
      });
      const json = await res.json();
      if (json.success) {
        setQuote((prev) => (prev ? { ...prev, status: json.data.status } : prev));
      } else {
        setError(json.error || 'Failed to submit response.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-sm text-slate-600">Loading quotation...</div>;
  if (error && !quote) return <div className="p-8 text-center text-sm text-red-600">{error}</div>;
  if (!quote) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">Quotation From</p>
            <h1 className="text-xl font-semibold text-[#101E30]">{quote.resellerBusiness.companyName}</h1>
            <p className="text-xs text-slate-500">
              {quote.resellerBusiness.city}, {quote.resellerBusiness.state}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-[#101E30]">{quote.quotationNumber}</p>
            <p className="text-xs text-slate-500">Version {quote.version} · Status: {quote.status}</p>
          </div>
        </div>

        <div className="text-sm text-slate-700">
          <span className="font-medium">Prepared For:</span> {quote.resellerCustomer.businessName} ({quote.resellerCustomer.customerName})
        </div>

        <div className="space-y-2 rounded-lg bg-slate-50 p-4 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>₹{Number(quote.customerSubtotal).toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between">
            <span>Taxes</span>
            <span>₹{Number(quote.taxAmount).toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping</span>
            <span>₹{Number(quote.shippingAmount).toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold text-[#101E30]">
            <span>Grand Total</span>
            <span>₹{Number(quote.grandTotal).toLocaleString('en-IN')}</span>
          </div>
        </div>

        {quote.terms && (
          <div className="text-xs text-slate-600">
            <span className="font-medium">Terms:</span> {quote.terms}
          </div>
        )}

        {error && <div className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-700">{error}</div>}

        {quote.status !== 'ACCEPTED' && quote.status !== 'REJECTED' && (
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes or revision comments..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => submitDecision('ACCEPT')}
                disabled={submitting}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                Accept Quotation
              </button>
              <button
                onClick={() => submitDecision('REQUEST_REVISION')}
                disabled={submitting}
                className="rounded-lg border border-amber-600 px-4 py-2 text-sm font-medium text-amber-700 disabled:opacity-50"
              >
                Request Revision
              </button>
              <button
                onClick={() => submitDecision('REJECT')}
                disabled={submitting}
                className="rounded-lg border border-red-600 px-4 py-2 text-sm font-medium text-red-700 disabled:opacity-50"
              >
                Reject
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
