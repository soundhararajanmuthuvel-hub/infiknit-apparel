# InfiKnit Apparels — REST API Audit (`/api/v1/`)

**Architecture:** Next.js 14 App Router REST APIs under `apps/web/app/api/v1/` (63 route files).

## Route Inventory Summary

| Group | Routes | Auth & RBAC | Notes |
|---|---|---|---|
| **Auth** | `/api/v1/auth/{login,logout,me,refresh,register}` | Public / Session | JWT cookies (`infiknit_access_token`), login rate limiting & lockout. |
| **Public** | `/api/v1/catalogue`, `/api/v1/catalogue/[slug]`, `/api/v1/catalogue/validate-cart`, `/api/v1/contact`, `/api/v1/custom-design/upload`, `/api/v1/products/images/[filename]` | Public + Origin/CSRF | `/custom-design/upload` exempted in `middleware.ts` for `multipart/form-data`, validates extensions & magic bytes. |
| **Customer Portal** | `/api/v1/designs*`, `/api/v1/quotations*`, `/api/v1/orders*`, `/api/v1/invoices*`, `/api/v1/payments/utr`, `/api/v1/payments/[id]/receipt` | Session + Business Ownership | Anti-IDOR business scoping. |
| **Admin — Sales & Enquiries** | `/api/v1/admin/{overview,businesses,businesses/[id]/verify,b2b-enquiries,b2c-enquiries,custom-designs,quotations,quotations/[id]/send}` | `requirePermission(...)` | Server-side RBAC. |
| **Admin — Catalogue & Inventory** | `/api/v1/admin/{products,products/[id],products/upload,categories,inventory/*}` | `requirePermission(...)` | Stock, stock-in/out, adjustments, alerts, movements, dashboard. |
| **Admin — Orders, Invoices & Payments** | `/api/v1/admin/orders*`, `/api/v1/admin/invoices/generate`, `/api/v1/admin/invoices/[id]/pdf`, `/api/v1/admin/invoices/[id]/send-email`, `/api/v1/admin/payments*`, `/api/v1/admin/payment-settings*`, `/api/v1/admin/tracking` | `requirePermission(...)` | `/invoices/[id]/pdf` & `/send-email` use `invoices:create`, support `INVOICE` vs `PROFORMA`, return `401`/`403`/`404`/`503`. |
| **Admin — Website & System** | `/api/v1/admin/{banners,banners/upload,users,users/[id],audit-logs}` | `requirePermission(...)` | Audit logging for sensitive actions. |
