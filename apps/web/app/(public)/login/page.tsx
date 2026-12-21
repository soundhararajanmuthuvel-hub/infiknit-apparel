'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ShieldCheck, ArrowRight, Lock, Eye, EyeOff, CheckCircle2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Alert } from '@/components/ui/Alert';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingNotice, setPendingNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setPendingNotice(null);

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.status === 'PENDING_APPROVAL') {
          setPendingNotice(data.error);
        } else {
          setErrorMessage(data.error || 'Authentication failed. Please check credentials.');
        }
      } else {
        // Successful login
        if (
          data.data.role === 'SUPER_ADMIN' ||
          data.data.role === 'PRODUCTION_MANAGER' ||
          data.data.role === 'SALES_ADMIN'
        ) {
          router.push('/admin');
        } else {
          router.push('/dashboard');
        }
      }
    } catch {
      setErrorMessage('Network error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-stretch bg-brand-canvas">
      {/* Left Column: Brand Showcase (Hidden on small screens) */}
      <div className="hidden lg:flex lg:w-1/2 bg-brand-navy text-brand-canvas p-12 lg:p-16 flex-col justify-between relative overflow-hidden border-r border-brand-navy-light">
        <div className="absolute inset-0 bg-[radial-gradient(#C59B4B_1px,transparent_1px)] [background-size:24px_24px] opacity-10 pointer-events-none" />
        <div className="relative z-10 space-y-6">
          <Link href="/" className="inline-block">
            <div className="relative w-44 h-12">
              <Image
                src="/brand/logo.png"
                alt="InfiKnit Apparel Logo"
                width={176}
                height={48}
                className="object-contain invert mix-blend-screen"
                priority
              />
            </div>
          </Link>

          <div className="space-y-3 pt-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FAF5EB]/10 text-brand-gold border border-brand-gold/30 rounded-xs text-xs font-semibold tracking-wider uppercase">
              <Sparkles className="w-3.5 h-3.5 text-brand-gold" />
              <span>B2B Commercial Client Portal</span>
            </div>
            <h2 className="text-3xl lg:text-4xl font-serif text-brand-canvas leading-tight">
              Bespoke Manufacturing &amp; <br />
              <span className="italic font-normal text-brand-gold">Production Tracking.</span>
            </h2>
            <p className="text-sm text-brand-canvas/70 max-w-md leading-relaxed font-light">
              Log in to review design proof approvals, monitor production milestones, download VAT/GST invoices, and manage 50/50 payment releases.
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-4 pt-12 border-t border-brand-canvas/10 text-xs text-brand-canvas/80">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-brand-gold flex-shrink-0" />
            <span>Design Proof Approval Gate with PDF generation</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-brand-gold flex-shrink-0" />
            <span>Milestone 50% Advance &amp; 50% Balance tracking</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-brand-gold flex-shrink-0" />
            <span>Strict manual UPI UTR verification &amp; dispatch gate</span>
          </div>
        </div>
      </div>

      {/* Right Column: Sign In Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-16">
        <div className="w-full max-w-md space-y-8">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xs bg-[#FAF5EB] text-brand-gold flex items-center justify-center border border-[#E8D5B5]">
              <Lock className="w-5 h-5 text-brand-gold" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif text-brand-navy">
              Sign In to Your Account
            </h1>
            <p className="text-xs sm:text-sm text-brand-slate">
              Enter your verified business credentials to access orders and quotes.
            </p>
          </div>

          {pendingNotice && (
            <Alert variant="warning" title="Account Pending Approval">
              {pendingNotice}
            </Alert>
          )}

          {errorMessage && (
            <Alert variant="error" title="Sign In Error">
              {errorMessage}
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-5 bg-white p-6 sm:p-8 border border-brand-border rounded-xs shadow-xs">
            <Input
              label="Business Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="buyer@company.com"
              required
              autoComplete="email"
            />

            <div className="space-y-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                Password
              </label>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-slate hover:text-brand-navy"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex justify-end pt-1">
                <Link href="/forgot-password" className="text-xs font-semibold text-brand-navy hover:text-brand-gold underline">
                  Forgot Password?
                </Link>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full justify-center font-medium"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Sign In to Portal
            </Button>

            <div className="pt-4 border-t border-brand-border text-center text-xs text-brand-slate">
              Don&apos;t have a verified business account?{' '}
              <Link href="/register" className="text-brand-navy font-semibold underline hover:text-brand-gold">
                Apply for onboarding
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
