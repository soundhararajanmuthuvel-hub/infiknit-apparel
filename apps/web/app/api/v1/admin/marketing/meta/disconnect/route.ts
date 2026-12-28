import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'marketing:campaigns:manage' as any);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await req.json().catch(() => ({}));
    const connectionId = typeof body?.connectionId === 'string' ? body.connectionId.trim() : '';

    if (connectionId) {
      const existing = await prisma.metaAdConnection.findUnique({ where: { id: connectionId } });
      if (!existing) {
        return NextResponse.json({ success: false, error: 'Connection not found.' }, { status: 404 });
      }
      await prisma.metaAdConnection.update({
        where: { id: connectionId },
        data: {
          status: 'DISCONNECTED',
          encryptedAccessToken: '',
          tokenIv: '',
          tokenTag: '',
          tokenExpiresAt: null,
          lastSyncError: null
        }
      });
    } else {
      await prisma.metaAdConnection.updateMany({
        data: {
          status: 'DISCONNECTED',
          encryptedAccessToken: '',
          tokenIv: '',
          tokenTag: '',
          tokenExpiresAt: null,
          lastSyncError: null
        }
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: auth.session.userId,
        action: 'META_ADS_DISCONNECTED',
        module: 'marketing',
        recordId: connectionId || 'ALL',
        details: JSON.stringify({ connectionId: connectionId || 'ALL' })
      }
    });

    return NextResponse.json({ success: true, message: 'Meta Ads disconnected and access tokens wiped.' });
  } catch (error) {
    console.error('Error disconnecting Meta Ads:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to disconnect Meta Ads.' },
      { status: 500 }
    );
  }
}
