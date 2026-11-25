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
  CheckCircle2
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
  createdAt: string;
  business: {
    id: string;
    companyName: string;
    city: string;
    state: string;
  };
  items: AdminOrderItem[];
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
        // Enforce Phase 7 HTTP 409 Dispatch Gate Alert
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-brand-navy">
            Order Management &amp; State Machine
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted mt-0.5">
            ERP factory order processing, state machine controls, and manufacturing progress.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchOrders} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {statusError && (
        <Alert variant="error" title="Status Transition Blocked">
          {statusError}
        </Alert>
      )}

      {statusSuccess && (
        <Alert variant="success" title="Status Updated">
          {statusSuccess}
        </Alert>
      )}

      {/* Catalogue Isolation Tabs */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-lg border border-brand-border shadow-xs">
        <div className="flex items-center gap-2 w-full sm:w-auto">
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
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-brand-surface-alt/30">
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
                      </td>
                      <td className="px-4 py-3 text-right">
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
                          Update Status <Sliders className="w-3 h-3 ml-1" />
                        </Button>
                      </td>
                    </tr>
                  ))}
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
                <option value="PRODUCTION_PROCESSING">PRODUCTION_PROCESSING (Knitting & cutting)</option>
                <option value="PROCESSING_COMPLETED">PROCESSING_COMPLETED (QC & packing done)</option>
                <option value="BALANCE_PAYMENT_PENDING">BALANCE_PAYMENT_PENDING (Issue balance invoice)</option>
                <option value="FULLY_PAID">FULLY_PAID (All milestones settled)</option>
                <option value="DISPATCHED">DISPATCHED (Consignment release - Gate locked until Phase 8)</option>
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

            {targetStatus === 'DISPATCHED' && (
              <Alert variant="warning" title="Dispatch Gate Active">
                <p className="text-xs">
                  Transition to <strong>DISPATCHED</strong> is locked until Phase 8 full payment verification is active. Submitting this will trigger HTTP 409 conflict.
                </p>
              </Alert>
            )}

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
    </div>
  );
}
