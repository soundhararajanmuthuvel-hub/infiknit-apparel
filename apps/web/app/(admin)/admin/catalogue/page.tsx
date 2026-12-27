'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Package,
  Boxes,
  Plus,
  Search,
  Eye,
  Pencil,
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
import { ProductPricingMatrix, PricingMatrixRow } from '@/components/admin/ProductPricingMatrix';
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
  orderType?: string;
  size?: string;
  minQuantity: number;
  maxQuantity?: number | null;
  unitPrice: number;
}

interface ProductImageItem {
  id?: string;
  url: string;
  altText?: string | null;
  sortOrder: number;
  isPrimary: boolean;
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
  images?: ProductImageItem[];
}

const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];

const STANDARD_COLOURS = [
  { name: 'Navy Blue', hex: '#101E30' },
  { name: 'Classic Black', hex: '#111111' },
  { name: 'Heather Grey', hex: '#888888' },
  { name: 'Pure White', hex: '#FFFFFF' },
  { name: 'Maroon', hex: '#6B1D2F' }
];

export default function AdminCataloguePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'SAMPLE' | 'BULK'>('SAMPLE');
  const [searchQuery, setSearchQuery] = useState('');
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [pricingMatrixRows, setPricingMatrixRows] = useState<PricingMatrixRow[]>([]);
  const [editModalTab, setEditModalTab] = useState<'details' | 'inventory'>('details');
  const [editingVariants, setEditingVariants] = useState<any[]>([]);
  const [previewImageProduct, setPreviewImageProduct] = useState<Product | null>(null);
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
  const [formSizes, setFormSizes] = useState<string[]>(['S', 'M', 'L', 'XL', '2XL']);
  const [customSizeInput, setCustomSizeInput] = useState('');
  const [formColours, setFormColours] = useState<{ name: string; hex: string }[]>(STANDARD_COLOURS.slice(0, 4));
  const [customColourName, setCustomColourName] = useState('');
  const [customColourHex, setCustomColourHex] = useState('#2E5A88');
  const [formImages, setFormImages] = useState<ProductImageItem[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);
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

  async function handleImageUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploadingImages(true);
    setFormError('');
    try {
      const formData = new FormData();
      Array.from(files).forEach((file) => formData.append('files', file));
      const res = await fetch('/api/v1/admin/products/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.success && data.data?.images) {
        setFormImages((prev) => {
          const hasPrimary = prev.some((i) => i.isPrimary);
          const added: ProductImageItem[] = data.data.images.map((img: any, idx: number) => ({
            url: img.url,
            altText: img.fileName,
            sortOrder: prev.length + idx,
            isPrimary: !hasPrimary && idx === 0
          }));
          return [...prev, ...added];
        });
      } else {
        setFormError(data.error || 'Failed to upload images.');
      }
    } catch {
      setFormError('Network error uploading images.');
    } finally {
      setUploadingImages(false);
    }
  }

  function setPrimaryImage(index: number) {
    setFormImages((prev) =>
      prev.map((img, i) => ({ ...img, isPrimary: i === index }))
    );
  }

  function moveImage(index: number, direction: -1 | 1) {
    setFormImages((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((img, i) => ({ ...img, sortOrder: i }));
    });
  }

  function removeImage(index: number) {
    setFormImages((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length > 0 && !next.some((i) => i.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next.map((img, i) => ({ ...img, sortOrder: i }));
    });
  }

  async function handleReplaceImage(index: number, files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setUploadingImages(true);
    setFormError('');
    try {
      const formData = new FormData();
      formData.append('files', file);
      const res = await fetch('/api/v1/admin/products/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      const uploaded = data.data?.images?.[0];
      if (data.success && uploaded?.url) {
        setFormImages((prev) =>
          prev.map((img, i) =>
            i === index
              ? {
                  ...img,
                  url: uploaded.url,
                  altText: uploaded.fileName || img.altText
                }
              : img
          )
        );
      } else {
        setFormError(data.error || 'Failed to replace image.');
      }
    } catch {
      setFormError('Network error replacing image.');
    } finally {
      setUploadingImages(false);
    }
  }

  function toggleSize(size: string) {
    setFormSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  }

  function addCustomSize() {
    const val = customSizeInput.trim().toUpperCase();
    if (!val || val.length > 10) return;
    if (!formSizes.includes(val)) {
      setFormSizes((prev) => [...prev, val]);
    }
    setCustomSizeInput('');
  }

  function toggleColour(colour: { name: string; hex: string }) {
    setFormColours((prev) =>
      prev.some((c) => c.name === colour.name)
        ? prev.filter((c) => c.name !== colour.name)
        : [...prev, colour]
    );
  }

  function addCustomColour() {
    const name = customColourName.trim();
    if (!name) return;
    if (!formColours.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      setFormColours((prev) => [...prev, { name, hex: customColourHex }]);
    }
    setCustomColourName('');
  }

  function openCreateModal() {
    setEditingProductId(null);
    setEditModalTab('details');
    setEditingVariants([]);
    setFormCatalogueType(activeTab);
    setFormTitle('');
    setFormSlug('');
    setFormDescription('');
    setFormFabric('100% Super-Combed Bio-Washed Cotton');
    setFormGsm('220');
    setFormBasePrice('450');
    setFormPublished(true);
    setFormImages([]);
    setFormSizes(['S', 'M', 'L', 'XL', '2XL']);
    setFormColours(STANDARD_COLOURS.slice(0, 4));
    setPricingMatrixRows([]);
    setFormError('');
    setIsCreateOpen(true);
  }

  async function openEditModal(product: Product) {
    setFormError('');
    setEditingProductId(product.id);
    setEditModalTab('details');
    try {
      const res = await fetch(`/api/v1/admin/products/${product.id}`);
      const data = await res.json();
      const p: Product = data.success && data.data ? data.data : product;
      setEditingVariants(p.variants || []);
      setPricingMatrixRows(
        (p.priceTiers || []).map((t) => ({
          id: t.id,
          orderType: t.orderType === 'SAMPLE' ? 'SAMPLE' : (t.minQuantity === 50 ? 'SAMPLE' : 'BULK'),
          minQuantity: t.minQuantity,
          maxQuantity: t.maxQuantity ?? null,
          size: t.size || 'S-XL',
          unitPrice: Number(t.unitPrice),
          enabled: true
        }))
      );
      setFormCatalogueType(p.catalogueType);
      setFormTitle(p.title);
      setFormSlug(p.slug);
      setFormDescription(p.description || '');
      setFormFabric(p.fabricComposition);
      setFormGsm(String(p.gsm));
      setFormBasePrice(String(p.basePrice));
      setFormPublished(p.isPublished);
      setFormImages(
        (p.images || []).map((img, idx) => ({
          id: img.id,
          url: img.url,
          altText: img.altText || p.title,
          sortOrder: img.sortOrder ?? idx,
          isPrimary: Boolean(img.isPrimary)
        }))
      );
      const existingSizes = Array.from(new Set((p.variants || []).map((v) => v.size)));
      setFormSizes(existingSizes.length > 0 ? existingSizes : ['S', 'M', 'L', 'XL', '2XL']);
      const colourMap = new Map<string, string>();
      (p.variants || []).forEach((v) => {
        if (!colourMap.has(v.colorName)) colourMap.set(v.colorName, v.colorHex);
      });
      const existingColours = Array.from(colourMap.entries()).map(([name, hex]) => ({ name, hex }));
      setFormColours(existingColours.length > 0 ? existingColours : STANDARD_COLOURS.slice(0, 4));
      setIsCreateOpen(true);
    } catch {
      setAlert({ type: 'error', message: 'Failed to load product details for editing.' });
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

    if (formSizes.length === 0) {
      setFormError('Please select at least one size.');
      return;
    }
    if (formColours.length === 0) {
      setFormError('Please select at least one colour.');
      return;
    }

    setSubmitting(true);

    const variants = [];
    for (const color of formColours) {
      for (const size of formSizes) {
        variants.push({
          sku: `${formSlug.toUpperCase()}-${color.name.replace(/\s+/g, '').substring(0, 3).toUpperCase()}-${size}`,
          size,
          colorName: color.name,
          colorHex: color.hex,
          priceAdjustment: 0,
          isActive: true
        });
      }
    }

    // Default tiers for BULK products
    const enabledMatrixTiers = pricingMatrixRows.filter((r) => r.enabled);
    const tiers = enabledMatrixTiers.length > 0
      ? enabledMatrixTiers.map((r) => ({
          orderType: r.orderType,
          size: r.size.trim() || 'S-XL',
          minQuantity: r.minQuantity,
          maxQuantity: r.maxQuantity,
          unitPrice: r.unitPrice
        }))
      : formCatalogueType === 'BULK'
        ? [
            { orderType: 'BULK' as const, size: 'S-XL', minQuantity: 500, maxQuantity: 999, unitPrice: basePriceNum },
            { orderType: 'BULK' as const, size: 'S-XL', minQuantity: 1000, maxQuantity: 2499, unitPrice: Math.round(basePriceNum * 0.92) },
            { orderType: 'BULK' as const, size: 'S-XL', minQuantity: 2500, maxQuantity: 4999, unitPrice: Math.round(basePriceNum * 0.85) },
            { orderType: 'BULK' as const, size: 'S-XL', minQuantity: 5000, maxQuantity: null, unitPrice: Math.round(basePriceNum * 0.78) }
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
      tiers,
      images: formImages.map((img, idx) => ({
        ...img,
        sortOrder: idx
      }))
    };

    try {
      const endpoint = editingProductId
        ? `/api/v1/admin/products/${editingProductId}`
        : '/api/v1/admin/products';
      const method = editingProductId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data.success) {
        setAlert({
          type: 'success',
          message: editingProductId
            ? `Product "${formTitle}" updated successfully.`
            : `Product "${formTitle}" successfully created in ${formCatalogueType} catalogue.`
        });
        setIsCreateOpen(false);
        setEditingProductId(null);
        // Reset form
        setFormTitle('');
        setFormSlug('');
        setFormDescription('');
        setFormImages([]);
        setFormSizes(['S', 'M', 'L', 'XL', '2XL']);
        setFormColours(STANDARD_COLOURS.slice(0, 4));
        setPricingMatrixRows([]);
        setEditingVariants([]);
        loadProducts();
      } else {
        const fieldErrors = data.errors
          ? Object.entries(data.errors as Record<string, string[]>)
              .flatMap(([field, msgs]) => (msgs || []).map((m) => `${field}: ${m}`))
              .join(' | ')
          : '';
        setFormError(fieldErrors ? `${data.error || 'Invalid product input'} (${fieldErrors})` : (data.error || `Failed to ${editingProductId ? 'update' : 'create'} product.`));
      }
    } catch {
      setFormError(`Network error ${editingProductId ? 'updating' : 'creating'} product.`);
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
            onClick={openCreateModal}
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
                <th className="py-3 px-4 w-20">Product Image</th>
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
                  <td colSpan={7} className="py-12 text-center text-brand-muted">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-brand-navy border-t-transparent rounded-full animate-spin" />
                      <span>Loading products...</span>
                    </div>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-brand-muted">
                    No products found in the {activeTab.toLowerCase()} catalogue. Click &quot;Add Product&quot; to create one.
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const primaryImg = p.images?.find((img) => img.isPrimary) || p.images?.[0];
                  return (
                  <tr key={p.id} className="hover:bg-canvas/50 transition-colors">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setPreviewImageProduct(p)}
                        title={p.images && p.images.length > 1 ? `View Images (${p.images.length})` : 'Preview Image'}
                        className="relative w-16 h-16 rounded-xs border border-brand-border bg-brand-canvas overflow-hidden flex items-center justify-center group focus:outline-none focus:ring-2 focus:ring-brand-gold"
                      >
                        {primaryImg?.url ? (
                          <img
                            src={primaryImg.url}
                            alt={primaryImg.altText || p.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-brand-navy/35">
                            <Layers className="w-5 h-5" />
                            <span className="text-[8px] font-mono uppercase tracking-tighter mt-0.5">InfiKnit</span>
                          </div>
                        )}
                        {p.images && p.images.length > 1 && (
                          <span className="absolute bottom-0.5 right-0.5 px-1 py-0.2 bg-brand-navy/85 text-white text-[9px] font-mono rounded-xs">
                            +{p.images.length - 1}
                          </span>
                        )}
                      </button>
                    </td>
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
                          onClick={() => openEditModal(p)}
                          className="p-1.5 text-brand-navy hover:text-brand-gold rounded hover:bg-brand-gold/10 transition-colors"
                          title="Edit Product"
                        >
                          <Pencil className="w-4 h-4" />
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Add / Edit Product */}
      {isCreateOpen && (
        <Modal
          isOpen={true}
          onClose={() => {
            setIsCreateOpen(false);
            setEditingProductId(null);
            setEditingVariants([]);
            setPricingMatrixRows([]);
            setFormError('');
          }}
          title={editingProductId ? `Edit ${formCatalogueType} Product` : `Create New ${formCatalogueType} Product`}
          maxWidth="lg"
        >
          {editingProductId && (
            <div className="flex border-b border-brand-border mb-4 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setEditModalTab('details')}
                className={`px-4 py-2 border-b-2 transition-colors ${editModalTab === 'details' ? 'border-brand-navy text-brand-navy' : 'border-transparent text-brand-muted hover:text-brand-navy'}`}
              >
                Product Details
              </button>
              <button
                type="button"
                onClick={() => setEditModalTab('inventory')}
                className={`px-4 py-2 border-b-2 transition-colors ${editModalTab === 'inventory' ? 'border-brand-navy text-brand-navy' : 'border-transparent text-brand-muted hover:text-brand-navy'}`}
              >
                Inventory ({editingVariants.length} Variants)
              </button>
            </div>
          )}

          {editingProductId && editModalTab === 'inventory' ? (
            <div className="space-y-3 text-xs">
              <p className="text-brand-muted">
                Variant-level physical stock (Physical = Available + Reserved). Use Inventory Management &gt; Stock In / Stock Out to update quantities.
              </p>
              <div className="border border-brand-border rounded-xs overflow-x-auto max-h-80">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-canvas border-b border-brand-border text-[10px] font-bold uppercase text-brand-muted">
                    <tr>
                      <th className="p-2.5">SKU</th>
                      <th className="p-2.5">Size</th>
                      <th className="p-2.5">Colour</th>
                      <th className="p-2.5 text-right">Available</th>
                      <th className="p-2.5 text-right">Reserved</th>
                      <th className="p-2.5 text-right">Physical</th>
                      <th className="p-2.5 text-right">Min Level</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {editingVariants.map((v: any) => {
                      const avail = (v.inventoryStocks || []).reduce((a: number, s: any) => a + s.availableQty, 0);
                      const resv = (v.inventoryStocks || []).reduce((a: number, s: any) => a + s.reservedQty, 0);
                      const minLvl = v.inventoryStocks?.[0]?.minStockLevel ?? 10;
                      return (
                        <tr key={v.id} className="hover:bg-canvas/50">
                          <td className="p-2.5 font-mono text-[11px]">{v.sku}</td>
                          <td className="p-2.5 font-semibold">{v.size}</td>
                          <td className="p-2.5">
                            <span className="inline-flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full border border-black/20" style={{ backgroundColor: v.colorHex }} />
                              {v.colorName}
                            </span>
                          </td>
                          <td className="p-2.5 text-right font-mono font-bold text-brand-navy">{avail}</td>
                          <td className="p-2.5 text-right font-mono text-brand-muted">{resv}</td>
                          <td className="p-2.5 text-right font-mono font-bold text-brand-navy">{avail + resv}</td>
                          <td className="p-2.5 text-right font-mono text-brand-muted">{minLvl}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
          <form onSubmit={handleCreateProduct} className="space-y-4 text-xs">
            {formError && (
              <Alert variant="error" title={editingProductId ? 'Update Error' : 'Creation Error'}>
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

            {/* Product Images Upload */}
            <div className="space-y-2">
              <label className="block font-semibold text-brand-navy">
                Product Images <span className="text-brand-slate font-normal">(JPG, PNG, WebP • Max 10MB)</span>
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  multiple
                  disabled={uploadingImages}
                  onChange={(e) => {
                    handleImageUpload(e.target.files);
                    e.target.value = '';
                  }}
                  className="block w-full text-xs text-brand-slate file:mr-3 file:py-1.5 file:px-3 file:rounded-xs file:border file:border-brand-border file:text-xs file:font-semibold file:bg-brand-canvas file:text-brand-navy hover:file:bg-brand-gold/10"
                />
                {uploadingImages && <span className="text-xs text-brand-gold font-medium shrink-0">Uploading...</span>}
              </div>
              {formImages.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                  {formImages.map((img, idx) => (
                    <div key={`${img.url}-${idx}`} className={`relative border rounded-xs p-1.5 bg-white ${img.isPrimary ? 'border-brand-gold ring-1 ring-brand-gold' : 'border-brand-border'}`}>
                      <img src={img.url} alt={img.altText || 'Preview'} className="w-full h-20 object-cover rounded-xs" />
                      <div className="flex items-center justify-between gap-1 mt-1.5">
                        <button
                          type="button"
                          onClick={() => setPrimaryImage(idx)}
                          className={`text-[10px] px-1.5 py-0.5 rounded-xs font-semibold ${img.isPrimary ? 'bg-brand-gold text-brand-navy' : 'bg-brand-canvas text-brand-slate hover:text-brand-navy'}`}
                        >
                          {img.isPrimary ? 'Primary' : 'Set Cover'}
                        </button>
                        <div className="flex items-center gap-1">
                          <label
                            className="text-[10px] px-1 py-0.5 text-brand-navy hover:text-brand-gold cursor-pointer font-semibold"
                            title="Replace image"
                          >
                            Replace
                            <input
                              type="file"
                              accept="image/jpeg,image/jpg,image/png,image/webp"
                              className="hidden"
                              disabled={uploadingImages}
                              onChange={(e) => {
                                handleReplaceImage(idx, e.target.files);
                                e.target.value = '';
                              }}
                            />
                          </label>
                          <button type="button" onClick={() => moveImage(idx, -1)} disabled={idx === 0} className="text-[10px] px-1 text-brand-slate hover:text-brand-navy disabled:opacity-30" title="Move left">↑</button>
                          <button type="button" onClick={() => moveImage(idx, 1)} disabled={idx === formImages.length - 1} className="text-[10px] px-1 text-brand-slate hover:text-brand-navy disabled:opacity-30" title="Move right">↓</button>
                          <button type="button" onClick={() => removeImage(idx)} className="text-[10px] px-1 text-red-600 hover:text-red-800" title="Remove image">✕</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Available Sizes */}
            <div className="space-y-2">
              <label className="block font-semibold text-brand-navy">
                Available Sizes <span className="text-red-500">*</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {STANDARD_SIZES.map((sz) => {
                  const active = formSizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => toggleSize(sz)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-xs border transition-colors ${active ? 'bg-brand-navy text-white border-brand-navy' : 'bg-white text-brand-slate border-brand-border hover:border-brand-navy'}`}
                    >
                      {sz}
                    </button>
                  );
                })}
                {formSizes.filter((s) => !STANDARD_SIZES.includes(s)).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => toggleSize(sz)}
                    className="px-2.5 py-1 text-xs font-semibold rounded-xs border bg-brand-gold/20 text-brand-navy border-brand-gold"
                  >
                    {sz} ✕
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 max-w-xs">
                <Input
                  placeholder="Custom size (e.g. 6XL)"
                  value={customSizeInput}
                  onChange={(e) => setCustomSizeInput(e.target.value)}
                />
                <Button type="button" variant="outline" size="sm" onClick={addCustomSize}>Add</Button>
              </div>
            </div>

            {/* Available Colours */}
            <div className="space-y-2">
              <label className="block font-semibold text-brand-navy">
                Available Colours <span className="text-red-500">*</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {STANDARD_COLOURS.map((col) => {
                  const active = formColours.some((c) => c.name === col.name);
                  return (
                    <button
                      key={col.name}
                      type="button"
                      onClick={() => toggleColour(col)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-xs border flex items-center gap-1.5 transition-colors ${active ? 'bg-brand-navy text-white border-brand-navy' : 'bg-white text-brand-slate border-brand-border hover:border-brand-navy'}`}
                    >
                      <span className="w-3 h-3 rounded-full border border-black/20 shrink-0" style={{ backgroundColor: col.hex }} />
                      {col.name}
                    </button>
                  );
                })}
                {formColours.filter((c) => !STANDARD_COLOURS.some((sc) => sc.name === c.name)).map((col) => (
                  <button
                    key={col.name}
                    type="button"
                    onClick={() => toggleColour(col)}
                    className="px-2.5 py-1 text-xs font-semibold rounded-xs border flex items-center gap-1.5 bg-brand-gold/20 text-brand-navy border-brand-gold"
                  >
                    <span className="w-3 h-3 rounded-full border border-black/20 shrink-0" style={{ backgroundColor: col.hex }} />
                    {col.name} ✕
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 max-w-md">
                <input
                  type="color"
                  value={customColourHex}
                  onChange={(e) => setCustomColourHex(e.target.value)}
                  className="w-8 h-8 p-0.5 border border-brand-border rounded-xs cursor-pointer"
                />
                <Input
                  placeholder="Custom colour name"
                  value={customColourName}
                  onChange={(e) => setCustomColourName(e.target.value)}
                />
                <Button type="button" variant="outline" size="sm" onClick={addCustomColour}>Add</Button>
              </div>
            </div>

            <ProductPricingMatrix rows={pricingMatrixRows} onChange={setPricingMatrixRows} />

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
                {submitting
                  ? (editingProductId ? 'Updating...' : 'Creating...')
                  : (editingProductId ? 'Update Product' : 'Create Product')}
              </Button>
            </div>
          </form>
          )}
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

      {/* Modal: Preview Product Images */}
      {previewImageProduct && (
        <Modal
          isOpen={true}
          onClose={() => setPreviewImageProduct(null)}
          title={`Product Images: ${previewImageProduct.title}`}
          maxWidth="lg"
        >
          <div className="space-y-4 text-xs">
            {previewImageProduct.images && previewImageProduct.images.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {previewImageProduct.images.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className={`rounded border p-2 bg-white space-y-2 ${
                      img.isPrimary ? 'border-brand-gold ring-1 ring-brand-gold' : 'border-brand-border'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden rounded-xs bg-brand-canvas">
                      <img
                        src={img.url}
                        alt={img.altText || previewImageProduct.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-brand-slate">{img.altText || `Image ${idx + 1}`}</span>
                      {img.isPrimary && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold bg-brand-gold text-brand-navy rounded-xs shrink-0">
                          Primary
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center text-brand-muted space-y-2 bg-canvas rounded border border-brand-border">
                <Layers className="w-8 h-8 mx-auto text-brand-navy/35" />
                <p>No genuine product images uploaded yet for this product.</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const target = previewImageProduct;
                    setPreviewImageProduct(null);
                    openEditModal(target);
                  }}
                >
                  Upload Images in Edit Mode
                </Button>
              </div>
            )}
            <div className="flex justify-end pt-2 border-t border-brand-border">
              <Button variant="outline" size="sm" onClick={() => setPreviewImageProduct(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
