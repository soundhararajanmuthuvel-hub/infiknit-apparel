'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
  Layers,
  X,
  Package,
  Boxes
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';

export function TechPackSubmissionForm() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Form states
  const [garmentType, setGarmentType] = useState('Heavyweight Fleece Pullover Hoodie');
  const [fabricPreferences, setFabricPreferences] = useState('100% Combed Cotton Brushed Fleece, 380 GSM');
  const [colorSpecifications, setColorSpecifications] = useState('Pantone 19-4010 TCX (Total Eclipse Navy)');
  const [orderType, setOrderType] = useState<'SAMPLE' | 'BULK'>('BULK');
  const [sizes, setSizes] = useState<Record<string, number>>({
    S: 100,
    M: 150,
    L: 150,
    XL: 100
  });
  const [instructions, setInstructions] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [successResult, setSuccessResult] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/v1/auth/me');
        if (res.ok) {
          const data = await res.json();
          setCurrentUser(data.data);
        }
      } catch {
        // Unauthenticated
      } finally {
        setLoadingUser(false);
      }
    }
    checkAuth();
  }, []);

  const totalQuantity = Object.values(sizes).reduce((sum, q) => sum + (Number(q) || 0), 0);

  // Validation
  const isSample = orderType === 'SAMPLE';
  const targetQuantity = isSample ? 50 : 500;
  const isQuantityValid = isSample ? totalQuantity === 50 : totalQuantity >= 500;

  function handleSizeChange(size: string, val: string) {
    const parsed = parseInt(val, 10);
    setSizes((prev) => ({
      ...prev,
      [size]: isNaN(parsed) || parsed < 0 ? 0 : parsed
    }));
  }

  function handleOrderTypeToggle(type: 'SAMPLE' | 'BULK') {
    setOrderType(type);
    if (type === 'SAMPLE') {
      setSizes({ S: 10, M: 15, L: 15, XL: 10 });
    } else {
      setSizes({ S: 100, M: 150, L: 150, XL: 100 });
    }
  }

  function handleFileDrop(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      const selected = Array.from(e.target.files);
      setFiles((prev) => [...prev, ...selected]);
    }
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage('');

    if (!isQuantityValid) {
      setErrorMessage(
        isSample
          ? 'Sample orders must contain exactly 50 pieces.'
          : 'Bulk orders require a minimum of 500 pieces (MOQ).'
      );
      return;
    }

    setSubmitting(true);

    try {
      const sizeBreakdown = Object.entries(sizes)
        .filter(([_, qty]) => qty > 0)
        .map(([size, quantity]) => ({ size, quantity }));

      const payload = {
        garmentType,
        fabricPreferences,
        colorSpecifications,
        sizeBreakdown,
        totalQuantity,
        instructions: instructions.trim() || undefined,
        orderType
      };

      const formData = new FormData();
      formData.append('data', JSON.stringify(payload));
      for (const file of files) {
        formData.append('files', file);
      }

      const res = await fetch('/api/v1/designs', {
        method: 'POST',
        body: formData
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setSuccessResult(json.data);
      } else {
        setErrorMessage(json.error || 'Submission failed. Please check form inputs.');
      }
    } catch {
      setErrorMessage('Network error submitting tech pack. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingUser) {
    return (
      <div className="p-8 text-center text-xs text-brand-muted">
        <div className="w-5 h-5 border-2 border-brand-gold border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        Checking business account status...
      </div>
    );
  }

  // If not logged in or pending approval
  if (!currentUser) {
    return (
      <div className="bg-brand-surface border border-brand-border rounded-sm p-8 shadow-xs text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-[#FAF5EB] text-brand-gold flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6 text-brand-gold" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <h3 className="text-lg font-bold text-brand-navy">Client Authentication Required</h3>
          <p className="text-xs text-brand-slate leading-relaxed">
            InfiKnit is an exclusive B2B manufacturing facility. Please sign in with your approved
            business credentials or submit your company registration to upload CAD tech packs and
            receive itemized production quotes.
          </p>
        </div>
        <div className="flex justify-center gap-3 pt-2">
          <Link href="/login">
            <Button variant="primary" size="sm">
              Sign In to Account
            </Button>
          </Link>
          <Link href="/register">
            <Button variant="outline" size="sm">
              Register Business
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (currentUser.business?.verificationStatus === 'PENDING_APPROVAL') {
    return (
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-sm p-8 text-center space-y-3 text-amber-900">
        <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto" />
        <h3 className="text-base font-bold">Business Registration Under Review</h3>
        <p className="text-xs max-w-md mx-auto leading-relaxed">
          Your company profile (<strong>{currentUser.business.companyName}</strong>) is currently
          being verified by InfiKnit administrators. Custom tech pack submissions will be enabled as
          soon as verification is approved.
        </p>
        <Link href="/dashboard" className="inline-block pt-2">
          <Button variant="outline" size="sm">
            View Portal Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  // If submission was successful
  if (successResult) {
    return (
      <div className="bg-white border border-brand-border rounded-sm p-8 shadow-xs space-y-6 text-center">
        <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-2 max-w-lg mx-auto">
          <h3 className="text-xl font-heading font-bold text-brand-navy">
            Tech Pack Successfully Submitted!
          </h3>
          <p className="text-xs text-brand-slate leading-relaxed">
            Your custom manufacturing request for{' '}
            <strong>{successResult.totalQuantity} pieces</strong> of{' '}
            <strong>{successResult.garmentType}</strong> has been transmitted directly to our
            patternmaking and cost estimation department.
          </p>
        </div>

        <div className="p-4 bg-canvas border border-brand-border rounded max-w-md mx-auto text-left text-xs space-y-1">
          <div className="flex justify-between">
            <span className="text-brand-muted">Submission ID:</span>
            <span className="font-mono font-semibold text-brand-navy">{successResult.id}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-brand-muted">Order Category:</span>
            <span className="font-bold text-brand-navy">{successResult.orderType}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-brand-muted">Files Attached:</span>
            <span className="font-semibold text-brand-navy">
              {successResult.artworkFiles?.length || 0} tech pack file(s)
            </span>
          </div>
        </div>

        <div className="flex justify-center gap-3 pt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSuccessResult(null);
              setFiles([]);
            }}
          >
            Submit Another Inquiry
          </Button>
          <Link href="/dashboard">
            <Button variant="primary" size="sm">
              Return to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-brand-surface border border-brand-border rounded-sm p-6 sm:p-8 space-y-6 shadow-xs text-xs"
    >
      <div className="pb-4 border-b border-brand-border">
        <h3 className="text-base sm:text-lg font-heading font-bold text-brand-navy">
          Custom Apparel Tech Pack &amp; Inquiry Form
        </h3>
        <p className="text-xs text-brand-slate mt-0.5">
          Submit custom garment specs, Pantone color codes, and vector artwork for sampling or volume
          manufacturing.
        </p>
      </div>

      {errorMessage && (
        <Alert variant="error" title="Submission Error">
          {errorMessage}
        </Alert>
      )}

      {/* Order Type Selector */}
      <div>
        <label className="block font-semibold text-brand-navy mb-1.5 uppercase tracking-wider text-[11px]">
          1. Manufacturing Category <span className="text-red-500">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleOrderTypeToggle('SAMPLE')}
            className={`p-3.5 rounded border text-left flex items-start gap-3 transition-colors ${
              orderType === 'SAMPLE'
                ? 'border-brand-navy bg-brand-navy/5 text-brand-navy font-semibold'
                : 'border-brand-border bg-white text-brand-muted hover:border-gray-400'
            }`}
          >
            <Package className="w-5 h-5 mt-0.5 text-brand-gold shrink-0" />
            <div>
              <div className="font-bold text-xs text-brand-navy">Sample Development Run</div>
              <div className="text-[11px] text-brand-muted font-normal mt-0.5">
                Fixed run of <strong>exactly 50 pieces</strong> for corporate wear trials &amp; retail fit testing.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleOrderTypeToggle('BULK')}
            className={`p-3.5 rounded border text-left flex items-start gap-3 transition-colors ${
              orderType === 'BULK'
                ? 'border-brand-navy bg-brand-navy/5 text-brand-navy font-semibold'
                : 'border-brand-border bg-white text-brand-muted hover:border-gray-400'
            }`}
          >
            <Boxes className="w-5 h-5 mt-0.5 text-brand-gold shrink-0" />
            <div>
              <div className="font-bold text-xs text-brand-navy">Full Bulk Manufacturing</div>
              <div className="text-[11px] text-brand-muted font-normal mt-0.5">
                Direct factory production at industrial volume. <strong>MOQ 500+ pieces</strong>.
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Garment Specifications */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-semibold text-brand-navy mb-1 uppercase tracking-wider text-[11px]">
            Garment Type / Silhouette <span className="text-red-500">*</span>
          </label>
          <Input
            value={garmentType}
            onChange={(e) => setGarmentType(e.target.value)}
            placeholder="e.g. Heavyweight Fleece Pullover Hoodie"
            required
          />
        </div>
        <div>
          <label className="block font-semibold text-brand-navy mb-1 uppercase tracking-wider text-[11px]">
            Fabric &amp; Desired GSM <span className="text-red-500">*</span>
          </label>
          <Input
            value={fabricPreferences}
            onChange={(e) => setFabricPreferences(e.target.value)}
            placeholder="e.g. 100% Cotton French Terry, 340 GSM"
            required
          />
        </div>
      </div>

      {/* Color Specifications */}
      <div>
        <label className="block font-semibold text-brand-navy mb-1 uppercase tracking-wider text-[11px]">
          Color / Pantone Shade Code <span className="text-red-500">*</span>
        </label>
        <Input
          value={colorSpecifications}
          onChange={(e) => setColorSpecifications(e.target.value)}
          placeholder="e.g. Pantone 19-4010 TCX (Total Eclipse Navy) & Pantone 11-0601 TCX (Bright White)"
          required
        />
      </div>

      {/* Size Breakdown Matrix */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block font-semibold text-brand-navy uppercase tracking-wider text-[11px]">
            2. Size Quantity Distribution <span className="text-red-500">*</span>
          </label>
          <div className="text-right">
            <span
              className={`font-mono font-bold text-xs ${
                isQuantityValid ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              Total: {totalQuantity} / {isSample ? 'Exactly 50 Pcs' : '500+ MOQ'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-3 bg-canvas border border-brand-border rounded">
          {Object.entries(sizes).map(([size, qty]) => (
            <div key={size}>
              <label className="block font-mono text-[11px] text-brand-slate uppercase mb-1">
                Size {size}
              </label>
              <input
                type="number"
                min="0"
                value={qty || ''}
                onChange={(e) => handleSizeChange(size, e.target.value)}
                className="w-full px-3 py-1.5 text-center font-mono text-xs border border-brand-border rounded focus:outline-none focus:border-brand-navy bg-white"
              />
            </div>
          ))}
        </div>

        {!isQuantityValid && (
          <p className="text-[11px] text-amber-700 font-medium mt-1">
            {isSample
              ? `Sample orders must equal exactly 50 pieces. Current total is ${totalQuantity} (${
                  totalQuantity < 50 ? `${50 - totalQuantity} more needed` : `${totalQuantity - 50} surplus`
                }).`
              : `Bulk orders require at least 500 units. You need ${500 - totalQuantity} more piece(s).`}
          </p>
        )}
      </div>

      {/* Technical Instructions */}
      <div>
        <label className="block font-semibold text-brand-navy mb-1 uppercase tracking-wider text-[11px]">
          Embellishment &amp; Stitching Details (Optional)
        </label>
        <Textarea
          rows={3}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="e.g. 3D puff embroidery on left chest (8cm width), discharge print across back yoke, woven label in neck seam..."
        />
      </div>

      {/* Tech Pack File Upload */}
      <div>
        <label className="block font-semibold text-brand-navy mb-1.5 uppercase tracking-wider text-[11px]">
          3. Upload Tech Pack / Vector CAD Artwork Files
        </label>
        <div className="border-2 border-dashed border-brand-border rounded p-6 text-center hover:border-brand-navy transition-colors bg-white">
          <UploadCloud className="w-8 h-8 text-brand-gold mx-auto mb-2" />
          <p className="font-semibold text-brand-navy">Click to browse or drag and drop files here</p>
          <p className="text-[11px] text-brand-muted mt-1">
            Supported formats: PDF, PNG, JPG, AI, EPS, SVG (Max 25MB per file)
          </p>
          <input
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,.ai,.eps,.svg"
            onChange={handleFileDrop}
            className="hidden"
            id="fileUploadInput"
          />
          <label htmlFor="fileUploadInput" className="inline-block mt-3">
            <span className="px-3 py-1.5 text-xs font-semibold rounded bg-canvas border border-brand-border text-brand-navy hover:bg-gray-100 cursor-pointer">
              Select Files
            </span>
          </label>
        </div>

        {/* Selected files list */}
        {files.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {files.map((file, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2 bg-canvas rounded border border-brand-border text-xs"
              >
                <div className="flex items-center gap-2 truncate">
                  <FileText className="w-4 h-4 text-brand-gold shrink-0" />
                  <span className="font-medium text-brand-navy truncate">{file.name}</span>
                  <span className="text-[10px] text-brand-muted">
                    ({(file.size / 1024 / 1024).toFixed(2)} MB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(idx)}
                  className="p-1 text-gray-400 hover:text-red-500"
                  title="Remove file"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submit Button */}
      <div className="pt-2 flex justify-end">
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={submitting || !isQuantityValid}
          rightIcon={<ArrowRight className="w-4 h-4" />}
        >
          {submitting ? 'Transmitting Tech Pack...' : 'Submit Custom Inquiry'}
        </Button>
      </div>
    </form>
  );
}
