import crypto from 'crypto';

export const META_GRAPH_VERSION = 'v21.0';
export const META_GRAPH_BASE = `https://graph.facebook.com/${META_GRAPH_VERSION}`;
export const META_DIALOG_BASE = `https://www.facebook.com/${META_GRAPH_VERSION}/dialog/oauth`;

// Read-only least-privilege scopes for pulling campaigns & insights
export const META_READONLY_SCOPES = ['ads_read', 'read_insights', 'business_management'] as const;

export const ALLOWED_DATE_PRESETS = ['last_7d', 'last_30d', 'last_90d', 'maximum'] as const;
export type MetaDatePreset = (typeof ALLOWED_DATE_PRESETS)[number];

const AD_ACCOUNT_ID_REGEX = /^act_[0-9]+$/;

export function isMetaConfigured(): boolean {
  return Boolean(process.env.META_APP_ID?.trim() && process.env.META_APP_SECRET?.trim());
}

export function getMetaAppId(): string {
  const id = process.env.META_APP_ID?.trim();
  if (!id) throw new Error('META_APP_ID is not configured.');
  return id;
}

export function getMetaAppSecret(): string {
  const secret = process.env.META_APP_SECRET?.trim();
  if (!secret) throw new Error('META_APP_SECRET is not configured.');
  return secret;
}

export function getMetaRedirectUri(originOverride?: string): string {
  const base = (
    process.env.META_REDIRECT_URI?.trim() ||
    `${(process.env.NEXT_PUBLIC_APP_URL || originOverride || 'http://localhost:3001').replace(/\/+$/, '')}/api/v1/admin/marketing/meta/callback`
  );
  return base;
}

function getEncryptionKey(): Buffer {
  const raw = process.env.META_TOKEN_ENCRYPTION_KEY?.trim() || process.env.JWT_SECRET?.trim();
  if (!raw) {
    throw new Error('Missing META_TOKEN_ENCRYPTION_KEY or JWT_SECRET for Meta token encryption.');
  }
  return crypto.createHash('sha256').update(raw).digest();
}

export function hashOAuthState(state: string): string {
  return crypto.createHash('sha256').update(state).digest('hex');
}

export function generateOAuthState(): { state: string; stateHash: string } {
  const state = crypto.randomBytes(32).toString('base64url');
  return { state, stateHash: hashOAuthState(state) };
}

export function encryptMetaToken(plaintext: string): {
  encryptedAccessToken: string;
  tokenIv: string;
  tokenTag: string;
} {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    encryptedAccessToken: encrypted.toString('base64'),
    tokenIv: iv.toString('base64'),
    tokenTag: tag.toString('base64')
  };
}

export function decryptMetaToken(
  encryptedAccessToken: string,
  tokenIv: string,
  tokenTag: string
): string {
  const key = getEncryptionKey();
  const iv = Buffer.from(tokenIv, 'base64');
  const tag = Buffer.from(tokenTag, 'base64');
  const encrypted = Buffer.from(encryptedAccessToken, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}

export function isValidAdAccountId(adAccountId: string): boolean {
  return AD_ACCOUNT_ID_REGEX.test(adAccountId);
}

export function buildMetaAuthUrl(state: string, redirectUri: string, appId?: string): string {
  const params = new URLSearchParams({
    client_id: appId?.trim() || getMetaAppId(),
    redirect_uri: redirectUri,
    state,
    scope: META_READONLY_SCOPES.join(','),
    response_type: 'code'
  });
  return `${META_DIALOG_BASE}?${params.toString()}`;
}

async function metaGraphGet<T>(url: URL): Promise<T> {
  if (url.hostname !== 'graph.facebook.com' || url.protocol !== 'https:') {
    throw new Error('Blocked non-Meta Graph API host.');
  }
  const res = await fetch(url.toString(), {
    method: 'GET',
    signal: AbortSignal.timeout(15000),
    cache: 'no-store'
  });
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || json?.error) {
    const msg = json?.error?.message || `Meta Graph API returned HTTP ${res.status}`;
    throw new Error(msg);
  }
  return json as T;
}

