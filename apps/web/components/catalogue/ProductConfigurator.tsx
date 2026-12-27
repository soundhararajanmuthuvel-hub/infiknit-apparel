'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import {
  formatINR,
  validateSampleQuantity,
  validateBulkQuantity,
  calculateProductCartPricing,
  resolveTierPrice
} from '@infiknit/shared';
import {
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
  CreditCard,
  PackageCheck,
  Building2,
  MapPin,
  ShoppingCart
} from 'lucide-react';

interface Variant {
  id: string;
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
  priceAdjustment?: number | string;
}

interface PriceTier {
  id: string;
  orderType?: 'SAMPLE' | 'BULK' | string;
  size?: string;
  minQuantity: number;
  maxQuantity: number | null;
  unitPrice: number | string;
}

interface ProductConfiguratorProps {
  product: {
    id: string;
    slug?: string;
    title: string;
    catalogueType: string;
    basePrice: number | string;
    variants: Variant[];
    priceTiers: PriceTier[];
  };
}

const KEY_SEP = '::';

export const ProductConfigurator: React.FC<ProductConfiguratorProps> = ({ product }) => {
  const router = useRouter();
  const [orderType, setOrderType] = useState<'SAMPLE' | 'BULK'>(
    product.catalogueType === 'SAMPLE' ? 'SAMPLE' : 'BULK'
  );
  const isSample = orderType === 'SAMPLE';
  const targetQuantity = isSample ? 50 : 500;

  // Authentication & Business approval state
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isApproved, setIsApproved] = useState<boolean>(false);
  const [cartAdded, setCartAdded] = useState<boolean>(false);
  const [cartError, setCartError] = useState<string | null>(null);
  const idempotencyKeyRef = React.useRef<string | null>(null);

  // Initialize breakdown matrix with sizes and colors
  const sizes = [...new Set(product.variants.map((v) => v.size))];
  const colors = [...new Set(product.variants.map((v) => v.colorName))];

  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    sizes.forEach((s) => {
      colors.forEach((c) => {
        init[`${s}${KEY_SEP}${c}`] = 0;
      });
    });
    return init;
  });

  // Order Placement Modal state
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [shippingAddressLine1, setShippingAddressLine1] = useState('');
  const [shippingAddressLine2, setShippingAddressLine2] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingState, setShippingState] = useState('');
  const [shippingPostalCode, setShippingPostalCode] = useState('');
  const [orderNotes, setOrderNotes] = useState('');

  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/v1/auth/me');
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            setCurrentUser(json.data);
            if (json.data.business?.verificationStatus === 'APPROVED') {
              setIsApproved(true);
            }
          }
        }
      } catch (err) {
        // Not authenticated
      }
    }
    checkAuth();
  }, []);

  // Reset idempotency key when checkout payload inputs change
  useEffect(() => {
    idempotencyKeyRef.current = null;
  }, [orderType, quantities, shippingAddressLine1, shippingAddressLine2, shippingCity, shippingState, shippingPostalCode, orderNotes]);

  const handleQtyChange = (size: string, color: string, value: string) => {
    const parsed = parseInt(value, 10);
    const validQty = isNaN(parsed) || parsed < 0 ? 0 : parsed;
    setCartAdded(false);
    setCartError(null);
    setQuantities((prev) => ({
      ...prev,
      [`${size}${KEY_SEP}${color}`]: validQty
    }));
  };

  const totalQuantity = Object.values(quantities).reduce((sum, q) => sum + q, 0);

  // Validate using shared quantity functions
  const validation = isSample
    ? validateSampleQuantity(Object.values(quantities).map((q) => ({ quantity: q })))
    : validateBulkQuantity(Object.values(quantities).map((q) => ({ quantity: q })));

  const normalizedTiers = product.priceTiers.map((t) => ({
    orderType: t.orderType,
    size: t.size,
    minQuantity: t.minQuantity,
    maxQuantity: t.maxQuantity,
    unitPrice: Number(t.unitPrice)
  }));

  // Calculate detailed financial breakdown including variant priceAdjustment
  const pricingItems = Object.entries(quantities).map(([key, qty]) => {
    const [size, color] = key.split(KEY_SEP);
    const variant = product.variants.find((v) => v.size === size && v.colorName === color);
    return {
      variantId: variant?.id,
      size,
      quantity: qty,
      priceAdjustment: Number(variant?.priceAdjustment || 0)
    };
  });

  const pricing = calculateProductCartPricing(
    orderType,
    Number(product.basePrice),
    normalizedTiers,
    pricingItems
  );

  const handleAddToCart = () => {
    setCartError(null);
    if (!validation.isValid) {
      setCartError(validation.message || 'Please satisfy the required quantity rule before adding to cart.');
      return;
    }

    const selected = Object.entries(quantities)
      .filter(([_, qty]) => qty > 0)
      .map(([key, qty]) => {
        const [size, color] = key.split(KEY_SEP);
        const variant = product.variants.find((v) => v.size === size && v.colorName === color);
        const adj = Number(variant?.priceAdjustment || 0);
        const tierPrice = resolveTierPrice(
          normalizedTiers,
          totalQuantity,
          Number(product.basePrice),
          { orderType, size }
        ).unitPrice.toNumber();
        return {
          productId: product.id,
          variantId: variant?.id || '',
          productTitle: product.title,
          slug: product.slug || '',
          orderType,
          colorName: color,
          size,
          quantity: qty,
          unitPrice: tierPrice + adj,
          priceAdjustment: adj
        };
      });

    if (selected.length === 0) return;

    try {
      const CART_KEY = 'infiknit_b2b_cart';
      const raw = localStorage.getItem(CART_KEY);
      const existing: any[] = raw ? JSON.parse(raw) : [];
      const merged = Array.isArray(existing) ? [...existing] : [];

      if (merged.length > 0) {
        const existingOrderTypes = new Set(merged.map((e) => e.orderType).filter(Boolean));
        if (existingOrderTypes.size > 0 && !existingOrderTypes.has(orderType)) {
          setCartError(
            `Your cart already contains ${Array.from(existingOrderTypes).join('/')} items. Clear or complete that cart before adding ${orderType} items.`
          );
          return;
        }
        const existingProductIds = new Set(merged.map((e) => e.productId));
        if (!existingProductIds.has(product.id)) {
          setCartError(
            'Each B2B order currently supports a single product. Clear or complete your existing cart before adding a different product.'
          );
          return;
        }
      }

      for (const item of selected) {
        const idx = merged.findIndex(
          (e) =>
            e.productId === item.productId &&
            e.orderType === item.orderType &&
            e.colorName === item.colorName &&
            e.size === item.size
        );
        if (idx >= 0) {
          merged[idx] = {
            ...merged[idx],
            quantity: merged[idx].quantity + item.quantity,
            unitPrice: item.unitPrice,
            priceAdjustment: item.priceAdjustment,
            variantId: item.variantId
          };
        } else {
          merged.push(item);
        }
      }

      localStorage.setItem(CART_KEY, JSON.stringify(merged));
      window.dispatchEvent(new Event('infiknit-cart-updated'));
      setCartAdded(true);
    } catch {
      setCartError('Could not save items to cart storage.');
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.isValid) return;

    setIsSubmittingOrder(true);
    setOrderError(null);

    // Filter items with quantity > 0
    const items = Object.entries(quantities)
      .filter(([_, qty]) => qty > 0)
      .map(([key, qty]) => {
        const [size, color] = key.split(KEY_SEP);
        return { size, color, quantity: qty };
      });

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }

    try {
      const res = await fetch('/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          catalogueType: orderType,
          productId: product.id,
          items,
          shippingAddressLine1,
          shippingAddressLine2,
          shippingCity,
          shippingState,
          shippingPostalCode,
          notes: orderNotes,
          idempotencyKey: idempotencyKeyRef.current
        })
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setOrderError(json.error || 'Failed to place order.');
        return;
      }

      idempotencyKeyRef.current = null;
      setIsOrderModalOpen(false);
      router.push(`/orders/${json.data.id}`);
    } catch (err) {
      console.error('Order submission error:', err);
      setOrderError('Network error while processing order. Please retry safely.');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  return (
    <div className="space-y-8 bg-brand-surface border border-brand-border p-6 sm:p-8 rounded-sm shadow-xs">
      {/* Order Type Selector (Unified Catalog) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setOrderType('SAMPLE')}
          className={`p-3.5 text-left rounded-sm border transition-all ${
            orderType === 'SAMPLE'
              ? 'border-brand-gold bg-brand-gold/10 ring-1 ring-brand-gold'
              : 'border-brand-border bg-white hover:border-brand-navy/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-navy">
              Sample Order
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-brand-navy/5 text-brand-navy font-semibold">
              50 Pcs Exact
            </span>
          </div>
          <p className="text-[11px] text-brand-slate mt-1">
            Quality evaluation &amp; fit testing. Strictly 50 pieces total.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setOrderType('BULK')}
          className={`p-3.5 text-left rounded-sm border transition-all ${
            orderType === 'BULK'
              ? 'border-brand-gold bg-brand-gold/10 ring-1 ring-brand-gold'
              : 'border-brand-border bg-white hover:border-brand-navy/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-navy">
              Bulk Production
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-brand-navy/5 text-brand-navy font-semibold">
              500+ MOQ
            </span>
          </div>
          <p className="text-[11px] text-brand-slate mt-1">
            Full-scale manufacturing with volume tier pricing.
          </p>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-brand-border gap-4">
        <div>
          <h3 className="text-lg font-semibold text-brand-navy">
            Configure {isSample ? 'Sample Order (50 Pcs Exact)' : 'Bulk Production (500+ MOQ)'}
          </h3>
          <p className="text-xs text-brand-slate mt-0.5">
            {isSample
              ? 'Total quantity must equal exactly 50 pieces.'
              : 'Minimum total quantity is 500 pieces.'}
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
                  Payable upon admin approval to initiate knitting &amp; production.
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

          {/* Order Action for Approved Clients */}
          {isApproved ? (
            <div className="space-y-3 pt-2">
              {cartError && (
                <Alert variant="error" title="Cart Conflict">
                  {cartError}
                </Alert>
              )}
              <div className="flex flex-col sm:flex-row justify-end gap-3 items-stretch sm:items-center">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handleAddToCart}
                className="w-full sm:w-auto"
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                {cartAdded ? 'Added to Cart' : 'Add to B2B Cart'}
              </Button>
              {cartAdded && (
                <Link
                  href="/cart"
                  className="text-xs font-semibold text-brand-navy underline self-center"
                >
                  View Cart →
                </Link>
              )}
              <Button
                variant="primary"
                size="lg"
                onClick={() => setIsOrderModalOpen(true)}
                className="w-full sm:w-auto"
              >
                <PackageCheck className="w-4 h-4 mr-2" />
                Place {isSample ? '50-Piece Sample' : 'Bulk Production'} Order
              </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* B2B Onboarding Callout if user not approved or logged out */}
      {!isApproved && (
        <div className="p-4 bg-[#FAF5EB] border border-[#E8D5B5] rounded-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-brand-gold flex-shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5 text-brand-navy">
              <p className="font-semibold">Business Account Required for Ordering</p>
              <p className="text-brand-slate">
                To place sample runs or bulk production orders, your business must be registered and
                approved by our administration team.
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
      )}

      {/* Order Placement Modal */}
      <Modal
        isOpen={isOrderModalOpen}
        onClose={() => !isSubmittingOrder && setIsOrderModalOpen(false)}
        title={`Confirm ${isSample ? 'Sample Order (50 pcs)' : 'Bulk Production Order'}`}
        maxWidth="lg"
      >
        <form onSubmit={handlePlaceOrder} className="space-y-4">
          {orderError && (
            <Alert variant="error" title="Order Submission Error">
              {orderError}
            </Alert>
          )}

          {/* Order Summary Box */}
          <div className="p-3 bg-brand-surface-alt/70 border border-brand-border rounded-sm text-xs space-y-2">
            <div className="flex justify-between items-center font-semibold text-brand-navy">
              <span>{product.title}</span>
              <span className="font-mono">{totalQuantity} Pieces</span>
            </div>
            <div className="flex justify-between text-brand-slate">
              <span>Grand Total (Incl. Taxes):</span>
              <span className="font-mono font-bold text-brand-navy">{formatINR(pricing.grandTotal)}</span>
            </div>
            <div className="flex justify-between text-amber-800 font-semibold pt-1 border-t border-brand-border">
              <span>50% Advance Due Upon Approval:</span>
              <span className="font-mono">{formatINR(pricing.advanceAmount)}</span>
            </div>
          </div>

          {/* Consignee Address */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-navy">
              <MapPin className="w-3.5 h-3.5 text-brand-gold" />
              Consignee Delivery Address
            </div>

            <div className="space-y-2">
              <Input
                label="Street Address *"
                placeholder="Industrial Area, Factory Unit or Office Address"
                value={shippingAddressLine1}
                onChange={(e) => setShippingAddressLine1(e.target.value)}
                required
              />
              <Input
                label="Address Line 2 (Optional)"
                placeholder="Suite, Building, Floor"
                value={shippingAddressLine2}
                onChange={(e) => setShippingAddressLine2(e.target.value)}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Input
                  label="City *"
                  placeholder="e.g. Tiruppur"
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  required
                />
                <Input
                  label="State *"
                  placeholder="e.g. Tamil Nadu"
                  value={shippingState}
                  onChange={(e) => setShippingState(e.target.value)}
                  required
                />
                <Input
                  label="Postal Code (6 Digits) *"
                  placeholder="e.g. 641602"
                  value={shippingPostalCode}
                  onChange={(e) => setShippingPostalCode(e.target.value)}
                  maxLength={6}
                  required
                />
              </div>
              <Input
                label="Order Notes / Packing Instructions (Optional)"
                placeholder="Special label, packaging, or delivery requirements..."
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-brand-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsOrderModalOpen(false)}
              disabled={isSubmittingOrder}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isSubmittingOrder}>
              Confirm &amp; Place Order
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
