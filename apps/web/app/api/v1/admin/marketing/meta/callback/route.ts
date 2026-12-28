import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import {
  hashOAuthState,
  exchangeCodeForLongLivedToken,
  fetchMetaAdAccounts,
  encryptMetaToken,
  META_READONLY_SCOPES
} from '@/lib/meta-ads';
import { getMetaConfig } from '@/lib/meta-config';

export const dynamic = 'force-dynamic';

function redirectWithStatus(req: NextRequest, params: Record<string, string>) {
  const base = (process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin).replace(/\/+$/, '');
  const url = new URL(`${base}/admin/marketing/meta`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  return NextResponse.redirect(url.toString());
}

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'marketing:campaigns:manage' as any);
  if ('errorResponse' in auth) {
    return redirectWithStatus(req, { error: 'unauthorized' });
  }

  const { searchParams } = req.nextUrl;
  const oauthError = searchParams.get('error');
  if (oauthError) {
    return redirectWithStatus(req, { error: 'oauth_denied' });
  }

  const code = searchParams.get('code')?.trim();
  const state = searchParams.get('state')?.trim();

  if (!code || !state) {
    return redirectWithStatus(req, { error: 'missing_code_or_state' });
  }

  try {
    const stateHash = hashOAuthState(state);
    const now = new Date();

    // Atomic single-use state consumption bound to authenticated user
    const consumed = await prisma.metaOAuthState.updateMany({
      where: {
        stateHash,
        userId: auth.session.userId,
        consumedAt: null,
        expiresAt: { gt: now }
      },
      data: { consumedAt: now }
    });

    if (consumed.count === 0) {
      return redirectWithStatus(req, { error: 'invalid_or_expired_state' });
    }

    const metaConfig = await getMetaConfig(req.nextUrl.origin);
    if (!metaConfig.configured || !metaConfig.appId || !metaConfig.appSecret) {
      return redirectWithStatus(req, { error: 'not_configured' });
    }

    const { accessToken, expiresAt } = await exchangeCodeForLongLivedToken(
      code,
      metaConfig.redirectUri,
      { appId: metaConfig.appId, appSecret: metaConfig.appSecret }
    );
    const accounts = await fetchMetaAdAccounts(accessToken);

    if (accounts.length === 0) {
      return redirectWithStatus(req, { error: 'no_ad_accounts' });
    }

    const encrypted = encryptMetaToken(accessToken);

    for (const acc of accounts) {
      await prisma.metaAdConnection.upsert({
        where: { adAccountId: acc.id },
        update: {
          adAccountName: acc.name || acc.id,
          currency: acc.currency || 'INR',
          timezoneName: acc.timezone_name || null,
          encryptedAccessToken: encrypted.encryptedAccessToken,
          tokenIv: encrypted.tokenIv,
          tokenTag: encrypted.tokenTag,
          tokenExpiresAt: expiresAt,
          scopes: META_READONLY_SCOPES.join(','),
          status: 'CONNECTED',
          lastSyncError: null,
          connectedByUserId: auth.session.userId
        },
        create: {
          adAccountId: acc.id,
          adAccountName: acc.name || acc.id,
          currency: acc.currency || 'INR',
          timezoneName: acc.timezone_name || null,
          encryptedAccessToken: encrypted.encryptedAccessToken,
          tokenIv: encrypted.tokenIv,
          tokenTag: encrypted.tokenTag,
          tokenExpiresAt: expiresAt,
          scopes: META_READONLY_SCOPES.join(','),
          status: 'CONNECTED',
          connectedByUserId: auth.session.userId
        }
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: auth.session.userId,
        action: 'META_ADS_CONNECTED',
        module: 'marketing',
        recordId: accounts[0].id,
        details: JSON.stringify({ adAccountCount: accounts.length, adAccountIds: accounts.map((a) => a.id) })
      }
    });

    return redirectWithStatus(req, { connected: String(accounts.length) });
  } catch (error) {
    console.error('Meta OAuth callback error:', error);
    return redirectWithStatus(req, { error: 'connection_failed' });
  }
}
