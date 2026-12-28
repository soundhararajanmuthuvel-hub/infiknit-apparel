import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import {
  isMetaConfigured,
  generateOAuthState,
  getMetaRedirectUri,
  buildMetaAuthUrl
} from '@/lib/meta-ads';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'marketing:campaigns:manage' as any);
  if ('errorResponse' in auth) return auth.errorResponse;

  if (!isMetaConfigured()) {
    return NextResponse.json(
      {
        success: false,
        error: 'Meta Marketing API is not configured. Please set META_APP_ID and META_APP_SECRET.'
      },
      { status: 503 }
    );
  }

  try {
    const { state, stateHash } = generateOAuthState();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes TTL

    await prisma.metaOAuthState.create({
      data: {
        stateHash,
        userId: auth.session.userId,
        expiresAt
      }
    });

    const redirectUri = getMetaRedirectUri(req.nextUrl.origin);
    const authUrl = buildMetaAuthUrl(state, redirectUri);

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
