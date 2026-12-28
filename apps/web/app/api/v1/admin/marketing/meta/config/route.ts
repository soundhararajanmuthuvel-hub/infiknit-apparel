import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import { encryptMetaToken } from '@/lib/meta-ads';
import { META_SETTING_KEYS, getMetaConfig, maskMetaAppId } from '@/lib/meta-config';

export const dynamic = 'force-dynamic';

function isValidRedirectUri(uri: string): boolean {
  try {
    const parsed = new URL(uri);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'settings:edit');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await req.json();
    const appId = String(body?.appId || '').trim();
    const appSecret = String(body?.appSecret || '').trim();
    const redirectUri = String(body?.redirectUri || '').trim();

    if (!/^[0-9]{6,32}$/.test(appId)) {
      return NextResponse.json(
        { success: false, error: 'Meta App ID must be a 6 to 32 digit number.' },
        { status: 400 }
      );
    }

    if (redirectUri && !isValidRedirectUri(redirectUri)) {
      return NextResponse.json(
        {
          success: false,
          error: 'OAuth Redirect URI must use HTTPS (or http://localhost / 127.0.0.1 for local testing).'
        },
        { status: 400 }
      );
    }

    const existingSecretRow = await prisma.websiteSetting.findUnique({
      where: { key: META_SETTING_KEYS.APP_SECRET_ENC }
    });

    if (!appSecret && !existingSecretRow?.value) {
      return NextResponse.json(
        { success: false, error: 'Meta App Secret is required for initial configuration.' },
        { status: 400 }
      );
    }

    if (appSecret && appSecret.length < 16) {
      return NextResponse.json(
        { success: false, error: 'Meta App Secret appears too short (minimum 16 characters).' },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.websiteSetting.upsert({
        where: { key: META_SETTING_KEYS.APP_ID },
        update: { value: appId },
        create: { key: META_SETTING_KEYS.APP_ID, value: appId }
      });

      if (appSecret) {
        const encrypted = encryptMetaToken(appSecret);
        await tx.websiteSetting.upsert({
          where: { key: META_SETTING_KEYS.APP_SECRET_ENC },
          update: { value: JSON.stringify(encrypted) },
          create: { key: META_SETTING_KEYS.APP_SECRET_ENC, value: JSON.stringify(encrypted) }
        });
      }

      if (redirectUri) {
        await tx.websiteSetting.upsert({
          where: { key: META_SETTING_KEYS.REDIRECT_URI },
          update: { value: redirectUri },
          create: { key: META_SETTING_KEYS.REDIRECT_URI, value: redirectUri }
        });
      }

      await tx.auditLog.create({
        data: {
          userId: auth.session.userId,
          action: 'META_CONFIG_UPDATED',
          module: 'marketing',
          recordId: 'META_API_CONFIG',
          details: JSON.stringify({
            appIdMasked: maskMetaAppId(appId),
            secretUpdated: Boolean(appSecret),
            redirectUriUpdated: Boolean(redirectUri)
          })
        }
      });
    });

    const resolved = await getMetaConfig(req.nextUrl.origin);

    return NextResponse.json({
      success: true,
      message: 'Meta API credentials saved securely.',
      data: {
        configured: resolved.configured,
        source: resolved.source,
        appIdMasked: maskMetaAppId(resolved.appId),
        redirectUri: resolved.redirectUri
      }
    });
  } catch (error) {
    console.error('Error saving Meta API config:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to save Meta API credentials.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission(req, 'settings:edit');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    await prisma.$transaction([
      prisma.websiteSetting.deleteMany({
        where: {
          key: {
            in: [
              META_SETTING_KEYS.APP_ID,
              META_SETTING_KEYS.APP_SECRET_ENC,
              META_SETTING_KEYS.REDIRECT_URI
            ]
          }
        }
      }),
      prisma.auditLog.create({
        data: {
          userId: auth.session.userId,
          action: 'META_CONFIG_CLEARED',
          module: 'marketing',
          recordId: 'META_API_CONFIG',
          details: JSON.stringify({ cleared: true })
        }
      })
    ]);

    return NextResponse.json({
      success: true,
      message: 'Saved Meta API credentials removed from website settings.'
    });
  } catch (error) {
    console.error('Error clearing Meta API config:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to clear Meta API credentials.' },
      { status: 500 }
    );
  }
}
