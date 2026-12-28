import { prisma } from '@infiknit/database';
import { decryptMetaToken, getMetaRedirectUri } from './meta-ads';

export const META_SETTING_KEYS = {
  APP_ID: 'META_APP_ID',
  APP_SECRET_ENC: 'META_APP_SECRET_ENC',
  REDIRECT_URI: 'META_REDIRECT_URI'
} as const;

export interface ResolvedMetaConfig {
  configured: boolean;
  source: 'database' | 'env' | 'none';
  appId: string | null;
  appSecret: string | null;
  redirectUri: string;
}

export function maskMetaAppId(appId: string | null): string | null {
  if (!appId) return null;
  if (appId.length <= 6) return `${appId.slice(0, 2)}***`;
  return `${appId.slice(0, 4)}••••${appId.slice(-4)}`;
}

/**
 * Loads Meta Marketing API credentials from WebsiteSetting (encrypted secret at rest)
 * first, falling back to environment variables (META_APP_ID / META_APP_SECRET).
 */
export async function getMetaConfig(originOverride?: string): Promise<ResolvedMetaConfig> {
  const rows = await prisma.websiteSetting.findMany({
    where: {
      key: {
        in: [
          META_SETTING_KEYS.APP_ID,
          META_SETTING_KEYS.APP_SECRET_ENC,
          META_SETTING_KEYS.REDIRECT_URI
        ]
      }
    }
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const dbAppId = map.get(META_SETTING_KEYS.APP_ID)?.trim() || '';
  const dbSecretRaw = map.get(META_SETTING_KEYS.APP_SECRET_ENC)?.trim() || '';
  const dbRedirect = map.get(META_SETTING_KEYS.REDIRECT_URI)?.trim() || '';

  const fallbackRedirect = dbRedirect || getMetaRedirectUri(originOverride);

  if (dbAppId && dbSecretRaw) {
    try {
      const parsed = JSON.parse(dbSecretRaw) as {
        encryptedAccessToken: string;
        tokenIv: string;
        tokenTag: string;
      };
      const decryptedSecret = decryptMetaToken(
        parsed.encryptedAccessToken,
        parsed.tokenIv,
        parsed.tokenTag
      );
      if (decryptedSecret) {
        return {
          configured: true,
          source: 'database',
          appId: dbAppId,
          appSecret: decryptedSecret,
          redirectUri: fallbackRedirect
        };
      }
    } catch (err) {
      console.error('Failed to decrypt stored META_APP_SECRET_ENC:', err);
    }
  }

  const envAppId = process.env.META_APP_ID?.trim() || '';
  const envAppSecret = process.env.META_APP_SECRET?.trim() || '';
  if (envAppId && envAppSecret) {
    return {
      configured: true,
      source: 'env',
      appId: envAppId,
      appSecret: envAppSecret,
      redirectUri: fallbackRedirect
    };
  }

  return {
    configured: false,
    source: 'none',
    appId: dbAppId || envAppId || null,
    appSecret: null,
    redirectUri: fallbackRedirect
  };
}
