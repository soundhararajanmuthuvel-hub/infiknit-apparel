import { PermissionSlug } from '../constants/permissions';
import { ROLES, RoleName } from '../constants/roles';
import { UserSession } from '../types';

/**
 * Checks whether user permissions contain the required permission slug.
 */
export function hasPermission(
  userPermissions: string[],
  requiredPermission: PermissionSlug | string
): boolean {
  if (!userPermissions || !Array.isArray(userPermissions)) return false;
  return userPermissions.includes(requiredPermission);
}

/**
 * Checks if the user is an internal staff/admin role.
 */
export function isInternalStaff(role: RoleName | string): boolean {
  return (
    role === ROLES.SUPER_ADMIN ||
    role === ROLES.SALES_ADMIN ||
    role === ROLES.PRODUCTION_MANAGER
  );
}

/**
 * Anti-IDOR (Insecure Direct Object Reference) check.
 * For internal staff: allowed full access across businesses.
 * For client accounts: allowed ONLY if targetBusinessId matches their own businessId.
 * If violation: returns false. Callers MUST return HTTP 404 (never 403) to prevent existence leakage.
 */
export function canAccessBusiness(
  session: UserSession,
  targetBusinessId: string
): boolean {
  if (isInternalStaff(session.role)) {
    return true;
  }
  if (!session.businessId) {
    return false;
  }
  return session.businessId === targetBusinessId;
}

/**
 * Lockout check helper.
 * Returns true if the account is currently locked out.
 */
export function isAccountLocked(lockoutUntil: Date | string | null | undefined): boolean {
  if (!lockoutUntil) return false;
  const lockDate = typeof lockoutUntil === 'string' ? new Date(lockoutUntil) : lockoutUntil;
  return lockDate.getTime() > Date.now();
}
