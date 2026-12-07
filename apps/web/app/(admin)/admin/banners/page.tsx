'use client';

import React, { useEffect, useState } from 'react';
import { Plus, RefreshCw, Trash2, Pencil, UploadCloud } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Alert } from '@/components/ui/Alert';

export default function AdminBannersPage() {
  const [banners, setBanners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<any | null>(null);
  const [title, setTitle] = useState('');
  const [desktopImageUrl, setDesktopImageUrl] = useState('');
  const [desktopFileName, setDesktopFileName] = useState('');
  const [mobileImageUrl, setMobileImageUrl] = useState('');
  const [mobileFileName, setMobileFileName] = useState('');
  const [ctaUrl, setCtaUrl] = useState('/shop');
  const [sortOrder, setSortOrder] = useState('0');
  const [uploadingDesktop, setUploadingDesktop] = useState(false);
  const [uploadingMobile, setUploadingMobile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function loadBanners() {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/banners');
      const json = await res.json();
      if (json.success) setBanners(json.data.banners || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadBanners(); }, []);

  function openAddModal() {
    setEditingBanner(null);
    setTitle('');
    setDesktopImageUrl('');
    setDesktopFileName('');
    setMobileImageUrl('');
    setMobileFileName('');
    setCtaUrl('/shop');
    setSortOrder('0');
    setFormError('');
    setIsModalOpen(true);
  }

  function openEditModal(b: any) {
    setEditingBanner(b);
    setTitle(b.title || '');
    setDesktopImageUrl(b.imageUrl || '');
    setDesktopFileName('Existing banner image');
    setMobileImageUrl('');
    setMobileFileName('');
    setCtaUrl(b.buttonLink || '/shop');
    setSortOrder(String(b.displayOrder ?? 0));
    setFormError('');
    setIsModalOpen(true);
  }

  async function handleUpload(file: File | undefined, target: 'desktop' | 'mobile') {
    if (!file) return;
    setFormError('');
    if (target === 'desktop') setUploadingDesktop(true);
    else setUploadingMobile(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/v1/admin/banners/upload', { method: 'POST', body: formData });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFormError(json.error || 'Failed to upload image.');
        return;
      }
      if (target === 'desktop') {
        setDesktopImageUrl(json.data.url);
        setDesktopFileName(json.data.fileName);
      } else {
        setMobileImageUrl(json.data.url);
        setMobileFileName(json.data.fileName);
      }
    } catch {
      setFormError('Network error uploading image.');
    } finally {
      if (target === 'desktop') setUploadingDesktop(false);
      else setUploadingMobile(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (!desktopImageUrl) {
      setFormError('Please upload a Desktop Banner Image.');
      return;
    }
    setSaving(true);
    try {
      const method = editingBanner ? 'PATCH' : 'POST';
      const body = editingBanner
        ? { id: editingBanner.id, title, imageUrlDesktop: desktopImageUrl, ctaUrl, sortOrder }
        : { title, imageUrlDesktop: desktopImageUrl, imageUrlMobile: mobileImageUrl || undefined, ctaUrl, sortOrder };
      const res = await fetch('/api/v1/admin/banners', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFormError(json.error || 'Failed to save banner.');
        return;
      }
      setIsModalOpen(false);
      loadBanners();
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(b: any) {
    await fetch('/api/v1/admin/banners', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: b.id, isActive: !b.isEnabled })
    });
    loadBanners();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/v1/admin/banners?id=${id}`, { method: 'DELETE' });
    loadBanners();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-brand-border pb-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-brand-gold font-bold">Storefront</p>
          <h1 className="text-2xl font-display font-bold text-brand-navy">Homepage Banners</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={loadBanners} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>Refresh</Button>
          <Button variant="secondary" size="sm" onClick={openAddModal} leftIcon={<Plus className="w-3.5 h-3.5" />}>Add Banner</Button>
        </div>
      </div>

      <div className="bg-white border border-brand-border rounded-xs shadow-xs overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-canvas border-b border-brand-border text-[11px] font-bold uppercase text-brand-muted">
              <th className="py-3 px-4">Preview</th>
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {loading ? (
              <tr><td colSpan={5} className="py-12 text-center text-brand-muted">Loading banners...</td></tr>
            ) : banners.length === 0 ? (
              <tr><td colSpan={5} className="py-12 text-center text-brand-muted">No banners configured yet.</td></tr>
            ) : (
              banners.map((b) => (
                <tr key={b.id} className="hover:bg-canvas/50">
                  <td className="py-2.5 px-4">
                    <img src={b.imageUrl} alt={b.title} className="w-20 h-10 object-cover rounded-xs border border-brand-border" />
                  </td>
                  <td className="py-3 px-4 font-semibold text-brand-navy">{b.title}</td>
                  <td className="py-3 px-4 font-mono">{b.displayOrder}</td>
                  <td className="py-3 px-4">
                    <Badge variant={b.isEnabled ? 'success' : 'neutral'} size="sm">{b.isEnabled ? 'Active' : 'Inactive'}</Badge>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <Button variant="outline" size="sm" onClick={() => openEditModal(b)} leftIcon={<Pencil className="w-3 h-3" />}>Edit</Button>
                    <Button variant="outline" size="sm" onClick={() => toggleActive(b)}>{b.isEnabled ? 'Disable' : 'Enable'}</Button>
                    <Button variant="outline" size="sm" onClick={() => handleDelete(b.id)} leftIcon={<Trash2 className="w-3.5 h-3.5 text-red-600" />}>Delete</Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingBanner ? 'Edit Banner' : 'Add Banner'} maxWidth="lg">
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          {formError && <Alert variant="error">{formError}</Alert>}

          <div>
            <label className="block font-semibold text-brand-navy mb-1">Banner Title *</label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          {/* Desktop Banner Image Upload */}
          <div className="space-y-2">
            <label className="block font-semibold text-brand-navy">
              Desktop Banner Image * <span className="text-brand-muted font-normal">(JPG, PNG, WebP • Max 10MB)</span>
            </label>
            <label className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-brand-border rounded-xs bg-brand-canvas cursor-pointer hover:border-brand-gold">
              <UploadCloud className="w-4 h-4 text-brand-gold" />
              <span className="font-semibold text-brand-navy">
                {uploadingDesktop ? 'Uploading...' : desktopImageUrl ? 'Replace Desktop Image' : 'Upload Desktop Image'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="hidden"
                disabled={uploadingDesktop}
                onChange={(e) => handleUpload(e.target.files?.[0], 'desktop')}
              />
            </label>
            {desktopImageUrl && (
              <div className="relative border border-brand-border rounded-xs p-2 bg-white">
                <img src={desktopImageUrl} alt="Desktop preview" className="w-full h-32 object-cover rounded-xs" />
                <div className="flex items-center justify-between mt-1.5 text-[11px]">
                  <span className="text-brand-muted truncate">{desktopFileName}</span>
                  <button type="button" onClick={() => { setDesktopImageUrl(''); setDesktopFileName(''); }} className="text-red-600 font-semibold">Remove</button>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Banner Image Upload (Optional) */}
          <div className="space-y-2">
            <label className="block font-semibold text-brand-navy">
              Mobile Banner Image <span className="text-brand-muted font-normal">(Optional)</span>
            </label>
            <label className="flex items-center justify-center gap-2 p-2.5 border border-dashed border-brand-border rounded-xs bg-brand-canvas cursor-pointer hover:border-brand-gold">
              <UploadCloud className="w-4 h-4 text-brand-gold" />
              <span className="font-semibold text-brand-navy">
                {uploadingMobile ? 'Uploading...' : mobileImageUrl ? 'Replace Mobile Image' : 'Upload Mobile Image'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="hidden"
                disabled={uploadingMobile}
                onChange={(e) => handleUpload(e.target.files?.[0], 'mobile')}
              />
            </label>
            {mobileImageUrl && (
              <div className="relative border border-brand-border rounded-xs p-2 bg-white">
                <img src={mobileImageUrl} alt="Mobile preview" className="w-32 h-24 object-cover rounded-xs" />
                <div className="flex items-center justify-between mt-1 text-[11px]">
                  <span className="text-brand-muted truncate">{mobileFileName}</span>
                  <button type="button" onClick={() => { setMobileImageUrl(''); setMobileFileName(''); }} className="text-red-600 font-semibold">Remove</button>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-brand-navy mb-1">CTA Link URL</label>
              <Input value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} />
            </div>
            <div>
              <label className="block font-semibold text-brand-navy mb-1">Sort Order</label>
              <Input type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="secondary" isLoading={saving} disabled={uploadingDesktop || uploadingMobile || !desktopImageUrl}>
              {editingBanner ? 'Save Changes' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
