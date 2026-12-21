'use client';

import React, { useEffect, useState } from 'react';

interface AdminEnquiry {
  id: string;
  garmentType: string;
  orderType: string;
  totalQuantity: number;
  status: string;
  fabricPreferences: string;
  colorSpecifications: string;
  sizeBreakdown: string;
  createdAt: string;
  business: { id: string; companyName: string; email: string };
  resellerCustomer: { id: string; customerName: string; businessName: string; email: string } | null;
  product: { id: string; name: string; basePrice: number | string } | null;
  commission: {
    id: string;
    commissionType: string;
    proposedValue: number | string;
    approvedValue: number | string | null;
    commissionAmount: number | string;
    status: string;
    approvalReason: string | null;
  } | null;
  quotations: Array<{
    id: string;
    quotationNumber: string;
    status: string;
    totalAmount: number | string;
  }>;
}

export default function AdminResellerEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<AdminEnquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<AdminEnquiry | null>(null);
  const [wholesaleUnitPrice, setWholesaleUnitPrice] = useState('450');
  const [taxRate, setTaxRate] = useState('5');
  const [shippingAmount, setShippingAmount] = useState('0');
  const [paymentTerms, setPaymentTerms] = useState('50% Advance, 50% Before Dispatch');
  const [rejectionReason, setRejectionReason] = useState('');
  const [message, setMessage] = useState('');

  const loadEnquiries = async () => {
    setLoading(true);
    try {
      const qs = search ? `?search=${encodeURIComponent(search)}` : '';
      const res = await fetch(`/api/v1/admin/reseller-enquiries${qs}`);
      const json = await res.json();
      if (json.success) {
        setEnquiries(json.data || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnquiries();
  }, []);

  const runAction = async (enquiryId: string, payload: Record<string, unknown>) => {
    setMessage('');
    const res = await fetch(`/api/v1/admin/reseller-enquiries/${enquiryId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (json.success) {
      setMessage('Action completed successfully.');
      await loadEnquiries();
    } else {
      setMessage(json.error || 'Action failed.');
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#101E30]">Reseller Enquiries & Wholesale Quotations</h1>
          <p className="text-sm text-slate-600">Review reseller enquiries, approve commissions, and issue wholesale quotations.</p>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reseller, customer, product..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            onClick={loadEnquiries}
            className="rounded-lg bg-[#101E30] px-4 py-2 text-sm font-medium text-white"
          >
            Search
          </button>
        </div>
      </div>

      {message && <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800">{message}</div>}

      {loading ? (
        <div className="text-sm text-slate-600">Loading enquiries...</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Reseller</th>
                <th className="px-4 py-3">End Customer</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Type / Qty</th>
                <th className="px-4 py-3">Commission</th>
                <th className="px-4 py-3">Quotation</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {enquiries.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-[#101E30]">{e.business.companyName}</td>
                  <td className="px-4 py-3">
                    {e.resellerCustomer ? `${e.resellerCustomer.businessName} (${e.resellerCustomer.customerName})` : '-'}
                  </td>
                  <td className="px-4 py-3">{e.garmentType}</td>
                  <td className="px-4 py-3">
                    {e.orderType} · {e.totalQuantity} pcs
                  </td>
                  <td className="px-4 py-3">
                    {e.commission ? (
                      <span>
                        {e.commission.status} ({e.commission.commissionType === 'PERCENTAGE' ? `${e.commission.proposedValue}%` : `₹${e.commission.proposedValue}`})
                      </span>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {e.quotations[0] ? `${e.quotations[0].quotationNumber} (${e.quotations[0].status})` : 'Not Created'}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => setSelected(e)}
                      className="rounded border border-[#101E30] px-3 py-1 text-xs font-medium text-[#101E30] hover:bg-[#101E30] hover:text-white"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
              {enquiries.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    No reseller enquiries found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#101E30]">Manage Enquiry: {selected.garmentType}</h2>
            <button onClick={() => setSelected(null)} className="text-sm text-slate-500 underline">
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
            <div>
              <span className="font-medium">Fabric:</span> {selected.fabricPreferences}
            </div>
            <div>
              <span className="font-medium">Colors:</span> {selected.colorSpecifications}
            </div>
            <div>
              <span className="font-medium">Sizes:</span> {selected.sizeBreakdown}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4">
            <button
              onClick={() => runAction(selected.id, { action: 'APPROVE_COMMISSION', wholesaleUnitPrice: Number(wholesaleUnitPrice) })}
              className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-medium text-white"
            >
              Approve Commission
            </button>
            <input
              type="text"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Rejection reason..."
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
            <button
              onClick={() => runAction(selected.id, { action: 'REJECT_COMMISSION', rejectionReason })}
              className="rounded-lg bg-red-700 px-3 py-2 text-xs font-medium text-white"
            >
              Reject Commission
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
            <input
              type="number"
              value={wholesaleUnitPrice}
              onChange={(e) => setWholesaleUnitPrice(e.target.value)}
              placeholder="Wholesale Unit Price"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              value={taxRate}
              onChange={(e) => setTaxRate(e.target.value)}
              placeholder="Tax %"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              value={shippingAmount}
              onChange={(e) => setShippingAmount(e.target.value)}
              placeholder="Shipping ₹"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
              placeholder="Payment Terms"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={() =>
                runAction(selected.id, {
                  action: 'CREATE_WHOLESALE_QUOTATION',
                  wholesaleUnitPrice: Number(wholesaleUnitPrice),
                  taxRate: Number(taxRate),
                  shippingAmount: Number(shippingAmount),
                  paymentTerms
                })
              }
              className="rounded-lg bg-[#101E30] px-4 py-2 text-sm font-medium text-white"
            >
              Create Wholesale Quotation
            </button>
            <button
              onClick={() => runAction(selected.id, { action: 'SEND_WHOLESALE_QUOTATION' })}
              className="rounded-lg border border-[#101E30] px-4 py-2 text-sm font-medium text-[#101E30]"
            >
              Send Wholesale Quotation
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
