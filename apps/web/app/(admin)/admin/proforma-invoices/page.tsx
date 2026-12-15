'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Eye, Download, Search, ExternalLink } from 'lucide-react';

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  status: string;
  issuedAt: string;
  totalAmount: number;
  verifiedPaid: number;
  outstanding: number;
  business?: { companyName: string };
  order?: { orderNumber: string };
}

export default function AdminProformaInvoicesListPage() {
  const [items, setItems] = useState<InvoiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const fetchPIs = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== 'ALL') qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());
      const res = await fetch(`/api/v1/admin/invoices?${qs.toString()}`);
      const json = await res.json();
      if (json.success) setItems(json.data || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    fetchPIs();
  }, [fetchPIs]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101F30]">Proforma Invoices</h1>
          <p className="text-sm text-gray-600">Search, preview, download, and email Proforma Invoices.</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              placeholder="Search PI, customer, order..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 text-sm border rounded-md bg-white"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm border rounded-md bg-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="ISSUED">Issued</option>
            <option value="PARTIALLY_PAID">Partially Paid</option>
            <option value="PAID">Paid</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="bg-white border rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b text-xs uppercase text-gray-600">
            <tr>
              <th className="p-3">PI Number</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Issued</th>
              <th className="p-3 text-right">Total</th>
              <th className="p-3 text-right">Verified Paid</th>
              <th className="p-3 text-right">Outstanding</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={8} className="p-6 text-center text-gray-500">Loading Proforma Invoices...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={8} className="p-6 text-center text-gray-500">No Proforma Invoices found.</td></tr>
            ) : (
              items.map((inv) => (
                <tr key={inv.id} className="hover:bg-gray-50">
                  <td className="p-3 font-semibold text-[#101F30]">{inv.invoiceNumber}</td>
                  <td className="p-3">{inv.business?.companyName || '-'}</td>
                  <td className="p-3">{new Date(inv.issuedAt).toLocaleDateString()}</td>
                  <td className="p-3 text-right">INR {inv.totalAmount.toFixed(2)}</td>
                  <td className="p-3 text-right text-green-700">INR {inv.verifiedPaid.toFixed(2)}</td>
                  <td className="p-3 text-right font-medium">INR {inv.outstanding.toFixed(2)}</td>
                  <td className="p-3">
                    <span className="px-2 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-800">{inv.status}</span>
                  </td>
                  <td className="p-3 text-right space-x-2 whitespace-nowrap">
                    <Link href={`/admin/proforma-invoices/${inv.id}`} className="inline-flex items-center px-2 py-1 text-xs border rounded hover:bg-gray-100">
                      <ExternalLink className="w-3.5 h-3.5 mr-1" /> Details
                    </Link>
                    <Link href={`/admin/proforma-invoices/${inv.id}/preview`} className="inline-flex items-center px-2 py-1 text-xs border rounded hover:bg-gray-100">
                      <Eye className="w-3.5 h-3.5 mr-1" /> Preview
                    </Link>
                    <a href={`/api/v1/admin/invoices/${inv.id}/pdf?type=proforma`} className="inline-flex items-center px-2 py-1 text-xs border rounded hover:bg-gray-100">
                      <Download className="w-3.5 h-3.5 mr-1" /> PDF
                    </a>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
