'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, ArrowRight, CheckCircle2 } from 'lucide-react';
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
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => {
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
        <div className="p-8 bg-brand-surface border border-brand-border rounded-sm text-center space-y-6 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-semibold text-brand-navy">
              Application Under Review
            </h2>
            <p className="text-sm text-brand-slate max-w-lg mx-auto">
              Your business application for <strong>{successInfo?.companyName || 'your company'}</strong> has been registered successfully.
            </p>
          </div>

          <Alert variant="info" title="Admin Verification Gate">
            InfiKnit Apparel serves businesses only. Our administration team manually reviews each registration against corporate credentials. You will receive an official approval notification by email once your account is activated.
          </Alert>

          <div className="pt-4 flex justify-center gap-4">
            <Link href="/login">
              <Button variant="primary" size="md">
                Proceed to Login Page
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline" size="md">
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
      <div className="space-y-3 text-center sm:text-left">
        <div className="inline-flex items-center gap-2 px-2.5 py-0.5 bg-[#FAF5EB] text-[#8C6B28] border border-[#E8D5B5] rounded-xs text-xs font-semibold uppercase tracking-wider">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Business Account Application</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold text-brand-navy tracking-tight">
          Register Your Business Account
        </h1>
        <p className="text-sm text-brand-slate max-w-2xl">
          Registration is required for custom garment manufacturing, quotation requests, and sample orders. Accounts are verified by our team before ordering access is granted.
        </p>
      </div>

      {errorMessage && (
        <Alert variant="error" title="Registration Error">
          {errorMessage}
        </Alert>
      )}

      <div className="p-8 bg-brand-surface border border-brand-border rounded-sm shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Company Details */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-brand-navy border-b border-brand-border pb-2">
              1. Business Credentials
            </h3>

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
                label="GSTIN (Optional / Recommended)"
                name="gstin"
                value={formData.gstin}
                onChange={handleChange}
                placeholder="e.g. 33AAAAA0000A1Z5"
                error={errors.gstin?.[0]}
                helperText="15-character Goods & Services Tax Identification Number"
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
                label="Primary Contact Person"
                name="contactPerson"
                value={formData.contactPerson}
                onChange={handleChange}
                placeholder="e.g. Ananya Patel (Procurement Head)"
                required
                error={errors.contactPerson?.[0]}
              />
            </div>
          </div>

          {/* Account Login Credentials */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-brand-navy border-b border-brand-border pb-2">
              2. Account Login
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Official Business Email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="procurement@company.com"
                required
                error={errors.email?.[0]}
                helperText="Used for approval notifications, quotations and order status."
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
                placeholder="Min 8 chars, uppercase, number & symbol"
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

          {/* Billing & Registered Address */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-brand-navy border-b border-brand-border pb-2">
              3. Registered Business Address
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Address Line 1"
                name="addressLine1"
                value={formData.addressLine1}
                onChange={handleChange}
                placeholder="Building, Street, Industrial Area"
                required
                error={errors.addressLine1?.[0]}
              />
              <Input
                label="Address Line 2 (Optional)"
                name="addressLine2"
                value={formData.addressLine2}
                onChange={handleChange}
                placeholder="Unit / Suite / Landmark"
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
              Submit Application
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
