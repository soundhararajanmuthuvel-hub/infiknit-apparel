import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import {
  ALLOWED_DATE_PRESETS,
  type MetaDatePreset,
  decryptMetaToken,
  fetchMetaCampaignInsights
} from '@/lib/meta-ads';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'marketing:campaigns:manage' as any);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await req.json().catch(() => ({}));
    const rawPreset = typeof body?.datePreset === 'string' ? body.datePreset : 'last_30d';
    const datePreset: MetaDatePreset = (ALLOWED_DATE_PRESETS as readonly string[]).includes(rawPreset)
      ? (rawPreset as MetaDatePreset)
      : 'last_30d';
    const connectionId = typeof body?.connectionId === 'string' ? body.connectionId.trim() : '';

    const where: any = { status: { in: ['CONNECTED', 'ERROR'] } };
    if (connectionId) where.id = connectionId;

    const connections = await prisma.metaAdConnection.findMany({ where });
    if (connections.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No connected Meta Ad account found. Connect Meta Ads first.' },
        { status: 404 }
      );
    }

    let totalSynced = 0;
    const errors: Array<{ adAccountId: string; error: string }> = [];

    for (const conn of connections) {
      try {
        const token = decryptMetaToken(conn.encryptedAccessToken, conn.tokenIv, conn.tokenTag);
        const campaigns = await fetchMetaCampaignInsights(token, conn.adAccountId, datePreset);
        const now = new Date();

        for (const c of campaigns) {
          await prisma.metaCampaignMetric.upsert({
            where: {
              connectionId_metaCampaignId: {
                connectionId: conn.id,
                metaCampaignId: c.metaCampaignId
              }
            },
            update: {
              name: c.name,
              status: c.status,
              objective: c.objective,
              dailyBudget: c.dailyBudget,
              lifetimeBudget: c.lifetimeBudget,
              spend: c.spend,
              impressions: c.impressions,
              clicks: c.clicks,
              reach: c.reach,
              leadsCount: c.leadsCount,
              cpc: c.cpc,
              ctr: c.ctr,
              datePreset,
              dateStart: c.dateStart,
              dateStop: c.dateStop,
              syncedAt: now
            },
            create: {
              connectionId: conn.id,
              metaCampaignId: c.metaCampaignId,
              name: c.name,
              status: c.status,
              objective: c.objective,
              dailyBudget: c.dailyBudget,
              lifetimeBudget: c.lifetimeBudget,
              spend: c.spend,
              impressions: c.impressions,
              clicks: c.clicks,
              reach: c.reach,
              leadsCount: c.leadsCount,
              cpc: c.cpc,
              ctr: c.ctr,
              datePreset,
              dateStart: c.dateStart,
              dateStop: c.dateStop,
              syncedAt: now
            }
          });

          // Mirror into existing MarketingCampaign table for unified Marketing reporting
          const existingCampaign = await prisma.marketingCampaign.findFirst({
            where: {
              platform: 'Meta / Facebook',
              name: c.name
            }
          });
          if (existingCampaign) {
            await prisma.marketingCampaign.update({
              where: { id: existingCampaign.id },
              data: {
                status: c.status === 'ACTIVE' ? 'ACTIVE' : c.status === 'PAUSED' ? 'PAUSED' : existingCampaign.status,
                objective: c.objective || existingCampaign.objective,
                actualSpend: c.spend,
                impressions: c.impressions,
                clicks: c.clicks,
                leadsCount: c.leadsCount
              }
            });
          } else {
            await prisma.marketingCampaign.create({
              data: {
                name: c.name,
                platform: 'Meta / Facebook',
                objective: c.objective,
                budget: c.dailyBudget || c.lifetimeBudget || 0,
                actualSpend: c.spend,
                status: c.status === 'ACTIVE' ? 'ACTIVE' : 'PAUSED',
                impressions: c.impressions,
                clicks: c.clicks,
                leadsCount: c.leadsCount,
                notes: `Synced from Meta Ad Account ${conn.adAccountId} (${c.metaCampaignId})`
              }
            });
          }
          totalSynced++;
        }

        await prisma.metaAdConnection.update({
          where: { id: conn.id },
          data: { status: 'CONNECTED', lastSyncedAt: now, lastSyncError: null }
        });
      } catch (err: any) {
        const msg = err?.message || 'Meta sync failed';
        errors.push({ adAccountId: conn.adAccountId, error: msg });
        await prisma.metaAdConnection.update({
          where: { id: conn.id },
          data: { status: 'ERROR', lastSyncError: msg }
        });
      }
    }

    await prisma.auditLog.create({
      data: {
        userId: auth.session.userId,
        action: 'META_ADS_SYNCED',
        module: 'marketing',
        recordId: connections[0].id,
        details: JSON.stringify({ datePreset, totalSynced, errorCount: errors.length })
      }
    });

    if (errors.length > 0 && totalSynced === 0) {
      return NextResponse.json(
        { success: false, error: errors[0].error, errors },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Synced ${totalSynced} Meta campaign(s).`,
      data: { totalSynced, datePreset, errors }
    });
  } catch (error) {
    console.error('Error syncing Meta Ads:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to sync Meta Ads campaigns.' },
      { status: 500 }
    );
  }
}
