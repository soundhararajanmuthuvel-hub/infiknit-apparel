'use client';

import React, { useEffect, useState } from 'react';
import {
  History,
  RefreshCw,
  Search,
  Filter,
  ShieldCheck,
  FileCode
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface AuditLogRecord {
  id: string;
  action: string;
  module: string;
  recordId?: string;
  details?: string;
  createdAt: string;
  user?: {
    email: string;
    fullName: string;
  };
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [moduleFilter, setModuleFilter] = useState<string>('ALL');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const url =
        moduleFilter === 'ALL'
          ? '/api/v1/admin/audit-logs?limit=50'
          : `/api/v1/admin/audit-logs?limit=50&module=${moduleFilter}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        setLogs(json.data || []);
      }
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [moduleFilter]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-brand-navy">
            System Audit Log Viewer
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted mt-0.5">
            Immutable system audit trails, administrative actions, and state transitions.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchLogs} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Module Filter */}
      <div className="flex items-center gap-2 bg-white p-3 rounded-lg border border-brand-border">
        <span className="text-xs font-semibold text-brand-navy mr-2">Filter Module:</span>
        {['ALL', 'orders', 'settings', 'businesses', 'products', 'auth'].map((mod) => (
          <button
            key={mod}
            onClick={() => setModuleFilter(mod)}
            className={`px-3 py-1 rounded text-xs font-semibold uppercase ${
              moduleFilter === mod
                ? 'bg-brand-navy text-white'
                : 'bg-brand-surface-alt text-brand-slate hover:bg-brand-surface'
            }`}
          >
            {mod}
          </button>
        ))}
      </div>

      {/* Logs Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-16 text-center text-xs text-brand-muted">
              <div className="w-6 h-6 border-2 border-brand-gold border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading immutable audit records...
            </div>
          ) : logs.length === 0 ? (
            <div className="py-16 text-center text-xs text-brand-muted">
              No audit logs recorded for this module.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-brand-surface-alt font-semibold text-brand-navy uppercase border-b border-brand-border">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Module</th>
                    <th className="px-4 py-3">Record ID</th>
                    <th className="px-4 py-3">Event Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-brand-surface-alt/30">
                      <td className="px-4 py-3 font-mono text-brand-slate whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit'
                        })}
                      </td>
                      <td className="px-4 py-3 font-semibold text-brand-navy whitespace-nowrap">
                        {log.user?.fullName || log.user?.email || 'System'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="neutral">{log.action}</Badge>
                      </td>
                      <td className="px-4 py-3 font-mono uppercase text-brand-navy">
                        {log.module}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-brand-muted">
                        {log.recordId || '-'}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-brand-slate max-w-xs truncate">
                        {log.details || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
