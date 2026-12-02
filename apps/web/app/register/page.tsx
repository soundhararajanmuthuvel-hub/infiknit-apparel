'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ShieldCheck, ArrowRight, CheckCircle2, Sparkles, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Alert } from '@/components/ui/Alert';

const BUSINESS_TYPES = [
  { value: 'PRIVATE_LIMITED', label: 'Private Limited Company (Pvt Ltd)' },
  { value: 'LLP', label: 'Limited Liability Partnership (LLP)' },
  { value: 'PROPRIETORSHIP', label: 'Sole Proprietorship' },
  { value: 'PARTNERSHIP', label: 'Partnership Firm' },
  { value: 'OTHER', label: 'Other Commercial Entity' }
];

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    companyName: '',
    gstin: '',
    businessType: 'PRIVATE_LIMITED',
    contactPerson: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India'
  });

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [isSuccess, setIsSuccess] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{ companyName?: string } | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setErrors({});

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage('Passwords do not match');
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.errors) {
          setErrors(data.errors);
        }
        setErrorMessage(data.error || 'Registration failed. Please check form inputs.');
      } else {
        setIsSuccess(true);
        setSuccessInfo(data.data);
      }
    } catch {
      setErrorMessage('A network error occurred during registration. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 sm:py-24">
        <div className="p-8 sm:p-12 bg-white border border-brand-border rounded-xs text-center space-y-6 shadow-sm">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto border border-emerald-200">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-serif text-brand-navy">
              Application Under Review
            </h2>
            <p className="text-sm text-brand-slate max-w-lg mx-auto font-light">
              Your business application for <strong>{successInfo?.companyName || 'your company'}</strong> has been registered successfully.
            </p>
          </div>

          <Alert variant="info" title="Admin Verification Gate">
            InfiKnit Apparel serves businesses only. Our administration team manually reviews each registration against corporate credentials. You will receive an official approval notification by email once your account is activated.
          </Alert>

          <div className="pt-4 flex flex-col sm:flex-row justify-center gap-3">
            <Link href="/login">
              <Button variant="primary" size="md" className="w-full sm:w-auto">
                Proceed to Login Page
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline" size="md" className="w-full sm:w-auto">
                Return to Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      {/* Header Banner */}
      <div className="space-y-3 border-b border-brand-border pb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FAF5EB] text-[#8C6B28] border border-[#E8D5B5] rounded-xs text-xs font-semibold uppercase tracking-wider">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>B2B Commercial Onboarding</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-serif text-brand-navy">
          Apply for a Business Account
        </h1>
        <p className="text-xs sm:text-sm text-brand-slate max-w-2xl font-light leading-relaxed">
          Access commercial bulk manufacturing, sample orders of 50 pieces, digital design proof approvals, and milestone invoicing. Verified corporate entities only.
        </p>
      </div>

      {errorMessage && (
        <Alert variant="error" title="Registration Error">
          {errorMessage}
        </Alert>
      )}

      <div className="p-6 sm:p-10 bg-white border border-brand-border rounded-xs shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Section 1: Business Credentials */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-brand-border pb-2">
              <Building2 className="w-4 h-4 text-brand-gold" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-brand-navy">
                1. Enterprise Identity
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Registered Company / Business Name"
                name="companyName"
                value={formData.companyName}
                onChange={handleChange}
                placeholder="e.g. Apex Retail Private Limited"
                required
                error={errors.companyName?.[0]}
              />
              <Input
                label="GSTIN (Goods & Services Tax ID)"
                name="gstin"
                value={formData.gstin}
                onChange={handleChange}
                placeholder="e.g. 33AAAAA0000A1Z5"
                error={errors.gstin?.[0]}
                helperText="15-character corporate tax registration number"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Business Legal Structure"
                name="businessType"
                value={formData.businessType}
                onChange={handleChange}
                options={BUSINESS_TYPES}
                required
                error={errors.businessType?.[0]}
              />
              <Input
                label="Authorized Procurement Contact"
                name="contactPerson"
                value={formData.contactPerson}
                onChange={handleChange}
                placeholder="e.g. Ananya Patel (Head of Sourcing)"
                required
                error={errors.contactPerson?.[0]}
              />
            </div>
          </div>

          {/* Section 2: Account Login Credentials */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-brand-navy border-b border-brand-border pb-2">
              2. Client Portal Credentials
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Corporate Business Email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="sourcing@company.com"
                required
                error={errors.email?.[0]}
                helperText="Used for quotation alerts, order proofs, and invoices."
              />
              <Input
                label="Contact Phone Number"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                required
                error={errors.phone?.[0]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Account Password"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Min 8 characters, letters & symbols"
                required
                error={errors.password?.[0]}
              />
              <Input
                label="Confirm Password"
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter password"
                required
              />
            </div>
          </div>

          {/* Section 3: Registered Business Address */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-brand-navy border-b border-brand-border pb-2">
              3. Registered Tax &amp; Billing Address
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Address Line 1"
                name="addressLine1"
                value={formData.addressLine1}
                onChange={handleChange}
                placeholder="Industrial Area, Street Address"
                required
                error={errors.addressLine1?.[0]}
              />
              <Input
                label="Address Line 2 (Optional)"
                name="addressLine2"
                value={formData.addressLine2}
                onChange={handleChange}
                placeholder="Suite, Floor, Landmark"
                error={errors.addressLine2?.[0]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="City"
                name="city"
                value={formData.city}
                onChange={handleChange}
                placeholder="e.g. Tirupur / Bengaluru"
                required
                error={errors.city?.[0]}
              />
              <Input
                label="State"
                name="state"
                value={formData.state}
                onChange={handleChange}
                placeholder="e.g. Tamil Nadu"
                required
                error={errors.state?.[0]}
              />
              <Input
                label="Postal PIN Code"
                name="postalCode"
                value={formData.postalCode}
                onChange={handleChange}
                placeholder="641601"
                required
                error={errors.postalCode?.[0]}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-brand-border flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-brand-slate">
              Already registered?{' '}
              <Link href="/login" className="text-brand-navy font-semibold underline hover:text-brand-gold">
                Sign in to your client account
              </Link>
            </p>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Submit Business Application
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
