import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  isMetaConfigured,
  generateOAuthState,
  hashOAuthState,
  encryptMetaToken,
  decryptMetaToken,
  isValidAdAccountId,
  buildMetaAuthUrl,
  META_READONLY_SCOPES
} from '../../../apps/web/lib/meta-ads';

describe('Meta Marketing API helper & security checks', () => {
  const prevEnv = {
    META_APP_ID: process.env.META_APP_ID,
    META_APP_SECRET: process.env.META_APP_SECRET,
    META_TOKEN_ENCRYPTION_KEY: process.env.META_TOKEN_ENCRYPTION_KEY
  };

  beforeAll(() => {
    process.env.META_TOKEN_ENCRYPTION_KEY = 'unit-test-meta-encryption-key-32chars!';
  });

  afterAll(() => {
    process.env.META_APP_ID = prevEnv.META_APP_ID;
    process.env.META_APP_SECRET = prevEnv.META_APP_SECRET;
    process.env.META_TOKEN_ENCRYPTION_KEY = prevEnv.META_TOKEN_ENCRYPTION_KEY;
  });

  it('reports not configured when META_APP_ID or META_APP_SECRET are missing', () => {
    delete process.env.META_APP_ID;
    delete process.env.META_APP_SECRET;
    expect(isMetaConfigured()).toBe(false);

    process.env.META_APP_ID = '123456';
    expect(isMetaConfigured()).toBe(false);

    process.env.META_APP_SECRET = 'secret-val';
    expect(isMetaConfigured()).toBe(true);
  });

  it('encrypts and decrypts access tokens with AES-256-GCM and rejects tampering', () => {
    const token = 'EAA_FAKE_TEST_TOKEN_DO_NOT_USE_1234567890';
    const enc = encryptMetaToken(token);
    expect(enc.encryptedAccessToken).not.toContain(token);
    expect(decryptMetaToken(enc.encryptedAccessToken, enc.tokenIv, enc.tokenTag)).toBe(token);

    // Tamper with auth tag -> must throw
    const badTag = Buffer.from(enc.tokenTag, 'base64');
    badTag[0] = badTag[0] ^ 0xff;
    expect(() =>
      decryptMetaToken(enc.encryptedAccessToken, enc.tokenIv, badTag.toString('base64'))
    ).toThrow();
  });

  it('generates unique single-use OAuth states and deterministic SHA-256 hashes', () => {
    const s1 = generateOAuthState();
    const s2 = generateOAuthState();
    expect(s1.state).not.toBe(s2.state);
    expect(s1.stateHash).toBe(hashOAuthState(s1.state));
    expect(s1.stateHash).toHaveLength(64);
  });

  it('validates Meta ad account IDs strictly to prevent SSRF / path traversal', () => {
    expect(isValidAdAccountId('act_1234567890')).toBe(true);
    expect(isValidAdAccountId('act_1')).toBe(true);
    expect(isValidAdAccountId('123456')).toBe(false);
    expect(isValidAdAccountId('act_123/../me')).toBe(false);
    expect(isValidAdAccountId('act_123?access_token=x')).toBe(false);
    expect(isValidAdAccountId('')).toBe(false);
  });

  it('builds OAuth URL with least-privilege read-only scopes', () => {
    process.env.META_APP_ID = '999888777';
    const url = new URL(
      buildMetaAuthUrl('nonce-123', 'https://app.example.com/api/v1/admin/marketing/meta/callback')
    );
    expect(url.protocol).toBe('https:');
    expect(url.hostname).toBe('www.facebook.com');
    expect(url.searchParams.get('client_id')).toBe('999888777');
    expect(url.searchParams.get('state')).toBe('nonce-123');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('scope')).toBe(META_READONLY_SCOPES.join(','));
    expect(url.searchParams.get('scope')).not.toContain('ads_management');
  });
});
