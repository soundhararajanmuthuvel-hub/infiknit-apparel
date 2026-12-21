'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Mail, RefreshCw, CheckCircle2, AlertCircle, Download, Eye } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface InvoiceDetail {
  id: string;
  invoiceNumber: string;
  invoiceType?: string;
  totalAmount: string | number;
  advanceAmount?: string | number;
  balanceAmount?: string | number;
  advancePaid?: string | number;
  balancePaid?: string | number;
  status: string;
  issuedAt: string;
  snapshotPayeeName?: string;
  snapshotUpiId?: string;
  snapshotInstructions?: string;
  business?: {
    companyName: string;
    gstin?: string | null;
    addressLine1?: string | null;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
    user?: { email: string; fullName: string };
    users?: Array<{ email: string; fullName: string }>;
  };
  order?: {
    orderNumber: string;
    catalogueType?: string;
    totalQuantity?: number;
    subtotal?: string | number;
    taxTotal?: string | number;
    items?: Array<{ id: string; productTitleSnapshot: string; quantity: number; unitPriceSnapshot: string; totalPriceSnapshot: string }>;
  };
}

export default function AdminProformaInvoicePage() {
  const params = useParams<{ id: string }>();
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [alreadySent, setAlreadySent] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/v1/invoices/${params.id}`);
        const json = await res.json();
        if (json.success && json.data) {
          setInvoice(json.data);
        } else {
          setFeedback({ type: 'error', message: json.error || 'Failed to load Proforma Invoice.' });
        }
      } catch (err: any) {
        setFeedback({ type: 'error', message: err.message || 'Error loading Proforma Invoice.' });
      } finally {
        setLoading(false);
      }
    }
    if (params.id) load();
  }, [params.id]);

  const handleSend = async (resend = false) => {
    if (!invoice) return;
    const recipient = invoice.business?.user?.email || 'the customer';
    if (!window.confirm(`${resend ? 'Resend' : 'Send'} Proforma Invoice ${invoice.invoiceNumber} to ${recipient}?`)) {
      return;
    }
    setSending(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/v1/admin/invoices/${invoice.id}/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resend, documentType: 'PROFORMA' })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        if (res.status === 409 || json.alreadySent) setAlreadySent(true);
        setFeedback({ type: 'error', message: json.error || 'Failed to send Proforma Invoice.' });
      } else {
        setAlreadySent(true);
        setFeedback({ type: 'success', message: json.message });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Network error while sending.' });
    } finally {
      setSending(false);
    }
  };

  if (loading) return <div className="p-8 text-sm text-gray-600">Loading Proforma Invoice...</div>;
  if (!invoice) {
    return (
      <div className="p-8 space-y-4">
        <p className="text-red-600 text-sm">{feedback?.message || 'Proforma Invoice not found.'}</p>
        <Link href="/admin/orders" className="text-sm text-[#101F30] underline">Back to Orders</Link>
      </div>
    );
  }

  const primaryUser = invoice.business?.user || invoice.business?.users?.[0];
  const recipientEmail = primaryUser?.email || 'Not available';
  const totalAmount = Number(invoice.totalAmount || 0);
  const advanceAmount = Number(invoice.advanceAmount || 0);
  const balanceAmount = Number(invoice.balanceAmount || 0);
  const subtotal = Number(invoice.order?.subtotal ?? totalAmount);
  const taxTotal = Number(invoice.order?.taxTotal ?? 0);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/orders" className="p-2 rounded border hover:bg-gray-50">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-[#101F30]">Proforma Invoice {invoice.invoiceNumber}</h1>
            <p className="text-sm text-gray-600">Recipient: <span className="font-medium text-gray-900">{recipientEmail}</span></p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Link href={`/admin/proforma-invoices/${invoice.id}/preview`} className="inline-flex items-center px-3 py-2 text-sm font-medium rounded-md border border-gray-300 bg-white text-[#101F30] hover:bg-gray-50">
            <Eye className="w-4 h-4 mr-2" />
            Preview Proforma Invoice
          </Link>
          <a href={`/api/v1/admin/invoices/${invoice.id}/pdf?type=proforma`} className="inline-flex items-center px-3 py-2 text-sm font-medium rounded-md border border-gray-300 bg-white text-[#101F30] hover:bg-gray-50">
            <Download className="w-4 h-4 mr-2" />
            Download PDF
          </a>
          {!alreadySent ? (
            <Button onClick={() => handleSend(false)} disabled={sending} className="bg-[#101F30] hover:bg-[#1a334e] text-white">
              <Mail className="w-4 h-4 mr-2" />
              {sending ? 'Sending...' : 'Send Proforma Invoice by Email'}
            </Button>
          ) : (
            <Button onClick={() => handleSend(true)} disabled={sending} variant="outline" className="border-[#C9A04B] text-[#101F30]">
              <RefreshCw className="w-4 h-4 mr-2" />
              {sending ? 'Resending...' : 'Resend Proforma Invoice'}
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <div className={`p-4 rounded-lg border flex items-start gap-3 text-sm ${feedback.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          {feedback.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white border rounded-xl p-6 text-sm">
        <div className="space-y-2">
          <h2 className="font-semibold text-[#101F30] text-base">Customer & Order Details</h2>
          <p><span className="text-gray-500">Business:</span> <span className="font-medium">{invoice.business?.companyName || 'Not available'}</span></p>
          <p><span className="text-gray-500">GSTIN:</span> {invoice.business?.gstin || 'Not provided'}</p>
          <p><span className="text-gray-500">Order #:</span> <span className="font-medium">{invoice.order?.orderNumber || 'Not linked'}</span></p>
          <p><span className="text-gray-500">Order Type / Qty:</span> {invoice.order?.catalogueType || '-'} · {invoice.order?.totalQuantity ?? '-'} pcs</p>
          <p><span className="text-gray-500">Status:</span> <span className="font-medium">{invoice.status}</span></p>
        </div>
        <div className="space-y-2">
          <h2 className="font-semibold text-[#101F30] text-base">Financial Summary</h2>
          <div className="flex justify-between"><span className="text-gray-500">Subtotal:</span><span>INR {subtotal.toFixed(2)}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Tax / GST:</span><span>INR {taxTotal.toFixed(2)}</span></div>
          <div className="flex justify-between font-semibold text-[#101F30] border-t pt-2"><span>Grand Total:</span><span>INR {totalAmount.toFixed(2)}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Advance (50%):</span><span>INR {advanceAmount.toFixed(2)}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Balance (50%):</span><span>INR {balanceAmount.toFixed(2)}</span></div>
        </div>
      </div>

      {invoice.snapshotInstructions && (
        <div className="bg-slate-50 border rounded-xl p-4 text-sm space-y-1">
          <p className="font-semibold text-[#101F30]">Payment Instructions</p>
          <p className="text-gray-700">Payee: {invoice.snapshotPayeeName || 'InfiKnit Apparel'} · UPI: {invoice.snapshotUpiId || 'Not configured'}</p>
          <p className="text-gray-600">{invoice.snapshotInstructions}</p>
        </div>
      )}
    </div>
  );
}
