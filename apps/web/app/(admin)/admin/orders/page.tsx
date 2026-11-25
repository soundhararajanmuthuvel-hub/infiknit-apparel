'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShoppingCart,
  Package,
  Boxes,
  RefreshCw,
  Search,
  Filter,
  ArrowRight,
  Eye,
  Sliders,
  AlertTriangle,
  CheckCircle2,
  Truck,
  FileText
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Alert } from '@/components/ui/Alert';
import {
  formatINR,
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  OrderStatus
} from '@infiknit/shared';

interface AdminOrderItem {
  id: string;
  productTitleSnapshot: string;
  skuSnapshot: string;
  size: string;
  color: string;
  quantity: number;
  unitPriceSnapshot: string;
  totalPriceSnapshot: string;
}

interface AdminOrder {
  id: string;
  orderNumber: string;
  catalogueType: string;
  orderStatus: string;
  paymentStatus: string;
  totalQuantity: number;
  subtotal: string;
  taxTotal: string;
  grandTotal: string;
  advanceAmount: string;
  balanceAmount: string;
  advancePaid: string;
  balancePaid: string;
  shippingAddressLine1: string;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  trackingCourier?: string;
  trackingNumber?: string;
  dispatchedAt?: string;
  createdAt: string;
  business: {
    id: string;
    companyName: string;
    city: string;
    state: string;
  };
  items: AdminOrderItem[];
  invoices?: Array<{
    id: string;
    invoiceNumber: string;
    status: string;
  }>;
}

