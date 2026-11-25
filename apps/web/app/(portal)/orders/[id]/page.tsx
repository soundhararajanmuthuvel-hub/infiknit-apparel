'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Package,
  Boxes,
  Truck,
  CreditCard,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Calendar,
  FileText
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { formatINR, ORDER_STATUS_LABELS } from '@infiknit/shared';

interface OrderItem {
  id: string;
  productTitleSnapshot: string;
  skuSnapshot: string;
  size: string;
  color: string;
  quantity: number;
  unitPriceSnapshot: string;
  totalPriceSnapshot: string;
}

interface StatusHistoryItem {
  id: string;
  fromStatus: string;
  toStatus: string;
  changedByUserId: string;
  changeReason?: string;
  createdAt: string;
}

interface OrderDetail {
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
  shippingAddressLine2?: string;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  trackingCourier?: string;
  trackingNumber?: string;
  dispatchedAt?: string;
  deliveredAt?: string;
  createdAt: string;
  items: OrderItem[];
  statusHistory: StatusHistoryItem[];
  invoices?: Array<{
    id: string;
    invoiceNumber: string;
    status: string;
    totalAmount: string;
    advancePaid: string;
    balancePaid: string;
    issuedAt: string;
  }>;
  business: {
    companyName: string;
    gstin?: string;
    city: string;
    state: string;
  };
}

const TIMELINE_STEPS = [
  { key: 'ORDER_RECEIVED', label: 'Order Received' },
  { key: 'ADMIN_REVIEW', label: 'Review & Verify' },
  { key: 'ADVANCE_PAYMENT_PENDING', label: 'Advance Payment' },
  { key: 'PRODUCTION_PROCESSING', label: 'In Production' },
  { key: 'PROCESSING_COMPLETED', label: 'Production Completed' },
  { key: 'BALANCE_PAYMENT_PENDING', label: 'Balance Payment' },
  { key: 'DISPATCHED', label: 'Dispatched' },
  { key: 'DELIVERED', label: 'Delivered' }
];

