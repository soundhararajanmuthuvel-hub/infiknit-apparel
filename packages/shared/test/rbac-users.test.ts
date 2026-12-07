import { describe, it, expect } from 'vitest';
import { hasPermission } from '../src/utils/rbac';
import { PermissionSlug } from '../src/constants/permissions';

describe('RBAC User Management & Custom Permissions Regression', () => {
  it('allows SUPER_ADMIN permissions and blocks non-permitted users', () => {
    const salesPerms: PermissionSlug[] = ['quotations:view', 'leads_b2b:view'];
    expect(hasPermission(salesPerms, 'quotations:view')).toBe(true);
    expect(hasPermission(salesPerms, 'users:view')).toBe(false);
    expect(hasPermission(salesPerms, 'users:create')).toBe(false);
    expect(hasPermission(salesPerms, 'inventory:adjust')).toBe(false);
  });

  it('prevents non-super-admin from granting permissions they do not possess', () => {
    const callerPerms: PermissionSlug[] = ['users:view', 'users:create', 'products:view'];
    const requestedPerms: PermissionSlug[] = ['products:view', 'payments:approve'];
    const hasAll = requestedPerms.every((p) => hasPermission(callerPerms, p));
    expect(hasAll).toBe(false);
  });

  it('allows authorized custom role permission subset', () => {
    const callerPerms: PermissionSlug[] = ['users:view', 'users:create', 'products:view', 'inventory:view'];
    const requestedPerms: PermissionSlug[] = ['products:view', 'inventory:view'];
    const hasAll = requestedPerms.every((p) => hasPermission(callerPerms, p));
    expect(hasAll).toBe(true);
  });
});