export default function AdminOrdersManagementPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [catalogueTab, setCatalogueTab] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Status transition modal
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [targetStatus, setTargetStatus] = useState<string>('');
  const [transitionReason, setTransitionReason] = useState<string>('');
  const [updatingStatus, setUpdatingStatus] = useState<boolean>(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusSuccess, setStatusSuccess] = useState<string | null>(null);

  // Dispatch modal
  const [dispatchOrder, setDispatchOrder] = useState<AdminOrder | null>(null);
  const [trackingCourier, setTrackingCourier] = useState('Blue Dart');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [dispatchNotes, setDispatchNotes] = useState('');
  const [dispatching, setDispatching] = useState(false);
  const [dispatchError, setDispatchError] = useState<string | null>(null);

  // Invoice generate state
  const [generatingInvoiceId, setGeneratingInvoiceId] = useState<string | null>(null);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (catalogueTab !== 'ALL') params.set('catalogueType', catalogueTab);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (searchTerm) params.set('search', searchTerm);

      const res = await fetch(`/api/v1/admin/orders?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setOrders(json.data || []);
      }
    } catch (err) {
      console.error('Failed to load admin orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [catalogueTab, statusFilter]);

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !targetStatus) return;

    setUpdatingStatus(true);
    setStatusError(null);
    setStatusSuccess(null);

    try {
      const res = await fetch(`/api/v1/orders/${selectedOrder.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetStatus,
          reason: transitionReason || 'Status update via Admin ERP Orders console.'
        })
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setStatusError(json.error || 'Failed to update order status.');
        return;
      }

      setStatusSuccess(`Order status transitioned to ${targetStatus}.`);
      setSelectedOrder(null);
      await fetchOrders();
    } catch (err) {
      console.error('Error transitioning order status:', err);
      setStatusError('Network error updating status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleGenerateInvoice = async (orderId: string) => {
    try {
      setGeneratingInvoiceId(orderId);
      setStatusError(null);
      setStatusSuccess(null);

      const res = await fetch('/api/v1/admin/invoices/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId })
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setStatusError(json.error || 'Failed to generate tax invoice.');
        return;
      }

      setStatusSuccess(`Tax Invoice ${json.data.invoiceNumber} generated successfully. Order transitioned to Advance Payment Pending.`);
      await fetchOrders();
    } catch (err: any) {
      setStatusError(err.message || 'Error generating invoice.');
    } finally {
      setGeneratingInvoiceId(null);
    }
  };

  const handleDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchOrder) return;

    if (!trackingCourier.trim() || !trackingNumber.trim()) {
      setDispatchError('Courier Carrier and Waybill / Tracking # are both required.');
      return;
    }

    try {
      setDispatching(true);
      setDispatchError(null);

      const res = await fetch(`/api/v1/admin/orders/${dispatchOrder.id}/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trackingCourier: trackingCourier.trim(),
          trackingNumber: trackingNumber.trim(),
          dispatchNotes: dispatchNotes.trim() || undefined
        })
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setDispatchError(json.error || 'Failed to release order dispatch.');
        return;
      }

      setStatusSuccess(`Order ${dispatchOrder.orderNumber} successfully marked as DISPATCHED with waybill ${trackingNumber}.`);
      setDispatchOrder(null);
      setTrackingNumber('');
      setDispatchNotes('');
      await fetchOrders();
    } catch (err: any) {
      setDispatchError(err.message || 'Network error processing dispatch.');
    } finally {
      setDispatching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-brand-navy">
            Order Management &amp; State Machine
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted mt-0.5">
            ERP factory order processing, milestone tracking, invoicing, and dispatch management.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchOrders} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Alerts */}
      {statusSuccess && (
        <Alert variant="success" className="text-xs">
          {statusSuccess}
        </Alert>
      )}
      {statusError && (
        <Alert variant="error" className="text-xs">
          {statusError}
        </Alert>
      )}

      {/* Catalogue & Status Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1 w-full sm:w-auto">
          <button
            onClick={() => setCatalogueTab('ALL')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
              catalogueTab === 'ALL'
                ? 'bg-brand-navy text-white'
                : 'bg-brand-surface-alt text-brand-slate hover:bg-brand-surface'
            }`}
          >
            All Orders
          </button>
          <button
            onClick={() => setCatalogueTab('SAMPLE')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
              catalogueTab === 'SAMPLE'
                ? 'bg-brand-navy text-white'
                : 'bg-brand-surface-alt text-brand-slate hover:bg-brand-surface'
            }`}
          >
            Sample Orders (50 pcs)
          </button>
          <button
            onClick={() => setCatalogueTab('BULK')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
              catalogueTab === 'BULK'
                ? 'bg-brand-navy text-white'
                : 'bg-brand-surface-alt text-brand-slate hover:bg-brand-surface'
            }`}
          >
            Bulk Orders (500+ MOQ)
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-brand-border rounded-md bg-white text-brand-navy focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="ORDER_RECEIVED">Order Received</option>
            <option value="ADMIN_REVIEW">Admin Review</option>
            <option value="ADVANCE_PAYMENT_PENDING">Advance Payment Pending</option>
            <option value="PRODUCTION_PROCESSING">In Production</option>
            <option value="PROCESSING_COMPLETED">Production Completed</option>
            <option value="BALANCE_PAYMENT_PENDING">Balance Payment Pending</option>
            <option value="FULLY_PAID">Fully Paid</option>
            <option value="DISPATCHED">Dispatched</option>
            <option value="DELIVERED">Delivered</option>
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-brand-slate absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search order # or company..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchOrders()}
              className="pl-8 pr-3 py-1.5 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-navy"
            />
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-16 text-center text-xs text-brand-muted">
              <div className="w-6 h-6 border-2 border-brand-gold border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading factory orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="py-16 text-center text-xs text-brand-muted">
              No orders matching criteria.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-brand-surface-alt font-semibold text-brand-navy uppercase border-b border-brand-border">
                  <tr>
                    <th className="px-4 py-3">Order #</th>
                    <th className="px-4 py-3">Client Company</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Pieces</th>
                    <th className="px-4 py-3">Grand Total</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Order Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {orders.map((ord) => {
                    const hasInvoice = ord.invoices && ord.invoices.length > 0;
                    const canGenerateInvoice = !hasInvoice && (ord.orderStatus === 'ORDER_RECEIVED' || ord.orderStatus === 'ADMIN_REVIEW');
                    const canDispatch = ord.orderStatus !== 'DISPATCHED' && ord.orderStatus !== 'DELIVERED';

                    return (
                      <tr key={ord.id} className="hover:bg-brand-surface-alt/30 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-brand-navy">
                          {ord.orderNumber}
                        </td>
                        <td className="px-4 py-3 font-semibold text-brand-navy">
                          {ord.business.companyName}
                          <span className="block font-normal text-[11px] text-brand-muted">
                            {ord.business.city}, {ord.business.state}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={ord.catalogueType === 'SAMPLE' ? 'gold' : 'neutral'}>
                            {ord.catalogueType}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold">
                          {ord.totalQuantity} pcs
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-brand-navy">
                          {formatINR(ord.grandTotal)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              ord.paymentStatus === 'FULLY_PAID'
                                ? 'success'
                                : ord.paymentStatus === 'ADVANCE_PAID'
                                ? 'gold'
                                : 'warning'
                            }
                          >
                            {ord.paymentStatus.replace(/_/g, ' ')}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="neutral">{ord.orderStatus.replace(/_/g, ' ')}</Badge>
                          {ord.trackingNumber && (
                            <span className="block font-mono text-[10px] text-emerald-700 mt-0.5">
                              AWB: {ord.trackingNumber}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {canGenerateInvoice && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs bg-brand-gold/15 text-brand-navy hover:bg-brand-gold/30 border-brand-gold/50"
                                disabled={generatingInvoiceId === ord.id}
                                onClick={() => handleGenerateInvoice(ord.id)}
                              >
                                <FileText className="w-3 h-3 mr-1 text-brand-navy" />
                                {generatingInvoiceId === ord.id ? 'Generating...' : 'Gen Invoice'}
                              </Button>
                            )}

                            {canDispatch && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border-emerald-300"
                                onClick={() => {
                                  setDispatchOrder(ord);
                                  setDispatchError(null);
                                }}
                              >
                                <Truck className="w-3 h-3 mr-1 text-emerald-600" />
                                Dispatch
                              </Button>
                            )}

                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => {
                                setSelectedOrder(ord);
                                setTargetStatus('');
                                setStatusError(null);
                              }}
                            >
                              Status <Sliders className="w-3 h-3 ml-1" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* State Machine Transition Modal */}
      {selectedOrder && (
        <Modal
          isOpen={true}
          onClose={() => !updatingStatus && setSelectedOrder(null)}
          title={`Update Status: ${selectedOrder.orderNumber}`}
          maxWidth="md"
        >
          <form onSubmit={handleUpdateStatus} className="space-y-4">
            <div className="p-3 bg-brand-surface-alt/70 border border-brand-border rounded-sm text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-brand-slate">Client:</span>
                <span className="font-semibold text-brand-navy">
                  {selectedOrder.business.companyName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-slate">Current Status:</span>
                <Badge variant="neutral">
                  {selectedOrder.orderStatus.replace(/_/g, ' ')}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-slate">Total Value:</span>
                <span className="font-mono font-bold text-brand-navy">
                  {formatINR(selectedOrder.grandTotal)}
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                Target Transition State *
              </label>
              <select
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs border border-brand-border rounded-md bg-white text-brand-navy focus:outline-none focus:ring-1 focus:ring-brand-navy"
              >
                <option value="">Select target status...</option>
                <option value="ADMIN_REVIEW">ADMIN_REVIEW (Verify line items)</option>
                <option value="ADVANCE_PAYMENT_PENDING">ADVANCE_PAYMENT_PENDING (Issue advance invoice)</option>
                <option value="PRODUCTION_PROCESSING">PRODUCTION_PROCESSING (Knitting &amp; cutting)</option>
                <option value="PROCESSING_COMPLETED">PROCESSING_COMPLETED (QC &amp; packing done)</option>
                <option value="BALANCE_PAYMENT_PENDING">BALANCE_PAYMENT_PENDING (Issue balance invoice)</option>
                <option value="FULLY_PAID">FULLY_PAID (All milestones settled)</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                Audit Reason / Note (Optional)
              </label>
              <textarea
                rows={2}
                value={transitionReason}
                onChange={(e) => setTransitionReason(e.target.value)}
                placeholder="Reason for state transition..."
                className="w-full px-3 py-2 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-navy"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-brand-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedOrder(null)}
                disabled={updatingStatus}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" isLoading={updatingStatus}>
                Confirm State Transition
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Dispatch Consignment Modal */}
      {dispatchOrder && (
        <Modal
          isOpen={true}
          onClose={() => !dispatching && setDispatchOrder(null)}
          title={`Dispatch Consignment: ${dispatchOrder.orderNumber}`}
          maxWidth="md"
        >
          <form onSubmit={handleDispatchSubmit} className="space-y-4">
            <div className="p-3 bg-brand-surface-alt/70 border border-brand-border rounded-sm text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-brand-slate">Consignee:</span>
                <span className="font-semibold text-brand-navy">
                  {dispatchOrder.business.companyName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-slate">Destination:</span>
                <span className="text-brand-navy">
                  {dispatchOrder.shippingCity}, {dispatchOrder.shippingState} - {dispatchOrder.shippingPostalCode}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-slate">Total Value:</span>
                <span className="font-mono font-bold text-brand-navy">
                  {formatINR(dispatchOrder.grandTotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-slate">Payment Status:</span>
                <Badge
                  variant={
                    dispatchOrder.paymentStatus === 'FULLY_PAID' ? 'success' : 'warning'
                  }
                >
                  {dispatchOrder.paymentStatus.replace(/_/g, ' ')}
                </Badge>
              </div>
            </div>

            {dispatchError && (
              <Alert variant="error" title="Dispatch Gate Rejection" className="text-xs">
                {dispatchError}
              </Alert>
            )}

            <div>
              <label className="block text-xs font-semibold text-brand-navy mb-1">
                Logistics Carrier <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={trackingCourier}
                onChange={(e) => setTrackingCourier(e.target.value)}
                placeholder="e.g. Blue Dart Express, DTDC, Delhivery"
                className="w-full px-3 py-2 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-navy"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-navy mb-1">
                Waybill / AWB Tracking Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="e.g. BLUEDART-847291039"
                className="w-full px-3 py-2 text-xs font-mono border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-navy"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-navy mb-1">
                Dispatch Remarks / Packaging Note (Optional)
              </label>
              <textarea
                rows={2}
                value={dispatchNotes}
                onChange={(e) => setDispatchNotes(e.target.value)}
                placeholder="e.g. 5 cartons sealed with security tape. Handed over to logistics pickup executive."
                className="w-full px-3 py-2 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-navy"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-brand-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={dispatching}
                onClick={() => setDispatchOrder(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={dispatching}
                className="bg-emerald-700 hover:bg-emerald-800 text-white"
              >
                {dispatching ? 'Releasing Dispatch...' : 'Confirm Consignment Dispatch'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
