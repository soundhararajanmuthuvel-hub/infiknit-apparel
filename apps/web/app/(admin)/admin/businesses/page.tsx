'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Building2,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  Search,
  AlertCircle,
  RefreshCw,
  MapPin,
  Mail,
  Phone
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { Alert } from '@/components/ui/Alert';

interface BusinessItem {
  id: string;
  companyName: string;
  businessType: string;
  gstin?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  verificationStatus: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
  rejectionReason?: string | null;
  createdAt: string;
  users: Array<{
    id: string;
    fullName: string;
    email: string;
    phone: string;
  }>;
}

export default function AdminBusinessesPage() {
  const [businesses, setBusinesses] = useState<BusinessItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeAlert, setActiveAlert] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Modals state
  const [detailBusiness, setDetailBusiness] = useState<BusinessItem | null>(null);
  const [approveBusiness, setApproveBusiness] = useState<BusinessItem | null>(null);
  const [rejectBusiness, setRejectBusiness] = useState<BusinessItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectionError, setRejectionError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadBusinesses = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedStatus !== 'ALL') {
        params.set('status', selectedStatus);
      }
      if (searchQuery.trim()) {
        params.set('search', searchQuery.trim());
      }
      const res = await fetch(`/api/v1/admin/businesses?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setBusinesses(data.data.businesses);
      }
    } catch (err) {
      console.error('Failed to load businesses:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedStatus, searchQuery]);

  useEffect(() => {
    loadBusinesses();
  }, [loadBusinesses]);

  async function handleApprove() {
    if (!approveBusiness) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/admin/businesses/${approveBusiness.id}/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'APPROVE' })
      });
      const data = await res.json();
      if (data.success) {
        setActiveAlert({
          type: 'success',
          message: `Business "${approveBusiness.companyName}" successfully approved. Account is now active.`
        });
        setApproveBusiness(null);
        loadBusinesses();
      } else {
        setActiveAlert({
          type: 'error',
          message: data.error || 'Failed to approve business.'
        });
      }
    } catch (err) {
      console.error(err);
      setActiveAlert({ type: 'error', message: 'An unexpected network error occurred.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReject() {
    if (!rejectBusiness) return;
    if (!rejectionReason.trim() || rejectionReason.trim().length < 5) {
      setRejectionError('Please provide a specific rejection reason (minimum 5 characters).');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/admin/businesses/${rejectBusiness.id}/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'REJECT',
          rejectionReason: rejectionReason.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        setActiveAlert({
          type: 'success',
          message: `Business "${rejectBusiness.companyName}" registration rejected.`
        });
        setRejectBusiness(null);
        setRejectionReason('');
        loadBusinesses();
      } else {
        setRejectionError(data.error || 'Failed to reject business.');
      }
    } catch (err) {
      console.error(err);
      setRejectionError('An unexpected network error occurred.');
    } finally {
      setSubmitting(false);
    }
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case 'APPROVED':
        return (
          <Badge variant="success" size="sm">
            <CheckCircle className="w-3 h-3 mr-1" />
            Approved
          </Badge>
        );
      case 'PENDING_APPROVAL':
        return (
          <Badge variant="warning" size="sm">
            <Clock className="w-3 h-3 mr-1" />
            Pending Review
          </Badge>
        );
      case 'REJECTED':
        return (
          <Badge variant="danger" size="sm">
            <XCircle className="w-3 h-3 mr-1" />
            Rejected
          </Badge>
        );
      default:
        return <Badge variant="neutral" size="sm">{status}</Badge>;
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-brand-navy">
            Business Accounts & Approvals
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted mt-1">
            Review GSTIN, verify corporate credentials, and manage client ordering access
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => loadBusinesses()}
          disabled={loading}
        >
          <RefreshCw className={`w-3.5 h-3.5 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Alert Banner */}
      {activeAlert && (
        <Alert
          variant={activeAlert.type}
          title={activeAlert.type === 'success' ? 'Success' : 'Notice'}
        >
          {activeAlert.message}
        </Alert>
      )}

      {/* Search & Status Filters */}
      <div className="bg-white p-4 rounded-lg border border-brand-border flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        {/* Status Tabs */}
        <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {[
            { id: 'ALL', label: 'All Accounts' },
            { id: 'PENDING_APPROVAL', label: 'Pending Approval' },
            { id: 'APPROVED', label: 'Approved' },
            { id: 'REJECTED', label: 'Rejected' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setSelectedStatus(tab.id)}
              className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedStatus === tab.id
                  ? 'bg-brand-navy text-white'
                  : 'bg-gray-100 text-brand-muted hover:bg-gray-200 hover:text-brand-navy'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search company, GSTIN, city..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded border border-brand-border focus:outline-none focus:border-brand-navy"
          />
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-lg border border-brand-border overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="bg-canvas border-b border-brand-border text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                <th className="py-3 px-4">Company Details</th>
                <th className="py-3 px-4">Location & GSTIN</th>
                <th className="py-3 px-4">Primary Contact</th>
                <th className="py-3 px-4">Registered</th>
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
                      <span>Loading businesses...</span>
                    </div>
                  </td>
                </tr>
              ) : businesses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-brand-muted">
                    No business accounts found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                businesses.map(b => {
                  const contact = b.users[0];
                  return (
                    <tr key={b.id} className="hover:bg-canvas/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-brand-navy">{b.companyName}</div>
                        <div className="text-[11px] text-brand-muted">
                          {b.businessType.replace('_', ' ')}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-[11px] text-brand-navy">
                          {b.gstin || 'No GSTIN'}
                        </div>
                        <div className="text-[11px] text-brand-muted">
                          {b.city}, {b.state}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-brand-navy">
                          {contact?.fullName || 'N/A'}
                        </div>
                        <div className="text-[11px] text-brand-muted font-mono">
                          {contact?.email}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-brand-muted whitespace-nowrap">
                        {new Date(b.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {getStatusBadge(b.verificationStatus)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => setDetailBusiness(b)}
                            className="p-1.5 text-gray-500 hover:text-brand-navy rounded hover:bg-gray-100 transition-colors"
                            title="View Business Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {b.verificationStatus === 'PENDING_APPROVAL' && (
                            <>
                              <button
                                onClick={() => setApproveBusiness(b)}
                                className="px-2.5 py-1 text-xs font-semibold rounded bg-green-50 text-green-700 hover:bg-green-100 border border-green-200 transition-colors"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => {
                                  setRejectBusiness(b);
                                  setRejectionReason('');
                                  setRejectionError('');
                                }}
                                className="px-2.5 py-1 text-xs font-semibold rounded bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 transition-colors"
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {b.verificationStatus === 'REJECTED' && (
                            <button
                              onClick={() => setApproveBusiness(b)}
                              className="px-2.5 py-1 text-xs font-semibold rounded bg-green-50 text-green-700 hover:bg-green-100 border border-green-200 transition-colors"
                            >
                              Re-Approve
                            </button>
                          )}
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

      {/* Modal: View Details */}
      {detailBusiness && (
        <Modal
          isOpen={true}
          onClose={() => setDetailBusiness(null)}
          title="Business Account Dossier"
          maxWidth="lg"
        >
          <div className="space-y-6 text-xs">
            {/* Header info */}
            <div className="p-4 bg-canvas rounded-lg border border-brand-border flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-brand-navy">
                  {detailBusiness.companyName}
                </h3>
                <p className="text-brand-muted">
                  Structure: {detailBusiness.businessType.replace('_', ' ')}
                </p>
              </div>
              <div>{getStatusBadge(detailBusiness.verificationStatus)}</div>
            </div>

            {/* Rejection reason notice if rejected */}
            {detailBusiness.verificationStatus === 'REJECTED' && detailBusiness.rejectionReason && (
              <div className="p-3 bg-red-50 border border-red-200 rounded text-red-800">
                <span className="font-bold">Rejection Reason:</span>{' '}
                {detailBusiness.rejectionReason}
              </div>
            )}

            {/* Two column spec */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-3 p-3 bg-white rounded border border-brand-border">
                <div className="font-bold text-brand-navy uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-brand-gold" /> Registered Address
                </div>
                <div>
                  <p>{detailBusiness.addressLine1}</p>
                  {detailBusiness.addressLine2 && <p>{detailBusiness.addressLine2}</p>}
                  <p>
                    {detailBusiness.city}, {detailBusiness.state} -{' '}
                    {detailBusiness.postalCode}
                  </p>
                  <p>{detailBusiness.country}</p>
                </div>
                <div className="pt-2 border-t border-brand-border">
                  <span className="text-brand-muted">GSTIN: </span>
                  <span className="font-mono font-semibold text-brand-navy">
                    {detailBusiness.gstin || 'Not Provided'}
                  </span>
                </div>
              </div>

              <div className="space-y-3 p-3 bg-white rounded border border-brand-border">
                <div className="font-bold text-brand-navy uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-brand-gold" /> Primary Contact
                </div>
                {detailBusiness.users[0] ? (
                  <div>
                    <p className="font-semibold text-brand-navy">
                      {detailBusiness.users[0].fullName}
                    </p>
                    <p className="text-brand-muted flex items-center gap-1.5 mt-1 font-mono">
                      <Mail className="w-3 h-3" /> {detailBusiness.users[0].email}
                    </p>
                    <p className="text-brand-muted flex items-center gap-1.5 mt-1 font-mono">
                      <Phone className="w-3 h-3" /> {detailBusiness.users[0].phone}
                    </p>
                  </div>
                ) : (
                  <p className="text-brand-muted">No associated contact record.</p>
                )}
                <div className="pt-2 border-t border-brand-border">
                  <span className="text-brand-muted">Account Registered: </span>
                  <span className="font-medium text-brand-navy">
                    {new Date(detailBusiness.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="outline" size="sm" onClick={() => setDetailBusiness(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Approve Confirmation */}
      {approveBusiness && (
        <Modal
          isOpen={true}
          onClose={() => setApproveBusiness(null)}
          title="Approve Business Registration"
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <p className="text-brand-navy">
              Are you sure you want to approve registration for{' '}
              <strong className="text-brand-navy">{approveBusiness.companyName}</strong>?
            </p>
            <p className="text-brand-muted">
              Approving will enable wholesale ordering access, sample pack purchases (50 pcs), and
              bulk production inquiries (500+ pcs MOQ) for this corporate client.
            </p>

            <div className="flex justify-end gap-3 pt-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setApproveBusiness(null)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleApprove}
                disabled={submitting}
              >
                {submitting ? 'Approving...' : 'Confirm Approval'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Reject Confirmation & Reason */}
      {rejectBusiness && (
        <Modal
          isOpen={true}
          onClose={() => setRejectBusiness(null)}
          title="Reject Business Registration"
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <p className="text-brand-navy">
              You are rejecting the registration application for{' '}
              <strong>{rejectBusiness.companyName}</strong>.
            </p>
            <div>
              <label className="block font-semibold text-brand-navy mb-1">
                Reason for Rejection <span className="text-red-500">*</span>
              </label>
              <Textarea
                placeholder="e.g. Invalid or expired GSTIN documentation provided. Please resubmit with active registration."
                value={rejectionReason}
                onChange={e => {
                  setRejectionReason(e.target.value);
                  if (rejectionError) setRejectionError('');
                }}
                rows={3}
                error={rejectionError}
              />
              <p className="text-[11px] text-brand-muted mt-1">
                This explanation will be recorded in the audit log and displayed to the applicant
                upon login.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRejectBusiness(null)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleReject}
                disabled={submitting}
              >
                {submitting ? 'Rejecting...' : 'Reject Application'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
