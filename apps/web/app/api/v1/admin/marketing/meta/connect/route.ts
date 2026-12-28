import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import { generateOAuthState, buildMetaAuthUrl } from '@/lib/meta-ads';
import { getMetaConfig } from '@/lib/meta-config';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'marketing:campaigns:manage' as any);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const metaConfig = await getMetaConfig(req.nextUrl.origin);
    if (!metaConfig.configured || !metaConfig.appId) {
      return NextResponse.json(
        {
          success: false,
          error: 'Meta API credentials are not configured. Enter your App ID and App Secret in API Settings on this page.'
        },
        { status: 503 }
      );
    }

    const { state, stateHash } = generateOAuthState();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes TTL

    await prisma.metaOAuthState.create({
      data: {
        stateHash,
        userId: auth.session.userId,
        expiresAt
      }
    });

    const authUrl = buildMetaAuthUrl(state, metaConfig.redirectUri, metaConfig.appId);

    return NextResponse.json({
      success: true,
      data: { authUrl, expiresAt: expiresAt.toISOString() }
    });
  } catch (error) {
    console.error('Error initiating Meta OAuth:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to initiate Meta OAuth connection.' },
      { status: 500 }
    );
  }
}
