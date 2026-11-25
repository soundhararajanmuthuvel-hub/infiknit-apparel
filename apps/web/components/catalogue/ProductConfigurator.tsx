'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import {
  formatINR,
  validateSampleQuantity,
  validateBulkQuantity,
  calculateProductCartPricing
} from '@infiknit/shared';
import { CheckCircle2, AlertTriangle, ArrowRight, ShieldAlert, CreditCard } from 'lucide-react';

interface Variant {
  id: string;
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
}

interface PriceTier {
  id: string;
  minQuantity: number;
  maxQuantity: number | null;
  unitPrice: number | string;
}

interface ProductConfiguratorProps {
  product: {
    id: string;
    title: string;
    catalogueType: string;
    basePrice: number | string;
    variants: Variant[];
    priceTiers: PriceTier[];
  };
}

export const ProductConfigurator: React.FC<ProductConfiguratorProps> = ({ product }) => {
  const isSample = product.catalogueType === 'SAMPLE';
  const targetQuantity = isSample ? 50 : 500;

  // Initialize breakdown matrix with sizes and colors
  const sizes = [...new Set(product.variants.map((v) => v.size))];
  const colors = [...new Set(product.variants.map((v) => v.colorName))];

  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    sizes.forEach((s) => {
      colors.forEach((c) => {
        init[`${s}_${c}`] = 0;
      });
    });
    return init;
  });

  const handleQtyChange = (size: string, color: string, value: string) => {
    const parsed = parseInt(value, 10);
    const validQty = isNaN(parsed) || parsed < 0 ? 0 : parsed;
    setQuantities((prev) => ({
      ...prev,
      [`${size}_${color}`]: validQty
    }));
  };

  const totalQuantity = Object.values(quantities).reduce((sum, q) => sum + q, 0);

  // Validate using shared quantity functions
  const validation = isSample
    ? validateSampleQuantity(Object.values(quantities).map((q) => ({ quantity: q })))
    : validateBulkQuantity(Object.values(quantities).map((q) => ({ quantity: q })));

  // Calculate detailed financial breakdown
  const pricingItems = Object.entries(quantities).map(([key, qty]) => {
    const [size, color] = key.split('_');
    const variant = product.variants.find((v) => v.size === size && v.colorName === color);
    return {
      variantId: variant?.id,
      quantity: qty,
      priceAdjustment: 0
    };
  });

  const pricing = calculateProductCartPricing(
    product.catalogueType,
    Number(product.basePrice),
    product.priceTiers.map((t) => ({
      minQuantity: t.minQuantity,
      maxQuantity: t.maxQuantity,
      unitPrice: Number(t.unitPrice)
    })),
    pricingItems
  );

  return (
    <div className="space-y-8 bg-brand-surface border border-brand-border p-6 sm:p-8 rounded-sm shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-brand-border gap-4">
        <div>
          <h3 className="text-lg font-semibold text-brand-navy">
            Configure {isSample ? 'Sample Order (50 Pcs Exact)' : 'Bulk Production (500+ MOQ)'}
          </h3>
          <p className="text-xs text-brand-slate mt-0.5">
            Enter required quantities per size and colorway below.
          </p>
        </div>

        <div className="text-right sm:text-right">
          <p className="text-xs text-brand-slate uppercase tracking-wider">Applicable Unit Price</p>
          <p className="text-xl font-bold text-brand-navy">
            {formatINR(pricing.effectiveUnitPrice)}
          </p>
          {pricing.appliedTier && (
            <span className="text-[10px] text-brand-gold font-semibold">
              Volume tier: {pricing.appliedTier.minQuantity}+ pcs
            </span>
          )}
        </div>
      </div>

      {/* Size / Color Input Grid */}
      <div className="space-y-6">
        {colors.map((color) => (
          <div key={color} className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-brand-navy">{color}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {sizes.map((size) => {
                const key = `${size}_${color}`;
                return (
                  <div key={size} className="space-y-1">
                    <label
                      htmlFor={key}
                      className="block text-[11px] font-mono font-medium text-brand-slate uppercase"
                    >
                      Size {size}
                    </label>
                    <input
                      id={key}
                      type="number"
                      min="0"
                      value={quantities[key] || ''}
                      onChange={(e) => handleQtyChange(size, color, e.target.value)}
                      placeholder="0"
                      className="w-full px-3 py-1.5 text-sm text-center border border-brand-border rounded-sm focus:outline-none focus:ring-1 focus:ring-brand-navy"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Live Total & Pricing Strip */}
      <div className="p-4 bg-brand-surface-alt/60 border border-brand-border rounded-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-1 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <span className="text-sm font-semibold text-brand-navy">Total Quantity:</span>
            <span
              className={`text-lg font-mono font-bold ${
                validation.isValid ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {totalQuantity} pieces
            </span>
          </div>

          <p className="text-xs text-brand-slate">
            {isSample
              ? `Required: Exactly ${targetQuantity} pieces`
              : `Minimum Required: ${targetQuantity} pieces`}
          </p>
        </div>

        <div className="text-center sm:text-right space-y-0.5">
          <p className="text-xs text-brand-slate">
            Subtotal: <span className="font-mono font-semibold">{formatINR(pricing.subtotal)}</span>
          </p>
          <p className="text-xs text-brand-slate">
            GST ({pricing.gstRatePercent}%):{' '}
            <span className="font-mono font-semibold">{formatINR(pricing.gstAmount)}</span>
          </p>
          <p className="text-base font-bold font-mono text-brand-navy pt-1 border-t border-brand-border/60">
            Estimated Total: {formatINR(pricing.grandTotal)}
          </p>
        </div>
      </div>

      {/* Status Warning / Success Notice */}
      {!validation.isValid ? (
        <Alert variant="warning" title="Quantity Rule Not Met">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0" />
            <span>{validation.message}</span>
          </div>
        </Alert>
      ) : (
        <div className="space-y-4">
          <Alert variant="success" title="Quantity Rule Satisfied">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
              <span>
                {isSample
                  ? 'Your distribution equals exactly 50 pieces. Sample manufacturing specification is satisfied.'
                  : `Your distribution equals ${totalQuantity} pieces, satisfying the 500 MOQ requirement.`}
              </span>
            </div>
          </Alert>

          {/* Payment Milestone Transparency */}
          <div className="p-4 bg-canvas border border-brand-border rounded-sm">
            <div className="flex items-center gap-2 mb-2 text-xs font-bold text-brand-navy uppercase tracking-wider">
              <CreditCard className="w-4 h-4 text-brand-gold" />
              B2B Milestone Payment Terms (Addendum A: UPI QR Only)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-white rounded border border-brand-border">
                <span className="text-brand-muted block mb-0.5">50% Advance Milestone</span>
                <span className="text-base font-bold text-brand-navy font-mono">
                  {formatINR(pricing.advanceAmount)}
                </span>
                <p className="text-[11px] text-brand-muted mt-1">
                  Payable upon admin approval to initiate knitting & production.
                </p>
              </div>
              <div className="p-3 bg-white rounded border border-brand-border">
                <span className="text-brand-muted block mb-0.5">50% Balance Milestone</span>
                <span className="text-base font-bold text-brand-navy font-mono">
                  {formatINR(pricing.balanceAmount)}
                </span>
                <p className="text-[11px] text-brand-muted mt-1">
                  Payable upon production completion prior to order dispatch.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* B2B Onboarding Callout */}
      <div className="p-4 bg-[#FAF5EB] border border-[#E8D5B5] rounded-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-brand-gold flex-shrink-0 mt-0.5" />
          <div className="text-xs space-y-0.5 text-brand-navy">
            <p className="font-semibold">Business Account Required for Ordering</p>
            <p className="text-brand-slate">
              To place orders or request formal quotations, your business must be registered and
              approved by our team.
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Link href="/register">
            <Button size="sm" variant="primary" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              Register Business
            </Button>
          </Link>
          <Link href="/login">
            <Button size="sm" variant="outline">
              Sign In
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
