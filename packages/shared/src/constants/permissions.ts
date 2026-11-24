export const MODULES = [
  'businesses',
  'users',
  'roles',
  'products',
  'designs',
  'quotations',
  'orders',
  'payments',
  'invoices',
  'settings',
  'reports',
  'audit'
] as const;

export type Module = (typeof MODULES)[number];

export const ACTIONS = [
  'view',
  'create',
  'edit',
  'delete',
  'approve',
  'export'
] as const;

export type Action = (typeof ACTIONS)[number];

export type PermissionSlug = `${Module}:${Action}`;

export const PERMISSIONS = {
  // Businesses
  BUSINESSES_VIEW: 'businesses:view',
  BUSINESSES_APPROVE: 'businesses:approve',
  BUSINESSES_EDIT: 'businesses:edit',

  // Users & Roles
  USERS_VIEW: 'users:view',
  USERS_CREATE: 'users:create',
  USERS_EDIT: 'users:edit',
  USERS_DELETE: 'users:delete',
  ROLES_VIEW: 'roles:view',
  ROLES_EDIT: 'roles:edit',

  // Products
  PRODUCTS_VIEW: 'products:view',
  PRODUCTS_CREATE: 'products:create',
  PRODUCTS_EDIT: 'products:edit',
  PRODUCTS_DELETE: 'products:delete',

  // Custom Designs & Proofs
  DESIGNS_VIEW: 'designs:view',
  DESIGNS_CREATE: 'designs:create',
  DESIGNS_APPROVE: 'designs:approve',
  DESIGNS_EDIT: 'designs:edit',

  // Quotations
  QUOTATIONS_VIEW: 'quotations:view',
  QUOTATIONS_CREATE: 'quotations:create',
  QUOTATIONS_EDIT: 'quotations:edit',
  QUOTATIONS_APPROVE: 'quotations:approve',

  // Orders
  ORDERS_VIEW: 'orders:view',
  ORDERS_CREATE: 'orders:create',
  ORDERS_EDIT: 'orders:edit',
  ORDERS_APPROVE: 'orders:approve',

  // Payments & Invoices (Addendum A: UPI QR verification & settings)
  PAYMENTS_VIEW: 'payments:view',
  PAYMENTS_CREATE: 'payments:create',
  PAYMENTS_APPROVE: 'payments:approve',
  INVOICES_VIEW: 'invoices:view',
  INVOICES_CREATE: 'invoices:create',

  // Settings
  SETTINGS_VIEW: 'settings:view',
  SETTINGS_EDIT: 'settings:edit',

  // Reports
  REPORTS_VIEW: 'reports:view',
  REPORTS_EXPORT: 'reports:export',

  // Audit Logs
  AUDIT_VIEW: 'audit:view'
} as const;

export const DEFAULT_ROLE_PERMISSIONS: Record<string, string[]> = {
  SUPER_ADMIN: Object.values(PERMISSIONS),
  PRODUCTION_MANAGER: [
    PERMISSIONS.PRODUCTS_VIEW,
    PERMISSIONS.PRODUCTS_EDIT,
    PERMISSIONS.DESIGNS_VIEW,
    PERMISSIONS.DESIGNS_APPROVE,
    PERMISSIONS.DESIGNS_EDIT,
    PERMISSIONS.ORDERS_VIEW,
    PERMISSIONS.ORDERS_EDIT,
    PERMISSIONS.ORDERS_APPROVE,
    PERMISSIONS.REPORTS_VIEW
  ],
  SALES_ADMIN: [
    PERMISSIONS.BUSINESSES_VIEW,
    PERMISSIONS.BUSINESSES_APPROVE,
    PERMISSIONS.PRODUCTS_VIEW,
    PERMISSIONS.QUOTATIONS_VIEW,
    PERMISSIONS.QUOTATIONS_CREATE,
    PERMISSIONS.QUOTATIONS_EDIT,
    PERMISSIONS.ORDERS_VIEW,
    PERMISSIONS.ORDERS_CREATE,
    PERMISSIONS.PAYMENTS_VIEW,
    PERMISSIONS.INVOICES_VIEW,
    PERMISSIONS.INVOICES_CREATE,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.REPORTS_EXPORT
  ],
  CUSTOMER_ADMIN: [
    PERMISSIONS.DESIGNS_VIEW,
    PERMISSIONS.DESIGNS_CREATE,
    PERMISSIONS.QUOTATIONS_VIEW,
    PERMISSIONS.ORDERS_VIEW,
    PERMISSIONS.ORDERS_CREATE,
    PERMISSIONS.PAYMENTS_VIEW,
    PERMISSIONS.PAYMENTS_CREATE,
    PERMISSIONS.INVOICES_VIEW
  ],
  CUSTOMER_BUYER: [
    PERMISSIONS.DESIGNS_VIEW,
    PERMISSIONS.QUOTATIONS_VIEW,
    PERMISSIONS.ORDERS_VIEW,
    PERMISSIONS.ORDERS_CREATE,
    PERMISSIONS.PAYMENTS_VIEW,
    PERMISSIONS.INVOICES_VIEW
  ]
};
