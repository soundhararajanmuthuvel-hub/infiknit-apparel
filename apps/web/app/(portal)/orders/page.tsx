'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Package,
  Boxes,
  Clock,
  ArrowRight,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatINR } from '@infiknit/shared';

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

interface OrderRecord {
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
  createdAt: string;
  items: OrderItem[];
}

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/orders');
      if (res.ok) {
        const json = await res.json();
        setOrders(json.data || []);
      }
    } catch (err) {
      console.error('Failed to load orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredOrders = orders.filter((o) => {
    const matchesType = filterType === 'ALL' || o.catalogueType === filterType;
    const matchesSearch =
      !searchTerm ||
      o.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.items.some((i) => i.productTitleSnapshot.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesType && matchesSearch;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ORDER_RECEIVED':
        return <Badge variant="neutral">Order Received</Badge>;
      case 'ADMIN_REVIEW':
        return <Badge variant="warning">Under Review</Badge>;
      case 'PRODUCTION_PROCESSING':
        return <Badge variant="gold">In Production</Badge>;
      case 'PROCESSING_COMPLETED':
        return <Badge variant="gold">Production Done</Badge>;
      case 'DISPATCHED':
        return <Badge variant="success">Dispatched</Badge>;
      case 'DELIVERED':
        return <Badge variant="success">Delivered</Badge>;
      case 'CANCELLED':
        return <Badge variant="danger">Cancelled</Badge>;
      default:
        return <Badge variant="neutral">{status.replace(/_/g, ' ')}</Badge>;
    }
  };

  const getPaymentBadge = (status: string) => {
    switch (status) {
      case 'FULLY_PAID':
        return <Badge variant="success">Fully Paid</Badge>;
      case 'ADVANCE_PAID':
        return <Badge variant="gold">Advance Paid (50%)</Badge>;
      case 'UNPAID':
      default:
        return <Badge variant="warning">Unpaid</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-lg border border-brand-border shadow-xs">
        <div>
          <h1 className="text-2xl font-heading font-bold text-brand-navy">Company Orders</h1>
          <p className="text-xs text-brand-muted mt-1">
            Track industrial production milestones, line item snapshots, and payment schedules.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={fetchOrders} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Link href="/catalogue/sample">
            <Button variant="primary" size="sm">
              <Package className="w-3.5 h-3.5 mr-1.5" />
              New Sample Order
            </Button>
          </Link>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-lg border border-brand-border shadow-xs">
          <span className="text-xs text-brand-muted block mb-1">Total Placed</span>
          <span className="text-2xl font-bold font-mono text-brand-navy">{orders.length}</span>
        </div>
        <div className="p-4 bg-white rounded-lg border border-brand-border shadow-xs">
          <span className="text-xs text-brand-muted block mb-1">Sample Runs (50 pcs)</span>
          <span className="text-2xl font-bold font-mono text-amber-700">
            {orders.filter((o) => o.catalogueType === 'SAMPLE').length}
          </span>
        </div>
        <div className="p-4 bg-white rounded-lg border border-brand-border shadow-xs">
          <span className="text-xs text-brand-muted block mb-1">Bulk Production</span>
          <span className="text-2xl font-bold font-mono text-blue-700">
            {orders.filter((o) => o.catalogueType === 'BULK').length}
          </span>
        </div>
        <div className="p-4 bg-white rounded-lg border border-brand-border shadow-xs">
          <span className="text-xs text-brand-muted block mb-1">Total Garment Units</span>
          <span className="text-2xl font-bold font-mono text-brand-navy">
            {orders.reduce((sum, o) => sum + o.totalQuantity, 0).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-lg border border-brand-border shadow-xs">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setFilterType('ALL')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
              filterType === 'ALL'
                ? 'bg-brand-navy text-white'
                : 'bg-brand-surface-alt text-brand-slate hover:bg-brand-surface'
            }`}
          >
            All Orders ({orders.length})
          </button>
          <button
            onClick={() => setFilterType('SAMPLE')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
              filterType === 'SAMPLE'
                ? 'bg-brand-navy text-white'
                : 'bg-brand-surface-alt text-brand-slate hover:bg-brand-surface'
            }`}
          >
            Sample Orders (50 pcs)
          </button>
          <button
            onClick={() => setFilterType('BULK')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
              filterType === 'BULK'
                ? 'bg-brand-navy text-white'
                : 'bg-brand-surface-alt text-brand-slate hover:bg-brand-surface'
            }`}
          >
            Bulk Orders (500+ MOQ)
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-brand-slate absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by Order # or item..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-navy"
          />
        </div>
      </div>

      {/* Orders Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-16 text-center text-brand-muted text-sm">
              <div className="w-6 h-6 border-2 border-brand-gold border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading company orders...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="py-16 text-center text-brand-muted text-sm space-y-3">
              <Package className="w-10 h-10 text-brand-muted mx-auto stroke-1" />
              <p className="font-semibold text-brand-navy">No orders found.</p>
              <p className="text-xs text-brand-slate max-w-sm mx-auto">
                Explore our dedicated Sample or Bulk catalogues to place an order with your business account.
              </p>
              <div className="flex justify-center gap-3 pt-2">
                <Link href="/catalogue/sample">
                  <Button variant="outline" size="sm">
                    Sample Catalogue (50 pcs)
                  </Button>
                </Link>
                <Link href="/catalogue/bulk">
                  <Button variant="primary" size="sm">
                    Bulk Catalogue (500+ pcs)
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-brand-surface-alt text-brand-navy uppercase font-semibold border-b border-brand-border">
                  <tr>
                    <th className="px-4 py-3">Order Number</th>
                    <th className="px-4 py-3">Placed Date</th>
                    <th className="px-4 py-3">Catalogue Type</th>
                    <th className="px-4 py-3">Quantity</th>
                    <th className="px-4 py-3">Grand Total</th>
                    <th className="px-4 py-3">Order Status</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-brand-surface-alt/40 transition-colors">
                      <td className="px-4 py-3.5 font-mono font-bold text-brand-navy">
                        {ord.orderNumber}
                      </td>
                      <td className="px-4 py-3.5 text-brand-slate">
                        {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </td>
                      <td className="px-4 py-3.5">
                        {ord.catalogueType === 'SAMPLE' ? (
                          <Badge variant="gold">Sample (50 pcs)</Badge>
                        ) : (
                          <Badge variant="neutral">Bulk Production</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-brand-navy">
                        {ord.totalQuantity} pcs
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-brand-navy">
                        {formatINR(ord.grandTotal)}
                      </td>
                      <td className="px-4 py-3.5">{getStatusBadge(ord.orderStatus)}</td>
                      <td className="px-4 py-3.5">{getPaymentBadge(ord.paymentStatus)}</td>
                      <td className="px-4 py-3.5 text-right">
                        <Link href={`/orders/${ord.id}`}>
                          <Button variant="outline" size="sm" className="h-7 text-xs">
                            View Details <ArrowRight className="w-3 h-3 ml-1" />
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
