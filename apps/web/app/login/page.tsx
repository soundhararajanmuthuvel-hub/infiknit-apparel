'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, ArrowRight, Lock, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Alert } from '@/components/ui/Alert';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
        if (data.data.role === 'SUPER_ADMIN' || data.data.role === 'PRODUCTION_MANAGER' || data.data.role === 'SALES_ADMIN') {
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
    <div className="max-w-md mx-auto px-4 py-16 sm:py-24 space-y-8">
      <div className="space-y-2 text-center">
        <div className="w-12 h-12 rounded-full bg-[#FAF5EB] text-brand-gold flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5 text-brand-gold" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-brand-navy tracking-tight">
          Client &amp; Admin Sign In
        </h1>
        <p className="text-xs sm:text-sm text-brand-slate">
          Access your B2B order portal, design proofs, and quotations.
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

      <div className="p-8 bg-brand-surface border border-brand-border rounded-sm shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Business Email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="admin@company.com"
            required
            autoComplete="email"
          />

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                Password
              </label>
              <Link href="/forgot-password" className="text-xs text-brand-slate hover:text-brand-navy">
                Forgot password?
              </Link>
            </div>
            <Input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full justify-center"
            isLoading={isLoading}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            Sign In
          </Button>

          <div className="pt-4 border-t border-brand-border text-center text-xs text-brand-slate">
            Don&apos;t have a verified business account?{' '}
            <Link href="/register" className="text-brand-navy font-semibold underline hover:text-brand-gold">
              Apply here
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
