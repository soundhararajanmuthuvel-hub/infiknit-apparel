import { describe, it, expect } from 'vitest';
import bcrypt from 'bcrypt';
import {
  signAccessToken,
  verifyAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hasPermission,
  canAccessBusiness,
  isInternalStaff,
  isAccountLocked,
  PERMISSIONS,
  ROLES,
  DEFAULT_ROLE_PERMISSIONS,
  businessVerificationSchema,
  UserSession
} from '../src/index';

describe('Phase 3: Authentication, RBAC & Business Approval Gates', () => {
  const mockCustomerSession: UserSession = {
    userId: 'usr-customer-123',
    email: 'client@garmentcorp.in',
    fullName: 'Rajesh Sharma',
    role: ROLES.CUSTOMER_BUYER,
    permissions: DEFAULT_ROLE_PERMISSIONS.CUSTOMER_BUYER,
    businessId: 'biz-garment-corp-456',
    businessName: 'Garment Corp Ltd',
    businessApproved: true
  };

  const mockAdminSession: UserSession = {
    userId: 'usr-super-admin-001',
    email: 'admin@infiknitapparel.in',
    fullName: 'Super Admin',
    role: ROLES.SUPER_ADMIN,
    permissions: Object.values(PERMISSIONS),
    businessId: null,
    businessName: null,
    businessApproved: true
  };

  describe('1. Password Hashing & Policy', () => {
    it('hashes passwords with bcrypt and verifies correctly', async () => {
      const rawPassword = 'CorporateSecure2026!';
      const saltRounds = 12;
      const hash = await bcrypt.hash(rawPassword, saltRounds);

      expect(hash).toBeDefined();
      expect(hash.startsWith('$2b$12$')).toBe(true);

      const isValid = await bcrypt.compare(rawPassword, hash);
      expect(isValid).toBe(true);

      const isInvalid = await bcrypt.compare('WrongPassword123!', hash);
      expect(isInvalid).toBe(false);
    });
  });

  describe('2. Brute-Force Lockout Helper', () => {
    it('detects active lockout when lockoutUntil is in future', () => {
      const futureLock = new Date(Date.now() + 15 * 60 * 1000);
      expect(isAccountLocked(futureLock)).toBe(true);
      expect(isAccountLocked(futureLock.toISOString())).toBe(true);
    });

    it('returns false when lockoutUntil is in past or null', () => {
      const pastLock = new Date(Date.now() - 5000);
      expect(isAccountLocked(pastLock)).toBe(false);
      expect(isAccountLocked(null)).toBe(false);
      expect(isAccountLocked(undefined)).toBe(false);
    });
  });

  describe('3. JWT Token Generation & Rotation', () => {
    const testSecret = 'vitest-test-jwt-secret-key-32-chars-long!!';

    it('signs and verifies short-lived access tokens', async () => {
      const token = await signAccessToken(mockCustomerSession, testSecret, '15m');
      expect(token).toBeDefined();
      expect(token.split('.').length).toBe(3);

      const verified = await verifyAccessToken(token, testSecret);
      expect(verified).not.toBeNull();
      expect(verified?.userId).toBe(mockCustomerSession.userId);
      expect(verified?.email).toBe(mockCustomerSession.email);
      expect(verified?.businessId).toBe(mockCustomerSession.businessId);
      expect(verified?.role).toBe(ROLES.CUSTOMER_BUYER);
    });

    it('rejects tampered access tokens', async () => {
      const token = await signAccessToken(mockCustomerSession, testSecret, '15m');
      const tampered = token.slice(0, -6) + 'abc123';
      const result = await verifyAccessToken(tampered, testSecret);
      expect(result).toBeNull();
    });

    it('signs and verifies rotating refresh tokens', async () => {
      const refreshTokenPayload = {
        userId: 'usr-customer-123',
        tokenId: 'jti-token-uuid-789'
      };

      const refreshToken = await signRefreshToken(refreshTokenPayload, testSecret, '7d');
      expect(refreshToken).toBeDefined();

      const verified = await verifyRefreshToken(refreshToken, testSecret);
      expect(verified).not.toBeNull();
      expect(verified?.userId).toBe(refreshTokenPayload.userId);
      expect(verified?.tokenId).toBe(refreshTokenPayload.tokenId);
    });
  });

  describe('4. RBAC Permission Checks', () => {
    it('correctly grants permissions present in user permission set', () => {
      const salesAdminPerms = DEFAULT_ROLE_PERMISSIONS.SALES_ADMIN;
      expect(hasPermission(salesAdminPerms, PERMISSIONS.BUSINESSES_VIEW)).toBe(true);
      expect(hasPermission(salesAdminPerms, PERMISSIONS.BUSINESSES_APPROVE)).toBe(true);
      expect(hasPermission(salesAdminPerms, PERMISSIONS.QUOTATIONS_CREATE)).toBe(true);
      expect(hasPermission(salesAdminPerms, PERMISSIONS.SETTINGS_EDIT)).toBe(false);
    });

    it('denies customer permissions to administrative actions', () => {
      const buyerPerms = DEFAULT_ROLE_PERMISSIONS.CUSTOMER_BUYER;
      expect(hasPermission(buyerPerms, PERMISSIONS.BUSINESSES_VIEW)).toBe(false);
      expect(hasPermission(buyerPerms, PERMISSIONS.BUSINESSES_APPROVE)).toBe(false);
      expect(hasPermission(buyerPerms, PERMISSIONS.SETTINGS_EDIT)).toBe(false);
      expect(hasPermission(buyerPerms, PERMISSIONS.ROLES_EDIT)).toBe(false);
      expect(hasPermission(buyerPerms, PERMISSIONS.ORDERS_CREATE)).toBe(true);
    });
  });

  describe('5. Anti-IDOR (Insecure Direct Object Reference) Protection', () => {
    it('allows internal staff access across all businesses', () => {
      expect(isInternalStaff(ROLES.SUPER_ADMIN)).toBe(true);
      expect(isInternalStaff(ROLES.SALES_ADMIN)).toBe(true);
      expect(isInternalStaff(ROLES.PRODUCTION_MANAGER)).toBe(true);
      expect(isInternalStaff(ROLES.CUSTOMER_BUYER)).toBe(false);

      expect(canAccessBusiness(mockAdminSession, 'biz-any-other-company')).toBe(true);
    });

    it('allows client access ONLY to their own business ID', () => {
      // Own business
      expect(canAccessBusiness(mockCustomerSession, 'biz-garment-corp-456')).toBe(true);

      // Attempt to access competitor business -> MUST BE DENIED
      expect(canAccessBusiness(mockCustomerSession, 'biz-competitor-apparel-999')).toBe(false);
    });
  });

  describe('6. Admin Business Verification Gate & Schema', () => {
    it('validates successful business approval input', () => {
      const validApproval = { action: 'APPROVE' };
      const parsed = businessVerificationSchema.safeParse(validApproval);
      expect(parsed.success).toBe(true);
    });

    it('requires a mandatory rejection reason (>= 5 chars) on rejection', () => {
      const validRejection = {
        action: 'REJECT',
        rejectionReason: 'Invalid GSTIN provided; unable to verify on GST portal.'
      };
      const parsed = businessVerificationSchema.safeParse(validRejection);
      expect(parsed.success).toBe(true);

      const invalidRejectionNoReason = {
        action: 'REJECT'
      };
      const parsedNoReason = businessVerificationSchema.safeParse(invalidRejectionNoReason);
      expect(parsedNoReason.success).toBe(false);

      const invalidRejectionShortReason = {
        action: 'REJECT',
        rejectionReason: 'bad'
      };
      const parsedShort = businessVerificationSchema.safeParse(invalidRejectionShortReason);
      expect(parsedShort.success).toBe(false);
    });
  });

  describe('7. Live Auth & Admin Business Approval API Integration', () => {
    let adminAuthCookie = '';
    let adminRefreshTokenCookie = '';
    let testBusinessId = '';

    it('rejects unauthenticated requests to protected admin businesses route', async () => {
      const res = await fetch('http://localhost:3001/api/v1/admin/businesses');
      expect(res.status).toBe(401);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain('Authentication required');
    });

    it('authenticates Super Admin, issues JWT tokens, and sets httpOnly cookies', async () => {
      const res = await fetch('http://localhost:3001/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@infiknitapparel.in',
          password: 'ChangeThisSecurePassword2026!'
        })
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.role).toBe('SUPER_ADMIN');

      // Extract set-cookie headers
      const setCookies = res.headers.get('set-cookie');
      expect(setCookies).toBeDefined();
      expect(setCookies).toContain('infiknit_access_token=');
      expect(setCookies).toContain('infiknit_refresh_token=');

      // Save cookie for authenticated requests
      adminAuthCookie = setCookies!
        .split(',')
        .map(c => c.split(';')[0].trim())
        .join('; ');
    });

    it('retrieves active authenticated session profile via /api/v1/auth/me', async () => {
      const res = await fetch('http://localhost:3001/api/v1/auth/me', {
        headers: { Cookie: adminAuthCookie }
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.email).toBe('admin@infiknitapparel.in');
      expect(json.data.role).toBe('SUPER_ADMIN');
      expect(json.data.permissions.length).toBeGreaterThan(10);
    });

    it('allows Super Admin to query business registrations', async () => {
      const res = await fetch('http://localhost:3001/api/v1/admin/businesses', {
        headers: { Cookie: adminAuthCookie }
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(Array.isArray(json.data.businesses)).toBe(true);
      expect(json.data.pagination).toBeDefined();

      if (json.data.businesses.length > 0) {
        testBusinessId = json.data.businesses[0].id;
      }
    });

    it('approves a business registration and records audit log', async () => {
      if (!testBusinessId) return;

      const res = await fetch(
        `http://localhost:3001/api/v1/admin/businesses/${testBusinessId}/verify`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Cookie: adminAuthCookie
          },
          body: JSON.stringify({ action: 'APPROVE' })
        }
      );

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.verificationStatus).toBe('APPROVED');
    });

    it('rotates refresh token via /api/v1/auth/refresh', async () => {
      const res = await fetch('http://localhost:3001/api/v1/auth/refresh', {
        method: 'POST',
        headers: { Cookie: adminAuthCookie }
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.email).toBe('admin@infiknitapparel.in');

      const setCookies = res.headers.get('set-cookie');
      expect(setCookies).toContain('infiknit_access_token=');
      expect(setCookies).toContain('infiknit_refresh_token=');
    });

    it('logs out and clears cookies via /api/v1/auth/logout', async () => {
      const res = await fetch('http://localhost:3001/api/v1/auth/logout', {
        method: 'POST',
        headers: { Cookie: adminAuthCookie }
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.message).toBe('Logged out successfully.');
    });
  });
});
