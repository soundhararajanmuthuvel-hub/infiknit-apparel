'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  QrCode,
  ShieldCheck,
  CreditCard,
  Upload,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  Calendar,
  Building2,
  ExternalLink,
  Info
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Modal } from '@/components/ui/Modal';
import { formatINR } from '@infiknit/shared';

interface InvoicePayment {
  id: string;
  enteredAmount: string;
  verifiedAmount?: string;
  utrNumber: string;
  paymentDate: string;
  screenshotPath: string;
  status: 'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED';
  rejectionReason?: string;
  notes?: string;
  verifiedAt?: string;
  createdAt: string;
}

interface InvoiceDetail {
  id: string;
  invoiceNumber: string;
  orderId: string;
  order: {
    id: string;
    orderNumber: string;
    catalogueType: string;
    orderStatus: string;
    paymentStatus: string;
    totalQuantity: number;
    subtotal: string;
    taxTotal: string;
    grandTotal: string;
    shippingAddressLine1: string;
    shippingAddressLine2?: string;
    shippingCity: string;
    shippingState: string;
    shippingPostalCode: string;
    items: Array<{
      id: string;
      productTitleSnapshot: string;
      skuSnapshot?: string;
      size: string;
      color: string;
      quantity: number;
      unitPriceSnapshot: string;
      totalPriceSnapshot: string;
    }>;
  };
  business: {
    id: string;
    companyName: string;
    gstin?: string;
    pan?: string;
    addressLine1: string;
    city: string;
    state: string;
    postalCode: string;
  };
  totalAmount: string;
  advanceAmount: string;
  balanceAmount: string;
  advancePaid: string;
  balancePaid: string;
  status: string;
  snapshotPayeeName: string;
  snapshotUpiId: string;
  snapshotInstructions: string;
  snapshotAdvancePercentage: number;
  snapshotBalancePercentage: number;
  issuedAt: string;
  payments: InvoicePayment[];
}

