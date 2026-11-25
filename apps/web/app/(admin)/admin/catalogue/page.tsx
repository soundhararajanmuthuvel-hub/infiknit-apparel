'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Package,
  Boxes,
  Plus,
  Search,
  Eye,
  CheckCircle,
  XCircle,
  Trash2,
  RefreshCw,
  Layers,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Alert } from '@/components/ui/Alert';
import { formatINR } from '@infiknit/shared';

interface Variant {
  id: string;
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
  priceAdjustment: number;
  isActive: boolean;
}

interface PriceTier {
  id: string;
  minQuantity: number;
  maxQuantity?: number | null;
  unitPrice: number;
}

interface Product {
  id: string;
  catalogueType: 'SAMPLE' | 'BULK';
  title: string;
  slug: string;
  description: string;
  fabricComposition: string;
  gsm: number;
  basePrice: number;
  isPublished: boolean;
  createdAt: string;
  variants: Variant[];
  priceTiers: PriceTier[];
}

export default function AdminCataloguePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'SAMPLE' | 'BULK'>('SAMPLE');
  const [searchQuery, setSearchQuery] = useState('');
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [deleteProduct, setDeleteProduct] = useState<Product | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // New product form state
  const [formCatalogueType, setFormCatalogueType] = useState<'SAMPLE' | 'BULK'>('SAMPLE');
  const [formTitle, setFormTitle] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formFabric, setFormFabric] = useState('100% Super-Combed Bio-Washed Cotton');
  const [formGsm, setFormGsm] = useState('220');
  const [formBasePrice, setFormBasePrice] = useState('450');
  const [formPublished, setFormPublished] = useState(true);
  const [formError, setFormError] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        catalogueType: activeTab,
        limit: '50'
      });
      if (searchQuery.trim()) {
        params.set('search', searchQuery.trim());
      }
      const res = await fetch(`/api/v1/admin/products?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setProducts(data.data.products);
      }
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchQuery]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Auto-slug generator
  function handleTitleChange(val: string) {
    setFormTitle(val);
    const slug = val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    setFormSlug(slug);
  }

  async function handleTogglePublished(product: Product) {
    try {
      const res = await fetch(`/api/v1/admin/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: !product.isPublished })
      });
      const data = await res.json();
      if (data.success) {
        setAlert({
          type: 'success',
          message: `Product "${product.title}" ${!product.isPublished ? 'published to store' : 'moved to draft'}.`
        });
        loadProducts();
      }
    } catch {
      setAlert({ type: 'error', message: 'Failed to update publish state.' });
    }
  }

  async function handleDelete() {
    if (!deleteProduct) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/admin/products/${deleteProduct.id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        setAlert({ type: 'success', message: data.message });
        setDeleteProduct(null);
        loadProducts();
      } else {
        setAlert({ type: 'error', message: data.error || 'Failed to delete product.' });
      }
    } catch {
      setAlert({ type: 'error', message: 'Network error deleting product.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');

    if (!formTitle.trim() || !formSlug.trim() || !formDescription.trim()) {
      setFormError('Please fill in all mandatory product fields.');
      return;
    }

    const gsmNum = parseInt(formGsm, 10);
    const basePriceNum = parseFloat(formBasePrice);

    if (isNaN(gsmNum) || gsmNum <= 0) {
      setFormError('GSM must be a valid positive number.');
      return;
    }
    if (isNaN(basePriceNum) || basePriceNum <= 0) {
      setFormError('Base price must be greater than zero.');
      return;
    }

    setSubmitting(true);

    // Standard sizes and default colours
    const standardSizes = ['S', 'M', 'L', 'XL', '2XL'];
    const standardColours = [
      { name: 'Navy Blue', hex: '#191A1C' },
      { name: 'Classic Black', hex: '#111111' },
      { name: 'Heather Grey', hex: '#888888' },
      { name: 'Pure White', hex: '#FFFFFF' }
    ];

    const variants = [];
    for (const color of standardColours) {
      for (const size of standardSizes) {
        variants.push({
          sku: `${formSlug.toUpperCase()}-${color.name.substring(0, 3).toUpperCase()}-${size}`,
          size,
          colorName: color.name,
          colorHex: color.hex,
          priceAdjustment: 0,
          isActive: true
        });
      }
    }

    // Default tiers for BULK products
    const tiers = formCatalogueType === 'BULK'
      ? [
          { minQuantity: 500, maxQuantity: 999, unitPrice: basePriceNum },
          { minQuantity: 1000, maxQuantity: 2499, unitPrice: Math.round(basePriceNum * 0.92) },
          { minQuantity: 2500, maxQuantity: 4999, unitPrice: Math.round(basePriceNum * 0.85) },
          { minQuantity: 5000, maxQuantity: null, unitPrice: Math.round(basePriceNum * 0.78) }
        ]
      : [];

    const payload = {
      catalogueType: formCatalogueType,
      title: formTitle.trim(),
      slug: formSlug.trim(),
      description: formDescription.trim(),
      fabricComposition: formFabric.trim(),
      gsm: gsmNum,
      basePrice: basePriceNum,
      isPublished: formPublished,
      variants,
      tiers
    };

    try {
      const res = await fetch('/api/v1/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data.success) {
        setAlert({
          type: 'success',
          message: `Product "${formTitle}" successfully created in ${formCatalogueType} catalogue.`
        });
        setIsCreateOpen(false);
        // Reset form
        setFormTitle('');
        setFormSlug('');
        setFormDescription('');
        loadProducts();
      } else {
        setFormError(data.error || 'Failed to create product.');
      }
    } catch {
      setFormError('Network error creating product.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-brand-navy">
            Catalogue Management
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted mt-1">
            Maintain strictly segregated Sample (50 Pcs) and Bulk (500+ MOQ) product catalogues
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadProducts()}
            disabled={loading}
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setFormCatalogueType(activeTab);
              setIsCreateOpen(true);
            }}
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Add Product
          </Button>
        </div>
      </div>

      {/* Alert Notice */}
      {alert && (
        <Alert
          variant={alert.type}
          title={alert.type === 'success' ? 'Success' : 'Notice'}
        >
          {alert.message}
        </Alert>
      )}

      {/* Segregated Catalogue Tabs & Search */}
      <div className="bg-white p-4 rounded-lg border border-brand-border flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        {/* Strict Tabs: Sample vs Bulk */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            onClick={() => setActiveTab('SAMPLE')}
            className={`flex items-center gap-2 px-4 py-2 rounded text-xs font-bold uppercase tracking-wider transition-colors ${
              activeTab === 'SAMPLE'
                ? 'bg-brand-navy text-white'
                : 'bg-gray-100 text-brand-muted hover:bg-gray-200 hover:text-brand-navy'
            }`}
          >
            <Package className="w-4 h-4" />
            Sample Catalogue (50 Pcs)
          </button>
          <button
            onClick={() => setActiveTab('BULK')}
            className={`flex items-center gap-2 px-4 py-2 rounded text-xs font-bold uppercase tracking-wider transition-colors ${
              activeTab === 'BULK'
                ? 'bg-brand-navy text-white'
                : 'bg-gray-100 text-brand-muted hover:bg-gray-200 hover:text-brand-navy'
            }`}
          >
            <Boxes className="w-4 h-4" />
            Bulk Catalogue (500+ MOQ)
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search products by title, GSM, fabric..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded border border-brand-border focus:outline-none focus:border-brand-navy"
          />
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-lg border border-brand-border overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="bg-canvas border-b border-brand-border text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                <th className="py-3 px-4">Product Details</th>
                <th className="py-3 px-4">Specifications</th>
                <th className="py-3 px-4">Base Pricing</th>
                <th className="py-3 px-4">Variants / Tiers</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right pr-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-brand-muted">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-brand-navy border-t-transparent rounded-full animate-spin" />
                      <span>Loading products...</span>
                    </div>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-brand-muted">
                    No products found in the {activeTab.toLowerCase()} catalogue. Click &quot;Add Product&quot; to create one.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-canvas/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-brand-navy">{p.title}</div>
                      <div className="text-[11px] font-mono text-brand-muted">/{p.slug}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-brand-navy">{p.fabricComposition}</div>
                      <div className="text-[11px] text-brand-muted font-medium">{p.gsm} GSM Knit</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-brand-navy">{formatINR(p.basePrice)}</div>
                      <div className="text-[11px] text-brand-muted">per piece</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-brand-navy font-medium">
                        {p.variants.length} Variants
                      </div>
                      {p.catalogueType === 'BULK' && (
                        <div className="text-[11px] text-brand-gold font-semibold">
                          {p.priceTiers.length} Volume Tiers
                        </div>
                      )}
                      {p.catalogueType === 'SAMPLE' && (
                        <div className="text-[11px] text-amber-700 font-semibold">
                          Fixed 50 Pcs Run
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {p.isPublished ? (
                        <Badge variant="success" size="sm">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Published
                        </Badge>
                      ) : (
                        <Badge variant="neutral" size="sm">
                          Draft
                        </Badge>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => setDetailProduct(p)}
                          className="p-1.5 text-gray-500 hover:text-brand-navy rounded hover:bg-gray-100 transition-colors"
                          title="View Specifications"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleTogglePublished(p)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                            p.isPublished
                              ? 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                              : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
                          }`}
                        >
                          {p.isPublished ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          onClick={() => setDeleteProduct(p)}
                          className="p-1.5 text-red-500 hover:text-red-700 rounded hover:bg-red-50 transition-colors"
                          title="Delete Product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Add New Product */}
      {isCreateOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsCreateOpen(false)}
          title={`Create New ${formCatalogueType} Product`}
          maxWidth="lg"
        >
          <form onSubmit={handleCreateProduct} className="space-y-4 text-xs">
            {formError && (
              <Alert variant="error" title="Creation Error">
                {formError}
              </Alert>
            )}

            {/* Catalogue Type Segmented Control */}
            <div>
              <label className="block font-semibold text-brand-navy mb-1.5">
                Target Catalogue Category <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormCatalogueType('SAMPLE')}
                  className={`p-3 rounded border text-left flex items-start gap-2.5 transition-colors ${
                    formCatalogueType === 'SAMPLE'
                      ? 'border-brand-navy bg-brand-navy/5 text-brand-navy font-semibold'
                      : 'border-brand-border bg-white text-brand-muted hover:border-gray-400'
                  }`}
                >
                  <Package className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-bold">Sample Product</div>
                    <div className="text-[11px] font-normal text-brand-muted">
                      Fixed run of exactly 50 pieces.
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setFormCatalogueType('BULK')}
                  className={`p-3 rounded border text-left flex items-start gap-2.5 transition-colors ${
                    formCatalogueType === 'BULK'
                      ? 'border-brand-navy bg-brand-navy/5 text-brand-navy font-semibold'
                      : 'border-brand-border bg-white text-brand-muted hover:border-gray-400'
                  }`}
                >
                  <Boxes className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-bold">Bulk Product</div>
                    <div className="text-[11px] font-normal text-brand-muted">
                      Industrial MOQ of 500+ with volume scaling tiers.
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Product Title and Auto-Slug */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-brand-navy mb-1">
                  Product Title <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="e.g. Premium Heavyweight Cotton Hoodie"
                  value={formTitle}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-brand-navy mb-1">
                  URL Slug <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="premium-heavyweight-cotton-hoodie"
                  value={formSlug}
                  onChange={(e) => setFormSlug(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Specifications: Fabric, GSM, Base Price */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-brand-navy mb-1">
                  Fabric Composition <span className="text-red-500">*</span>
                </label>
                <Input
                  value={formFabric}
                  onChange={(e) => setFormFabric(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-brand-navy mb-1">
                  GSM Weight <span className="text-red-500">*</span>
                </label>
                <Input
                  type="number"
                  value={formGsm}
                  onChange={(e) => setFormGsm(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-brand-navy mb-1">
                  Base Price (₹ / pc) <span className="text-red-500">*</span>
                </label>
                <Input
                  type="number"
                  step="0.01"
                  value={formBasePrice}
                  onChange={(e) => setFormBasePrice(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block font-semibold text-brand-navy mb-1">
                Product Description <span className="text-red-500">*</span>
              </label>
              <Textarea
                rows={3}
                placeholder="Industrial specifications, stitching details, pre-shrunk finish, ribbing..."
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                required
              />
            </div>

            {/* Default Variants Notice */}
            <div className="p-3 bg-canvas border border-brand-border rounded">
              <span className="font-semibold text-brand-navy block mb-1">
                Pre-Configured Industrial Matrix:
              </span>
              <p className="text-brand-muted text-[11px]">
                Will generate 20 variants automatically: 5 standard sizes (S, M, L, XL, 2XL) across 4 core
                apparel colours (Navy Blue, Classic Black, Heather Grey, Pure White).
              </p>
              {formCatalogueType === 'BULK' && (
                <p className="text-brand-gold text-[11px] font-semibold mt-1">
                  Volume tiers will be seeded automatically: 500-999 (base price), 1000-2499 (8% off),
                  2500-4999 (15% off), 5000+ (22% off).
                </p>
              )}
            </div>

            {/* Publish Checkbox */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="publishCheckbox"
                checked={formPublished}
                onChange={(e) => setFormPublished(e.target.checked)}
                className="rounded border-brand-border text-brand-navy focus:ring-brand-navy"
              />
              <label htmlFor="publishCheckbox" className="font-semibold text-brand-navy">
                Publish immediately to active public catalogue
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-brand-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreateOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Product'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: View Product Dossier */}
      {detailProduct && (
        <Modal
          isOpen={true}
          onClose={() => setDetailProduct(null)}
          title={`Product Specifications: ${detailProduct.title}`}
          maxWidth="lg"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-canvas rounded border border-brand-border">
              <div>
                <span className="text-brand-muted block">Catalogue</span>
                <span className="font-bold text-brand-navy">{detailProduct.catalogueType}</span>
              </div>
              <div>
                <span className="text-brand-muted block">Fabric</span>
                <span className="font-bold text-brand-navy">{detailProduct.fabricComposition}</span>
              </div>
              <div>
                <span className="text-brand-muted block">GSM</span>
                <span className="font-bold text-brand-navy">{detailProduct.gsm} GSM</span>
              </div>
              <div>
                <span className="text-brand-muted block">Base Price</span>
                <span className="font-bold text-brand-navy">{formatINR(detailProduct.basePrice)}</span>
              </div>
            </div>

            <div>
              <span className="font-semibold text-brand-navy block mb-1">Description</span>
              <p className="text-brand-muted leading-relaxed">{detailProduct.description}</p>
            </div>

            {/* Price Tiers for Bulk */}
            {detailProduct.priceTiers.length > 0 && (
              <div>
                <span className="font-semibold text-brand-navy block mb-1">Volume Pricing Tiers</span>
                <div className="border border-brand-border rounded overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-canvas border-b border-brand-border text-[11px] font-bold text-brand-muted uppercase">
                      <tr>
                        <th className="p-2">Quantity Bracket</th>
                        <th className="p-2">Tier Unit Price</th>
                        <th className="p-2">Savings vs Base</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border">
                      {detailProduct.priceTiers.map((tier) => {
                        const savings = Math.max(0, detailProduct.basePrice - tier.unitPrice);
                        const percent = ((savings / detailProduct.basePrice) * 100).toFixed(0);
                        return (
                          <tr key={tier.id}>
                            <td className="p-2 font-mono">
                              {tier.minQuantity} - {tier.maxQuantity || 'Unlimited'} pcs
                            </td>
                            <td className="p-2 font-bold text-brand-navy">{formatINR(tier.unitPrice)}</td>
                            <td className="p-2 text-green-700 font-semibold">{percent}% off</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Variants Matrix */}
            <div>
              <span className="font-semibold text-brand-navy block mb-1">
                Active Variants ({detailProduct.variants.length})
              </span>
              <div className="max-h-48 overflow-y-auto border border-brand-border rounded p-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {detailProduct.variants.map((v) => (
                  <div key={v.id} className="p-2 bg-canvas rounded border border-brand-border flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-brand-navy">{v.colorName}</div>
                      <div className="text-[10px] text-brand-muted font-mono">{v.size} &bull; {v.sku}</div>
                    </div>
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/20"
                      style={{ backgroundColor: v.colorHex }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="outline" size="sm" onClick={() => setDetailProduct(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Confirm Delete */}
      {deleteProduct && (
        <Modal
          isOpen={true}
          onClose={() => setDeleteProduct(null)}
          title="Delete Product"
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <p className="text-brand-navy">
              Are you sure you want to permanently delete{' '}
              <strong>&quot;{deleteProduct.title}&quot;</strong>?
            </p>
            <p className="text-brand-muted">
              This action cannot be undone. All variants, volume tiers, and product specifications will be
              removed from the database.
            </p>

            <div className="flex justify-end gap-3 pt-3 border-t border-brand-border">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeleteProduct(null)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleDelete}
                disabled={submitting}
              >
                {submitting ? 'Deleting...' : 'Confirm Delete'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
