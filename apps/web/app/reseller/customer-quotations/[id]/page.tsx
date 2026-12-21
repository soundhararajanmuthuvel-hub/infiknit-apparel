'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

interface CustomerQuotationDetail {
  id: string;
  quotationNumber: string;
  version: number;
  status: string;
  customerSubtotal: string | number;
  taxAmount: string | number;
  shippingAmount: string | number;
  grandTotal: string | number;
  terms: string | null;
  tokenExpiresAt: string;
  resellerCustomer: {
    customerName: string;
    businessName: string;
    email: string;
    phone: string;
  };
}

export default function ResellerCustomerQuotationDetailPage() {
  const params = useParams<{ id: string }>();
  const [quotation, setQuotation] = useState<CustomerQuotationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!params?.id) return;
    fetch(`/api/v1/reseller/customer-quotations/${params.id}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setQuotation(res.data);
      })
      .finally(() => setLoading(false));
  }, [params?.id]);

  const handleConfirmOrder = async () => {
    if (!quotation) return;
    setConfirming(true);
    setMessage('');
    try {
      const res = await fetch(`/api/v1/reseller/customer-quotations/${quotation.id}/confirm-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version: quotation.version })
      });
      const json = await res.json();
      if (json.success) {
        setMessage(`Order ${json.data?.order?.orderNumber || ''} & Proforma Invoice ${json.data?.invoice?.invoiceNumber || ''} confirmed.`);
      } else {
        setMessage(json.error || 'Could not confirm order.');
      }
    } finally {
      setConfirming(false);
    }
  };

  if (loading) return <div className="p-8 text-sm text-slate-600">Loading quotation...</div>;
  if (!quotation) return <div className="p-8 text-sm text-red-600">Quotation not found.</div>;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[#101E30]">{quotation.quotationNumber}</h1>
          <p className="text-sm text-slate-600">
            Customer: {quotation.resellerCustomer.businessName} ({quotation.resellerCustomer.customerName}) · Status: {quotation.status}
          </p>
        </div>
        <Link href="/reseller/customer-quotations" className="text-sm text-[#101E30] underline">
          Back to List
        </Link>
      </div>

      {message && <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800">{message}</div>}

      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3 text-sm">
        <div className="flex justify-between">
          <span>Customer Subtotal</span>
          <span className="font-medium">₹{Number(quotation.customerSubtotal).toLocaleString('en-IN')}</span>
        </div>
        <div className="flex justify-between">
          <span>Tax</span>
          <span className="font-medium">₹{Number(quotation.taxAmount).toLocaleString('en-IN')}</span>
        </div>
        <div className="flex justify-between">
          <span>Shipping</span>
          <span className="font-medium">₹{Number(quotation.shippingAmount).toLocaleString('en-IN')}</span>
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-semibold text-[#101E30]">
          <span>Grand Total</span>
          <span>₹{Number(quotation.grandTotal).toLocaleString('en-IN')}</span>
        </div>
      </div>

      {quotation.status === 'ACCEPTED' && (
        <button
          onClick={handleConfirmOrder}
          disabled={confirming}
          className="rounded-lg bg-[#101E30] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {confirming ? 'Confirming Order...' : 'Confirm Accepted Quotation & Create Order'}
        </button>
      )}
    </div>
  );
}
