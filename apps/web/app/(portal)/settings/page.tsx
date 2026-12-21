'use client';

import React, { useEffect, useState } from 'react';
import { Settings, Pencil, CheckCircle2 } from 'lucide-react';

export default function PortalSettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [otpPending, setOtpPending] = useState(false);
  const [otp, setOtp] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const loadProfile = async () => {
    try {
      const res = await fetch('/api/v1/auth/me', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to load account settings.');
      } else {
        setUser(json.data);
        setFullName(json.data.fullName || '');
        setPhone(json.data.phone || '');
        setEmail(json.data.email || '');
      }
    } catch {
      setError('Network error loading account settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(null);
    setSaving(true);
    try {
      const res = await fetch('/api/v1/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: fullName.trim(), phone: phone.trim() })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        if (json.errors) {
          const first = Object.values(json.errors).flat()[0] as string;
          setSaveError(first || json.error || 'Validation failed.');
        } else {
          setSaveError(json.error || 'Failed to update profile.');
        }
        return;
      }

      if (email.trim().toLowerCase() !== (user?.email || '').toLowerCase()) {
        const otpRes = await fetch('/api/v1/auth/me/email-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ newEmail: email.trim() })
        });
        const otpJson = await otpRes.json();
        if (!otpRes.ok || !otpJson.success) {
          setSaveError(otpJson.error || 'Failed to send email verification OTP.');
          return;
        }
        setOtpPending(true);
        setSaveSuccess(otpJson.message);
        return;
      }

      setSaveSuccess('Profile updated successfully');
      setIsEditing(false);
      await loadProfile();
    } catch {
      setSaveError('Network error updating profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaving(true);
    try {
      const res = await fetch('/api/v1/auth/me/email-otp', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp: otp.trim() })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setSaveError(json.error || 'Invalid OTP.');
        return;
      }
      setSaveSuccess('Email address updated successfully.');
      setOtpPending(false);
      setOtp('');
      setIsEditing(false);
      await loadProfile();
    } catch {
      setSaveError('Network error verifying OTP.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFullName(user?.fullName || '');
    setPhone(user?.phone || '');
    setEmail(user?.email || '');
    setOtpPending(false);
    setOtp('');
    setSaveError(null);
    setIsEditing(false);
  };

  if (loading) return <div className="p-6 text-sm text-brand-slate">Loading Account Settings...</div>;
  if (error || !user) return <div className="p-6 text-sm text-red-600">{error || 'Unable to load settings.'}</div>;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="border-b border-brand-border pb-4 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-brand-navy flex items-center gap-2">
            <Settings className="w-5 h-5 text-brand-gold" />
            Account Settings
          </h1>
          <p className="text-xs text-brand-slate mt-1">
            Authenticated user account and portal access details.
          </p>
        </div>
        {!isEditing && (
          <button
            type="button"
            onClick={() => {
              setSaveSuccess(null);
              setSaveError(null);
              setIsEditing(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#101F30] hover:bg-[#192D44] text-white text-xs font-bold rounded-sm transition-colors"
          >
            <Pencil className="w-3.5 h-3.5 text-brand-gold" />
            Edit Profile
          </button>
        )}
      </div>

      {saveSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {otpPending ? (
        <form onSubmit={handleVerifyOtp} className="bg-white border border-brand-border p-6 rounded-sm space-y-4 text-xs">
          <p className="font-semibold text-brand-navy">Enter the 6-digit verification OTP sent to {email}</p>
          {saveError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-sm">{saveError}</div>
          )}
          <input
            type="text"
            required
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="6-digit OTP"
            className="w-full max-w-xs px-3 py-2 text-xs text-brand-navy bg-white border border-brand-border rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
          />
          <div className="flex gap-3">
            <button type="button" onClick={handleCancel} className="px-4 py-2 border border-brand-border text-brand-navy text-xs font-semibold rounded-sm">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-[#101F30] text-white text-xs font-bold rounded-sm">
              {saving ? 'Verifying...' : 'Verify & Update Email'}
            </button>
          </div>
        </form>
      ) : isEditing ? (
        <form onSubmit={handleSave} className="bg-white border border-brand-border p-6 rounded-sm space-y-4 text-xs">
          {saveError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-sm">
              {saveError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-brand-navy mb-1">Full Name *</label>
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-xs text-brand-navy bg-white border border-brand-border rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
              />
            </div>
            <div>
              <label className="block font-semibold text-brand-navy mb-1">Phone Number *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-xs text-brand-navy bg-white border border-brand-border rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
              />
            </div>
            <div>
              <label className="block font-semibold text-brand-navy mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-xs text-brand-navy bg-white border border-brand-border rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
              />
            </div>
            <div>
              <label className="block font-semibold text-brand-slate mb-1">Account Role (Read-only)</label>
              <input
                type="text"
                disabled
                value={user.role}
                className="w-full px-3 py-2 text-xs bg-brand-surface text-brand-slate border border-brand-border rounded-sm cursor-not-allowed"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2 border border-brand-border text-brand-navy text-xs font-semibold rounded-sm hover:bg-brand-surface"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-[#101F30] hover:bg-[#192D44] text-white text-xs font-bold rounded-sm disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white border border-brand-border p-6 rounded-sm grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <p className="text-brand-slate">Full Name</p>
            <p className="font-semibold text-brand-navy mt-0.5">{user.fullName}</p>
          </div>
          <div>
            <p className="text-brand-slate">Email Address</p>
            <p className="font-semibold text-brand-navy mt-0.5">{user.email}</p>
          </div>
          <div>
            <p className="text-brand-slate">Phone</p>
            <p className="font-semibold text-brand-navy mt-0.5">{user.phone || 'Not provided'}</p>
          </div>
          <div>
            <p className="text-brand-slate">Account Role</p>
            <p className="font-semibold text-brand-navy mt-0.5">{user.role}</p>
          </div>
        </div>
      )}
    </div>
  );
}
