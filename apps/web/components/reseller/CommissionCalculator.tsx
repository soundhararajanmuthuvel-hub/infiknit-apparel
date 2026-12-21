'use client';

import React, { useState } from 'react';
import { calculateResellerCommission, formatINR, CommissionType } from '@infiknit/shared';
import { Calculator } from 'lucide-react';

interface CommissionCalculatorProps {
  wholesaleSubtotal: number;
}

export const CommissionCalculator: React.FC<CommissionCalculatorProps> = ({ wholesaleSubtotal }) => {
  const [commissionType, setCommissionType] = useState<CommissionType>('PERCENTAGE');
  const [value, setValue] = useState<number>(10);

  const result = calculateResellerCommission({
    wholesaleSubtotal,
    commissionType,
    value: Number.isFinite(value) ? value : 0
  });

  return (
    <div className="bg-white border border-brand-border rounded-sm p-5 space-y-4 text-xs">
      <div className="flex items-center justify-between border-b border-brand-border pb-3">
        <h3 className="text-sm font-bold text-brand-navy flex items-center gap-2">
          <Calculator className="w-4 h-4 text-brand-gold" />
          Reseller Commission Calculator
        </h3>
        <span className="text-[11px] text-brand-slate">Wholesale: {formatINR(wholesaleSubtotal)}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block font-semibold text-brand-navy mb-1">Commission Type</label>
          <select
            value={commissionType}
            onChange={(e) => setCommissionType(e.target.value as CommissionType)}
            className="w-full px-3 py-2 border border-brand-border rounded-sm bg-white"
          >
            <option value="PERCENTAGE">Percentage (%)</option>
            <option value="FIXED_AMOUNT">Fixed Amount (₹)</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-brand-navy mb-1">
            {commissionType === 'PERCENTAGE' ? 'Percentage (%)' : 'Fixed Amount (₹)'}
          </label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={value}
            onChange={(e) => setValue(parseFloat(e.target.value) || 0)}
            className="w-full px-3 py-2 border border-brand-border rounded-sm"
          />
        </div>
      </div>

      {!result.isValid ? (
        <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-sm">{result.error}</div>
      ) : (
        <div className="p-3 bg-brand-surface border border-brand-border rounded-sm space-y-1.5">
          <div className="flex justify-between">
            <span className="text-brand-slate">Estimated Commission:</span>
            <strong className="text-emerald-700">{formatINR(result.commissionAmount)}</strong>
          </div>
          <div className="flex justify-between border-t border-brand-border pt-1.5">
            <span className="font-semibold text-brand-navy">Estimated Customer Subtotal:</span>
            <strong className="text-brand-navy">{formatINR(result.customerSubtotal)}</strong>
          </div>
        </div>
      )}

      <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 p-2 rounded-sm">
        Estimated only — subject to InfiKnit wholesale quotation and commission approval.
      </p>
    </div>
  );
};
