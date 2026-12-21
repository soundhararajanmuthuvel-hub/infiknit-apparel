'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { X, Eye, EyeOff, CheckCircle2, ShieldCheck, Layers, Headphones } from 'lucide-react';

interface CreateAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateAccountModal: React.FC<CreateAccountModalProps> = ({ isOpen, onClose }) => {
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDuplicateError, setIsDuplicateError] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const getPasswordStrength = (pw: string) => {
    if (!pw) return { label: '', color: 'bg-gray-200', width: 'w-0' };
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    if (score <= 1) return { label: 'Weak', color: 'bg-red-500', width: 'w-1/4' };
    if (score === 2) return { label: 'Fair', color: 'bg-amber-500', width: 'w-2/4' };
    if (score === 3) return { label: 'Good', color: 'bg-emerald-500', width: 'w-3/4' };
    return { label: 'Strong', color: 'bg-emerald-700', width: 'w-full' };
  };

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsDuplicateError(false);
    setSuccessMsg(null);

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!agreedTerms) {
      setErrorMsg('Please agree to the Terms & Conditions and Privacy Policy.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          contactPerson: fullName.trim(),
          companyName: companyName.trim(),
          businessType: 'PRIVATE_LIMITED',
          email: email.trim(),
          phone: phone.trim(),
          password,
          gstNumber: gstNumber.trim() || undefined,
          addressLine1: 'To be updated',
          city: 'Tirupur',
          state: 'Tamil Nadu',
          postalCode: '641601',
          country: 'India'
        })
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        if (res.status === 409) {
          setIsDuplicateError(true);
          setErrorMsg('An account with these details already exists.');
        } else if (json.errors) {
          const firstErr = Object.values(json.errors).flat()[0] as string;
          setErrorMsg(firstErr || json.error || 'Please check your registration details.');
        } else {
          setErrorMsg(json.error || 'Registration failed. Please try again.');
        }
        return;
      }

      setSuccessMsg(
        'Your business account has been created and is awaiting admin approval.'
      );
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-[2px] animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-account-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-white rounded-lg shadow-2xl border border-brand-border grid grid-cols-1 md:grid-cols-12 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close registration modal"
          className="absolute top-3.5 right-3.5 z-10 p-1.5 rounded-full text-brand-slate hover:text-brand-navy hover:bg-brand-surface transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Column: Brand & Benefits (Desktop) */}
        <div className="hidden md:flex md:col-span-5 flex-col justify-between bg-[#101F30] text-[#F8F6F0] p-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold">
              InfiKnit Apparel
            </p>
            <h2 className="text-2xl font-bold mt-4 leading-snug">
              Build Your Business With InfiKnit
            </h2>
            <p className="text-xs text-gray-300 mt-2.5 leading-relaxed">
              Create your account and explore our wholesale apparel collection.
            </p>
          </div>

          <div className="space-y-4 my-8">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-brand-gold shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold">Premium Quality Apparel</p>
                <p className="text-[11px] text-gray-300">Export-grade knitwear &amp; corporate uniforms.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Layers className="w-5 h-5 text-brand-gold shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold">Flexible Sample &amp; Bulk Orders</p>
                <p className="text-[11px] text-gray-300">50-piece sample runs &amp; 500+ MOQ bulk production.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Headphones className="w-5 h-5 text-brand-gold shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold">Dedicated Business Support</p>
                <p className="text-[11px] text-gray-300">End-to-end manufacturing &amp; dispatch tracking.</p>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-gray-400">
            Tirupur, Tamil Nadu • B2B Manufacturing Partner
          </p>
        </div>

        {/* Right Column: Registration Form */}
        <div className="md:col-span-7 p-5 sm:p-8 bg-white">
          <div className="md:hidden mb-4 pb-3 border-b border-brand-border">
            <p className="text-[10px] font-bold uppercase tracking-widest text-brand-gold">InfiKnit Apparel</p>
          </div>

          <h3 id="create-account-modal-title" className="text-xl font-bold text-brand-navy">
            Create Your Account
          </h3>
          <p className="text-xs text-brand-slate mt-1">
            Join InfiKnit Apparel and get started.
          </p>

          {successMsg ? (
            <div className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded-md space-y-3">
              <div className="flex items-start gap-2.5 text-emerald-800">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <p className="text-xs leading-relaxed font-medium">{successMsg}</p>
              </div>
              <div className="pt-2">
                <Link
                  href="/login"
                  onClick={onClose}
                  className="inline-block text-xs font-bold text-brand-navy underline hover:text-brand-gold"
                >
                  Go to Sign In →
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-sm space-y-1.5">
                  <p>{errorMsg}</p>
                  {isDuplicateError && (
                    <Link
                      href="/login"
                      onClick={onClose}
                      className="inline-block font-bold text-brand-navy underline hover:text-brand-gold"
                    >
                      Go to Sign In →
                    </Link>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-brand-navy mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Rajesh Kumar"
                    className="w-full px-3 py-2 text-xs text-brand-navy bg-white border border-brand-border rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-brand-navy mb-1">Business Name *</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Apex Apparels Pvt Ltd"
                    className="w-full px-3 py-2 text-xs text-brand-navy bg-white border border-brand-border rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-brand-navy mb-1">Business Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="procurement@company.in"
                    className="w-full px-3 py-2 text-xs text-brand-navy bg-white border border-brand-border rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-brand-navy mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 text-xs text-brand-navy bg-white border border-brand-border rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-brand-navy mb-1">Password *</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      className="w-full px-3 py-2 pr-8 text-xs text-brand-navy bg-white border border-brand-border rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-2 text-brand-slate hover:text-brand-navy"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  {password && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 h-1 bg-gray-200 rounded-full overflow-hidden">
                        <div className={`h-full ${strength.color} ${strength.width} transition-all`} />
                      </div>
                      <span className="text-[10px] text-brand-slate font-medium">{strength.label}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-brand-navy mb-1">Confirm Password *</label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full px-3 py-2 pr-8 text-xs text-brand-navy bg-white border border-brand-border rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-2.5 top-2 text-brand-slate hover:text-brand-navy"
                    >
                      {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-brand-navy mb-1">GSTIN (Optional)</label>
                <input
                  type="text"
                  value={gstNumber}
                  onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. 33AAAAA0000A1Z5"
                  className="w-full px-3 py-2 text-xs text-brand-navy bg-white border border-brand-border rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
                />
              </div>

              <label className="flex items-start gap-2 text-[11px] text-brand-slate cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="mt-0.5 rounded border-brand-border text-brand-navy focus:ring-brand-gold"
                />
                <span>
                  I agree to the{' '}
                  <Link href="/terms" onClick={onClose} className="underline text-brand-navy">
                    Terms &amp; Conditions
                  </Link>{' '}
                  and{' '}
                  <Link href="/privacy" onClick={onClose} className="underline text-brand-navy">
                    Privacy Policy
                  </Link>.
                </span>
              </label>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 bg-[#101F30] hover:bg-[#192D44] text-white text-xs font-bold rounded-sm transition-colors disabled:opacity-60"
              >
                {isSubmitting ? 'Creating Account...' : 'Create Account'}
              </button>

              <div className="pt-2 border-t border-brand-border text-center space-y-2">
                <p className="text-xs text-brand-slate">Already have an account?</p>
                <Link
                  href="/login"
                  onClick={onClose}
                  className="inline-block w-full py-2 px-4 border border-[#101F30] text-[#101F30] hover:bg-[#101F30] hover:text-white text-xs font-bold rounded-sm transition-colors"
                >
                  Sign In
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
