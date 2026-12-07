'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Alert } from '@/components/ui/Alert';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(search ? { search } : {});
      const res = await fetch(`/api/v1/admin/categories?${params.toString()}`);
      const json = await res.json();
      if (json.success) setCategories(json.data.categories || []);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { loadCategories(); }, [loadCategories]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setAlert(null);
    try {
      const res = await fetch('/api/v1/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, slug, description })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setAlert({ type: 'error', message: json.error || 'Failed to create category.' });
        return;
      }
      setIsModalOpen(false);
      setName('');
      setSlug('');
      setDescription('');
      loadCategories();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/v1/admin/categories?id=${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (json.success) loadCategories();
    else setAlert({ type: 'error', message: json.error || 'Cannot delete category.' });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border pb-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-brand-gold font-bold">Catalogue</p>
          <h1 className="text-2xl font-display font-bold text-brand-navy">Product Categories</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={loadCategories} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>Refresh</Button>
          <Button variant="secondary" size="sm" onClick={() => setIsModalOpen(true)} leftIcon={<Plus className="w-3.5 h-3.5" />}>Add Category</Button>
        </div>
      </div>

      {alert && <Alert variant={alert.type}>{alert.message}</Alert>}

      <div className="bg-white border border-brand-border rounded-xs p-3">
        <Input placeholder="Search categories..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="bg-white border border-brand-border rounded-xs shadow-xs overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-canvas border-b border-brand-border text-[11px] font-bold uppercase text-brand-muted">
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Slug</th>
              <th className="py-3 px-4">Products</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {loading ? (
              <tr><td colSpan={4} className="py-12 text-center text-brand-muted">Loading categories...</td></tr>
            ) : categories.length === 0 ? (
              <tr><td colSpan={4} className="py-12 text-center text-brand-muted">No categories found.</td></tr>
            ) : (
              categories.map((c) => (
                <tr key={c.id} className="hover:bg-canvas/50">
                  <td className="py-3 px-4 font-semibold text-brand-navy">{c.name}</td>
                  <td className="py-3 px-4 font-mono text-brand-muted">/{c.slug}</td>
                  <td className="py-3 px-4 font-mono">{c._count?.products ?? 0}</td>
                  <td className="py-3 px-4 text-right">
                    <Button variant="outline" size="sm" onClick={() => handleDelete(c.id)} leftIcon={<Trash2 className="w-3.5 h-3.5 text-red-600" />}>Delete</Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Category" maxWidth="md">
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-brand-navy mb-1">Category Name *</label>
            <Input required value={name} onChange={(e) => { setName(e.target.value); setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')); }} />
          </div>
          <div>
            <label className="block font-semibold text-brand-navy mb-1">Slug *</label>
            <Input required value={slug} onChange={(e) => setSlug(e.target.value)} />
          </div>
          <div>
            <label className="block font-semibold text-brand-navy mb-1">Description</label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="secondary" isLoading={saving}>Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
