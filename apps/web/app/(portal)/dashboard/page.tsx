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
  CreditCard,
  FileCheck,
  Receipt
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatCard } from '@/components/portal/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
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
  const [hasNewQuotation, setHasNewQuotation] = useState<boolean>(false);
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
          const list = json.data || [];
          setQuotationsCount(list.length);
          setHasNewQuotation(
            list.some((q: any) => q.status === 'SENT' || q.status === 'SENT_TO_CLIENT')
          );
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
      <div className="py-16 flex justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-gold" />
      </div>
    );
  }

  const business = user?.business;
  const isApproved = business?.verificationStatus === 'APPROVED';

  // Section 4 Exact 4 Overview Metrics
  const activeQuotations = quotationsCount;
  const ordersInProduction = recentOrders.filter(
    (o) => o.orderStatus === 'PRODUCTION_PROCESSING' || o.orderStatus === 'ADVANCE_PAID'
  ).length;
  const pendingPayments = recentOrders.filter(
    (o) =>
      o.orderStatus === 'ADVANCE_PAYMENT_PENDING' ||
      o.orderStatus === 'BALANCE_PAYMENT_PENDING' ||
      o.paymentStatus === 'ADVANCE_PENDING' ||
      o.paymentStatus === 'BALANCE_PENDING'
  ).length;
  const totalOrders = recentOrders.length;

  return (
    <div className="space-y-8">
      {/* Welcome & Account Standing Banner */}
      <div className="bg-white rounded-xs border border-brand-border p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-serif font-bold text-brand-navy">
              Welcome, {user?.fullName || 'Partner'}
            </h1>
            <StatusBadge status={business?.verificationStatus || 'PENDING'} />
          </div>
          <p className="text-xs text-brand-slate">
            {business?.companyName} &bull; {business?.businessType?.replace('_', ' ')} &bull;{' '}
            {business?.city}, {business?.state}
          </p>
          {business?.gstin && (
            <p className="text-[11px] text-brand-slate font-mono">
              GSTIN: {business.gstin}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/catalogue/sample">
            <Button variant="outline" size="sm" className="text-xs">
              <Package className="w-3.5 h-3.5 mr-1.5 text-brand-gold" />
              Sample (50 pcs)
            </Button>
          </Link>
          <Link href="/catalogue/bulk">
            <Button variant="primary" size="sm" className="text-xs bg-[#101E30] hover:bg-brand-gold hover:text-brand-navy">
              <Boxes className="w-3.5 h-3.5 mr-1.5" />
              Bulk (500+ MOQ)
            </Button>
          </Link>
        </div>
      </div>

      {hasNewQuotation && (
        <div className="p-4 bg-brand-gold/10 border border-brand-gold rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs font-semibold text-brand-navy">
            You have received a new quotation from InfiKnit Apparel.
          </p>
          <Link href="/quotations" className="text-xs font-bold text-brand-navy underline hover:text-brand-gold whitespace-nowrap">
            View My Quotations →
          </Link>
        </div>
      )}

      {/* 4 Section 4 Exact Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Active Quotations"
          value={activeQuotations}
          subtitle="Formal custom pricing quotes"
          icon={<FileText className="w-5 h-5" />}
        />
        <StatCard
          title="Orders in Production"
          value={ordersInProduction}
          subtitle="Active manufacturing queue"
          icon={<Package className="w-5 h-5" />}
        />
        <StatCard
          title="Pending Payments"
          value={pendingPayments}
          subtitle="Awaiting UTR submission / verify"
          icon={<CreditCard className="w-5 h-5" />}
        />
        <StatCard
          title="Total Orders"
          value={totalOrders}
          subtitle="Historical sample &amp; bulk runs"
          icon={<Boxes className="w-5 h-5" />}
        />
      </div>

      {/* Quick Action Navigation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="hover:border-brand-gold transition-all shadow-xs p-5 bg-white space-y-3">
          <div className="w-9 h-9 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center">
            <Package className="w-5 h-5 text-brand-gold" />
          </div>
          <h4 className="font-serif font-bold text-base text-brand-navy">50-Piece Sample Production</h4>
          <p className="text-xs text-brand-slate leading-relaxed font-light">
            Fast-track pattern calibration run across sizing blocks. Total quantity across all variants must equal exactly 50 pieces.
          </p>
          <div className="pt-2">
            <Link
              href="/catalogue/sample"
              className="inline-flex items-center text-xs font-semibold text-brand-gold hover:underline"
            >
              <span>Explore sample catalogue</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>

        <Card className="hover:border-brand-gold transition-all shadow-xs p-5 bg-white space-y-3">
          <div className="w-9 h-9 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center">
            <Boxes className="w-5 h-5 text-brand-gold" />
          </div>
          <h4 className="font-serif font-bold text-base text-brand-navy">Volume Bulk Manufacturing</h4>
          <p className="text-xs text-brand-slate leading-relaxed font-light">
            Direct mill pricing with volume scale schedules starting at 500 pieces MOQ. Includes custom labels and packaging.
          </p>
          <div className="pt-2">
            <Link
              href="/catalogue/bulk"
              className="inline-flex items-center text-xs font-semibold text-brand-gold hover:underline"
            >
              <span>Explore bulk catalogue</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>

        <Card className="hover:border-brand-gold transition-all shadow-xs p-5 bg-white space-y-3">
          <div className="w-9 h-9 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center">
            <Palette className="w-5 h-5 text-brand-gold" />
          </div>
          <h4 className="font-serif font-bold text-base text-brand-navy">Custom Tech Pack &amp; Inquiries</h4>
          <p className="text-xs text-brand-slate leading-relaxed font-light">
            Submit custom Pantone shades, specialized knit GSM blends, or vector artwork for bespoke pre-production quotation.
          </p>
          <div className="pt-2">
            <Link
              href="/custom-design"
              className="inline-flex items-center text-xs font-semibold text-brand-gold hover:underline"
            >
              <span>Submit custom inquiry</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Recent Orders & Status Table */}
      <Card className="border-brand-border bg-white rounded-xs shadow-xs overflow-hidden">
        <CardHeader className="p-5 border-b border-brand-border">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <CardTitle className="font-serif text-lg text-brand-navy">Recent Order Pipeline</CardTitle>
              <CardDescription className="text-xs text-brand-slate">
                Live status tracking, proof reviews, invoice settlements, and consignment telemetry.
              </CardDescription>
            </div>
            <Link
              href="/orders"
              className="text-xs font-semibold text-brand-gold hover:underline flex items-center"
            >
              <span>View all orders</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {recentOrders.length === 0 ? (
            <div className="p-10 text-center text-brand-slate text-xs space-y-2">
              <p>No orders placed yet.</p>
              <p className="text-brand-slate/70">
                Choose between our Sample (50 pcs) or Bulk (500+ MOQ) catalogues to begin production.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-brand-surface-alt text-brand-navy uppercase font-mono font-semibold border-b border-brand-border text-[11px]">
                  <tr>
                    <th className="px-5 py-3">Order #</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Quantity</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {recentOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-brand-surface-alt/50 transition-colors">
                      <td className="px-5 py-3.5 font-mono font-bold text-brand-navy">
                        {ord.orderNumber}
                      </td>
                      <td className="px-5 py-3.5 text-brand-slate">
                        {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={ord.catalogueType} />
                      </td>
                      <td className="px-5 py-3.5 font-mono font-semibold">{ord.totalQuantity} pcs</td>
                      <td className="px-5 py-3.5 font-mono font-bold text-brand-navy">
                        {formatINR(ord.grandTotal)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={ord.orderStatus} />
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <Link href={`/orders/${ord.id}`}>
                          <Button variant="outline" size="sm" className="h-7 text-xs border-brand-border">
                            Track Order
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
