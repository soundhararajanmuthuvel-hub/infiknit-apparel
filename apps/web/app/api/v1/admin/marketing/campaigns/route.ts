import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'marketing:campaigns:view' as any);
  if ('errorResponse' in auth) return auth.errorResponse;

  const campaigns = await prisma.marketingCampaign.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100
  });

  return NextResponse.json({ success: true, data: campaigns });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'marketing:campaigns:manage' as any);
  if ('errorResponse' in auth) return auth.errorResponse;

  const { session } = auth;
  const body = await req.json();
  const name = String(body?.name || '').trim();
  const platform = String(body?.platform || '').trim();

  if (!name || !platform) {
    return NextResponse.json({ success: false, error: 'name and platform are required.' }, { status: 400 });
  }

  const created = await prisma.$transaction(async (tx) => {
    const campaign = await tx.marketingCampaign.create({
      data: {
        name,
        platform,
        objective: body?.objective || null,
        startDate: body?.startDate ? new Date(body.startDate) : null,
        endDate: body?.endDate ? new Date(body.endDate) : null,
        budget: Number(body?.budget || 0),
        actualSpend: Number(body?.actualSpend || 0),
        status: body?.status || 'ACTIVE',
        landingPageUrl: body?.landingPageUrl || null,
        utmCampaign: body?.utmCampaign || null,
        impressions: Number(body?.impressions || 0),
        clicks: Number(body?.clicks || 0),
        leadsCount: Number(body?.leadsCount || 0),
        conversionsCount: Number(body?.conversionsCount || 0),
        notes: body?.notes || null
      }
    });

    await tx.auditLog.create({
      data: {
        userId: session.userId,
        action: 'CREATE_MARKETING_CAMPAIGN',
        module: 'marketing',
        recordId: campaign.id,
        details: JSON.stringify({ name, platform })
      }
    });

    return campaign;
  });

  return NextResponse.json({ success: true, message: `Campaign "${name}" created.`, data: created }, { status: 201 });
}