export async function exchangeCodeForLongLivedToken(
  code: string,
  redirectUri: string,
  credentials?: { appId: string; appSecret: string }
): Promise<{ accessToken: string; expiresAt: Date | null }> {
  const appId = credentials?.appId?.trim() || getMetaAppId();
  const appSecret = credentials?.appSecret?.trim() || getMetaAppSecret();

  const shortUrl = new URL(`${META_GRAPH_BASE}/oauth/access_token`);
  shortUrl.searchParams.set('client_id', appId);
  shortUrl.searchParams.set('client_secret', appSecret);
  shortUrl.searchParams.set('redirect_uri', redirectUri);
  shortUrl.searchParams.set('code', code);

  const shortData = await metaGraphGet<{ access_token: string; expires_in?: number }>(shortUrl);
  if (!shortData.access_token) {
    throw new Error('Meta did not return an access token.');
  }

  // Upgrade to long-lived (~60 day) user access token
  const longUrl = new URL(`${META_GRAPH_BASE}/oauth/access_token`);
  longUrl.searchParams.set('grant_type', 'fb_exchange_token');
  longUrl.searchParams.set('client_id', appId);
  longUrl.searchParams.set('client_secret', appSecret);
  longUrl.searchParams.set('fb_exchange_token', shortData.access_token);

  try {
    const longData = await metaGraphGet<{ access_token: string; expires_in?: number }>(longUrl);
    const expiresAt = longData.expires_in
      ? new Date(Date.now() + longData.expires_in * 1000)
      : null;
    return { accessToken: longData.access_token || shortData.access_token, expiresAt };
  } catch {
    const expiresAt = shortData.expires_in
      ? new Date(Date.now() + shortData.expires_in * 1000)
      : null;
    return { accessToken: shortData.access_token, expiresAt };
  }
}

export interface MetaAdAccountSummary {
  id: string;
  name: string;
  currency: string;
  timezone_name?: string;
}

export async function fetchMetaAdAccounts(accessToken: string): Promise<MetaAdAccountSummary[]> {
  const url = new URL(`${META_GRAPH_BASE}/me/adaccounts`);
  url.searchParams.set('fields', 'id,name,currency,timezone_name');
  url.searchParams.set('limit', '50');
  url.searchParams.set('access_token', accessToken);

  const json = await metaGraphGet<{ data?: MetaAdAccountSummary[] }>(url);
  return (json.data || []).filter((a) => isValidAdAccountId(a.id));
}

export interface MetaSyncedCampaign {
  metaCampaignId: string;
  name: string;
  status: string;
  objective: string | null;
  dailyBudget: number;
  lifetimeBudget: number;
  spend: number;
  impressions: number;
  clicks: number;
  reach: number;
  leadsCount: number;
  cpc: number;
  ctr: number;
  dateStart: string | null;
  dateStop: string | null;
}

function extractLeadsFromActions(actions: Array<{ action_type?: string; value?: string }> | undefined): number {
  if (!Array.isArray(actions)) return 0;
  let total = 0;
  for (const a of actions) {
    if (a?.action_type === 'lead' || a?.action_type === 'onsite_conversion.lead_grouped') {
      total += parseInt(String(a.value || '0'), 10) || 0;
    }
  }
  return total;
}

export async function fetchMetaCampaignInsights(
  accessToken: string,
  adAccountId: string,
  datePreset: MetaDatePreset = 'last_30d'
): Promise<MetaSyncedCampaign[]> {
  if (!isValidAdAccountId(adAccountId)) {
    throw new Error('Invalid Meta Ad Account ID format.');
  }
  const safePreset: MetaDatePreset = ALLOWED_DATE_PRESETS.includes(datePreset)
    ? datePreset
    : 'last_30d';

  const url = new URL(`${META_GRAPH_BASE}/${adAccountId}/campaigns`);
  url.searchParams.set(
    'fields',
    `id,name,status,objective,daily_budget,lifetime_budget,insights.date_preset(${safePreset}){spend,impressions,clicks,reach,cpc,ctr,actions,date_start,date_stop}`
  );
  url.searchParams.set('limit', '100');
  url.searchParams.set('access_token', accessToken);

  const json = await metaGraphGet<{ data?: any[] }>(url);
  return (json.data || []).map((c) => {
    const insight = c?.insights?.data?.[0] || {};
    // Meta returns budgets in minor currency units (e.g. paise/cents)
    const dailyBudget = c.daily_budget ? Number(c.daily_budget) / 100 : 0;
    const lifetimeBudget = c.lifetime_budget ? Number(c.lifetime_budget) / 100 : 0;
    return {
      metaCampaignId: String(c.id),
      name: String(c.name || 'Untitled Campaign'),
      status: String(c.status || 'UNKNOWN'),
      objective: c.objective ? String(c.objective) : null,
      dailyBudget: Number.isFinite(dailyBudget) ? dailyBudget : 0,
      lifetimeBudget: Number.isFinite(lifetimeBudget) ? lifetimeBudget : 0,
      spend: Number(insight.spend || 0) || 0,
      impressions: parseInt(String(insight.impressions || '0'), 10) || 0,
      clicks: parseInt(String(insight.clicks || '0'), 10) || 0,
      reach: parseInt(String(insight.reach || '0'), 10) || 0,
      leadsCount: extractLeadsFromActions(insight.actions),
      cpc: Number(insight.cpc || 0) || 0,
      ctr: Number(insight.ctr || 0) || 0,
      dateStart: insight.date_start ? String(insight.date_start) : null,
      dateStop: insight.date_stop ? String(insight.date_stop) : null
    };
  });
}
