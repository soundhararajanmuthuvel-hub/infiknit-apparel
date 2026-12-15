import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'marketing:dashboard:view' as any);
  if ('errorResponse' in auth) return auth.errorResponse;

  const [leads, campaigns] = await Promise.all([
    prisma.enquiry.findMany({
      where: { isDeleted: false },
      select: {
        id: true,
        leadSource: true,
        campaignName: true,
        followUpDate: true,
        followUpCompletedAt: true,
        createdAt: true,
        status: { select: { name: true, slug: true } }
      }
    }),
    prisma.marketingCampaign.findMany({
      select: {
        id: true,
        name: true,
        platform: true,
        actualSpend: true,
        leadsCount: true,
        conversionsCount: true
      }
    })
  ]);

  const totalLeads = leads.length;
  const byStatus: Record<string, number> = {};
  const bySource: Record<string, number> = {};
  const byCampaign: Record<string, number> = {};
  let pendingFollowUps = 0;

  for (const lead of leads) {
    const statusName = lead.status?.name || 'New';
    byStatus[statusName] = (byStatus[statusName] || 0) + 1;

    const src = lead.leadSource || 'Website';
    bySource[src] = (bySource[src] || 0) + 1;

    const camp = lead.campaignName || 'Direct / Unattributed';
    byCampaign[camp] = (byCampaign[camp] || 0) + 1;

    if (lead.followUpDate && !lead.followUpCompletedAt) {
      pendingFollowUps++;
    }
  }

  const convertedLeads = byStatus['Converted'] || 0;
  const conversionRate = totalLeads > 0 ? Number(((convertedLeads / totalLeads) * 100).toFixed(2)) : 0;
  const totalCampaignSpend = campaigns.reduce((sum, c) => sum + Number(c.actualSpend || 0), 0);

  return NextResponse.json({
    success: true,
    data: {
      totalLeads,
      newLeads: byStatus['New'] || 0,
      contactedLeads: byStatus['Contacted'] || 0,
      qualifiedLeads: byStatus['Qualified'] || 0,
      convertedLeads,
      lostLeads: byStatus['Lost'] || 0,
      pendingFollowUps,
      totalCampaignSpend,
      conversionRate,
      bySource,
      byCampaign,
      byStatus
    }
  });
}
