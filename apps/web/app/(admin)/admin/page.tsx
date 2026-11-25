'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Package,
  FileText,
  ShoppingCart,
  Clock,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  CreditCard,
  QrCode
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatINR } from '@infiknit/shared';

interface OverviewStats {
  pendingBusinesses: number;
  approvedBusinesses: number;
  activeOrders: number;
  pendingQuotations: number;
  pendingPayments: number;
}

interface RecentOrder {
  id: string;
  orderNumber: string;
  catalogueType: string;
  totalQuantity: number;
  grandTotal: string;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
  business: { companyName: string };
}

interface RecentBusiness {
  id: string;
  companyName: string;
  businessType: string;
  city: string;
  state: string;
  verificationStatus: string;
  createdAt: string;
}

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<OverviewStats>({
    pendingBusinesses: 0,
    approvedBusinesses: 0,
    activeOrders: 0,
    pendingQuotations: 0,
    pendingPayments: 0
  });
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [recentBusinesses, setRecentBusinesses] = useState<RecentBusiness[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/overview');
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setStats(json.data.stats);
          setRecentOrders(json.data.recentOrders || []);
          setRecentBusinesses(json.data.recentBusinesses || []);
        }
      }
    } catch (err) {
      console.error('Failed to load overview data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-brand-navy">
            Operations Overview
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted mt-0.5">
            Real-time industrial manufacturing metrics, client approvals &amp; payment controls.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchOverview} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Data
          </Button>
          <Link href="/admin/orders">
            <Button variant="primary" size="sm">
              <ShoppingCart className="w-3.5 h-3.5 mr-1.5" />
              Manage Orders
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-brand-muted uppercase tracking-wider">
                Pending Approvals
              </div>
              <div className="text-2xl font-bold font-mono text-amber-600 mt-1">
                {loading ? '...' : stats.pendingBusinesses}
              </div>
            </div>
            <div className="w-9 h-9 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-brand-muted uppercase tracking-wider">
                Active Orders
              </div>
              <div className="text-2xl font-bold font-mono text-blue-700 mt-1">
                {loading ? '...' : stats.activeOrders}
              </div>
            </div>
            <div className="w-9 h-9 rounded-full bg-blue-500/10 text-blue-700 flex items-center justify-center">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-brand-muted uppercase tracking-wider">
                Draft Quotations
              </div>
              <div className="text-2xl font-bold font-mono text-brand-gold mt-1">
                {loading ? '...' : stats.pendingQuotations}
              </div>
            </div>
            <div className="w-9 h-9 rounded-full bg-brand-gold/10 text-brand-gold flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-brand-muted uppercase tracking-wider">
                Pending Payments
              </div>
              <div className="text-2xl font-bold font-mono text-purple-700 mt-1">
                {loading ? '...' : stats.pendingPayments}
              </div>
            </div>
            <div className="w-9 h-9 rounded-full bg-purple-500/10 text-purple-700 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-brand-muted uppercase tracking-wider">
                Verified Clients
              </div>
              <div className="text-2xl font-bold font-mono text-green-700 mt-1">
                {loading ? '...' : stats.approvedBusinesses}
              </div>
            </div>
            <div className="w-9 h-9 rounded-full bg-green-500/10 text-green-700 flex items-center justify-center">
              <CheckCircle className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Action Shortcut Banner */}
      {stats.pendingBusinesses > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Clock className="w-6 h-6 text-amber-600 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-amber-900">
                {stats.pendingBusinesses} Business Registration
                {stats.pendingBusinesses > 1 ? 's' : ''} Awaiting Review
              </div>
              <div className="text-xs text-amber-800">
                Verify business structure, GSTIN, and identity before granting ordering access.
              </div>
            </div>
          </div>
          <Link href="/admin/businesses?status=PENDING_APPROVAL">
            <Button variant="primary" size="sm">
              Review Queue <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </Link>
        </div>
      )}

      {/* Dual Table Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Orders */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Factory Orders</CardTitle>
              <Link
                href="/admin/orders"
                className="text-xs font-semibold text-brand-gold hover:text-brand-gold-dark flex items-center"
              >
                View all <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {recentOrders.length === 0 ? (
              <div className="p-6 text-center text-xs text-brand-muted">
                No manufacturing orders on record.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-brand-surface-alt font-semibold text-brand-navy border-b border-brand-border uppercase">
                    <tr>
                      <th className="px-4 py-3">Order #</th>
                      <th className="px-4 py-3">Client</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {recentOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-brand-surface-alt/40">
                        <td className="px-4 py-3 font-mono font-bold text-brand-navy">
                          <Link href={`/admin/orders?search=${ord.orderNumber}`} className="hover:underline">
                            {ord.orderNumber}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-brand-navy">
                          {ord.business.companyName}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={ord.catalogueType === 'SAMPLE' ? 'gold' : 'neutral'}>
                            {ord.catalogueType}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-mono font-bold">
                          {formatINR(ord.grandTotal)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="neutral">{ord.orderStatus.replace(/_/g, ' ')}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Client Registrations */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Client Registrations</CardTitle>
              <Link
                href="/admin/businesses"
                className="text-xs font-semibold text-brand-gold hover:text-brand-gold-dark flex items-center"
              >
                View all <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {recentBusinesses.length === 0 ? (
              <div className="p-6 text-center text-xs text-brand-muted">
                No business registrations yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-brand-surface-alt font-semibold text-brand-navy border-b border-brand-border uppercase">
                    <tr>
                      <th className="px-4 py-3">Company</th>
                      <th className="px-4 py-3">Structure</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {recentBusinesses.map((biz) => (
                      <tr key={biz.id} className="hover:bg-brand-surface-alt/40">
                        <td className="px-4 py-3 font-semibold text-brand-navy">
                          {biz.companyName}
                        </td>
                        <td className="px-4 py-3 text-brand-slate">
                          {biz.businessType.replace(/_/g, ' ')}
                        </td>
                        <td className="px-4 py-3 text-brand-slate">
                          {biz.city}, {biz.state}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              biz.verificationStatus === 'APPROVED'
                                ? 'success'
                                : biz.verificationStatus === 'PENDING_APPROVAL'
                                ? 'warning'
                                : 'danger'
                            }
                          >
                            {biz.verificationStatus.replace(/_/g, ' ')}
                          </Badge>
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
    </div>
  );
}
