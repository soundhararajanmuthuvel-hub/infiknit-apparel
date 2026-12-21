'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { formatINR } from '@infiknit/shared';
import { ArrowLeft, Building2, FileText, Package, Receipt, CreditCard, Activity } from 'lucide-react';

export default function AdminCustomer360Page() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/v1/admin/customers/${params.id}`);
        const json = await res.json();
        if (!res.ok || !json.success) {
          setError(json.error || 'Failed to load customer 360 profile.');
        } else {
          setData(json.data);
        }
      } catch {
        setError('Network error while loading customer profile.');
      } finally {
        setLoading(false);
      }
    }
    if (params.id) load();
  }, [params.id]);

  if (loading) {
    return (
      <div className="p-8 text-sm text-brand-slate">Loading Customer 360° Profile...</div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 space-y-4">
        <Link href="/admin/businesses" className="inline-flex items-center gap-2 text-xs font-semibold text-brand-navy hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back to Businesses
        </Link>
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-sm">
          {error || 'Customer not found.'}
        </div>
      </div>
    );
  }

  const { business, enquiries, proformaInvoices, orders, invoices, payments, financialSummary, timeline } = data;

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border pb-4">
        <div>
          <Link href="/admin/businesses" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-slate hover:text-brand-navy mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Businesses
          </Link>
          <h1 className="text-2xl font-bold text-brand-navy flex items-center gap-2">
            <Building2 className="w-6 h-6 text-brand-gold" />
            {business.companyName}
          </h1>
          <p className="text-xs text-brand-slate mt-1">
            Customer 360° Account &amp; Financial Ledger • Registered {new Date(business.createdAt).toLocaleDateString('en-IN')}
          </p>
        </div>
        <span className={`px-3 py-1 text-xs font-bold rounded-full self-start sm:self-center ${
          business.verificationStatus === 'APPROVED'
            ? 'bg-emerald-100 text-emerald-800'
            : business.verificationStatus === 'REJECTED'
              ? 'bg-red-100 text-red-800'
              : 'bg-amber-100 text-amber-800'
        }`}>
          {business.verificationStatus}
        </span>
      </div>

      {/* SECTION G: FINANCIAL SUMMARY */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-brand-border p-4 rounded-sm">
          <p className="text-xs text-brand-slate uppercase tracking-wider">Total Invoiced</p>
          <p className="text-xl font-bold text-brand-navy mt-1">{formatINR(financialSummary.totalInvoicedAmount)}</p>
        </div>
        <div className="bg-white border border-brand-border p-4 rounded-sm">
          <p className="text-xs text-brand-slate uppercase tracking-wider">Verified Payments</p>
          <p className="text-xl font-bold text-emerald-700 mt-1">{formatINR(financialSummary.totalVerifiedPayments)}</p>
        </div>
        <div className="bg-white border border-brand-border p-4 rounded-sm">
          <p className="text-xs text-brand-slate uppercase tracking-wider">Outstanding Balance</p>
          <p className="text-xl font-bold text-amber-700 mt-1">{formatINR(financialSummary.outstandingBalance)}</p>
        </div>
        <div className="bg-white border border-brand-border p-4 rounded-sm">
          <p className="text-xs text-brand-slate uppercase tracking-wider">Orders / Enquiries</p>
          <p className="text-xl font-bold text-brand-navy mt-1">
            {financialSummary.totalOrders} Orders • {financialSummary.totalEnquiries} Enquiries
          </p>
        </div>
      </div>

      {/* SECTION A: CUSTOMER PROFILE */}
      <section className="bg-white border border-brand-border p-6 rounded-sm space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-brand-navy">Section A — Customer &amp; Business Profile</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div><span className="text-brand-slate">Contact Person:</span> <span className="font-semibold text-brand-navy">{business.contactPerson || business.users?.[0]?.fullName || 'N/A'}</span></div>
          <div><span className="text-brand-slate">Email:</span> <span className="font-semibold text-brand-navy">{business.users?.[0]?.email || 'N/A'}</span></div>
          <div><span className="text-brand-slate">Phone:</span> <span className="font-semibold text-brand-navy">{business.users?.[0]?.phone || 'N/A'}</span></div>
          <div><span className="text-brand-slate">GSTIN:</span> <span className="font-semibold text-brand-navy">{business.gstin || business.gstNumber || 'N/A'}</span></div>
          <div><span className="text-brand-slate">Business Type:</span> <span className="font-semibold text-brand-navy">{business.businessType}</span></div>
          <div><span className="text-brand-slate">Address:</span> <span className="font-semibold text-brand-navy">{business.addressLine1}, {business.city}, {business.state} - {business.postalCode}</span></div>
        </div>
      </section>

      {/* SECTION B & C: ENQUIRIES & PROFORMA INVOICES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-brand-border p-6 rounded-sm space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-brand-navy flex items-center gap-2">
            <FileText className="w-4 h-4 text-brand-gold" /> Section B — Enquiries ({enquiries.length})
          </h2>
          {enquiries.length === 0 ? (
            <p className="text-xs text-brand-slate">No enquiries recorded.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {enquiries.map((e: any) => (
                <div key={e.id} className="p-3 border border-brand-border rounded-sm text-xs flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-brand-navy">{e.subject || 'Enquiry'}</p>
                    <p className="text-brand-slate">{new Date(e.createdAt).toLocaleDateString('en-IN')}</p>
                  </div>
                  <span className="px-2 py-0.5 bg-brand-surface text-brand-navy font-semibold rounded">{e.status}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-brand-border p-6 rounded-sm space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-brand-navy flex items-center gap-2">
            <FileText className="w-4 h-4 text-brand-gold" /> Section C — Proforma Invoices ({proformaInvoices.length})
          </h2>
          {proformaInvoices.length === 0 ? (
            <p className="text-xs text-brand-slate">No proforma invoices issued.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {proformaInvoices.map((pi: any) => (
                <div key={pi.id} className="p-3 border border-brand-border rounded-sm text-xs flex justify-between items-center">
                  <div>
                    <Link href={`/admin/proforma-invoices/${pi.id}`} className="font-semibold text-brand-navy hover:underline">
                      {pi.piNumber}
                    </Link>
                    <p className="text-brand-slate">{formatINR(Number(pi.totalAmount))} • {pi.status}</p>
                  </div>
                  <a href={`/api/v1/admin/proforma-invoices/${pi.id}/pdf`} target="_blank" rel="noreferrer" className="text-brand-gold font-semibold hover:underline">
                    PDF
                  </a>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* SECTION D & H: ORDERS, PRODUCTION & DELIVERY */}
      <section className="bg-white border border-brand-border p-6 rounded-sm space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-brand-navy flex items-center gap-2">
          <Package className="w-4 h-4 text-brand-gold" /> Section D &amp; H — Orders, Production, QC &amp; Delivery ({orders.length})
        </h2>
        {orders.length === 0 ? (
          <p className="text-xs text-brand-slate">No confirmed orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-brand-surface text-brand-slate uppercase">
                <tr>
                  <th className="p-2.5">Order No</th>
                  <th className="p-2.5">Type</th>
                  <th className="p-2.5">Qty</th>
                  <th className="p-2.5">Amount</th>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5">QC</th>
                  <th className="p-2.5">Tracking</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {orders.map((o: any) => (
                  <tr key={o.id}>
                    <td className="p-2.5 font-semibold text-brand-navy">{o.orderNumber}</td>
                    <td className="p-2.5">{o.catalogueType}</td>
                    <td className="p-2.5">{o.totalQuantity} pcs</td>
                    <td className="p-2.5">{formatINR(Number(o.grandTotal ?? o.totalAmount ?? 0))}</td>
                    <td className="p-2.5 font-semibold">{o.orderStatus}</td>
                    <td className="p-2.5">{o.qualityInspections?.[0]?.status || 'PENDING'}</td>
                    <td className="p-2.5">{o.trackingNumber ? `${o.courierName || ''} (${o.trackingNumber})` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION E & F: FINAL INVOICES & PAYMENT LEDGER */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-brand-border p-6 rounded-sm space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-brand-navy flex items-center gap-2">
            <Receipt className="w-4 h-4 text-brand-gold" /> Section E — Final Invoices ({invoices.length})
          </h2>
          {invoices.length === 0 ? (
            <p className="text-xs text-brand-slate">No final tax invoices issued.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {invoices.map((inv: any) => (
                <div key={inv.id} className="p-3 border border-brand-border rounded-sm text-xs flex justify-between items-center">
                  <div>
                    <Link href={`/admin/invoices/${inv.id}`} className="font-semibold text-brand-navy hover:underline">
                      {inv.invoiceNumber}
                    </Link>
                    <p className="text-brand-slate">{formatINR(Number(inv.totalAmount))} • {new Date(inv.createdAt).toLocaleDateString('en-IN')}</p>
                  </div>
                  <a href={`/api/v1/admin/invoices/${inv.id}/pdf`} target="_blank" rel="noreferrer" className="text-brand-gold font-semibold hover:underline">
                    PDF
                  </a>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-brand-border p-6 rounded-sm space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-brand-navy flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-brand-gold" /> Section F — Payment Ledger ({payments.length})
          </h2>
          {payments.length === 0 ? (
            <p className="text-xs text-brand-slate">No payment transactions recorded.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {payments.map((p: any) => (
                <div key={p.id} className="p-3 border border-brand-border rounded-sm text-xs flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-brand-navy">UTR: {p.utrNumber || 'N/A'} ({p.invoiceNumber})</p>
                    <p className="text-brand-slate">{formatINR(Number(p.verifiedAmount ?? p.enteredAmount ?? p.amount ?? 0))} • {new Date(p.createdAt).toLocaleDateString('en-IN')}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded font-semibold ${
                    p.status === 'VERIFIED' ? 'bg-emerald-100 text-emerald-800' :
                    p.status === 'REJECTED' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* SECTION I: ACTIVITY TIMELINE */}
      <section className="bg-white border border-brand-border p-6 rounded-sm space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-brand-navy flex items-center gap-2">
          <Activity className="w-4 h-4 text-brand-gold" /> Section I — Complete Activity Timeline ({timeline.length})
        </h2>
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {timeline.map((ev: any, idx: number) => (
            <div key={idx} className="p-2.5 border-l-2 border-brand-gold bg-brand-surface/50 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <span className="font-bold text-brand-navy">{ev.eventType}</span>
                <span className="text-brand-slate ml-2">({ev.reference})</span>
                <p className="text-brand-slate mt-0.5">{ev.details}</p>
              </div>
              <span className="text-[11px] text-brand-slate whitespace-nowrap">
                {new Date(ev.timestamp).toLocaleString('en-IN')}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
