'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileText, ArrowRight, CreditCard, ShieldCheck, Clock, Search, ChevronRight } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatINR } from '@infiknit/shared';

interface InvoiceListItem {
  id: string;
  invoiceNumber: string;
  orderId: string;
  order?: {
    id: string;
    orderNumber: string;
  };
  orderNumber?: string;
  totalAmount: string;
  advanceAmount: string;
  balanceAmount: string;
  advancePaid: string;
  balancePaid: string;
  status: string;
  issuedAt: string;
  snapshotPayeeName: string;
  snapshotUpiId: string;
}

export default function CustomerInvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    async function loadInvoices() {
      try {
        setLoading(true);
        const res = await fetch('/api/v1/invoices');
        const data = await res.json();
        if (data.success) {
          setInvoices(data.data.invoices || []);
        } else {
          setError(data.error || 'Failed to load invoices.');
        }
      } catch (err: any) {
        setError(err.message || 'Network error loading invoices.');
      } finally {
        setLoading(false);
      }
    }
    loadInvoices();
  }, []);

  const filteredInvoices = invoices.filter(
    (inv) =>
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (inv.order?.orderNumber || inv.orderNumber || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-brand-navy">
            Tax Invoices &amp; UPI Settlements
          </h1>
          <p className="text-xs text-brand-slate mt-1">
            Official B2B invoices with immutable UPI QR codes for advance and balance milestone payments.
          </p>
        </div>
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-brand-slate absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search invoice or order #..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-brand-border rounded-md bg-white text-brand-navy focus:outline-none focus:ring-1 focus:ring-brand-navy"
          />
        </div>
      </div>

      {/* Info notice about UPI QR Only Payments */}
      <div className="p-4 bg-brand-surface-alt/60 border border-brand-border rounded-md flex items-start gap-3 text-xs text-brand-slate">
        <ShieldCheck className="w-5 h-5 text-brand-navy flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-brand-navy">Statutory UPI Settlement Notice</p>
          <p className="mt-0.5">
            In accordance with InfiKnit B2B offline settlement terms, every invoice captures an immutable snapshot of our verified UPI ID and QR code at issue time. Once paid via your bank/UPI app, submit your 12-digit UTR reference with a transfer receipt for prompt verification.
          </p>
        </div>
      </div>

      {/* Invoices List */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-16 text-center text-xs text-brand-muted">
              <div className="w-6 h-6 border-2 border-brand-gold border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading tax invoices...
            </div>
          ) : error ? (
            <div className="py-12 text-center text-xs text-red-600 font-semibold">{error}</div>
          ) : filteredInvoices.length === 0 ? (
            <div className="py-16 text-center text-xs text-brand-muted space-y-2">
              <FileText className="w-8 h-8 text-brand-slate/40 mx-auto" />
              <p>No tax invoices issued yet.</p>
              <p className="text-[11px]">Invoices are generated upon manufacturing order verification.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-brand-surface-alt font-semibold text-brand-navy uppercase border-b border-brand-border">
                  <tr>
                    <th className="px-4 py-3">Invoice #</th>
                    <th className="px-4 py-3">Order Ref</th>
                    <th className="px-4 py-3">Total Amount</th>
                    <th className="px-4 py-3">Advance (50%)</th>
                    <th className="px-4 py-3">Balance (50%)</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Issued Date</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {filteredInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-brand-surface-alt/30 transition-colors">
                      <td className="px-4 py-3.5 font-mono font-bold text-brand-navy">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-brand-slate">
                        <Link href={`/orders/${inv.orderId}`} className="hover:underline text-brand-navy">
                          {inv.order?.orderNumber || inv.orderNumber || 'View Order'}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-brand-navy">
                        {formatINR(inv.totalAmount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-mono text-xs">{formatINR(inv.advanceAmount)}</div>
                        <span className="text-[10px] text-brand-muted">
                          Paid: {formatINR(inv.advancePaid)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-mono text-xs">{formatINR(inv.balanceAmount)}</div>
                        <span className="text-[10px] text-brand-muted">
                          Paid: {formatINR(inv.balancePaid)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            inv.status === 'PAID'
                              ? 'success'
                              : inv.status === 'PARTIALLY_PAID'
                              ? 'gold'
                              : 'warning'
                          }
                        >
                          {inv.status.replace(/_/g, ' ')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-brand-slate text-[11px]">
                        {new Date(inv.issuedAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link href={`/invoices/${inv.id}`}>
                          <Button variant="outline" size="sm" className="h-7 text-xs">
                            View &amp; Pay <ChevronRight className="w-3 h-3 ml-1" />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
