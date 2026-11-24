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
  ArrowRight
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export default function AdminOverviewPage() {
  const [stats, setStats] = useState({
    totalBusinesses: 0,
    pendingBusinesses: 0,
    approvedBusinesses: 0,
    rejectedBusinesses: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const [allRes, pendingRes, approvedRes, rejectedRes] = await Promise.all([
          fetch('/api/v1/admin/businesses?limit=1'),
          fetch('/api/v1/admin/businesses?status=PENDING_APPROVAL&limit=1'),
          fetch('/api/v1/admin/businesses?status=APPROVED&limit=1'),
          fetch('/api/v1/admin/businesses?status=REJECTED&limit=1')
        ]);

        const [allData, pendingData, approvedData, rejectedData] = await Promise.all([
          allRes.json(),
          pendingRes.json(),
          approvedRes.json(),
          rejectedRes.json()
        ]);

        setStats({
          totalBusinesses: allData.data?.pagination?.total || 0,
          pendingBusinesses: pendingData.data?.pagination?.total || 0,
          approvedBusinesses: approvedData.data?.pagination?.total || 0,
          rejectedBusinesses: rejectedData.data?.pagination?.total || 0
        });
      } catch (err) {
        console.error('Failed to load overview stats', err);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-heading font-bold text-brand-navy">
          Operations Overview
        </h1>
        <p className="text-xs sm:text-sm text-brand-muted mt-1">
          Real-time enterprise dashboard & business verification control
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-brand-muted uppercase tracking-wider">
                Pending Approvals
              </div>
              <div className="text-2xl font-bold text-amber-600 mt-1">
                {loading ? '...' : stats.pendingBusinesses}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-brand-muted uppercase tracking-wider">
                Approved Businesses
              </div>
              <div className="text-2xl font-bold text-green-600 mt-1">
                {loading ? '...' : stats.approvedBusinesses}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-green-500/10 text-green-600 flex items-center justify-center">
              <CheckCircle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-brand-muted uppercase tracking-wider">
                Rejected Registrations
              </div>
              <div className="text-2xl font-bold text-red-600 mt-1">
                {loading ? '...' : stats.rejectedBusinesses}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-red-500/10 text-red-600 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-brand-muted uppercase tracking-wider">
                Total Registered Clients
              </div>
              <div className="text-2xl font-bold text-brand-navy mt-1">
                {loading ? '...' : stats.totalBusinesses}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-brand-navy/10 text-brand-navy flex items-center justify-center">
              <Building2 className="w-5 h-5" />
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
                {stats.pendingBusinesses} Business Registration{stats.pendingBusinesses > 1 ? 's' : ''} Awaiting Review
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
    </div>
  );
}
