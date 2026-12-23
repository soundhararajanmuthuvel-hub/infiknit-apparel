import { SignJWT, jwtVerify } from 'jose';
import { UserSession } from '../types';

export interface RefreshTokenPayload {
  userId: string;
  tokenId: string;
}

function getSecretKey(secret?: string): Uint8Array {
  const secretString = secret || process.env.JWT_SECRET;
  if (!secretString) {
    throw new Error('JWT_SECRET is not set; refusing to sign or verify tokens.');
  }
  return new TextEncoder().encode(secretString);
}

/**
 * Signs a short-lived access token (default 15 minutes)
 */
export async function signAccessToken(
  session: UserSession,
  secret?: string,
  expiresIn = '15m'
): Promise<string> {
  const key = getSecretKey(secret);
  return new SignJWT({ ...session })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(key);
}

/**
 * Verifies an access token and returns the typed UserSession or null
 */
export async function verifyAccessToken(
  token: string,
  secret?: string
): Promise<UserSession | null> {
  const key = getSecretKey(secret);
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ['HS256']
    });
    return payload as unknown as UserSession;
  } catch {
    return null;
  }
}

/**
 * Signs a rotating refresh token (default 7 days)
 */
export async function signRefreshToken(
  payload: RefreshTokenPayload,
  secret?: string,
  expiresIn = '7d'
): Promise<string> {
  const key = getSecretKey(secret);
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(key);
}

/**
 * Verifies a refresh token and returns the RefreshTokenPayload or null
 */
export async function verifyRefreshToken(
  token: string,
  secret?: string
): Promise<RefreshTokenPayload | null> {
  const key = getSecretKey(secret);
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ['HS256']
    });
    return payload as unknown as RefreshTokenPayload;
  } catch {
    return null;
  }
}
