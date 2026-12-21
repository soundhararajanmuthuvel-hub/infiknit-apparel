'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Eye,
  RefreshCw,
  CreditCard,
  Building2,
  Calendar
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { Alert } from '@/components/ui/Alert';
import { formatINR } from '@infiknit/shared';

interface QuotationItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string | null;
}

interface Quotation {
  id: string;
  quotationNumber: string;
  subtotal: number;
  taxRatePercent: number;
  taxTotal: number;
  shippingFee: number;
  samplingFee: number;
  setupFee: number;
  grandTotal: number;
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
  rejectionReason?: string | null;
  validUntil: string;
  acceptedAt?: string | null;
  notes?: string | null;
  createdAt: string;
  items: QuotationItem[];
}

export default function CustomerQuotationsPage() {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [detailQuotation, setDetailQuotation] = useState<Quotation | null>(null);
  const [acceptingQuote, setAcceptingQuote] = useState<Quotation | null>(null);
  const [revisingQuote, setRevisingQuote] = useState<Quotation | null>(null);
  const [requestedQty, setRequestedQty] = useState<number>(500);
  const [revisionNote, setRevisionNote] = useState('');
  const [revisionError, setRevisionError] = useState('');
  const [rejectingQuote, setRejectingQuote] = useState<Quotation | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectionError, setRejectionError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadQuotations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/quotations');
      const data = await res.json();
      if (data.success) {
        setQuotations(data.data);
      }
    } catch (err) {
      console.error('Failed to load quotations:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuotations();
  }, [loadQuotations]);

  async function handleAccept() {
    if (!acceptingQuote) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/quotations/${acceptingQuote.id}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision: 'ACCEPT' })
      });
      const data = await res.json();
      if (data.success) {
        setAlert({
          type: 'success',
          message: `Quotation ${acceptingQuote.quotationNumber} accepted successfully! Our production team will contact you to initiate the advance milestone payment.`
        });
        setAcceptingQuote(null);
        setDetailQuotation(null);
        loadQuotations();
      } else {
        setAlert({ type: 'error', message: data.error || 'Failed to accept quotation.' });
      }
    } catch {
      setAlert({ type: 'error', message: 'Network error recording quotation decision.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReject() {
    if (!rejectingQuote) return;
    if (!rejectionReason.trim() || rejectionReason.trim().length < 5) {
      setRejectionError('Please provide a rejection explanation (minimum 5 characters).');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/quotations/${rejectingQuote.id}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision: 'REJECT',
          rejectionReason: rejectionReason.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        setAlert({
          type: 'success',
          message: `Quotation ${rejectingQuote.quotationNumber} has been rejected.`
        });
        setRejectingQuote(null);
        setDetailQuotation(null);
        setRejectionReason('');
        loadQuotations();
      } else {
        setRejectionError(data.error || 'Failed to reject quotation.');
      }
    } catch {
      setRejectionError('Network error recording decision.');
    } finally {
      setSubmitting(false);
    }
  }

  function getStatusBadge(status: string, validUntil: string) {
    const isPast = new Date(validUntil).getTime() < Date.now();
    if (status === 'SENT' && isPast) {
      return (
        <Badge variant="neutral" size="sm">
          <Clock className="w-3 h-3 mr-1" />
          Expired
        </Badge>
      );
    }

    switch (status) {
      case 'SENT':
        return (
          <Badge variant="warning" size="sm">
            <Clock className="w-3 h-3 mr-1" />
            Awaiting Your Decision
          </Badge>
        );
      case 'ACCEPTED':
        return (
          <Badge variant="success" size="sm">
            <CheckCircle className="w-3 h-3 mr-1" />
            Accepted
          </Badge>
        );
      case 'REJECTED':
        return (
          <Badge variant="danger" size="sm">
            <XCircle className="w-3 h-3 mr-1" />
            Declined
          </Badge>
        );
      case 'EXPIRED':
        return (
          <Badge variant="neutral" size="sm">
            <Clock className="w-3 h-3 mr-1" />
            Expired
          </Badge>
        );
      default:
        return <Badge variant="neutral" size="sm">{status}</Badge>;
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-brand-navy">
            Company Quotations &amp; Price Estimates
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted mt-1">
            Review formal manufacturing quotations, volume tiered pricing, and accept agreed terms
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => loadQuotations()}
          disabled={loading}
        >
          <RefreshCw className={`w-3.5 h-3.5 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Alert Notice */}
      {alert && (
        <Alert
          variant={alert.type}
          title={alert.type === 'success' ? 'Success' : 'Notice'}
        >
          {alert.message}
        </Alert>
      )}

      {/* Quotations Table */}
      <div className="bg-white rounded-lg border border-brand-border overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="bg-canvas border-b border-brand-border text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                <th className="py-3 px-4">Quotation #</th>
                <th className="py-3 px-4">Date Issued</th>
                <th className="py-3 px-4">Valid Until</th>
                <th className="py-3 px-4">Line Items</th>
                <th className="py-3 px-4">Grand Total</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right pr-6">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-brand-muted">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-brand-navy border-t-transparent rounded-full animate-spin" />
                      <span>Loading quotations...</span>
                    </div>
                  </td>
                </tr>
              ) : quotations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-brand-muted">
                    No quotations on record for your business account yet. When you submit a custom tech
                    pack inquiry, formal quotations will appear here.
                  </td>
                </tr>
              ) : (
                quotations.map((q) => (
                  <tr key={q.id} className="hover:bg-canvas/50 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-brand-navy">
                      {q.quotationNumber}
                    </td>
                    <td className="py-3.5 px-4 text-brand-muted">
                      {new Date(q.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-brand-muted">
                      {new Date(q.validUntil).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-brand-navy font-medium">
                      {q.items.length} item(s)
                    </td>
                    <td className="py-3.5 px-4 font-bold font-mono text-brand-navy">
                      {formatINR(q.grandTotal)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {getStatusBadge(q.status, q.validUntil)}
                    </td>
                    <td className="py-3.5 px-4 text-right pr-6 whitespace-nowrap">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDetailQuotation(q)}
                      >
                        <Eye className="w-3.5 h-3.5 mr-1.5" />
                        Review Terms
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: View Quotation Breakdown */}
      {detailQuotation && (
        <Modal
          isOpen={true}
          onClose={() => setDetailQuotation(null)}
          title={`Quotation Breakdown: ${detailQuotation.quotationNumber}`}
          maxWidth="lg"
        >
          <div className="space-y-6 text-xs">
            {/* Header Status */}
            <div className="p-4 bg-canvas rounded-lg border border-brand-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-brand-muted block text-[11px]">Quotation Reference</span>
                <span className="font-mono font-bold text-sm text-brand-navy">
                  {detailQuotation.quotationNumber}
                </span>
                <span className="text-brand-muted block text-[11px] mt-0.5">
                  Valid Until: {new Date(detailQuotation.validUntil).toLocaleDateString('en-IN')}
                </span>
              </div>
              <div>{getStatusBadge(detailQuotation.status, detailQuotation.validUntil)}</div>
            </div>

            {/* Rejection Notice if rejected */}
            {detailQuotation.status === 'REJECTED' && detailQuotation.rejectionReason && (
              <div className="p-3 bg-red-50 border border-red-200 rounded text-red-800">
                <span className="font-bold">Declined Reason:</span> {detailQuotation.rejectionReason}
              </div>
            )}

            {/* Line Items Table */}
            <div>
              <span className="font-semibold text-brand-navy block mb-2 uppercase tracking-wider text-[11px]">
                Itemized Production Line Items
              </span>
              <div className="border border-brand-border rounded overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-canvas border-b border-brand-border text-[11px] font-bold text-brand-muted uppercase">
                    <tr>
                      <th className="p-2.5">Description</th>
                      <th className="p-2.5 text-center">Quantity</th>
                      <th className="p-2.5 text-right">Unit Price</th>
                      <th className="p-2.5 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {detailQuotation.items.map((item) => (
                      <tr key={item.id}>
                        <td className="p-2.5">
                          <div className="font-semibold text-brand-navy">{item.description}</div>
                          {item.notes && (
                            <div className="text-[11px] text-brand-muted">{item.notes}</div>
                          )}
                        </td>
                        <td className="p-2.5 text-center font-mono">{item.quantity} pcs</td>
                        <td className="p-2.5 text-right font-mono">{formatINR(item.unitPrice)}</td>
                        <td className="p-2.5 text-right font-mono font-bold text-brand-navy">
                          {formatINR(item.totalPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial Summary */}
            <div className="p-4 bg-canvas rounded border border-brand-border space-y-2">
              <div className="flex justify-between text-brand-navy">
                <span>Subtotal</span>
                <span className="font-mono font-medium">{formatINR(detailQuotation.subtotal)}</span>
              </div>
              {detailQuotation.samplingFee > 0 && (
                <div className="flex justify-between text-brand-navy">
                  <span>Sampling &amp; Patternmaking Fee</span>
                  <span className="font-mono">{formatINR(detailQuotation.samplingFee)}</span>
                </div>
              )}
              {detailQuotation.setupFee > 0 && (
                <div className="flex justify-between text-brand-navy">
                  <span>Tooling &amp; Screen Setup Fee</span>
                  <span className="font-mono">{formatINR(detailQuotation.setupFee)}</span>
                </div>
              )}
              {detailQuotation.shippingFee > 0 && (
                <div className="flex justify-between text-brand-navy">
                  <span>Logistics &amp; Freight</span>
                  <span className="font-mono">{formatINR(detailQuotation.shippingFee)}</span>
                </div>
              )}
              <div className="flex justify-between text-brand-navy">
                <span>GST ({detailQuotation.taxRatePercent}%)</span>
                <span className="font-mono">{formatINR(detailQuotation.taxTotal)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-brand-navy pt-2 border-t border-brand-border">
                <span>Grand Total</span>
                <span className="font-mono">{formatINR(detailQuotation.grandTotal)}</span>
              </div>
            </div>

            {/* B2B Payment Milestone Terms */}
            <div className="p-3 bg-white border border-brand-border rounded space-y-2">
              <div className="font-bold text-brand-navy flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                <CreditCard className="w-3.5 h-3.5 text-brand-gold" />
                Agreed B2B Milestone Terms (Addendum A: UPI QR Only)
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 bg-canvas rounded">
                  <span className="text-brand-muted block text-[11px]">50% Advance Milestone</span>
                  <span className="font-mono font-bold text-brand-navy">
                    {formatINR((detailQuotation.grandTotal / 2).toFixed(2))}
                  </span>
                  <p className="text-[10px] text-brand-muted mt-0.5">Payable upon acceptance</p>
                </div>
                <div className="p-2.5 bg-canvas rounded">
                  <span className="text-brand-muted block text-[11px]">50% Balance Milestone</span>
                  <span className="font-mono font-bold text-brand-navy">
                    {formatINR((detailQuotation.grandTotal / 2).toFixed(2))}
                  </span>
                  <p className="text-[10px] text-brand-muted mt-0.5">Payable prior to dispatch</p>
                </div>
              </div>
            </div>

            {/* Decision Actions if awaiting customer review */}
            {detailQuotation.status === 'SENT' &&
              new Date(detailQuotation.validUntil).getTime() >= Date.now() && (
                <div className="flex justify-end gap-3 pt-3 border-t border-brand-border">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setRejectingQuote(detailQuotation);
                      setRejectionReason('');
                      setRejectionError('');
                    }}
                  >
                    Decline Quotation
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setRevisingQuote(detailQuotation);
                      setRequestedQty(Number((detailQuotation as any).quotedQuantity ?? (detailQuotation as any).designSubmission?.totalQuantity ?? 500));
                      setRevisionNote('');
                      setRevisionError('');
                    }}
                  >
                    Request Quantity Changes
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setAcceptingQuote(detailQuotation)}
                  >
                    Accept Quotation &amp; Proceed
                  </Button>
                </div>
              )}

            <div className="flex justify-end pt-2">
              <Button variant="outline" size="sm" onClick={() => setDetailQuotation(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Request Quantity Changes */}
      {revisingQuote && (
        <Modal
          isOpen={!!revisingQuote}
          onClose={() => setRevisingQuote(null)}
          title="Request Quantity Changes"
        >
          <div className="space-y-4">
            <div className="p-3 bg-brand-surface border border-brand-border rounded-sm text-xs space-y-1">
              <p><span className="text-brand-slate">Quotation:</span> <strong>{revisingQuote.quotationNumber}</strong></p>
              <p><span className="text-brand-slate">Current Quantity:</span> <strong>{Number((revisingQuote as any).quotedQuantity ?? (revisingQuote as any).designSubmission?.totalQuantity ?? 0)} pcs</strong></p>
              <p><span className="text-brand-slate">Existing Unit Price:</span> <strong>{formatINR(Number((revisingQuote as any).quotedUnitPrice ?? 0))}</strong> (locked)</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-navy mb-1">
                Requested New Quantity *
              </label>
              <input
                type="number"
                min={50}
                value={requestedQty}
                onChange={(e) => setRequestedQty(parseInt(e.target.value, 10) || 0)}
                className="w-full px-3 py-2 text-xs border border-brand-border rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
              />
              <p className="text-[11px] text-brand-slate mt-1">
                Provisional Estimate: <strong>{formatINR(requestedQty * Number((revisingQuote as any).quotedUnitPrice ?? 0))}</strong> (subject to admin approval &amp; applicable taxes)
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-navy mb-1">
                Size Breakdown / Notes
              </label>
              <textarea
                rows={2}
                value={revisionNote}
                onChange={(e) => setRevisionNote(e.target.value)}
                placeholder="Specify size-wise breakdown or notes..."
                className="w-full px-3 py-2 text-xs border border-brand-border rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
              />
            </div>
            {revisionError && (
              <p className="text-xs text-red-600">{revisionError}</p>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" size="sm" onClick={() => setRevisingQuote(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={submitting}
                onClick={async () => {
                  const currentQty = Number((revisingQuote as any).quotedQuantity ?? (revisingQuote as any).designSubmission?.totalQuantity ?? 0);
                  const isSample = currentQty === 50 && requestedQty === 50;
                  if (requestedQty !== 50 && requestedQty < 500) {
                    setRevisionError('Quantity must be exactly 50 (Sample) or at least 500 (Bulk MOQ).');
                    return;
                  }
                  if (isSample && !revisionNote.trim()) {
                    setRevisionError('Please provide size breakdown notes for your revision request.');
                    return;
                  }
                  setSubmitting(true);
                  setRevisionError('');
                  try {
                    const res = await fetch(`/api/v1/quotations/${revisingQuote.id}/decision`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        decision: 'REVISION_REQUESTED',
                        rejectionReason: `Quantity Revision Request: Requested ${requestedQty} pcs. ${revisionNote}`.trim()
                      })
                    });
                    const data = await res.json();
                    if (res.ok && data.success) {
                      setAlert({
                        type: 'success',
                        message: `Quantity revision request for ${revisingQuote.quotationNumber} (${requestedQty} pcs) submitted to admin.`
                      });
                      setRevisingQuote(null);
                      setDetailQuotation(null);
                    } else {
                      setRevisionError(data.error || 'Failed to submit quantity revision.');
                    }
                  } catch {
                    setRevisionError('Network error submitting quantity revision.');
                  } finally {
                    setSubmitting(false);
                  }
                }}
              >
                {submitting ? 'Submitting...' : 'Submit Quantity Request'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Confirm Accept */}
      {acceptingQuote && (
        <Modal
          isOpen={true}
          onClose={() => setAcceptingQuote(null)}
          title="Accept Manufacturing Quotation"
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <p className="text-brand-navy">
              You are accepting quotation{' '}
              <strong>{acceptingQuote.quotationNumber}</strong> for a total of{' '}
              <strong>{formatINR(acceptingQuote.grandTotal)}</strong>.
            </p>
            <p className="text-brand-muted">
              By confirming, this quotation price snapshot will be permanently frozen. You will
              be prompted to submit your 50% advance milestone payment ({formatINR((acceptingQuote.grandTotal / 2).toFixed(2))})
              via verified UPI QR code.
            </p>

            <div className="flex justify-end gap-3 pt-3 border-t border-brand-border">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAcceptingQuote(null)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleAccept}
                disabled={submitting}
              >
                {submitting ? 'Confirming...' : 'Confirm Acceptance'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Confirm Reject */}
      {rejectingQuote && (
        <Modal
          isOpen={true}
          onClose={() => setRejectingQuote(null)}
          title="Decline Quotation"
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <p className="text-brand-navy">
              Please let our sales department know why this quotation was declined:
            </p>
            <div>
              <Textarea
                rows={3}
                placeholder="e.g. Unit price exceeds budget targets; request revised quote with alternate fabric blend."
                value={rejectionReason}
                onChange={(e) => {
                  setRejectionReason(e.target.value);
                  if (rejectionError) setRejectionError('');
                }}
                error={rejectionError}
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-brand-border">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRejectingQuote(null)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleReject}
                disabled={submitting}
              >
                {submitting ? 'Declining...' : 'Decline Quotation'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
