'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  ExternalLink,
  FileText,
  AlertCircle,
  Eye,
  Check,
  X
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Modal } from '@/components/ui/Modal';
import { formatINR } from '@infiknit/shared';

interface AdminPaymentItem {
  id: string;
  invoiceId: string;
  orderId: string;
  businessId: string;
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
  invoice: {
    id: string;
    invoiceNumber: string;
    totalAmount: string;
    advanceAmount: string;
    balanceAmount: string;
    advancePaid: string;
    balancePaid: string;
  };
  order: {
    id: string;
    orderNumber: string;
    orderStatus: string;
    paymentStatus: string;
  };
  business: {
    id: string;
    companyName: string;
    city: string;
    state: string;
  };
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<AdminPaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState<'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED' | 'ALL'>('PENDING_VERIFICATION');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPayment, setSelectedPayment] = useState<AdminPaymentItem | null>(null);

  // Verification modal state
  const [decision, setDecision] = useState<'VERIFY' | 'REJECT'>('VERIFY');
  const [verifiedAmount, setVerifiedAmount] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  async function fetchPayments() {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusTab !== 'ALL') {
        params.set('status', statusTab);
      }
      if (searchTerm.trim()) {
        params.set('search', searchTerm.trim());
      }

      const res = await fetch(`/api/v1/admin/payments?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setPayments(data.data.payments || []);
      } else {
        setFeedback({ type: 'error', message: data.error || 'Failed to load payments.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Network error loading payments.' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchPayments();
  }, [statusTab]);

  function handleOpenModal(pmt: AdminPaymentItem) {
    setSelectedPayment(pmt);
    setDecision('VERIFY');
    setVerifiedAmount(pmt.enteredAmount);
    setRejectionReason('');
    setActionError(null);
  }

  async function handleVerificationSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPayment) return;

    if (decision === 'VERIFY') {
      if (!verifiedAmount || Number(verifiedAmount) <= 0) {
        setActionError('Please specify a valid verified amount matching your bank credit.');
        return;
      }
    } else {
      if (!rejectionReason.trim()) {
        setActionError('Please provide an explicit rejection reason for the client.');
        return;
      }
    }

    try {
      setSubmitting(true);
      setActionError(null);

      const res = await fetch(`/api/v1/admin/payments/${selectedPayment.id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: decision,
          verifiedAmount: decision === 'VERIFY' ? Number(verifiedAmount) : undefined,
          rejectionReason: decision === 'REJECT' ? rejectionReason.trim() : undefined
        })
      });

      const data = await res.json();
      if (data.success) {
        setFeedback({
          type: 'success',
          message:
            decision === 'VERIFY'
              ? `Payment ${selectedPayment.utrNumber} verified successfully (${formatINR(Number(verifiedAmount))}). Milestones and order status reconciled.`
              : `Payment ${selectedPayment.utrNumber} rejected.`
        });
        setSelectedPayment(null);
        await fetchPayments();
      } else {
        setActionError(data.error || 'Failed to record verification decision.');
      }
    } catch (err: any) {
      setActionError(err.message || 'Network error processing verification.');
    } finally {
      setSubmitting(false);
    }
  }

  const pendingCount = payments.filter((p) => p.status === 'PENDING_VERIFICATION').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-heading font-bold text-brand-navy">
            Offline Payment Verification (Addendum A)
          </h1>
          <p className="text-xs text-brand-slate mt-0.5">
            Manual bank reconciliation console: cross-reference customer UTR submissions against corporate bank credits.
          </p>
        </div>
      </div>

      {feedback && (
        <Alert variant={feedback.type === 'success' ? 'success' : 'error'} className="text-xs">
          {feedback.message}
        </Alert>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          <button
            onClick={() => setStatusTab('PENDING_VERIFICATION')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              statusTab === 'PENDING_VERIFICATION'
                ? 'bg-brand-navy text-white'
                : 'bg-brand-surface-alt text-brand-slate hover:bg-brand-surface'
            }`}
          >
            Pending Verification
            {statusTab === 'PENDING_VERIFICATION' && pendingCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-brand-gold text-brand-navy font-bold">
                {pendingCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setStatusTab('VERIFIED')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              statusTab === 'VERIFIED'
                ? 'bg-brand-navy text-white'
                : 'bg-brand-surface-alt text-brand-slate hover:bg-brand-surface'
            }`}
          >
            Verified Credits
          </button>
          <button
            onClick={() => setStatusTab('REJECTED')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              statusTab === 'REJECTED'
                ? 'bg-brand-navy text-white'
                : 'bg-brand-surface-alt text-brand-slate hover:bg-brand-surface'
            }`}
          >
            Rejected
          </button>
          <button
            onClick={() => setStatusTab('ALL')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              statusTab === 'ALL'
                ? 'bg-brand-navy text-white'
                : 'bg-brand-surface-alt text-brand-slate hover:bg-brand-surface'
            }`}
          >
            All Submissions
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-brand-slate absolute left-2.5 top-2.5" />
          <input
            type="text"
            placeholder="Search UTR, company, invoice #..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchPayments()}
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-brand-border rounded-md bg-white text-brand-navy focus:outline-none focus:ring-1 focus:ring-brand-navy"
          />
        </div>
      </div>

      {/* Payments Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-16 text-center text-xs text-brand-muted">
              <div className="w-6 h-6 border-2 border-brand-gold border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading offline payment records...
            </div>
          ) : payments.length === 0 ? (
            <div className="py-16 text-center text-xs text-brand-muted space-y-1">
              <CreditCard className="w-8 h-8 text-brand-slate/40 mx-auto" />
              <p>No payment submissions found matching current criteria.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-brand-surface-alt font-semibold text-brand-navy uppercase border-b border-brand-border">
                  <tr>
                    <th className="px-4 py-3">UTR Reference</th>
                    <th className="px-4 py-3">Client Entity</th>
                    <th className="px-4 py-3">Invoice &amp; Order</th>
                    <th className="px-4 py-3">Remitted Amount</th>
                    <th className="px-4 py-3">Payment Date</th>
                    <th className="px-4 py-3">Receipt Document</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Verification Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {payments.map((pmt) => (
                    <tr key={pmt.id} className="hover:bg-brand-surface-alt/30 transition-colors">
                      <td className="px-4 py-3.5 font-mono font-bold text-brand-navy">
                        {pmt.utrNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-semibold text-brand-navy block">
                          {pmt.business.companyName}
                        </span>
                        {[pmt.business.city, pmt.business.state].filter(Boolean).length > 0 && (
                          <span className="text-[11px] text-brand-muted">
                            {[pmt.business.city, pmt.business.state].filter(Boolean).join(', ')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-mono font-bold text-brand-navy block">
                          {pmt.invoice.invoiceNumber}
                        </span>
                        <span className="text-[10px] text-brand-slate font-mono">
                          Order: {pmt.order.orderNumber}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-mono font-bold text-brand-navy">
                          {formatINR(pmt.enteredAmount)}
                        </div>
                        {pmt.verifiedAmount && (
                          <span className="text-[10px] text-emerald-700 font-mono">
                            Verified: {formatINR(pmt.verifiedAmount)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-brand-slate text-[11px]">
                        {new Date(pmt.paymentDate).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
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
                      <td className="px-4 py-3.5 text-right">
                        {pmt.status === 'PENDING_VERIFICATION' ? (
                          <Button
                            variant="primary"
                            size="sm"
                            className="h-7 text-xs bg-brand-navy text-white hover:bg-brand-navy-light"
                            onClick={() => handleOpenModal(pmt)}
                          >
                            Verify / Reject
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={() => handleOpenModal(pmt)}
                          >
                            Inspect Audit
                          </Button>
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

      {/* Verification & Reconciliation Modal */}
      {selectedPayment && (
        <Modal
          isOpen={true}
          onClose={() => !submitting && setSelectedPayment(null)}
          title={`Reconcile Offline Payment: ${selectedPayment.utrNumber}`}
          maxWidth="lg"
        >
          <form onSubmit={handleVerificationSubmit} className="space-y-4">
            {/* Payment Summary */}
            <div className="p-3 bg-brand-surface-alt/70 border border-brand-border rounded-sm text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-brand-slate">Client Company:</span>
                <span className="font-semibold text-brand-navy">
                  {selectedPayment.business.companyName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-slate">Invoice / Order:</span>
                <span className="font-mono font-bold text-brand-navy">
                  {selectedPayment.invoice.invoiceNumber} / {selectedPayment.order.orderNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-slate">Customer Remitted Amount:</span>
                <span className="font-mono font-bold text-brand-navy">
                  {formatINR(selectedPayment.enteredAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-slate">Payment Date:</span>
                <span className="text-brand-navy">
                  {new Date(selectedPayment.paymentDate).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric'
                  })}
                </span>
              </div>
              {selectedPayment.notes && (
                <div className="pt-1 border-t border-brand-border text-[11px] text-brand-slate">
                  <span className="font-semibold text-brand-navy">Customer Notes:</span>{' '}
                  {selectedPayment.notes}
                </div>
              )}
            </div>

            {/* Receipt Preview Link */}
            <div className="p-2.5 bg-brand-surface-alt/40 border border-brand-border rounded-sm flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-brand-gold" />
                <span className="text-brand-navy font-semibold">Customer Uploaded Transfer Receipt</span>
              </div>
              <a
                href={`/api/v1/payments/${selectedPayment.id}/receipt`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-brand-navy hover:underline inline-flex items-center gap-1"
              >
                Inspect Binary Receipt <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {actionError && <Alert variant="error" className="text-xs">{actionError}</Alert>}

            {/* Decision selector */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-brand-navy">
                Verification Decision
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDecision('VERIFY')}
                  className={`p-3 rounded border text-left flex items-start gap-2.5 transition-all ${
                    decision === 'VERIFY'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-600'
                      : 'border-brand-border bg-white text-brand-slate hover:bg-brand-surface-alt'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-xs block">Verify &amp; Credit</span>
                    <span className="text-[10px] text-brand-slate">
                      Confirm funds received in bank. Advance milestones.
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDecision('REJECT')}
                  className={`p-3 rounded border text-left flex items-start gap-2.5 transition-all ${
                    decision === 'REJECT'
                      ? 'border-red-600 bg-red-50 text-red-900 ring-1 ring-red-600'
                      : 'border-brand-border bg-white text-brand-slate hover:bg-brand-surface-alt'
                  }`}
                >
                  <XCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-xs block">Reject Submission</span>
                    <span className="text-[10px] text-brand-slate">
                      Funds not found or invalid transfer details.
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {decision === 'VERIFY' ? (
              <div>
                <label className="block text-xs font-semibold text-brand-navy mb-1">
                  Bank-Credited Amount (₹) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={verifiedAmount}
                  onChange={(e) => setVerifiedAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-brand-border rounded-md font-mono focus:outline-none focus:ring-1 focus:ring-brand-navy"
                />
                <p className="text-[10px] text-brand-muted mt-1">
                  Exact amount credited in InfiKnit corporate bank account.
                </p>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-brand-navy mb-1">
                  Rejection Reason <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. UTR 421528192831 not found in bank statement as of 25 Nov 2026. Please check transfer status with remitting bank."
                  className="w-full px-3 py-2 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-navy"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-brand-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={submitting}
                onClick={() => setSelectedPayment(null)}
              >
                Close
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={submitting}
                className={
                  decision === 'VERIFY'
                    ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                    : 'bg-red-700 hover:bg-red-800 text-white'
                }
              >
                {submitting
                  ? 'Recording Decision...'
                  : decision === 'VERIFY'
                  ? 'Confirm Bank Verification'
                  : 'Confirm Rejection'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