export default function CustomerOrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadOrder() {
      if (!id) return;
      try {
        const res = await fetch(`/api/v1/orders/${id}`);
        if (res.status === 404) {
          setError('Order not found or unauthorized.');
          return;
        }
        const json = await res.json();
        if (json.success) {
          setOrder(json.data);
        } else {
          setError(json.error || 'Failed to load order.');
        }
      } catch (err) {
        console.error('Error loading order:', err);
        setError('Network error loading order detail.');
      } finally {
        setLoading(false);
      }
    }
    loadOrder();
  }, [id]);

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-8 h-8 border-2 border-brand-gold border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs text-brand-slate">Loading order specification...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="py-16 max-w-lg mx-auto text-center space-y-4">
        <Alert variant="error" title="Order Not Found">
          {error || 'The requested order could not be located or you lack permissions.'}
        </Alert>
        <Link href="/orders">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            Back to Company Orders
          </Button>
        </Link>
      </div>
    );
  }

  const isSample = order.catalogueType === 'SAMPLE';
  const currentStepIdx = TIMELINE_STEPS.findIndex((s) => s.key === order.orderStatus);

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Navigation & Header */}
      <div className="space-y-4">
        <Link
          href="/orders"
          className="inline-flex items-center text-xs font-semibold text-brand-slate hover:text-brand-navy"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Back to Orders
        </Link>

        <div className="bg-white border border-brand-border rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-mono font-bold text-brand-navy">{order.orderNumber}</h1>
              <Badge variant={isSample ? 'gold' : 'neutral'}>
                {isSample ? 'Sample Order (50 pcs)' : 'Bulk Production (500+ MOQ)'}
              </Badge>
              <Badge variant="neutral">{order.orderStatus.replace(/_/g, ' ')}</Badge>
            </div>
            <p className="text-xs text-brand-muted">
              Placed on{' '}
              {new Date(order.createdAt).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}{' '}
              &bull; Account: {order.business.companyName}
            </p>
          </div>

          <div className="text-right flex items-center md:flex-col md:items-end justify-between border-t md:border-t-0 pt-3 md:pt-0 border-brand-border">
            <span className="text-xs text-brand-slate uppercase tracking-wider">Total Value</span>
            <span className="text-2xl font-mono font-bold text-brand-navy">
              {formatINR(order.grandTotal)}
            </span>
          </div>
        </div>
      </div>

      {/* Production & Dispatch State Machine Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Manufacturing &amp; Fulfillment Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {TIMELINE_STEPS.map((step, idx) => {
              const isPast = currentStepIdx >= idx;
              const isCurrent = currentStepIdx === idx;

              return (
                <div
                  key={step.key}
                  className={`p-3 rounded-sm border text-center space-y-1 transition-all ${
                    isCurrent
                      ? 'bg-brand-navy text-white border-brand-navy ring-2 ring-brand-gold'
                      : isPast
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      : 'bg-brand-surface-alt/50 text-brand-slate border-brand-border opacity-70'
                  }`}
                >
                  <div className="flex justify-center mb-1">
                    {isPast && !isCurrent ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : isCurrent ? (
                      <Clock className="w-4 h-4 text-brand-gold animate-pulse" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-brand-slate/40 flex items-center justify-center text-[10px]">
                        {idx + 1}
                      </div>
                    )}
                  </div>
                  <p className="text-[11px] font-semibold leading-tight">{step.label}</p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Line Items & History */}
        <div className="lg:col-span-2 space-y-8">
          {/* Itemized Order Line Items Table */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Line Item Breakdown &amp; Snapshots</CardTitle>
                <span className="text-xs font-mono font-bold text-brand-navy">
                  Total: {order.totalQuantity} Units
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-brand-surface-alt text-brand-navy font-semibold uppercase border-b border-brand-border">
                    <tr>
                      <th className="px-4 py-3">Garment Item / SKU</th>
                      <th className="px-4 py-3">Size</th>
                      <th className="px-4 py-3">Color</th>
                      <th className="px-4 py-3 text-right">Quantity</th>
                      <th className="px-4 py-3 text-right">Frozen Unit Price</th>
                      <th className="px-4 py-3 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {order.items.map((item) => (
                      <tr key={item.id} className="hover:bg-brand-surface-alt/30">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-brand-navy">
                            {item.productTitleSnapshot}
                          </p>
                          <span className="font-mono text-[10px] text-brand-slate">
                            {item.skuSnapshot}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-mono font-bold text-brand-navy">
                          {item.size}
                        </td>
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
            </CardContent>
          </Card>

          {/* Audit Status History */}
          <Card>
            <CardHeader>
              <CardTitle>Order Lifecycle Audit Log</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {order.statusHistory.map((hist) => (
                  <div
                    key={hist.id}
                    className="flex items-start gap-3 p-3 bg-brand-surface-alt/40 border border-brand-border rounded-sm text-xs"
                  >
                    <CheckCircle2 className="w-4 h-4 text-brand-gold flex-shrink-0 mt-0.5" />
                    <div className="flex-1 space-y-0.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-brand-navy">
                          Transitioned to {hist.toStatus.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[10px] text-brand-muted">
                          {new Date(hist.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                      <p className="text-brand-slate">{hist.changeReason || 'Status update recorded.'}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Financial Breakdown & Shipping */}
        <div className="space-y-8">
          {/* Commercial & Milestone Schedule */}
          <Card>
            <CardHeader>
              <CardTitle>Commercial Invoice &amp; Milestones</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-xs border-b border-brand-border pb-4">
                <div className="flex justify-between text-brand-slate">
                  <span>Subtotal:</span>
                  <span className="font-mono font-semibold">{formatINR(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-brand-slate">
                  <span>Statutory GST:</span>
                  <span className="font-mono font-semibold">{formatINR(order.taxTotal)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-brand-navy pt-2 border-t border-brand-border">
                  <span>Grand Total:</span>
                  <span className="font-mono">{formatINR(order.grandTotal)}</span>
                </div>
              </div>

              {/* 50/50 Payment Schedule */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-brand-navy uppercase tracking-wider">
                  <CreditCard className="w-3.5 h-3.5 text-brand-gold" />
                  B2B Milestone Breakdown (50 / 50)
                </div>

                <div className="p-3 bg-white rounded border border-brand-border space-y-1 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-brand-navy">1. Advance Milestone (50%)</span>
                    <Badge variant={Number(order.advancePaid) > 0 ? 'success' : 'warning'}>
                      {Number(order.advancePaid) > 0 ? 'Verified Paid' : 'Pending Verification'}
                    </Badge>
                  </div>
                  <p className="font-mono font-bold text-sm text-brand-navy">
                    {formatINR(order.advanceAmount)}
                  </p>
                  <p className="text-[10px] text-brand-muted">
                    Required to begin fabric knitting & production.
                  </p>
                </div>

                <div className="p-3 bg-white rounded border border-brand-border space-y-1 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-brand-navy">2. Balance Milestone (50%)</span>
                    <Badge variant={Number(order.balancePaid) > 0 ? 'success' : 'neutral'}>
                      {Number(order.balancePaid) > 0 ? 'Verified Paid' : 'Due Before Dispatch'}
                    </Badge>
                  </div>
                  <p className="font-mono font-bold text-sm text-brand-navy">
                    {formatINR(order.balanceAmount)}
                  </p>
                  <p className="text-[10px] text-brand-muted">
                    Required prior to releasing order dispatch.
                  </p>
                </div>
              </div>

              {order.invoices && order.invoices.length > 0 && (
                <div className="pt-3 border-t border-brand-border">
                  <Link
                    href={`/invoices/${order.invoices[0].id}`}
                    className="flex items-center justify-between p-3 bg-brand-navy hover:bg-brand-navy-light text-white rounded-md text-xs font-semibold transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-brand-gold" />
                      <span>View Tax Invoice ({order.invoices[0].invoiceNumber}) &amp; Pay</span>
                    </div>
                    <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Shipping Address & Dispatch Tracking */}
          <Card>
            <CardHeader>
              <CardTitle>Delivery &amp; Tracking</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="space-y-1">
                <span className="text-brand-slate uppercase font-semibold text-[10px]">
                  Consignee Shipping Address
                </span>
                <p className="font-semibold text-brand-navy">{order.business.companyName}</p>
                <p className="text-brand-slate">{order.shippingAddressLine1}</p>
                {order.shippingAddressLine2 && (
                  <p className="text-brand-slate">{order.shippingAddressLine2}</p>
                )}
                <p className="text-brand-slate">
                  {order.shippingCity}, {order.shippingState} - {order.shippingPostalCode}
                </p>
                <p className="text-brand-slate">India</p>
              </div>

              <div className="p-3 bg-brand-surface-alt/70 border border-brand-border rounded-sm space-y-1">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-brand-gold" />
                  <span className="font-semibold text-brand-navy">Consignment Tracking</span>
                </div>
                {order.trackingNumber ? (
                  <div className="pt-1 space-y-1 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-brand-slate">Carrier:</span>
                      <span className="font-semibold text-brand-navy">
                        {order.trackingCourier || 'Standard Logistics'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-brand-slate">Waybill:</span>
                      <span className="font-mono font-bold text-brand-navy">
                        {order.trackingNumber}
                      </span>
                    </div>
                    {order.dispatchedAt && (
                      <div className="flex justify-between items-center text-[10px] text-brand-muted pt-0.5">
                        <span>Dispatched:</span>
                        <span>
                          {new Date(order.dispatchedAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-brand-muted text-[11px] pt-1">
                    Tracking details will be assigned once factory packaging is completed and full payment is verified.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
