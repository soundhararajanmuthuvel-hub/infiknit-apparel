# InfiKnit Apparels — Complete Project Audit

**Repository:** `https://github.com/soundhararajanmuthuvel-hub/infiknit-apparel.git`  
**Branch / Commit:** `master` tracking `origin/main` at `73eb6b2`  
**Local Difference:** Only untracked `scripts/stitch-client.js` (excluded from Git).

## 1. Existing Working Modules
- **Public Website (`apps/web/app/(public)/*`)**: Homepage (`DynamicHeroBanner`), About Us, Sample/Bulk/All Catalogue, Product Detail, Custom Design, Uniform Customization (`/uniform-customization`), Contact, Login, Register, Privacy, Terms.
- **Admin Panel (`apps/web/app/(admin)/*`)**: Collapsible 6-group sidebar (`SALES`, `INVENTORY`, `FINANCE`, `OPERATIONS`, `WEBSITE`, `ADMINISTRATION`) with exact/segment-safe active highlighting, independent full-height scroll, and mobile drawer.
- **Admin Pages**: Dashboard, Businesses, B2B Enquiries, B2C Enquiries, Custom Designs, Quotations, Products, Categories, Inventory (Stock, Stock In, Stock Out, Adjustments, Alerts, Movements), Orders, Payments, Payment Settings (UPI QR & versions), Tracking, Banners, Users, Audit Logs, Invoice Detail & PDF Preview (`/admin/invoices/[id]`), Proforma Invoice Detail & PDF Preview (`/admin/proforma-invoices/[id]`).
- **Customer Portal (`apps/web/app/(portal)/*`)**: Dashboard, Quotations, Orders, Invoices, UPI Payment UTR & Receipt submission.
- **File Storage & PDF**: Private storage under `storage/` (`custom-designs`), `pdfkit` externalized via `serverComponentsExternalPackages: ['pdfkit']` in `next.config.mjs`.

## 2. Partially Implemented / Missing Modules
- **Missing Asset**: `apps/web/public/brand/uniform-size-chart.webp` does not exist on disk (Uniform Size Guide falls back to HTML table).
- **SMTP Email Delivery**: `nodemailer` integration (`apps/web/lib/email.ts`) and `POST /api/v1/admin/invoices/[id]/send-email` are implemented, but `SMTP_USER` and `SMTP_PASSWORD` are not configured in `.env` (endpoint returns `503`).
- **Standalone Admin List Pages Not Present**: No dedicated list pages exist for Uniform Enquiries, Proforma Invoices, Final Invoices, Production, Quality Control, or Roles & Permissions.
- **Customer Purchase Order (PO) Module**: No dedicated `PurchaseOrder` Prisma model or approval workflow exists yet.

## 3. Recommended Implementation Order
1. Supply `apps/web/public/brand/uniform-size-chart.webp` and configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` in `.env`.
2. Add standalone `/admin/invoices` and `/admin/proforma-invoices` list pages if required beyond `/admin/orders`.
3. Implement `PurchaseOrder` and `QualityInspection` models/workflows if required by operations.

## 4. Phase 2 — B2B Workflow Audit (Read-Only)

| Stage | Existing Page & API | DB Model | Permissions / Ownership | Missing Functionality |
|---|---|---|---|---|
| **1. Enquiry** | `/uniform-customization`, `/custom-design`, `/contact`, `/admin/b2b-enquiries`, `/admin/b2c-enquiries`, `/admin/custom-designs`; `POST /api/v1/contact`, `POST /api/v1/custom-design/upload` | `Enquiry`, `ContactInquiry`, `CustomDesign` | Public + Origin/CSRF; Admin `requirePermission` | Dedicated Uniform Enquiries admin list page |
| **2. Quotation** | `/admin/quotations`, `/quotations`; `/api/v1/admin/quotations*`, `/api/v1/quotations*` | `Quotation`, `QuotationItem` | Admin `quotations:*`; Portal business scoping | Concurrency-safe DB sequence numbering; live SMTP email |
| **3. Proforma Invoice** | `/admin/proforma-invoices/[id]` & `/preview`; `/api/v1/admin/invoices/[id]/{pdf,send-email}` | `Invoice` | `invoices:create` | Standalone `/admin/proforma-invoices` list page; live SMTP |
| **4. Customer PO** | None | None | N/A | Dedicated `PurchaseOrder` model, upload, & admin approval |
| **5. Final Invoice** | `/admin/invoices/[id]` & `/preview`, `/invoices/[id]`; `/api/v1/admin/invoices/generate`, `/pdf`, `/send-email` | `Invoice` | `invoices:create`; Portal business scoping | Standalone `/admin/invoices` list page; live SMTP |
| **6. Payment** | `/admin/payments`, `/admin/payment-settings`, `/invoices/[id]`; `/api/v1/payments/utr`, `/api/v1/admin/payments*` | `Payment`, `PaymentSetting`, `QrAssetVersion` | `payments:*`; Portal business scoping | Payment receipt PDF/email automation |
| **7. Production** | `/admin/orders`; `/api/v1/admin/orders*`, `/api/v1/orders/[id]/status` | `Order`, `OrderItem` | `orders:*` | Dedicated `/admin/production` view |
| **8. Quality Control** | None | None | N/A | Dedicated `QualityInspection` model & `/admin/quality-control` |
| **9. Dispatch** | `/admin/tracking`, `/admin/orders`; `/api/v1/admin/orders/[id]/dispatch`, `/api/v1/admin/tracking` | `Order` | `orders:*`; HTTP 409 dispatch payment gate | Link to QC approval gate once QC module is added |
