'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export default function ResellerRegisterPage() {
  const [form, setForm] = useState({
    businessName: '',
    contactPerson: '',
    email: '',
    phone: '',
    addressLine1: '',
    city: '',
    state: '',
    postalCode: '',
    gstin: '',
    businessType: 'RESELLER',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/v1/reseller/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: 'error', message: json.error || 'Registration failed.' });
      } else {
        setFeedback({ type: 'success', message: json.message });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Network error.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#101F30]">Reseller Partner Registration</h1>
        <p className="text-sm text-gray-600 mt-1">Apply for wholesale reseller access. Accounts require admin approval.</p>
      </div>

      {feedback && (
        <div className={`p-4 rounded-lg border text-sm ${feedback.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          {feedback.message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border rounded-xl p-6 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input required placeholder="Business Name *" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="border rounded px-3 py-2 text-sm" />
        <input required placeholder="Contact Person *" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="border rounded px-3 py-2 text-sm" />
        <input required type="email" placeholder="Email Address *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="border rounded px-3 py-2 text-sm" />
        <input required placeholder="Mobile Number *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="border rounded px-3 py-2 text-sm" />
        <input required placeholder="Business Address *" value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} className="border rounded px-3 py-2 text-sm sm:col-span-2" />
        <input required placeholder="City *" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="border rounded px-3 py-2 text-sm" />
        <input required placeholder="State *" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="border rounded px-3 py-2 text-sm" />
        <input required placeholder="PIN Code *" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} className="border rounded px-3 py-2 text-sm" />
        <input placeholder="GSTIN (Optional)" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} className="border rounded px-3 py-2 text-sm" />
        <input required type="password" minLength={8} placeholder="Password (min 8 chars) *" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="border rounded px-3 py-2 text-sm sm:col-span-2" />
        <div className="sm:col-span-2 flex items-center justify-between pt-2">
          <Link href="/login" className="text-sm text-[#101F30] underline">Already registered? Sign in</Link>
          <Button type="submit" disabled={loading} className="bg-[#101F30] text-white">
            {loading ? 'Submitting...' : 'Submit Application'}
          </Button>
        </div>
      </form>
    </div>
  );
}
