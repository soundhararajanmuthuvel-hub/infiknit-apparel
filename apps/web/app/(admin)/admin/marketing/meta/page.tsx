'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Link2, Unlink, AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';

interface MetaConnection {
  id: string;
  adAccountId: string;
  adAccountName: string;
  currency: string;
  timezoneName?: string | null;
  tokenExpiresAt?: string | null;
  scopes?: string | null;
  status: string;
  lastSyncedAt?: string | null;
  lastSyncError?: string | null;
}

interface MetaMetric {
  id: string;
  metaCampaignId: string;
  name: string;
  status: string;
  objective?: string | null;
  dailyBudget: number;
  lifetimeBudget: number;
  spend: number;
  impressions: number;
  clicks: number;
  reach: number;
  leadsCount: number;
  cpc: number;
  ctr: number;
  datePreset: string;
  syncedAt: string;
}

interface MetaSummary {
  spend: number;
  impressions: number;
  clicks: number;
  reach: number;
  leadsCount: number;
  avgCtr: number;
  avgCpc: number;
  campaignsCount: number;
}

export default function AdminMetaAdsPage() {
  const [configured, setConfigured] = useState(false);
  const [redirectUri, setRedirectUri] = useState('');
  const [connections, setConnections] = useState<MetaConnection[]>([]);
  const [metrics, setMetrics] = useState<MetaMetric[]>([]);
  const [summary, setSummary] = useState<MetaSummary>({
    spend: 0,
    impressions: 0,
    clicks: 0,
    reach: 0,
    leadsCount: 0,
    avgCtr: 0,
    avgCpc: 0,
    campaignsCount: 0
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [datePreset, setDatePreset] = useState('last_30d');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/marketing/meta/status', { cache: 'no-store' });
      const json = await res.json();
      if (json.success && json.data) {
        setConfigured(Boolean(json.data.configured));
        setRedirectUri(json.data.redirectUri || '');
        setConnections(json.data.connections || []);
        setMetrics(json.data.metrics || []);
        if (json.data.summary) setSummary(json.data.summary);
      } else {
        setFeedback({ type: 'error', message: json.error || 'Failed to load Meta Ads status.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error loading Meta Ads status.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('connected')) {
      setFeedback({
        type: 'success',
        message: `Connected ${params.get('connected')} Meta Ad account(s) successfully.`
      });
    } else if (params.get('error')) {
      setFeedback({
        type: 'error',
        message: `Meta OAuth failed: ${params.get('error')?.replace(/_/g, ' ')}.`
      });
    }
    loadStatus();
  }, [loadStatus]);

  async function handleConnect() {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/v1/admin/marketing/meta/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.data?.authUrl) {
        setFeedback({ type: 'error', message: json.error || 'Failed to start Meta OAuth.' });
        return;
      }
      window.location.href = json.data.authUrl;
    } catch {
      setFeedback({ type: 'error', message: 'Network error starting Meta OAuth.' });
    } finally {
      setBusy(false);
    }
  }

  async function handleSync() {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/v1/admin/marketing/meta/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ datePreset })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: 'error', message: json.error || 'Meta campaign sync failed.' });
      } else {
        setFeedback({ type: 'success', message: json.message || 'Meta campaigns synced.' });
      }
      await loadStatus();
    } catch {
      setFeedback({ type: 'error', message: 'Network error syncing Meta campaigns.' });
    } finally {
      setBusy(false);
    }
  }

  async function handleDisconnect(connectionId?: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/v1/admin/marketing/meta/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(connectionId ? { connectionId } : {})
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: 'error', message: json.error || 'Failed to disconnect Meta Ads.' });
      } else {
        setFeedback({ type: 'success', message: json.message || 'Disconnected Meta Ads.' });
      }
      await loadStatus();
    } catch {
      setFeedback({ type: 'error', message: 'Network error disconnecting Meta Ads.' });
    } finally {
      setBusy(false);
    }
  }

  const activeConnections = connections.filter((c) => c.status === 'CONNECTED' || c.status === 'ERROR');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101E30]">Meta Ads Integration</h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Read-only OAuth connection to Meta Marketing API (Graph v21.0) for syncing Facebook &amp; Instagram campaign insights.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value)}
            disabled={busy}
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
          >
            <option value="last_7d">Last 7 Days</option>
            <option value="last_30d">Last 30 Days</option>
            <option value="last_90d">Last 90 Days</option>
            <option value="maximum">Maximum</option>
          </select>

          <Button variant="outline" size="sm" onClick={loadStatus} disabled={loading || busy}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          {activeConnections.length > 0 && (
            <Button variant="primary" size="sm" onClick={handleSync} disabled={busy}>
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${busy ? 'animate-spin' : ''}`} />
              Sync Now
            </Button>
          )}

          <Button variant="primary" size="sm" onClick={handleConnect} disabled={busy || !configured}>
            <Link2 className="w-3.5 h-3.5 mr-1.5" />
            {activeConnections.length > 0 ? 'Reconnect Meta' : 'Connect Meta Ads'}
          </Button>
        </div>
      </div>

      {feedback && (
        <Alert variant={feedback.type} title={feedback.type === 'success' ? 'Success' : 'Error'}>
          {feedback.message}
        </Alert>
      )}

      {!loading && !configured && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-5 space-y-2 text-xs text-amber-900">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Meta App Credentials Required</span>
          </div>
          <p>
            Set the following environment variables on Railway (or your local <code>.env</code>) to activate live Meta OAuth and campaign syncing:
          </p>
          <ul className="list-disc pl-5 font-mono space-y-1">
            <li>META_APP_ID</li>
            <li>META_APP_SECRET</li>
            <li>META_TOKEN_ENCRYPTION_KEY (recommended 32+ random chars; falls back to JWT_SECRET)</li>
          </ul>
          {redirectUri && (
            <p className="pt-1">
              Register this Valid OAuth Redirect URI in your Meta Developers App:{' '}
              <code className="bg-white/80 px-1.5 py-0.5 rounded border border-amber-200 break-all">{redirectUri}</code>
            </p>
          )}
        </div>
      )}

      {/* Security badge */}
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>
          Uses read-only scopes (<code>ads_read</code>, <code>read_insights</code>, <code>business_management</code>).
          Access tokens are encrypted at rest with AES-256-GCM and never exposed to the browser.
        </span>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Spend', value: `₹${summary.spend.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` },
          { label: 'Impressions', value: summary.impressions.toLocaleString('en-IN') },
          { label: 'Clicks', value: summary.clicks.toLocaleString('en-IN') },
          { label: 'Leads', value: summary.leadsCount.toLocaleString('en-IN') },
          { label: 'Avg CTR / CPC', value: `${summary.avgCtr.toFixed(2)}% • ₹${summary.avgCpc.toFixed(2)}` }
        ].map((card) => (
          <div key={card.label} className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{card.label}</p>
            <p className="text-lg font-bold text-[#101E30] mt-1 font-mono">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Connected Ad Accounts */}
      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#101E30]">Connected Ad Accounts</h2>
          <span className="text-xs text-slate-500">{connections.length} account(s)</span>
        </div>
        {connections.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No Meta Ad accounts connected yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {connections.map((c) => (
              <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#101E30]">{c.adAccountName}</span>
                    <Badge variant={c.status === 'CONNECTED' ? 'success' : c.status === 'ERROR' ? 'danger' : 'neutral'} size="sm">
                      {c.status === 'CONNECTED' && <CheckCircle2 className="w-3 h-3 mr-1" />}
                      {c.status}
                    </Badge>
                  </div>
                  <p className="font-mono text-slate-500">
                    {c.adAccountId} • {c.currency}
                    {c.lastSyncedAt ? ` • Last synced ${new Date(c.lastSyncedAt).toLocaleString('en-IN')}` : ''}
                  </p>
                  {c.lastSyncError && <p className="text-red-600">{c.lastSyncError}</p>}
                </div>
                {c.status !== 'DISCONNECTED' && (
                  <Button variant="outline" size="sm" onClick={() => handleDisconnect(c.id)} disabled={busy}>
                    <Unlink className="w-3.5 h-3.5 mr-1.5" />
                    Disconnect
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Synced Campaign Metrics Table */}
      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#101E30]">Synced Meta Campaigns</h2>
          <span className="text-xs text-slate-500">{metrics.length} campaign(s)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Campaign</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Objective</th>
                <th className="px-4 py-2.5 text-right">Spend</th>
                <th className="px-4 py-2.5 text-right">Impressions</th>
                <th className="px-4 py-2.5 text-right">Clicks</th>
                <th className="px-4 py-2.5 text-right">Leads</th>
                <th className="px-4 py-2.5 text-right">CTR</th>
                <th className="px-4 py-2.5 text-right">CPC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {metrics.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                    No campaign metrics synced yet. Connect a Meta Ad account and click &quot;Sync Now&quot;.
                  </td>
                </tr>
              ) : (
                metrics.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#101E30]">{m.name}</div>
                      <div className="text-[10px] font-mono text-slate-400">{m.metaCampaignId}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={m.status === 'ACTIVE' ? 'success' : 'neutral'} size="sm">
                        {m.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{m.objective || '—'}</td>
                    <td className="px-4 py-3 text-right font-mono">₹{m.spend.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right font-mono">{m.impressions.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-right font-mono">{m.clicks.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-[#101E30]">{m.leadsCount}</td>
                    <td className="px-4 py-3 text-right font-mono">{m.ctr.toFixed(2)}%</td>
                    <td className="px-4 py-3 text-right font-mono">₹{m.cpc.toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
