'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus, RefreshCw, Shield, Pencil, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Alert } from '@/components/ui/Alert';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState('');
  const [useCustomRole, setUseCustomRole] = useState(false);
  const [customRoleName, setCustomRoleName] = useState('');
  const [selectedPermIds, setSelectedPermIds] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(search ? { search } : {});
      const res = await fetch(`/api/v1/admin/users?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setUsers(json.data.users || []);
        setRoles(json.data.roles || []);
        setPermissions(json.data.permissions || []);
      } else {
        setAlert({ type: 'error', message: json.error || 'Access denied.' });
      }
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  function openAddModal() {
    setEditingUser(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setPassword('');
    setRoleId(roles[0]?.id || '');
    setUseCustomRole(false);
    setCustomRoleName('');
    setSelectedPermIds([]);
    setIsActive(true);
    setFormError('');
    setIsModalOpen(true);
  }

  function openEditModal(u: any) {
    setEditingUser(u);
    setFullName(u.fullName || '');
    setEmail(u.email || '');
    setPhone(u.phone || '');
    setPassword('');
    setRoleId(u.userRoles?.[0]?.roleId || '');
    setUseCustomRole(false);
    setIsActive(Boolean(u.isActive));
    setFormError('');
    setIsModalOpen(true);
  }

  function togglePerm(id: string) {
    setSelectedPermIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const url = editingUser ? `/api/v1/admin/users/${editingUser.id}` : '/api/v1/admin/users';
      const method = editingUser ? 'PATCH' : 'POST';
      const body: any = {
        fullName,
        phone,
        isActive,
        ...(editingUser ? {} : { email }),
        ...(password ? { password } : {}),
        ...(useCustomRole
          ? { customRoleName, permissionIds: selectedPermIds }
          : { roleId })
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFormError(json.error || 'Failed to save user.');
        return;
      }

      setAlert({ type: 'success', message: editingUser ? 'User updated successfully.' : 'User created successfully.' });
      setIsModalOpen(false);
      loadUsers();
    } catch {
      setFormError('Network error saving user.');
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleStatus(u: any) {
    const res = await fetch(`/api/v1/admin/users/${u.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !u.isActive })
    });
    const json = await res.json();
    if (json.success) {
      loadUsers();
    } else {
      setAlert({ type: 'error', message: json.error || 'Failed to update status.' });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border pb-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-brand-gold font-bold">Access Control</p>
          <h1 className="text-2xl font-display font-bold text-brand-navy">User Management & RBAC</h1>
          <p className="text-xs text-brand-muted">Manage administrative users, roles, and granular module permissions.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadUsers} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
          <Button variant="secondary" size="sm" onClick={openAddModal} leftIcon={<Plus className="w-3.5 h-3.5" />}>
            Add User
          </Button>
        </div>
      </div>

      {alert && <Alert variant={alert.type}>{alert.message}</Alert>}

      <div className="bg-white border border-brand-border rounded-xs p-3">
        <Input
          placeholder="Search by name, email, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="bg-white border border-brand-border rounded-xs shadow-xs overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-canvas border-b border-brand-border text-[11px] font-bold uppercase tracking-wider text-brand-muted">
              <th className="py-3 px-4">User</th>
              <th className="py-3 px-4">Phone</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Last Login</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border text-xs">
            {loading ? (
              <tr><td colSpan={6} className="py-12 text-center text-brand-muted">Loading users...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={6} className="py-12 text-center text-brand-muted">No users found.</td></tr>
            ) : (
              users.map((u) => {
                const roleName = u.userRoles?.[0]?.role?.name || 'No Role';
                return (
                  <tr key={u.id} className="hover:bg-canvas/50">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-brand-navy">{u.fullName}</div>
                      <div className="text-[11px] text-brand-muted">{u.email}</div>
                    </td>
                    <td className="py-3 px-4 text-brand-muted">{u.phone || '—'}</td>
                    <td className="py-3 px-4">
                      <Badge variant="gold" size="sm">
                        <Shield className="w-3 h-3 mr-1" />
                        {roleName}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={u.isActive ? 'success' : 'danger'} size="sm">
                        {u.isActive ? <CheckCircle className="w-3 h-3 mr-1" /> : <XCircle className="w-3 h-3 mr-1" />}
                        {u.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-brand-muted">
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => openEditModal(u)} leftIcon={<Pencil className="w-3 h-3" />}>
                          Edit
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => toggleStatus(u)}>
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit User Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingUser ? `Edit User: ${editingUser.fullName}` : 'Add Administrative User'}
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {formError && <Alert variant="error">{formError}</Alert>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-brand-navy mb-1">Full Name *</label>
              <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div>
              <label className="block font-semibold text-brand-navy mb-1">Email *</label>
              <Input type="email" required disabled={!!editingUser} value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label className="block font-semibold text-brand-navy mb-1">Phone</label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label className="block font-semibold text-brand-navy mb-1">
                {editingUser ? 'New Password (leave blank to keep)' : 'Password (min 6 chars) *'}
              </label>
              <Input type="password" required={!editingUser} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-brand-navy">Role Assignment</label>
              {!editingUser && (
                <button type="button" onClick={() => setUseCustomRole(!useCustomRole)} className="text-brand-gold font-semibold hover:underline">
                  {useCustomRole ? 'Select Existing Role' : '+ Create Custom Role'}
                </button>
              )}
            </div>

            {!useCustomRole ? (
              <select
                value={roleId}
                onChange={(e) => setRoleId(e.target.value)}
                className="w-full h-9 px-3 border border-brand-border rounded-xs bg-white text-brand-navy"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            ) : (
              <div className="space-y-3 p-3 bg-brand-canvas border border-brand-border rounded-xs">
                <Input
                  placeholder="Custom Role Name (e.g. SALES_MANAGER)"
                  required={useCustomRole}
                  value={customRoleName}
                  onChange={(e) => setCustomRoleName(e.target.value)}
                />
                <div className="max-h-44 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {permissions.map((pm) => (
                    <label key={pm.id} className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedPermIds.includes(pm.id)}
                        onChange={() => togglePerm(pm.id)}
                      />
                      <span className="font-mono">{pm.slug}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input type="checkbox" id="userActive" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <label htmlFor="userActive" className="font-semibold text-brand-navy">Account Active</label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="secondary" isLoading={submitting}>
              {editingUser ? 'Save Changes' : 'Create User'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