export default function CustomerInvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // UTR Submission Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [utrNumber, setUtrNumber] = useState('');
  const [enteredAmount, setEnteredAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  async function loadInvoice() {
    try {
      setLoading(true);
      const res = await fetch(`/api/v1/invoices/${id}`);
      if (!res.ok) {
        if (res.status === 404) {
          setError('Tax invoice not found.');
          return;
        }
        setError('Failed to fetch invoice details.');
        return;
      }
      const data = await res.json();
      if (data.success) {
        setInvoice(data.data);
        // Pre-fill amount based on unpaid milestone
        const remainingAdvance = Number(data.data.advanceAmount) - Number(data.data.advancePaid);
        if (remainingAdvance > 0) {
          setEnteredAmount(remainingAdvance.toString());
        } else {
          const remainingBalance = Number(data.data.balanceAmount) - Number(data.data.balancePaid);
          if (remainingBalance > 0) {
            setEnteredAmount(remainingBalance.toString());
          }
        }
      } else {
        setError(data.error || 'Failed to load invoice.');
      }
    } catch (err: any) {
      setError(err.message || 'Error loading invoice.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (id) {
      loadInvoice();
    }
  }, [id]);

  async function handleUtrSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!invoice) return;

    if (!utrNumber.trim()) {
      setSubmitError('UTR reference number is required.');
      return;
    }
    if (!enteredAmount || Number(enteredAmount) <= 0) {
      setSubmitError('Please enter a valid positive payment amount.');
      return;
    }
    if (!receiptFile) {
      setSubmitError('Please upload the transfer screenshot or bank receipt.');
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError(null);

      const formData = new FormData();
      formData.append('invoiceId', invoice.id);
      formData.append('orderId', invoice.orderId);
      formData.append('enteredAmount', enteredAmount);
      formData.append('utrNumber', utrNumber.trim());
      formData.append('paymentDate', paymentDate);
      if (notes.trim()) {
        formData.append('notes', notes.trim());
      }
      formData.append('receipt', receiptFile);

      const res = await fetch('/api/v1/payments/utr', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (data.success) {
        setSubmitSuccess('Payment reference submitted successfully. Status is PENDING_VERIFICATION.');
        setIsModalOpen(false);
        setUtrNumber('');
        setNotes('');
        setReceiptFile(null);
        await loadInvoice();
      } else {
        setSubmitError(data.error || 'Failed to submit payment reference.');
      }
    } catch (err: any) {
      setSubmitError(err.message || 'Network error submitting payment.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="py-24 text-center text-xs text-brand-muted">
        <div className="w-6 h-6 border-2 border-brand-gold border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        Loading tax invoice &amp; UPI credentials...
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-brand-navy">Invoice Not Available</h2>
        <p className="text-xs text-brand-slate">{error || 'Unable to locate invoice record.'}</p>
        <Link href="/invoices">
          <Button variant="outline" size="sm">
            &larr; Back to Invoices
          </Button>
        </Link>
      </div>
    );
  }

  const isFullyPaid = invoice.status === 'PAID';
  const remainingTotal = Number(invoice.totalAmount) - (Number(invoice.advancePaid) + Number(invoice.balancePaid));

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/invoices"
          className="inline-flex items-center text-xs font-semibold text-brand-slate hover:text-brand-navy"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Back to Tax Invoices
        </Link>
        <div className="flex items-center gap-2">
          <Link href={`/orders/${invoice.orderId}`}>
            <Button variant="outline" size="sm" className="h-8 text-xs">
              View Order {invoice.order.orderNumber}
            </Button>
          </Link>
          {!isFullyPaid && (
            <Button
              variant="primary"
              size="sm"
              className="h-8 text-xs bg-brand-gold hover:bg-brand-gold-dark text-brand-navy font-bold shadow-xs"
              onClick={() => {
                setSubmitError(null);
                setIsModalOpen(true);
              }}
            >
              <CreditCard className="w-3.5 h-3.5 mr-1.5" />
              Submit Payment (UTR)
            </Button>
          )}
        </div>
      </div>

      {submitSuccess && (
        <Alert variant="success" className="text-xs">
          {submitSuccess}
        </Alert>
      )}

      {/* Main Invoice Document Canvas */}
      <div className="bg-white border border-brand-border rounded-lg shadow-sm overflow-hidden">
        {/* Invoice Header */}
        <div className="p-8 border-b border-brand-border bg-gradient-to-b from-brand-surface-alt/40 to-white">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="relative w-10 h-10 rounded bg-brand-navy p-1 flex items-center justify-center overflow-hidden">
                  <Image
                    src="/brand/extracted_logo.jpg"
                    alt="InfiKnit Apparel"
                    width={40}
                    height={40}
                    className="object-contain"
                  />
                </div>
                <div>
                  <h2 className="text-lg font-heading font-bold text-brand-navy leading-none">
                    INFIKNIT APPAREL
                  </h2>
                  <span className="text-[10px] text-brand-gold font-bold uppercase tracking-wider">
                    MSR Solutions Private Limited
                  </span>
                </div>
              </div>
              <div className="text-xs text-brand-slate space-y-0.5 leading-relaxed">
                <p>Tirupur Textile Hub, Tamil Nadu 641601</p>
                <p>GSTIN: 33AAAAA0000A1Z5 &bull; PAN: AAAAA0000A</p>
                <p>Email: accounts@infiknitapparel.in &bull; Support: +91 98765 43210</p>
              </div>
            </div>

            <div className="text-left md:text-right space-y-1">
              <span className="text-[10px] uppercase font-bold tracking-wider text-brand-slate">
                Statutory B2B Tax Invoice
              </span>
              <h1 className="text-2xl font-mono font-bold text-brand-navy">
                {invoice.invoiceNumber}
              </h1>
              <div className="pt-2 text-xs space-y-1">
                <div className="flex md:justify-end gap-2 text-brand-slate">
                  <span>Issued Date:</span>
                  <span className="font-semibold text-brand-navy">
                    {new Date(invoice.issuedAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </span>
                </div>
                <div className="flex md:justify-end gap-2 text-brand-slate">
                  <span>Order Reference:</span>
                  <span className="font-mono font-bold text-brand-navy">
                    {invoice.order.orderNumber}
                  </span>
                </div>
                <div className="flex md:justify-end gap-2 items-center">
                  <span>Invoice Status:</span>
                  <Badge
                    variant={
                      invoice.status === 'PAID'
                        ? 'success'
                        : invoice.status === 'PARTIALLY_PAID'
                        ? 'gold'
                        : 'warning'
                    }
                  >
                    {invoice.status.replace(/_/g, ' ')}
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bill To & Ship To Grid */}
        <div className="p-8 border-b border-brand-border grid grid-cols-1 md:grid-cols-2 gap-8 text-xs bg-brand-surface-alt/10">
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase font-bold tracking-wider text-brand-slate">
              Billed To (Client Entity)
            </span>
            <p className="font-bold text-brand-navy text-sm">{invoice.business.companyName}</p>
            {invoice.business.gstin && (
              <p className="text-brand-slate">
                <span className="font-semibold">GSTIN:</span> {invoice.business.gstin}
              </p>
            )}
            {invoice.business.pan && (
              <p className="text-brand-slate">
                <span className="font-semibold">PAN:</span> {invoice.business.pan}
              </p>
            )}
            <p className="text-brand-slate">
              {invoice.business.addressLine1}, {invoice.business.city}, {invoice.business.state} -{' '}
              {invoice.business.postalCode}
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] uppercase font-bold tracking-wider text-brand-slate">
              Delivery / Consignee Destination
            </span>
            <p className="font-bold text-brand-navy text-sm">{invoice.business.companyName}</p>
            <p className="text-brand-slate">{invoice.order.shippingAddressLine1}</p>
            {invoice.order.shippingAddressLine2 && (
              <p className="text-brand-slate">{invoice.order.shippingAddressLine2}</p>
            )}
            <p className="text-brand-slate">
              {invoice.order.shippingCity}, {invoice.order.shippingState} -{' '}
              {invoice.order.shippingPostalCode}
            </p>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="p-8 border-b border-brand-border">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-brand-surface-alt font-semibold text-brand-navy uppercase border-b border-brand-border">
                <tr>
                  <th className="px-4 py-3">Item Description</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Color</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Frozen Unit Price</th>
                  <th className="px-4 py-3 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {invoice.order.items.map((item) => (
                  <tr key={item.id} className="hover:bg-brand-surface-alt/30">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-brand-navy">{item.productTitleSnapshot}</p>
                      {item.skuSnapshot && (
                        <span className="font-mono text-[10px] text-brand-slate">
                          SKU: {item.skuSnapshot}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-brand-navy">{item.size}</td>
                    <td className="px-4 py-3.5 text-brand-navy">{item.color}</td>
                    <td className="px-4 py-3.5 text-right font-mono font-bold text-brand-navy">
                      {item.quantity}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-brand-slate">
                      {formatINR(item.unitPriceSnapshot)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-bold text-brand-navy">
                      {formatINR(item.totalPriceSnapshot)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Subtotal & Taxes */}
          <div className="mt-6 flex flex-col md:flex-row justify-between items-start gap-6 pt-4 border-t border-brand-border">
            <div className="text-xs text-brand-slate max-w-sm space-y-1">
              <p className="font-semibold text-brand-navy">Statutory Tax Note:</p>
              <p>
                In accordance with GST Council regulations on textiles, 5% GST is applied to readymade apparel up to ₹1,000 unit taxable value, and 12% GST for higher value garments.
              </p>
            </div>
            <div className="w-full md:w-72 space-y-2 text-xs">
              <div className="flex justify-between text-brand-slate">
                <span>Subtotal:</span>
                <span className="font-mono font-semibold">{formatINR(invoice.order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-brand-slate">
                <span>Statutory GST Total:</span>
                <span className="font-mono font-semibold">{formatINR(invoice.order.taxTotal)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-brand-navy pt-2 border-t border-brand-border">
                <span>Invoice Total:</span>
                <span className="font-mono">{formatINR(invoice.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 50/50 Milestones & Immutable UPI Snapshot Box */}
        <div className="p-8 grid grid-cols-1 lg:grid-cols-2 gap-8 bg-brand-surface-alt/20">
          {/* Milestone Status */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-brand-navy uppercase tracking-wider flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-brand-gold" />
              Settlement Milestones ({invoice.snapshotAdvancePercentage}% /{' '}
              {invoice.snapshotBalancePercentage}%)
            </h3>

            {/* Advance Milestone Card */}
            <div className="p-4 bg-white border border-brand-border rounded-md shadow-xs space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold text-brand-navy">
                  1. Advance Milestone ({invoice.snapshotAdvancePercentage}%)
                </span>
                <Badge variant={Number(invoice.advancePaid) >= Number(invoice.advanceAmount) ? 'success' : 'warning'}>
                  {Number(invoice.advancePaid) >= Number(invoice.advanceAmount) ? 'Verified Paid' : 'Pending Verification'}
                </Badge>
              </div>
              <div className="flex justify-between items-baseline">
                <span className="text-brand-slate">Due Amount:</span>
                <span className="font-mono font-bold text-sm text-brand-navy">
                  {formatINR(invoice.advanceAmount)}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-1 border-t border-brand-border text-[11px]">
                <span className="text-brand-slate">Verified Paid:</span>
                <span className="font-mono font-semibold text-emerald-700">
                  {formatINR(invoice.advancePaid)}
                </span>
              </div>
              <p className="text-[10px] text-brand-muted">
                Required to trigger knitting and production initiation.
              </p>
            </div>

            {/* Balance Milestone Card */}
            <div className="p-4 bg-white border border-brand-border rounded-md shadow-xs space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold text-brand-navy">
                  2. Balance Milestone ({invoice.snapshotBalancePercentage}%)
                </span>
                <Badge variant={Number(invoice.balancePaid) >= Number(invoice.balanceAmount) ? 'success' : 'neutral'}>
                  {Number(invoice.balancePaid) >= Number(invoice.balanceAmount) ? 'Verified Paid' : 'Due Before Dispatch'}
                </Badge>
              </div>
              <div className="flex justify-between items-baseline">
                <span className="text-brand-slate">Due Amount:</span>
                <span className="font-mono font-bold text-sm text-brand-navy">
                  {formatINR(invoice.balanceAmount)}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-1 border-t border-brand-border text-[11px]">
                <span className="text-brand-slate">Verified Paid:</span>
                <span className="font-mono font-semibold text-emerald-700">
                  {formatINR(invoice.balancePaid)}
                </span>
              </div>
              <p className="text-[10px] text-brand-muted">
                Required prior to factory packaging dispatch release.
              </p>
            </div>
          </div>

          {/* Immutable Frozen UPI Credentials Snapshot */}
          <div className="p-6 bg-white border border-brand-navy/15 rounded-md shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-brand-border pb-3">
              <QrCode className="w-5 h-5 text-brand-navy" />
              <div>
                <h3 className="text-sm font-bold text-brand-navy">Verified UPI Payment Gateway</h3>
                <span className="text-[10px] text-brand-gold font-semibold uppercase tracking-wider">
                  Frozen Snapshot (Addendum A Compliance)
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Dynamic QR image served via private streaming */}
              <div className="w-36 h-36 border-2 border-brand-navy/20 rounded-md p-1 bg-white shadow-xs flex-shrink-0 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/v1/invoices/${invoice.id}/qr`}
                  alt="Invoice UPI QR Code"
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="space-y-2 text-xs flex-1">
                <div>
                  <span className="text-[10px] uppercase font-bold text-brand-slate">Payee Name</span>
                  <p className="font-bold text-brand-navy">{invoice.snapshotPayeeName}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-brand-slate">UPI ID / VPA</span>
                  <p className="font-mono font-bold text-brand-navy bg-brand-surface-alt px-2 py-1 rounded border border-brand-border select-all inline-block">
                    {invoice.snapshotUpiId}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-brand-slate">Payment Instructions</span>
                  <p className="text-brand-slate text-[11px] leading-relaxed">
                    {invoice.snapshotInstructions}
                  </p>
                </div>
              </div>
            </div>

            {!isFullyPaid && (
              <Button
                variant="primary"
                size="sm"
                className="w-full bg-brand-navy hover:bg-brand-navy-light text-white font-semibold text-xs py-2"
                onClick={() => {
                  setSubmitError(null);
                  setIsModalOpen(true);
                }}
              >
                Submit Payment UTR &amp; Receipt &rarr;
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Submitted Payment Audit Records */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Payment Submissions &amp; Verification History</CardTitle>
            <Badge variant="neutral">{invoice.payments.length} Submitted</Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {invoice.payments.length === 0 ? (
            <div className="py-12 text-center text-xs text-brand-muted space-y-1">
              <Clock className="w-6 h-6 text-brand-slate/40 mx-auto" />
              <p>No payment references submitted for this invoice yet.</p>
              <p className="text-[11px]">
                Scan the UPI QR code above, transfer from your bank/UPI app, and submit your UTR reference.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-brand-surface-alt font-semibold text-brand-navy uppercase border-b border-brand-border">
                  <tr>
                    <th className="px-4 py-3">UTR Reference #</th>
                    <th className="px-4 py-3">Entered Amount</th>
                    <th className="px-4 py-3">Verified Amount</th>
                    <th className="px-4 py-3">Payment Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Receipt Document</th>
                    <th className="px-4 py-3">Audit Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {invoice.payments.map((pmt) => (
                    <tr key={pmt.id} className="hover:bg-brand-surface-alt/30">
                      <td className="px-4 py-3.5 font-mono font-bold text-brand-navy">
                        {pmt.utrNumber}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold">
                        {formatINR(pmt.enteredAmount)}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-emerald-700">
                        {pmt.verifiedAmount ? formatINR(pmt.verifiedAmount) : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-brand-slate">
                        {new Date(pmt.paymentDate).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            pmt.status === 'VERIFIED'
                              ? 'success'
                              : pmt.status === 'REJECTED'
                              ? 'danger'
                              : 'warning'
                          }
                        >
                          {pmt.status.replace(/_/g, ' ')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <a
                          href={`/api/v1/payments/${pmt.id}/receipt`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-brand-navy hover:underline font-semibold"
                        >
                          <FileText className="w-3.5 h-3.5 text-brand-gold" />
                          View Receipt <ExternalLink className="w-3 h-3" />
                        </a>
                      </td>
                      <td className="px-4 py-3.5 text-[11px] text-brand-slate">
                        {pmt.status === 'REJECTED' && pmt.rejectionReason ? (
                          <span className="text-red-600 font-semibold">
                            Reason: {pmt.rejectionReason}
                          </span>
                        ) : pmt.status === 'VERIFIED' && pmt.verifiedAt ? (
                          <span className="text-emerald-700 font-medium">
                            Verified on{' '}
                            {new Date(pmt.verifiedAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short'
                            })}
                          </span>
                        ) : (
                          <span className="text-brand-muted">Awaiting admin verification</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* UTR Submission Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => !submitting && setIsModalOpen(false)}
        title="Submit UPI Payment Reference (UTR)"
        maxWidth="lg"
      >
        <form onSubmit={handleUtrSubmit} className="space-y-4">
          <div className="p-3 bg-brand-surface-alt/70 border border-brand-border rounded-sm text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-brand-slate">Invoice Number:</span>
              <span className="font-mono font-bold text-brand-navy">{invoice.invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-brand-slate">Payee UPI ID:</span>
              <span className="font-mono text-brand-navy font-semibold">{invoice.snapshotUpiId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-brand-slate">Unpaid Balance:</span>
              <span className="font-mono font-bold text-brand-navy">{formatINR(remainingTotal)}</span>
            </div>
          </div>

          {submitError && <Alert variant="error" className="text-xs">{submitError}</Alert>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-brand-navy mb-1">
                Amount Paid (₹) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={enteredAmount}
                onChange={(e) => setEnteredAmount(e.target.value)}
                placeholder="e.g. 50000"
                className="w-full px-3 py-2 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-navy"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-navy mb-1">
                12-digit UTR / Reference # <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value.toUpperCase())}
                placeholder="e.g. 421528192831"
                className="w-full px-3 py-2 text-xs font-mono border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-navy"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-navy mb-1">
              Payment Transfer Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              required
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-navy"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-navy mb-1">
              Payment Screenshot / Bank Receipt <span className="text-red-500">*</span>
            </label>
            <input
              type="file"
              required
              accept="image/png,image/jpeg,image/jpg"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setReceiptFile(f);
              }}
              className="w-full text-xs text-brand-slate file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-brand-navy file:text-white hover:file:bg-brand-navy-light"
            />
            <p className="text-[10px] text-brand-muted mt-1">
              Supported formats: PNG, JPG, JPEG (Max 10 MB). Retained securely for audit purposes.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-navy mb-1">
              Notes / Remitter Bank Details (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Paid via HDFC Bank corporate netbanking / GPay"
              className="w-full px-3 py-2 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-navy"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-brand-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={submitting}
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={submitting}
              className="bg-brand-navy text-white"
            >
              {submitting ? 'Submitting Receipt...' : 'Submit Payment Reference'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
