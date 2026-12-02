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
  QrCode,
  MessageSquare,
  Boxes,
  Palette
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatCard } from '@/components/portal/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatINR } from '@infiknit/shared';

interface OverviewStats {
  pendingBusinesses: number;
  approvedBusinesses: number;
  activeOrders: number;
  pendingQuotations: number;
  pendingPayments: number;
  totalProducts?: number;
  registeredBusinesses?: number;
  newEnquiries?: number;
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
    pendingPayments: 0,
    totalProducts: 20,
    registeredBusinesses: 0,
    newEnquiries: 0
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

  const totalProducts = stats.totalProducts ?? 20;
  const registeredBusinesses = (stats.pendingBusinesses || 0) + (stats.approvedBusinesses || 0);
  const newEnquiries = stats.pendingQuotations || 0;
  const pendingPayments = stats.pendingPayments || 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-brand-gold block">
            Factory Administration
          </span>
          <h1 className="text-2xl font-serif font-bold text-brand-navy">
            Operations &amp; Production Overview
          </h1>
          <p className="text-xs text-brand-slate font-light mt-0.5">
            Real-time industrial manufacturing metrics, client approvals &amp; payment controls.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchOverview} disabled={loading} className="text-xs border-brand-border">
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Data
          </Button>
          <Link href="/admin/orders">
            <Button variant="primary" size="sm" className="text-xs bg-[#101E30] hover:bg-brand-gold hover:text-brand-navy">
              <ShoppingCart className="w-3.5 h-3.5 mr-1.5" />
              Manage Orders
            </Button>
          </Link>
        </div>
      </div>

      {/* Section 5 Exact 4 Primary Dashboard StatCards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Products"
          value={loading ? '...' : totalProducts}
          subtitle="Published catalogue items"
          icon={<Package className="w-5 h-5" />}
        />
        <StatCard
          title="Registered Businesses"
          value={loading ? '...' : registeredBusinesses}
          subtitle={`${stats.pendingBusinesses} awaiting approval`}
          icon={<Building2 className="w-5 h-5" />}
        />
        <StatCard
          title="New Enquiries"
          value={loading ? '...' : newEnquiries}
          subtitle="Pending quotation review"
          icon={<MessageSquare className="w-5 h-5" />}
        />
        <StatCard
          title="Pending Payments"
          value={loading ? '...' : pendingPayments}
          subtitle="UTR verification queue"
          icon={<CreditCard className="w-5 h-5" />}
        />
      </div>

      {/* Action Shortcut Banner */}
      {stats.pendingBusinesses > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Clock className="w-6 h-6 text-amber-600 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-amber-900">
                {stats.pendingBusinesses} Business Registration
                {stats.pendingBusinesses > 1 ? 's' : ''} Awaiting Review
              </div>
              <div className="text-xs text-amber-800 font-light">
                Verify business structure, GSTIN, and identity before granting ordering access.
              </div>
            </div>
          </div>
          <Link href="/admin/businesses?status=PENDING_APPROVAL">
            <Button variant="primary" size="sm" className="bg-amber-700 hover:bg-amber-800 text-white text-xs">
              Review Businesses
            </Button>
          </Link>
        </div>
      )}

      {/* Enquiry Type Breakdown & Production Queue */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-5 bg-white border-brand-border rounded-xs shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-brand-gold">
              B2B Sample Calibration
            </span>
            <span className="text-xs font-mono font-bold px-2 py-0.5 bg-[#FAF5EB] text-brand-gold rounded-xs">
              50 Pcs Rule
            </span>
          </div>
          <h4 className="font-serif font-bold text-base text-brand-navy">Sample Orders Queue</h4>
          <p className="text-xs text-brand-slate font-light leading-relaxed">
            Pre-production fit &amp; fabric verification runs. All aggregate quantities strictly calibrated to exactly 50 pieces.
          </p>
          <div className="pt-2">
            <Link href="/admin/orders?type=SAMPLE" className="text-xs font-semibold text-brand-gold hover:underline flex items-center">
              <span>View Sample Orders</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>

        <Card className="p-5 bg-white border-brand-border rounded-xs shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-brand-gold">
              Commercial Volume
            </span>
            <span className="text-xs font-mono font-bold px-2 py-0.5 bg-brand-surface-alt text-brand-navy rounded-xs">
              500+ MOQ
            </span>
          </div>
          <h4 className="font-serif font-bold text-base text-brand-navy">Bulk Production Runs</h4>
          <p className="text-xs text-brand-slate font-light leading-relaxed">
            Industrial private label manufacturing orders with custom labels, wash care tags, and packaging slips.
          </p>
          <div className="pt-2">
            <Link href="/admin/orders?type=BULK" className="text-xs font-semibold text-brand-gold hover:underline flex items-center">
              <span>View Bulk Orders</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>

        <Card className="p-5 bg-white border-brand-border rounded-xs shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-brand-gold">
              Bespoke Tech Pack
            </span>
            <span className="text-xs font-mono font-bold px-2 py-0.5 bg-brand-surface-alt text-brand-navy rounded-xs">
              Custom CAD
            </span>
          </div>
          <h4 className="font-serif font-bold text-base text-brand-navy">Custom Design Briefs</h4>
          <p className="text-xs text-brand-slate font-light leading-relaxed">
            Vector artwork submissions requiring digital proof generation and customer lock-in before cutting.
          </p>
          <div className="pt-2">
            <Link href="/admin/quotations" className="text-xs font-semibold text-brand-gold hover:underline flex items-center">
              <span>Review Design Briefs</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Recent Orders & Registrations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Orders */}
        <Card className="border-brand-border bg-white rounded-xs shadow-xs overflow-hidden">
          <CardHeader className="p-5 border-b border-brand-border">
            <div className="flex items-center justify-between">
              <CardTitle className="font-serif text-lg text-brand-navy">Recent Orders</CardTitle>
              <Link href="/admin/orders" className="text-xs font-semibold text-brand-gold hover:underline flex items-center">
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {recentOrders.length === 0 ? (
              <div className="p-8 text-center text-xs text-brand-slate">No recent orders recorded.</div>
            ) : (
              <div className="divide-y divide-brand-border text-xs">
                {recentOrders.map((ord) => (
                  <div key={ord.id} className="p-4 flex items-center justify-between hover:bg-brand-surface-alt/40 transition-colors">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-brand-navy">{ord.orderNumber}</span>
                        <StatusBadge status={ord.catalogueType} />
                      </div>
                      <p className="text-[11px] text-brand-slate font-light">
                        {ord.business?.companyName} &bull; {ord.totalQuantity} pcs
                      </p>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="font-mono font-bold text-brand-navy">{formatINR(ord.grandTotal)}</div>
                      <StatusBadge status={ord.orderStatus} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Registrations */}
        <Card className="border-brand-border bg-white rounded-xs shadow-xs overflow-hidden">
          <CardHeader className="p-5 border-b border-brand-border">
            <div className="flex items-center justify-between">
              <CardTitle className="font-serif text-lg text-brand-navy">Recent Enquiries &amp; Clients</CardTitle>
              <Link href="/admin/businesses" className="text-xs font-semibold text-brand-gold hover:underline flex items-center">
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {recentBusinesses.length === 0 ? (
              <div className="p-8 text-center text-xs text-brand-slate">No registered businesses recorded.</div>
            ) : (
              <div className="divide-y divide-brand-border text-xs">
                {recentBusinesses.map((b) => (
                  <div key={b.id} className="p-4 flex items-center justify-between hover:bg-brand-surface-alt/40 transition-colors">
                    <div className="space-y-1">
                      <span className="font-semibold text-brand-navy block">{b.companyName}</span>
                      <p className="text-[11px] text-brand-slate font-light">
                        {b.city}, {b.state} &bull; {b.businessType?.replace('_', ' ')}
                      </p>
                    </div>
                    <StatusBadge status={b.verificationStatus} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
