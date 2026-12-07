'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Mail, RefreshCw, CheckCircle2, AlertCircle, Download, Eye } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface InvoiceDetail {
  id: string;
  invoiceNumber: string;
  totalAmount: string;
  advanceAmount: string;
  balanceAmount: string;
  status: string;
  issuedAt: string;
  snapshotPayeeName: string;
  snapshotUpiId: string;
  snapshotInstructions: string;
  business?: {
    companyName: string;
    gstNumber?: string | null;
    billingAddress?: string | null;
    user?: { email: string; fullName: string };
  };
  order?: {
    orderNumber: string;
    items?: Array<{ id: string; productName: string; quantity: number; unitPrice: string; totalPrice: string }>;
  };
}

export default function AdminProformaInvoiceDetailPage() {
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
    if (!window.confirm(`${resend ? 'Resend' : 'Send'} Invoice ${invoice.invoiceNumber} to ${recipient}?`)) {
      return;
    }
    setSending(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/v1/admin/invoices/${invoice.id}/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resend })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        if (res.status === 409 || json.alreadySent) {
          setAlreadySent(true);
        }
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

  if (loading) {
    return <div className="p-8 text-sm text-gray-600">Loading Proforma Invoice...</div>;
  }

  if (!invoice) {
    return (
      <div className="p-8 space-y-4">
        <p className="text-red-600 text-sm">{feedback?.message || 'Proforma Invoice not found.'}</p>
        <Link href="/admin/orders" className="text-sm text-[#101F30] underline">Back to Orders</Link>
      </div>
    );
  }

  const recipientEmail = invoice.business?.user?.email || 'Not available';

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
          <Link href={`/admin/invoices/${invoice.id}/preview`} className="inline-flex items-center px-3 py-2 text-sm font-medium rounded-md border border-gray-300 bg-white text-[#101F30] hover:bg-gray-50">
            <Eye className="w-4 h-4 mr-2" />
            Preview Invoice
          </Link>
          <a href={`/api/v1/admin/invoices/${invoice.id}/pdf`} className="inline-flex items-center px-3 py-2 text-sm font-medium rounded-md border border-gray-300 bg-white text-[#101F30] hover:bg-gray-50">
            <Download className="w-4 h-4 mr-2" />
            Download PDF
          </a>
          {!alreadySent ? (
            <Button onClick={() => handleSend(false)} disabled={sending} className="bg-[#101F30] hover:bg-[#1a334e] text-white">
              <Mail className="w-4 h-4 mr-2" />
              {sending ? 'Sending...' : 'SEND INVOICE'}
            </Button>
          ) : (
            <Button onClick={() => handleSend(true)} disabled={sending} variant="outline" className="border-[#C9A04B] text-[#101F30]">
              <RefreshCw className="w-4 h-4 mr-2" />
              {sending ? 'Resending...' : 'Resend Invoice'}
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

      {/* Invoice Document Preview */}
      <div id="invoice-preview" className="bg-white border rounded-xl p-6 shadow-sm space-y-6">
        <div className="flex justify-between items-start border-b pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#101F30]">INFIKNIT APPARELS</h2>
            <p className="text-xs text-gray-500">B2B Knitted Apparel & Uniform Manufacturing</p>
          </div>
          <div className="text-right text-sm">
            <p className="font-semibold text-[#101F30]">{invoice.invoiceNumber}</p>
            <p className="text-gray-500">Date: {new Date(invoice.issuedAt).toLocaleDateString()}</p>
            {invoice.order?.orderNumber && <p className="text-gray-500">Order: {invoice.order.orderNumber}</p>}
          </div>
        </div>

        <div className="text-sm space-y-1">
          <p className="font-semibold text-[#101F30]">Bill To:</p>
          <p>{invoice.business?.companyName}</p>
          <p className="text-gray-600">{recipientEmail}</p>
          {invoice.business?.gstNumber && <p className="text-gray-600">GSTIN: {invoice.business.gstNumber}</p>}
        </div>

        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-[#101F30] text-white text-left">
              <th className="p-2">Description</th>
              <th className="p-2 text-right">Qty</th>
              <th className="p-2 text-right">Rate</th>
              <th className="p-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {(invoice.order?.items || []).map((item) => (
              <tr key={item.id} className="border-b">
                <td className="p-2">{item.productName}</td>
                <td className="p-2 text-right">{item.quantity}</td>
                <td className="p-2 text-right">INR {Number(item.unitPrice).toFixed(2)}</td>
                <td className="p-2 text-right">INR {Number(item.totalPrice).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end text-sm">
          <div className="w-64 space-y-1">
            <div className="flex justify-between font-bold text-[#101F30] text-base">
              <span>Grand Total:</span>
              <span>INR {Number(invoice.totalAmount).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
