'use client';

import React, { useEffect, useState } from 'react';
import { Building2, ShieldCheck } from 'lucide-react';

export default function BusinessProfilePage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/v1/auth/me', { cache: 'no-store' });
        const json = await res.json();
        if (!res.ok || !json.success) {
          setError(json.error || 'Failed to load business profile.');
        } else {
          setUser(json.data);
        }
      } catch {
        setError('Network error loading business profile.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div className="p-6 text-sm text-brand-slate">Loading Business Profile...</div>;
  if (error || !user) return <div className="p-6 text-sm text-red-600">{error || 'Unable to load profile.'}</div>;

  const biz = user.business;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="border-b border-brand-border pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-brand-navy flex items-center gap-2">
            <Building2 className="w-5 h-5 text-brand-gold" />
            Business Profile
          </h1>
          <p className="text-xs text-brand-slate mt-1">
            Verified B2B company registration and billing details.
          </p>
        </div>
        {biz?.verificationStatus && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
            <ShieldCheck className="w-3.5 h-3.5" />
            {biz.verificationStatus}
          </span>
        )}
      </div>

      {!biz ? (
        <div className="p-4 bg-brand-surface border border-brand-border rounded-sm text-xs text-brand-slate">
          No business profile associated with this account.
        </div>
      ) : (
        <div className="bg-white border border-brand-border p-6 rounded-sm grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <p className="text-brand-slate">Company Name</p>
            <p className="font-semibold text-brand-navy mt-0.5">{biz.companyName}</p>
          </div>
          <div>
            <p className="text-brand-slate">GSTIN</p>
            <p className="font-semibold text-brand-navy mt-0.5">{biz.gstin || 'Not provided'}</p>
          </div>
          <div>
            <p className="text-brand-slate">Business Type</p>
            <p className="font-semibold text-brand-navy mt-0.5">{biz.businessType || 'N/A'}</p>
          </div>
          <div>
            <p className="text-brand-slate">Primary Contact</p>
            <p className="font-semibold text-brand-navy mt-0.5">{user.fullName} ({user.email})</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-brand-slate">Registered Address</p>
            <p className="font-semibold text-brand-navy mt-0.5">
              {[biz.addressLine1, biz.addressLine2, biz.city, biz.state, biz.postalCode, biz.country]
                .filter(Boolean)
                .join(', ')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
