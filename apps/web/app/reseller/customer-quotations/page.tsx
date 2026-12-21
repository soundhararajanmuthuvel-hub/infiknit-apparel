'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

interface CustomerQuotationItem {
  id: string;
  quotationNumber: string;
  version: number;
  status: string;
  customerSubtotal: string | number;
  taxAmount: string | number;
  shippingAmount: string | number;
  grandTotal: string | number;
  createdAt: string;
  resellerCustomer: {
    id: string;
    customerName: string;
    businessName: string;
  };
}

export default function ResellerCustomerQuotationsPage() {
  const [quotations, setQuotations] = useState<CustomerQuotationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/v1/reseller/customer-quotations')
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setQuotations(res.data || []);
        else setError(res.error || 'Failed to load customer quotations.');
      })
      .catch(() => setError('Network error loading customer quotations.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#101E30]">Customer Quotations</h1>
          <p className="text-sm text-slate-600">Manage branded quotations shared with your end customers.</p>
        </div>
        <Link
          href="/reseller/enquiries/create"
          className="rounded-lg bg-[#101E30] px-4 py-2 text-sm font-medium text-white"
        >
          New Enquiry
        </Link>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {loading ? (
        <div className="text-sm text-slate-600">Loading customer quotations...</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Quotation #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Grand Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quotations.map((q) => (
                <tr key={q.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-[#101E30]">{q.quotationNumber}</td>
                  <td className="px-4 py-3">
                    {q.resellerCustomer.businessName} ({q.resellerCustomer.customerName})
                  </td>
                  <td className="px-4 py-3">v{q.version}</td>
                  <td className="px-4 py-3 font-medium">₹{Number(q.grandTotal).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3">{q.status}</td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/reseller/customer-quotations/${q.id}`}
                      className="text-xs font-medium text-[#101E30] underline"
                    >
                      View Details
                    </Link>
                  </td>
                </tr>
              ))}
              {quotations.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No customer quotations generated yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
