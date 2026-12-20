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
  'audit',
  'banners',
  'leads_b2b',
  'leads_b2c',
  'inventory'
] as const;

export type Module = (typeof MODULES)[number];

export const ACTIONS = [
  'view',
  'create',
  'edit',
  'delete',
  'approve',
  'export',
  'manage',
  'receive',
  'issue',
  'adjust',
  'reports'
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
  AUDIT_VIEW: 'audit:view',

  // Marketing & Lead Management
  MARKETING_DASHBOARD_VIEW: 'marketing:dashboard:view',
  MARKETING_LEADS_VIEW: 'marketing:leads:view',
  MARKETING_LEADS_CREATE: 'marketing:leads:create',
  MARKETING_LEADS_EDIT: 'marketing:leads:edit',
  MARKETING_LEADS_DELETE: 'marketing:leads:delete',
  MARKETING_CAMPAIGNS_VIEW: 'marketing:campaigns:view',
  MARKETING_CAMPAIGNS_MANAGE: 'marketing:campaigns:manage',
  MARKETING_REPORTS_VIEW: 'marketing:reports:view',

  // Reseller Portal
  RESELLER_PORTAL_ACCESS: 'reseller:portal:access',
  RESELLER_MANAGE: 'reseller:manage',

  // Banners (Addendum B)
  BANNERS_VIEW: 'banners:view',
  BANNERS_CREATE: 'banners:create',
  BANNERS_EDIT: 'banners:edit',
  BANNERS_DELETE: 'banners:delete',

  // B2B Leads (Addendum B)
  LEADS_B2B_VIEW: 'leads_b2b:view',
  LEADS_B2B_EDIT: 'leads_b2b:edit',
  LEADS_B2B_DELETE: 'leads_b2b:delete',
  LEADS_B2B_EXPORT: 'leads_b2b:export',

  // B2C Leads (Addendum B)
  LEADS_B2C_VIEW: 'leads_b2c:view',
  LEADS_B2C_EDIT: 'leads_b2c:edit',
  LEADS_B2C_DELETE: 'leads_b2c:delete',
  LEADS_B2C_EXPORT: 'leads_b2c:export'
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
    PERMISSIONS.REPORTS_EXPORT,
    PERMISSIONS.BANNERS_VIEW,
    PERMISSIONS.BANNERS_EDIT,
    PERMISSIONS.LEADS_B2B_VIEW,
    PERMISSIONS.LEADS_B2B_EDIT,
    PERMISSIONS.LEADS_B2B_EXPORT,
    PERMISSIONS.LEADS_B2C_VIEW,
    PERMISSIONS.LEADS_B2C_EDIT,
    PERMISSIONS.LEADS_B2C_EXPORT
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
