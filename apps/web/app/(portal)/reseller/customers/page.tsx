'use client';

import React, { useEffect, useState } from 'react';
import { Users, Plus, Search, Pencil, X } from 'lucide-react';

interface ResellerCustomer {
  id: string;
  customerName: string;
  businessName: string | null;
  contactPerson: string | null;
  email: string;
  phone: string;
  billingAddress: string | null;
  deliveryAddress: string | null;
  gstNumber: string | null;
  notes: string | null;
}

export default function ResellerCustomersPage() {
  const [customers, setCustomers] = useState<ResellerCustomer[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ResellerCustomer | null>(null);
  const [form, setForm] = useState({
    customerName: '',
    businessName: '',
    contactPerson: '',
    email: '',
    phone: '',
    billingAddress: '',
    deliveryAddress: '',
    gstNumber: '',
    notes: ''
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadCustomers = async (q = '') => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/reseller/customers?search=${encodeURIComponent(q)}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'Failed to load customers.');
      } else {
        setCustomers(json.data || []);
      }
    } catch {
      setError('Network error loading customers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      customerName: '',
      businessName: '',
      contactPerson: '',
      email: '',
      phone: '',
      billingAddress: '',
      deliveryAddress: '',
      gstNumber: '',
      notes: ''
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (c: ResellerCustomer) => {
    setEditing(c);
    setForm({
      customerName: c.customerName,
      businessName: c.businessName || '',
      contactPerson: c.contactPerson || '',
      email: c.email,
      phone: c.phone,
      billingAddress: c.billingAddress || '',
      deliveryAddress: c.deliveryAddress || '',
      gstNumber: c.gstNumber || '',
      notes: c.notes || ''
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const url = editing ? `/api/v1/reseller/customers/${editing.id}` : '/api/v1/reseller/customers';
      const method = editing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFormError(json.error || 'Failed to save customer.');
        return;
      }
      setModalOpen(false);
      await loadCustomers(search);
    } catch {
      setFormError('Network error saving customer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border pb-4">
        <div>
          <h1 className="text-xl font-bold text-brand-navy flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-gold" />
            My Customers
          </h1>
          <p className="text-xs text-brand-slate mt-1">Manage your B2B end customers and delivery details.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#101F30] hover:bg-[#192D44] text-white text-xs font-bold rounded-sm"
        >
          <Plus className="w-4 h-4 text-brand-gold" />
          Add Customer
        </button>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-brand-slate absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              loadCustomers(e.target.value);
            }}
            placeholder="Search by name, business, email, phone..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-brand-border rounded-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
          />
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-sm">{error}</div>
      )}

      {loading ? (
        <div className="p-6 text-xs text-brand-slate">Loading customers...</div>
      ) : customers.length === 0 ? (
        <div className="p-8 bg-white border border-brand-border rounded-sm text-center text-xs text-brand-slate">
          No customers found. Click &ldquo;Add Customer&rdquo; to add your first customer.
        </div>
      ) : (
        <div className="bg-white border border-brand-border rounded-sm overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-brand-surface text-brand-slate uppercase">
              <tr>
                <th className="p-3">Customer</th>
                <th className="p-3">Business</th>
                <th className="p-3">Email &amp; Phone</th>
                <th className="p-3">GSTIN</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-brand-surface/40">
                  <td className="p-3 font-semibold text-brand-navy">{c.customerName}</td>
                  <td className="p-3">{c.businessName || '—'}</td>
                  <td className="p-3">
                    <div>{c.email}</div>
                    <div className="text-brand-slate">{c.phone}</div>
                  </td>
                  <td className="p-3">{c.gstNumber || '—'}</td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="inline-flex items-center gap-1 text-brand-navy hover:text-brand-gold font-semibold"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-lg bg-white border border-brand-border rounded-sm shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-brand-border pb-3">
              <h2 className="text-sm font-bold text-brand-navy">
                {editing ? 'Edit Customer' : 'Add New Customer'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-brand-slate hover:text-brand-navy">
                <X className="w-4 h-4" />
              </button>
            </div>
            {formError && <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs">{formError}</div>}
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-brand-navy mb-1">Customer Name *</label>
                  <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="w-full px-3 py-2 border border-brand-border rounded-sm" />
                </div>
                <div>
                  <label className="block font-semibold text-brand-navy mb-1">Business Name</label>
                  <input value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="w-full px-3 py-2 border border-brand-border rounded-sm" />
                </div>
                <div>
                  <label className="block font-semibold text-brand-navy mb-1">Email *</label>
                  <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 border border-brand-border rounded-sm" />
                </div>
                <div>
                  <label className="block font-semibold text-brand-navy mb-1">Phone *</label>
                  <input type="tel" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 border border-brand-border rounded-sm" />
                </div>
                <div>
                  <label className="block font-semibold text-brand-navy mb-1">Contact Person</label>
                  <input value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="w-full px-3 py-2 border border-brand-border rounded-sm" />
                </div>
                <div>
                  <label className="block font-semibold text-brand-navy mb-1">GSTIN</label>
                  <input value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })} className="w-full px-3 py-2 border border-brand-border rounded-sm" />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-brand-navy mb-1">Billing Address</label>
                <input value={form.billingAddress} onChange={(e) => setForm({ ...form, billingAddress: e.target.value })} className="w-full px-3 py-2 border border-brand-border rounded-sm" />
              </div>
              <div>
                <label className="block font-semibold text-brand-navy mb-1">Delivery Address</label>
                <input value={form.deliveryAddress} onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })} className="w-full px-3 py-2 border border-brand-border rounded-sm" />
              </div>
              <div>
                <label className="block font-semibold text-brand-navy mb-1">Notes</label>
                <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 border border-brand-border rounded-sm" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-brand-border rounded-sm font-semibold">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 bg-[#101F30] text-white rounded-sm font-bold disabled:opacity-60">
                  {saving ? 'Saving...' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
