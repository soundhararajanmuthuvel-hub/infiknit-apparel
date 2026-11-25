'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Package,
  Boxes,
  Palette,
  Clock,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  FileText,
  Truck,
  CreditCard
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatINR } from '@infiknit/shared';

interface UserData {
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  business: {
    id: string;
    companyName: string;
    businessType: string;
    gstin?: string;
    city: string;
    state: string;
    verificationStatus: string;
    rejectionReason?: string;
    verifiedAt?: string;
  } | null;
}

interface OrderSummary {
  id: string;
  orderNumber: string;
  catalogueType: string;
  orderStatus: string;
  paymentStatus: string;
  totalQuantity: number;
  grandTotal: string;
  createdAt: string;
}

export default function CustomerDashboardPage() {
  const [user, setUser] = useState<UserData | null>(null);
  const [recentOrders, setRecentOrders] = useState<OrderSummary[]>([]);
  const [quotationsCount, setQuotationsCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        const [meRes, ordersRes, quotesRes] = await Promise.all([
          fetch('/api/v1/auth/me'),
          fetch('/api/v1/orders?limit=5'),
          fetch('/api/v1/quotations')
        ]);

        if (meRes.ok) {
          const json = await meRes.json();
          setUser(json.data);
        }

        if (ordersRes.ok) {
          const json = await ordersRes.json();
          setRecentOrders(json.data || []);
        }

        if (quotesRes.ok) {
          const json = await quotesRes.json();
          setQuotationsCount(json.data?.length || 0);
        }
      } catch (e) {
        console.error('Failed to fetch dashboard data', e);
      } finally {
        setLoading(false);
      }
    }
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="py-12 flex justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-gold"></div>
      </div>
    );
  }

  const business = user?.business;
  const isApproved = business?.verificationStatus === 'APPROVED';

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-white rounded-lg border border-brand-border p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-heading font-bold text-brand-navy">
              Welcome, {user?.fullName || 'Partner'}
            </h1>
            {business?.verificationStatus === 'APPROVED' ? (
              <Badge variant="success" size="md">
                <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                Verified Business
              </Badge>
            ) : business?.verificationStatus === 'PENDING_APPROVAL' ? (
              <Badge variant="warning" size="md">
                <Clock className="w-3.5 h-3.5 mr-1" />
                Verification Pending
              </Badge>
            ) : (
              <Badge variant="danger" size="md">
                <AlertCircle className="w-3.5 h-3.5 mr-1" />
                Rejected
              </Badge>
            )}
          </div>
          <p className="text-sm text-brand-muted">
            {business?.companyName} &bull; {business?.businessType?.replace('_', ' ')} &bull;{' '}
            {business?.city}, {business?.state}
          </p>
          {business?.gstin && (
            <p className="text-xs text-brand-muted mt-1 font-mono">
              GSTIN: {business.gstin}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/catalogue/sample">
            <Button variant="outline" size="sm">
              <Package className="w-4 h-4 mr-2" />
              Sample Catalogue (50 pcs)
            </Button>
          </Link>
          <Link href="/catalogue/bulk">
            <Button variant="primary" size="sm">
              <Boxes className="w-4 h-4 mr-2" />
              Bulk Catalogue (500+ pcs)
            </Button>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-lg border border-brand-border shadow-xs">
          <span className="text-xs text-brand-muted block mb-1">Company Orders</span>
          <span className="text-2xl font-bold font-mono text-brand-navy">
            {recentOrders.length}
          </span>
        </div>
        <div className="p-4 bg-white rounded-lg border border-brand-border shadow-xs">
          <span className="text-xs text-brand-muted block mb-1">Formal Quotations</span>
          <span className="text-2xl font-bold font-mono text-brand-gold">
            {quotationsCount}
          </span>
        </div>
        <div className="p-4 bg-white rounded-lg border border-brand-border shadow-xs">
          <span className="text-xs text-brand-muted block mb-1">In Production</span>
          <span className="text-2xl font-bold font-mono text-blue-700">
            {recentOrders.filter((o) => o.orderStatus === 'PRODUCTION_PROCESSING').length}
          </span>
        </div>
        <div className="p-4 bg-white rounded-lg border border-brand-border shadow-xs">
          <span className="text-xs text-brand-muted block mb-1">Account Standing</span>
          <span className="text-xs font-bold text-green-700 block mt-2">
            {isApproved ? 'VERIFIED B2B PARTNER' : 'PENDING'}
          </span>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="hover:border-brand-gold/50 transition-all">
          <CardHeader>
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 text-amber-700 flex items-center justify-center mb-3">
              <Package className="w-5 h-5" />
            </div>
            <CardTitle>50-Piece Sample Production</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-brand-muted leading-relaxed">
              Fast-track testing run of premium knitwear and corporate garments. Configured with
              flexible size and color distribution totaling exactly 50 pieces.
            </p>
            <Link
              href="/catalogue/sample"
              className="inline-flex items-center text-xs font-semibold text-brand-gold hover:text-brand-gold-dark"
            >
              Explore sample catalogue <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:border-brand-gold/50 transition-all">
          <CardHeader>
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-700 flex items-center justify-center mb-3">
              <Boxes className="w-5 h-5" />
            </div>
            <CardTitle>Volume Bulk Manufacturing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-brand-muted leading-relaxed">
              Industrial tiered pricing starting at 500 units MOQ. Direct factory pricing with
              volume scaling for 1,000, 2,500, and 5,000+ pieces.
            </p>
            <Link
              href="/catalogue/bulk"
              className="inline-flex items-center text-xs font-semibold text-brand-gold hover:text-brand-gold-dark"
            >
              Explore bulk catalogue <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:border-brand-gold/50 transition-all">
          <CardHeader>
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 text-purple-700 flex items-center justify-center mb-3">
              <Palette className="w-5 h-5" />
            </div>
            <CardTitle>Custom Tech Pack &amp; Inquiries</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-brand-muted leading-relaxed">
              Have specific Pantone shades, custom GSM compositions, or your own brand tech pack?
              Submit custom specifications for instant quotation.
            </p>
            <Link
              href="/custom-design"
              className="inline-flex items-center text-xs font-semibold text-brand-gold hover:text-brand-gold-dark"
            >
              Submit custom inquiry <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recent Orders</CardTitle>
            <Link
              href="/orders"
              className="text-xs font-semibold text-brand-gold hover:text-brand-gold-dark flex items-center"
            >
              View all orders <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {recentOrders.length === 0 ? (
            <div className="p-8 text-center text-brand-muted text-xs">
              No orders placed yet. Choose between our Sample (50 pcs) or Bulk (500+ pcs) catalogues.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-brand-surface-alt text-brand-navy uppercase font-semibold border-b border-brand-border">
                  <tr>
                    <th className="px-4 py-3">Order #</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Quantity</th>
                    <th className="px-4 py-3">Grand Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {recentOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-brand-surface-alt/40 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-brand-navy">
                        {ord.orderNumber}
                      </td>
                      <td className="px-4 py-3 text-brand-slate">
                        {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short'
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={ord.catalogueType === 'SAMPLE' ? 'gold' : 'neutral'}>
                          {ord.catalogueType}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold">{ord.totalQuantity} pcs</td>
                      <td className="px-4 py-3 font-mono font-bold text-brand-navy">
                        {formatINR(ord.grandTotal)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="neutral">{ord.orderStatus.replace(/_/g, ' ')}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/orders/${ord.id}`}>
                          <Button variant="outline" size="sm" className="h-6 text-xs">
                            View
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
