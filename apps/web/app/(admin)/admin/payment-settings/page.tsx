'use client';

import React, { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import {
  QrCode,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Save,
  RefreshCw,
  History,
  ShieldAlert,
  Percent,
  FileCheck
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Alert } from '@/components/ui/Alert';

interface ActiveQr {
  id: string;
  version: number;
  originalFilename: string;
  width: number;
  height: number;
  fileSize: number;
  createdAt: string;
}

interface PaymentSettingsData {
  payeeName: string;
  upiId: string;
  paymentInstructions: string;
  advancePercentage: number;
  balancePercentage: number;
  activeQr: ActiveQr | null;
  status: {
    isConfigured: boolean;
    isQrMissing: boolean;
    isPayeeMissing: boolean;
    isUpiMissing: boolean;
    warningMessage: string | null;
  };
}

interface QrVersion {
  id: string;
  version: number;
  originalFilename: string;
  fileSize: number;
  width: number;
  height: number;
  isActive: boolean;
  createdAt: string;
}

export default function AdminPaymentSettingsPage() {
  const [data, setData] = useState<PaymentSettingsData | null>(null);
  const [versions, setVersions] = useState<QrVersion[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [payeeName, setPayeeName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [paymentInstructions, setPaymentInstructions] = useState('');
  const [advancePercentage, setAdvancePercentage] = useState(50);
  const [balancePercentage, setBalancePercentage] = useState(50);

  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchSettingsAndVersions = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [settingsRes, versionsRes] = await Promise.all([
        fetch('/api/v1/admin/payment-settings'),
        fetch('/api/v1/admin/payment-settings/qr/versions')
      ]);

      if (settingsRes.ok) {
        const sJson = await settingsRes.json();
        if (sJson.success && sJson.data) {
          setData(sJson.data);
          setPayeeName(sJson.data.payeeName || '');
          setUpiId(sJson.data.upiId || '');
          setPaymentInstructions(sJson.data.paymentInstructions || '');
          setAdvancePercentage(sJson.data.advancePercentage || 50);
          setBalancePercentage(sJson.data.balancePercentage || 50);
        }
      }

      if (versionsRes.ok) {
        const vJson = await versionsRes.json();
        if (vJson.success) {
          setVersions(vJson.data || []);
        }
      }
    } catch (err) {
      console.error('Failed to load payment settings:', err);
      setErrorMessage('Failed to load payment settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettingsAndVersions();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSaveSuccess(null);

    if (advancePercentage + balancePercentage !== 100) {
      setErrorMessage(
        `Advance percentage (${advancePercentage}%) and balance percentage (${balancePercentage}%) must equal exactly 100%. Current sum is ${
          advancePercentage + balancePercentage
        }%.`
      );
      return;
    }

    setSavingSettings(true);
    try {
      const res = await fetch('/api/v1/admin/payment-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payeeName,
          upiId,
          paymentInstructions,
          advancePercentage: Number(advancePercentage),
          balancePercentage: Number(balancePercentage)
        })
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMessage(json.error || 'Failed to update payment settings.');
        return;
      }

      setSaveSuccess('Payment settings and milestone splits saved successfully.');
      await fetchSettingsAndVersions();
    } catch (err) {
      console.error('Error saving payment settings:', err);
      setErrorMessage('Network error saving settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingQr(true);
    setErrorMessage(null);
    setSaveSuccess(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/v1/admin/payment-settings/qr', {
        method: 'POST',
        body: formData
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMessage(json.error || 'Failed to upload QR asset.');
        return;
      }

      setSaveSuccess(json.message || 'New UPI QR code uploaded and activated.');
      await fetchSettingsAndVersions();
    } catch (err) {
      console.error('QR upload error:', err);
      setErrorMessage('Network error uploading QR code.');
    } finally {
      setUploadingQr(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-8 h-8 border-2 border-brand-gold border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs text-brand-slate">Loading payment and UPI QR settings...</p>
      </div>
    );
  }

  const status = data?.status;
  const isComplete = status?.isConfigured;

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-brand-navy">
            Payment Settings &amp; UPI QR Code
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted mt-0.5">
            Manage your official corporate UPI payment gateway snapshot, receiver VPA, and 50/50 milestones.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchSettingsAndVersions} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Mandatory Addendum A3 Warning Banner if Incomplete */}
      {!isComplete && (
        <Alert variant="warning" title="UPI Payment Gateway Configuration Incomplete">
          <div className="space-y-1 text-xs">
            <p>
              {status?.warningMessage ||
                'Invoices and payments cannot be processed until a verified UPI QR image, payee name, and UPI ID are set.'}
            </p>
            <ul className="list-disc list-inside mt-1 space-y-0.5 text-amber-900 font-semibold">
              {status?.isQrMissing && <li>UPI QR Code image is missing. Upload a 300x300+ px QR below.</li>}
              {status?.isPayeeMissing && <li>Payee name is not configured.</li>}
              {status?.isUpiMissing && <li>UPI VPA ID is not configured.</li>}
            </ul>
          </div>
        </Alert>
      )}

      {saveSuccess && (
        <Alert variant="success" title="Settings Saved">
          {saveSuccess}
        </Alert>
      )}

      {errorMessage && (
        <Alert variant="error" title="Action Failed">
          {errorMessage}
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Columns: Settings Form */}
        <div className="lg:col-span-2 space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Corporate Payee &amp; UPI Gateway Credentials</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveSettings} className="space-y-5">
                <div className="space-y-4">
                  <Input
                    label="Official Payee Legal Name *"
                    placeholder="e.g. INFIKNIT APPAREL PVT LTD"
                    value={payeeName}
                    onChange={(e) => setPayeeName(e.target.value)}
                    required
                  />

                  <Input
                    label="Corporate UPI ID / VPA *"
                    placeholder="e.g. infiknit@icici or 9876543210@upi"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    required
                  />

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-brand-navy">
                      Client Payment Instructions (Appears on Invoices)
                    </label>
                    <textarea
                      rows={3}
                      value={paymentInstructions}
                      onChange={(e) => setPaymentInstructions(e.target.value)}
                      placeholder="Instructions provided to clients upon milestone invoice generation..."
                      className="w-full px-3 py-2 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-navy"
                    />
                  </div>

                  {/* Milestone Splits */}
                  <div className="pt-2 border-t border-brand-border space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-navy">
                      <Percent className="w-4 h-4 text-brand-gold" />
                      Milestone Payment Percentages (Must Total 100%)
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="1. Advance Milestone (%) *"
                        type="number"
                        min="1"
                        max="99"
                        value={advancePercentage}
                        onChange={(e) => {
                          const adv = parseInt(e.target.value, 10) || 0;
                          setAdvancePercentage(adv);
                          setBalancePercentage(100 - adv);
                        }}
                        required
                      />

                      <Input
                        label="2. Balance Milestone (%) *"
                        type="number"
                        min="1"
                        max="99"
                        value={balancePercentage}
                        onChange={(e) => {
                          const bal = parseInt(e.target.value, 10) || 0;
                          setBalancePercentage(bal);
                          setAdvancePercentage(100 - bal);
                        }}
                        required
                      />
                    </div>

                    <p className="text-[11px] text-brand-muted">
                      Default: 50% Advance to start production, 50% Balance prior to order dispatch.
                    </p>
                  </div>
                </div>

                <div className="pt-4 flex justify-end border-t border-brand-border">
                  <Button type="submit" variant="primary" size="sm" isLoading={savingSettings}>
                    <Save className="w-3.5 h-3.5 mr-1.5" />
                    Save Payment Configuration
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* QR Version History Table */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>UPI QR Asset Version History</CardTitle>
                <span className="text-xs text-brand-muted">
                  Total Versions: {versions.length}
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {versions.length === 0 ? (
                <div className="p-6 text-center text-xs text-brand-muted">
                  No QR codes have been uploaded yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-brand-surface-alt font-semibold text-brand-navy uppercase border-b border-brand-border">
                      <tr>
                        <th className="px-4 py-3">Version</th>
                        <th className="px-4 py-3">File Name</th>
                        <th className="px-4 py-3">Dimensions</th>
                        <th className="px-4 py-3">File Size</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Uploaded Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border">
                      {versions.map((ver) => (
                        <tr key={ver.id} className="hover:bg-brand-surface-alt/30">
                          <td className="px-4 py-3 font-mono font-bold text-brand-navy">
                            v{ver.version}
                          </td>
                          <td className="px-4 py-3 text-brand-slate">{ver.originalFilename}</td>
                          <td className="px-4 py-3 font-mono text-brand-slate">
                            {ver.width} &times; {ver.height} px
                          </td>
                          <td className="px-4 py-3 font-mono text-brand-slate">
                            {(ver.fileSize / 1024).toFixed(1)} KB
                          </td>
                          <td className="px-4 py-3">
                            {ver.isActive ? (
                              <Badge variant="success">Active (Live on Invoices)</Badge>
                            ) : (
                              <Badge variant="neutral">Superseded</Badge>
                            )}
                          </td>
                          <td className="px-4 py-3 text-brand-slate">
                            {new Date(ver.createdAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Live QR Preview & Upload Box */}
        <div className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Active UPI QR Code Preview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-brand-surface-alt/70 border border-brand-border rounded-lg text-center flex flex-col items-center justify-center">
                {data?.activeQr ? (
                  <div className="space-y-3">
                    <div className="relative w-52 h-52 bg-white p-2 rounded-md shadow-xs border border-brand-border mx-auto flex items-center justify-center overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/api/v1/admin/payment-settings/qr/preview"
                        alt="Active UPI QR Code"
                        className="object-contain w-full h-full"
                      />
                    </div>
                    <div className="text-xs space-y-1">
                      <span className="font-mono font-bold text-brand-navy">
                        Version {data.activeQr.version} Active
                      </span>
                      <p className="text-brand-muted text-[11px]">
                        Dimensions: {data.activeQr.width}&times;{data.activeQr.height} px &bull;{' '}
                        {(data.activeQr.fileSize / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="py-10 space-y-2 text-brand-muted">
                    <QrCode className="w-12 h-12 mx-auto stroke-1 text-brand-slate" />
                    <p className="text-xs font-semibold text-brand-navy">No UPI QR Code Active</p>
                    <p className="text-[11px] text-brand-slate max-w-xs">
                      Upload your corporate UPI QR image below.
                    </p>
                  </div>
                )}
              </div>

              {/* Upload New QR Action */}
              <div className="pt-2 space-y-3">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleQrUpload}
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                />

                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  className="w-full"
                  onClick={() => fileInputRef.current?.click()}
                  isLoading={uploadingQr}
                >
                  <Upload className="w-3.5 h-3.5 mr-1.5" />
                  {data?.activeQr ? 'Replace Active UPI QR' : 'Upload Initial UPI QR'}
                </Button>

                <div className="p-3 bg-brand-surface-alt/50 border border-brand-border rounded-sm text-[11px] text-brand-slate space-y-1">
                  <p className="font-semibold text-brand-navy">QR Asset Requirements:</p>
                  <ul className="list-disc list-inside space-y-0.5">
                    <li>PNG, JPEG or WEBP format</li>
                    <li>Maximum file size: 2 MB</li>
                    <li>Minimum dimensions: 300 &times; 300 px</li>
                    <li>Square aspect ratio (1:1 &plusmn;10%)</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
