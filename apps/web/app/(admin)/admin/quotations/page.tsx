'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  FileText,
  Plus,
  Search,
  Eye,
  Send,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  Building2,
  Trash2,
  Layers,
  CreditCard
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Alert } from '@/components/ui/Alert';
import { formatINR } from '@infiknit/shared';

interface LineItemInput {
  description: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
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
  business: {
    id: string;
    companyName: string;
    city: string;
    state: string;
    gstin?: string | null;
  };
  designSubmission?: {
    id: string;
    garmentType: string;
    orderType: string;
    totalQuantity: number;
  } | null;
  items: Array<{
    id: string;
    description: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;
}

export default function AdminQuotationsPage() {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [detailQuotation, setDetailQuotation] = useState<Quotation | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Create form state
  const [businesses, setBusinesses] = useState<Array<{ id: string; companyName: string }>>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState('');
  const [lineItems, setLineItems] = useState<LineItemInput[]>([
    {
      description: 'Custom 100% Cotton Heavyweight Hoodies (380 GSM)',
      quantity: 500,
      unitPrice: 420
    }
  ]);
  const [shippingFee, setShippingFee] = useState('0');
  const [samplingFee, setSamplingFee] = useState('0');
  const [setupFee, setSetupFee] = useState('0');
  const [taxRatePercent, setTaxRatePercent] = useState('5');
  const [validUntilDays, setValidUntilDays] = useState('14');
  const [notes, setNotes] = useState('Factory lead time: 18-21 business days upon advance payment verification.');
  const [formError, setFormError] = useState('');

  const loadQuotations = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedStatus !== 'ALL') params.set('status', selectedStatus);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await fetch(`/api/v1/admin/quotations?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setQuotations(data.data.quotations);
      }
    } catch (err) {
      console.error('Failed to load quotations:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedStatus, searchQuery]);

  useEffect(() => {
    loadQuotations();
  }, [loadQuotations]);

  // Load approved businesses for creation dropdown
  useEffect(() => {
    async function loadBusinesses() {
      try {
        const res = await fetch('/api/v1/admin/businesses?status=APPROVED&limit=100');
        const data = await res.json();
        if (data.success) {
          setBusinesses(data.data.businesses);
          if (data.data.businesses.length > 0) {
            setSelectedBusinessId(data.data.businesses[0].id);
          }
        }
      } catch {
        // Handle error silently
      }
    }
    loadBusinesses();
  }, []);

  function addLineItem() {
    setLineItems((prev) => [
      ...prev,
      { description: 'Screen Printing & Embellishment Fee', quantity: 500, unitPrice: 35 }
    ]);
  }

  function removeLineItem(index: number) {
    if (lineItems.length === 1) return;
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  }

  function updateLineItem(index: number, field: keyof LineItemInput, value: any) {
    setLineItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  }

  // Calculations for Create Modal
  const calculatedSubtotal = lineItems.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
    0
  );
  const calculatedFees =
    (parseFloat(shippingFee) || 0) +
    (parseFloat(samplingFee) || 0) +
    (parseFloat(setupFee) || 0);
  const calculatedTax = (calculatedSubtotal + calculatedFees) * ((parseFloat(taxRatePercent) || 0) / 100);
  const calculatedGrandTotal = calculatedSubtotal + calculatedFees + calculatedTax;

  async function handleCreateQuotation(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');

    if (!selectedBusinessId) {
      setFormError('Please select a client business.');
      return;
    }

    if (lineItems.some((i) => !i.description.trim() || i.quantity <= 0 || i.unitPrice <= 0)) {
      setFormError('All line items must have a description, valid quantity, and unit price.');
      return;
    }

    setSubmitting(true);

    try {
      const expiryDate = new Date(Date.now() + (parseInt(validUntilDays, 10) || 14) * 24 * 60 * 60 * 1000);

      const payload = {
        businessId: selectedBusinessId,
        items: lineItems,
        taxRatePercent: parseFloat(taxRatePercent) || 5,
        shippingFee: parseFloat(shippingFee) || 0,
        samplingFee: parseFloat(samplingFee) || 0,
        setupFee: parseFloat(setupFee) || 0,
        validUntil: expiryDate.toISOString(),
        notes: notes.trim() || undefined
      };

      const res = await fetch('/api/v1/admin/quotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data.success) {
        setAlert({
          type: 'success',
          message: `Quotation ${data.data.quotationNumber} successfully created in DRAFT state.`
        });
        setIsCreateOpen(false);
        loadQuotations();
      } else {
        setFormError(data.error || 'Failed to create quotation.');
      }
    } catch {
      setFormError('Network error creating quotation.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSendQuotation(quote: Quotation) {
    try {
      const res = await fetch(`/api/v1/admin/quotations/${quote.id}/send`, {
        method: 'PATCH'
      });
      const data = await res.json();
      if (data.success) {
        setAlert({
          type: 'success',
          message: `Quotation ${quote.quotationNumber} successfully dispatched to client portal.`
        });
        loadQuotations();
      } else {
        setAlert({ type: 'error', message: data.error || 'Failed to send quotation.' });
      }
    } catch {
      setAlert({ type: 'error', message: 'Network error sending quotation.' });
    }
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case 'DRAFT':
        return <Badge variant="neutral" size="sm">Draft</Badge>;
      case 'SENT':
        return (
          <Badge variant="warning" size="sm">
            <Clock className="w-3 h-3 mr-1" />
            Sent to Client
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
        return <Badge variant="neutral" size="sm">Expired</Badge>;
      default:
        return <Badge variant="neutral" size="sm">{status}</Badge>;
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-brand-navy">
            Quotations &amp; Price Estimates
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted mt-1">
            Generate formal B2B production quotes, configure line items &amp; manage client acceptance
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadQuotations()}
            disabled={loading}
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsCreateOpen(true)}
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Create Quotation
          </Button>
        </div>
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

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-lg border border-brand-border flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {[
            { id: 'ALL', label: 'All Quotations' },
            { id: 'DRAFT', label: 'Draft' },
            { id: 'SENT', label: 'Sent to Client' },
            { id: 'ACCEPTED', label: 'Accepted' },
            { id: 'REJECTED', label: 'Declined' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedStatus(tab.id)}
              className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedStatus === tab.id
                  ? 'bg-brand-navy text-white'
                  : 'bg-gray-100 text-brand-muted hover:bg-gray-200 hover:text-brand-navy'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search quotation # or company..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded border border-brand-border focus:outline-none focus:border-brand-navy"
          />
        </div>
      </div>

      {/* Quotations Table */}
      <div className="bg-white rounded-lg border border-brand-border overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="bg-canvas border-b border-brand-border text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                <th className="py-3 px-4">Quotation #</th>
                <th className="py-3 px-4">Client Business</th>
                <th className="py-3 px-4">Line Items</th>
                <th className="py-3 px-4">Grand Total</th>
                <th className="py-3 px-4">Valid Until</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right pr-6">Actions</th>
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
                    No quotations found matching filter.
                  </td>
                </tr>
              ) : (
                quotations.map((q) => (
                  <tr key={q.id} className="hover:bg-canvas/50 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-brand-navy">
                      {q.quotationNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-brand-navy">{q.business.companyName}</div>
                      <div className="text-[11px] text-brand-muted">
                        {q.business.city}, {q.business.state}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-brand-navy font-medium">
                      {q.items.length} item(s)
                    </td>
                    <td className="py-3.5 px-4 font-bold font-mono text-brand-navy">
                      {formatINR(q.grandTotal)}
                    </td>
                    <td className="py-3.5 px-4 text-brand-muted">
                      {new Date(q.validUntil).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">{getStatusBadge(q.status)}</td>
                    <td className="py-3.5 px-4 text-right pr-6 whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => setDetailQuotation(q)}
                          className="p-1.5 text-gray-500 hover:text-brand-navy rounded hover:bg-gray-100 transition-colors"
                          title="View Quotation"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {q.status === 'DRAFT' && (
                          <button
                            onClick={() => handleSendQuotation(q)}
                            className="px-2.5 py-1 text-xs font-semibold rounded bg-brand-navy text-white hover:bg-black transition-colors flex items-center gap-1"
                          >
                            <Send className="w-3 h-3" /> Send
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Create Quotation */}
      {isCreateOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsCreateOpen(false)}
          title="Create New Formal B2B Quotation"
          maxWidth="lg"
        >
          <form onSubmit={handleCreateQuotation} className="space-y-4 text-xs">
            {formError && (
              <Alert variant="error" title="Form Error">
                {formError}
              </Alert>
            )}

            {/* Business Selector */}
            <div>
              <label className="block font-semibold text-brand-navy mb-1 uppercase tracking-wider text-[11px]">
                Target Client Business <span className="text-red-500">*</span>
              </label>
              {businesses.length === 0 ? (
                <p className="text-amber-800 bg-amber-50 p-2 rounded">
                  No approved businesses found. Approve a business in Business Accounts first.
                </p>
              ) : (
                <select
                  value={selectedBusinessId}
                  onChange={(e) => setSelectedBusinessId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-brand-border rounded focus:outline-none focus:border-brand-navy bg-white"
                  required
                >
                  {businesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.companyName}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Line Items Builder */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block font-semibold text-brand-navy uppercase tracking-wider text-[11px]">
                  Itemized Line Items <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={addLineItem}
                  className="text-xs font-bold text-brand-gold hover:text-brand-navy flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Row
                </button>
              </div>

              <div className="space-y-2 border border-brand-border rounded p-3 bg-canvas">
                {lineItems.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Item description (garment, stitching, embroidery)"
                      value={item.description}
                      onChange={(e) => updateLineItem(idx, 'description', e.target.value)}
                      className="flex-1 px-2.5 py-1.5 text-xs border border-brand-border rounded bg-white"
                      required
                    />
                    <input
                      type="number"
                      placeholder="Qty"
                      min="1"
                      value={item.quantity || ''}
                      onChange={(e) => updateLineItem(idx, 'quantity', parseInt(e.target.value, 10) || 0)}
                      className="w-20 px-2 py-1.5 text-center font-mono text-xs border border-brand-border rounded bg-white"
                      required
                    />
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Unit ₹"
                      min="0.01"
                      value={item.unitPrice || ''}
                      onChange={(e) => updateLineItem(idx, 'unitPrice', parseFloat(e.target.value) || 0)}
                      className="w-24 px-2 py-1.5 text-right font-mono text-xs border border-brand-border rounded bg-white"
                      required
                    />
                    <div className="w-28 text-right font-mono font-semibold text-brand-navy">
                      {formatINR((item.quantity * item.unitPrice).toFixed(2))}
                    </div>
                    {lineItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLineItem(idx)}
                        className="p-1 text-gray-400 hover:text-red-500"
                        title="Remove row"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Fees, Tax & Validity */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-brand-navy mb-1 text-[11px]">
                  Sampling Fee (₹)
                </label>
                <input
                  type="number"
                  value={samplingFee}
                  onChange={(e) => setSamplingFee(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-brand-border rounded bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-brand-navy mb-1 text-[11px]">
                  Setup Fee (₹)
                </label>
                <input
                  type="number"
                  value={setupFee}
                  onChange={(e) => setSetupFee(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-brand-border rounded bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-brand-navy mb-1 text-[11px]">
                  Freight / Shipping (₹)
                </label>
                <input
                  type="number"
                  value={shippingFee}
                  onChange={(e) => setShippingFee(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-brand-border rounded bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-brand-navy mb-1 text-[11px]">
                  GST Rate (%)
                </label>
                <input
                  type="number"
                  value={taxRatePercent}
                  onChange={(e) => setTaxRatePercent(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-brand-border rounded bg-white font-mono"
                />
              </div>
            </div>

            {/* Validity Days */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-brand-navy mb-1 text-[11px]">
                  Validity Period (Days from Today)
                </label>
                <input
                  type="number"
                  value={validUntilDays}
                  onChange={(e) => setValidUntilDays(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-brand-border rounded bg-white font-mono"
                  min="1"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-brand-navy mb-1 text-[11px]">
                  Terms &amp; Lead Time Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-brand-border rounded bg-white"
                />
              </div>
            </div>

            {/* Real-time Calculation Summary */}
            <div className="p-3 bg-white border border-brand-navy/30 rounded flex items-center justify-between text-xs">
              <div>
                <span className="text-brand-muted block text-[11px]">Subtotal + Fees:</span>
                <span className="font-mono font-bold text-brand-navy">
                  {formatINR((calculatedSubtotal + calculatedFees).toFixed(2))}
                </span>
              </div>
              <div>
                <span className="text-brand-muted block text-[11px]">GST ({taxRatePercent}%):</span>
                <span className="font-mono font-bold text-brand-navy">
                  {formatINR(calculatedTax.toFixed(2))}
                </span>
              </div>
              <div className="text-right">
                <span className="text-brand-gold font-bold block text-[11px] uppercase">
                  Grand Total (Incl. Tax):
                </span>
                <span className="font-mono font-bold text-base text-brand-navy">
                  {formatINR(calculatedGrandTotal.toFixed(2))}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-brand-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreateOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                {submitting ? 'Generating...' : 'Save Draft Quotation'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: View Quotation Detail */}
      {detailQuotation && (
        <Modal
          isOpen={true}
          onClose={() => setDetailQuotation(null)}
          title={`Quotation Dossier: ${detailQuotation.quotationNumber}`}
          maxWidth="lg"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-canvas rounded border border-brand-border flex justify-between items-center">
              <div>
                <span className="font-bold text-brand-navy text-sm">
                  {detailQuotation.business.companyName}
                </span>
                <p className="text-brand-muted">
                  {detailQuotation.business.city}, {detailQuotation.business.state} &bull; GSTIN:{' '}
                  {detailQuotation.business.gstin || 'None'}
                </p>
              </div>
              <div>{getStatusBadge(detailQuotation.status)}</div>
            </div>

            {/* Line items */}
            <div className="border border-brand-border rounded overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-canvas border-b border-brand-border text-[11px] font-bold text-brand-muted uppercase">
                  <tr>
                    <th className="p-2.5">Description</th>
                    <th className="p-2.5 text-center">Qty</th>
                    <th className="p-2.5 text-right">Unit Price</th>
                    <th className="p-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {detailQuotation.items.map((i) => (
                    <tr key={i.id}>
                      <td className="p-2.5 font-medium">{i.description}</td>
                      <td className="p-2.5 text-center font-mono">{i.quantity}</td>
                      <td className="p-2.5 text-right font-mono">{formatINR(i.unitPrice)}</td>
                      <td className="p-2.5 text-right font-mono font-bold text-brand-navy">
                        {formatINR(i.totalPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Financials */}
            <div className="p-3 bg-canvas rounded border border-brand-border space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-mono">{formatINR(detailQuotation.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>GST ({detailQuotation.taxRatePercent}%):</span>
                <span className="font-mono">{formatINR(detailQuotation.taxTotal)}</span>
              </div>
              <div className="flex justify-between font-bold text-brand-navy pt-1 border-t border-brand-border">
                <span>Grand Total:</span>
                <span className="font-mono">{formatINR(detailQuotation.grandTotal)}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="outline" size="sm" onClick={() => setDetailQuotation(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
