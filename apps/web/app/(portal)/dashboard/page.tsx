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
  FileText
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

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

export default function CustomerDashboardPage() {
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMe() {
      try {
        const res = await fetch('/api/v1/auth/me');
        if (res.ok) {
          const json = await res.json();
          setUser(json.data);
        }
      } catch (e) {
        console.error('Failed to fetch user data', e);
      } finally {
        setLoading(false);
      }
    }
    fetchMe();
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
      <div className="bg-white rounded-lg border border-brand-border p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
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
            <CardTitle>Custom Tech Pack & Inquiries</CardTitle>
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

      {/* Account Verification Details Card */}
      <Card>
        <CardHeader>
          <CardTitle>Business Registration & Verification Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div className="p-3 bg-canvas rounded border border-brand-border">
              <span className="text-brand-muted block mb-1">Company Legal Name</span>
              <span className="font-semibold text-brand-navy">
                {business?.companyName || 'N/A'}
              </span>
            </div>
            <div className="p-3 bg-canvas rounded border border-brand-border">
              <span className="text-brand-muted block mb-1">Business Structure</span>
              <span className="font-semibold text-brand-navy">
                {business?.businessType?.replace('_', ' ') || 'N/A'}
              </span>
            </div>
            <div className="p-3 bg-canvas rounded border border-brand-border">
              <span className="text-brand-muted block mb-1">GSTIN Number</span>
              <span className="font-semibold text-brand-navy font-mono">
                {business?.gstin || 'Unregistered / Exempt'}
              </span>
            </div>
            <div className="p-3 bg-canvas rounded border border-brand-border">
              <span className="text-brand-muted block mb-1">Platform Ordering Status</span>
              <span
                className={`font-semibold ${
                  isApproved ? 'text-green-700' : 'text-amber-700'
                }`}
              >
                {isApproved ? 'Active & Approved' : 'Pending Verification'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
