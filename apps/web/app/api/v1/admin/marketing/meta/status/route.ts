import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import { getMetaConfig, maskMetaAppId } from '@/lib/meta-config';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'marketing:campaigns:view' as any);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const metaConfig = await getMetaConfig(req.nextUrl.origin);
    const connections = await prisma.metaAdConnection.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        adAccountId: true,
        adAccountName: true,
        currency: true,
        timezoneName: true,
        tokenExpiresAt: true,
        scopes: true,
        status: true,
        lastSyncedAt: true,
        lastSyncError: true,
        createdAt: true,
        updatedAt: true
      }
    });

    const metrics = await prisma.metaCampaignMetric.findMany({
      orderBy: [{ spend: 'desc' }, { syncedAt: 'desc' }],
      take: 200
    });

    const totals = metrics.reduce(
      (acc, m) => {
        acc.spend += Number(m.spend);
        acc.impressions += m.impressions;
        acc.clicks += m.clicks;
        acc.reach += m.reach;
        acc.leadsCount += m.leadsCount;
        return acc;
      },
      { spend: 0, impressions: 0, clicks: 0, reach: 0, leadsCount: 0 }
    );

    const avgCtr = totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0;
    const avgCpc = totals.clicks > 0 ? totals.spend / totals.clicks : 0;

    return NextResponse.json({
      success: true,
      data: {
        configured: metaConfig.configured,
        configSource: metaConfig.source,
        appIdMasked: maskMetaAppId(metaConfig.appId),
        hasAppSecret: Boolean(metaConfig.appSecret),
        redirectUri: metaConfig.redirectUri,
        connections,
        metrics: metrics.map((m) => ({
          ...m,
          dailyBudget: Number(m.dailyBudget),
          lifetimeBudget: Number(m.lifetimeBudget),
          spend: Number(m.spend),
          cpc: Number(m.cpc),
          ctr: Number(m.ctr)
        })),
        summary: {
          ...totals,
          spend: Number(totals.spend.toFixed(2)),
          avgCtr: Number(avgCtr.toFixed(2)),
          avgCpc: Number(avgCpc.toFixed(2)),
          campaignsCount: metrics.length
        }
      }
    });
  } catch (error) {
    console.error('Error loading Meta Ads status:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to load Meta Ads status.' },
      { status: 500 }
    );
  }
}
