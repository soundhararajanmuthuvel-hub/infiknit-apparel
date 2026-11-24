# Master Development Roadmap & Delivery Schedule
**Project:** InfiKnit Apparel – B2B Custom Apparel Ordering Platform  
**Delivery Partner:** MSR Solutions  
**Client:** InfiKnit Apparel  
**Budget:** ₹12,000 | **Current Date:** 24 November 2026  
**Delivery Deadline Options:**
- **Standard Approved Master Schedule:** 15 December 2026
- **Compressed Fast-Track Schedule:** 1 December 2026

---

## 1. Schedule Milestones Comparison

```
+-------------------------------------------------------------------------------------------------------+
| PHASE                                         | COMPRESSED SCHEDULE (1 DEC) | STANDARD SCHEDULE (15 DEC) |
+-------------------------------------------------------------------------------------------------------+
| Phase 0: Audit & Architecture                 | 24-25 Nov [COMPLETED]       | 24-28 Nov [COMPLETED]      |
| Phase 1: Setup & Design System                | 26 Nov                      | 29 Nov - 03 Dec            |
| Phase 2: Public Customer Website              | 27 Nov (Morning)            | 03 Dec - 05 Dec            |
| Phase 3: Authentication & RBAC                | 27 Nov (Evening)            | 05 Dec - 07 Dec            |
| Phase 4: Catalogue & Ordering                 | 28 Nov                      | 07 Dec - 09 Dec            |
| Phase 5: Custom Design & Approval Gate        | 29 Nov (Morning)            | 09 Dec - 10 Dec            |
| Phase 6: Pricing & Quotations                 | 29 Nov (Evening)            | 10 Dec - 11 Dec            |
| Phase 7: Admin Dashboard & Payment Settings   | 30 Nov (Morning)            | 11 Dec - 12 Dec            |
| Phase 8: Invoices, UPI Verification, Dispatch | 30 Nov (Evening)            | 12 Dec - 14 Dec            |
| Phase 9: SEO, Security Hardening & Deployment | 01 Dec                      | 14 Dec - 15 Dec            |
+-------------------------------------------------------------------------------------------------------+
```

---

## 2. Phase-by-Phase Deliverables & Verification Gates

### Phase 0: Audit & Architecture (Target: 25 Nov 2026)
- **Scope:** Complete website audit, brand salvage from live site, hosting verification, architecture design, and risk analysis. Zero feature code.
- **Deliverables:**
  - `docs/WEBSITE_AUDIT.md`
  - `docs/BRAND.md`
  - `docs/REQUIREMENTS.md`
  - `docs/MISSING_INFO.md`
  - `docs/ARCHITECTURE.md`
  - `docs/HOSTING_REPORT.md`
  - `docs/RISKS.md`
  - `docs/ASSUMPTIONS.md`
  - `docs/ROADMAP.md`
- **Verification Gate:** Formal sign-off on database engine (Hostinger MySQL) and single-process standalone deployment model.

---

### Phase 1: Setup & Design System (Target: 26 Nov 2026)
- **Scope:** Initialize monorepo workspaces (`apps/web`, `packages/shared`, `packages/database`), configure TypeScript, ESLint, Tailwind CSS with official InfiKnit design tokens, setup Prisma client and connection, build base UI component library.
- **Deliverables:**
  - Workspace configuration (`package.json`, `tsconfig.json`).
  - Tailwind tokens matching `#191A1C`, `#C59B4B`, `#FBFAF8`, Lato typography.
  - Base reusable UI components: Button, Input, Select, Modal, Badge, Card, Data Table, Alert.
  - Prisma connection and initial database schema file.
  - Vitest test harness configured.
- **Verification Gate:** `npm run build` passes with zero errors; components render cleanly across mobile (375px), tablet (768px), and desktop (1280px).

---

### Phase 2: Public Customer Website (Target: 27 Nov 2026 - Morning)
- **Scope:** Editorial B2B public frontend.
- **Deliverables:**
  - Responsive Navigation Header with InfiKnit Logo and B2B CTAs.
  - Homepage showcasing manufacturing capabilities, quality pillars, and process timeline.
  - About Us page establishing knitwear manufacturing expertise.
  - Contact Page with real database persistence for business inquiries.
  - Sample Products Showcase page (highlighting 50-piece exact rule).
  - Bulk Products Showcase page (highlighting 500-piece MOQ).
  - Product Details page with size matrices and technical fabric specs.
  - Legal pages: Privacy Policy & Terms of Service with B2B clauses.
- **Verification Gate:** All navigation links functional; contact form persists inquiries to database; mobile menu responsive.

---

### Phase 3: Authentication & RBAC (Target: 27 Nov 2026 - Evening)
- **Scope:** Secure enterprise authentication and role-based access control.
- **Deliverables:**
  - Business Registration form capturing Company Name, GSTIN, and business documents.
  - Admin verification flow (`PENDING_APPROVAL` \(\to\) `APPROVED` / `REJECTED`).
  - Secure login with Argon2/Bcrypt password hashing, rate limiting, and brute-force lockout.
  - Session management using `httpOnly`, `Secure`, `SameSite=Lax` cookies with rotating refresh tokens.
  - RBAC tables (`User`, `Role`, `Permission`, `UserRole`, `RolePermission`) with `requirePermission()` middleware.
  - Business ownership scoping middleware (`businessId` tenant isolation returning 404 for foreign records).
- **Verification Gate:** Automated tests proving unauthorized access blocked, cross-tenant records return 404, unapproved businesses cannot place orders.

---

### Phase 4: Catalogue & Ordering (Target: 28 Nov 2026)
- **Scope:** Segregated Sample & Bulk catalogue management and order placement engine.
- **Deliverables:**
  - Strictly segregated Sample Products and Bulk Products databases and routes.
  - Shared Zod validation schema for size and color breakdown matrices.
  - **Backend Rule Enforcement:**
    - Sample total strictly equals 50 (\(\sum Q_i = 50\)).
    - Bulk total at least 500 (\(\sum Q_i \ge 500\)).
    - Rejection of sample items in bulk flows and vice versa.
  - Customer order request submission and generation of unique order numbers (`INF-2026-XXXX`).
- **Verification Gate:** Vitest suite verifies 49 and 51 pieces rejected for samples; 499 pieces rejected for bulk; exact quantities pass.

---

### Phase 5: Custom Design & Approval Gate (Target: 29 Nov 2026 - Morning)
- **Scope:** Multipart file upload pipeline and multi-version design proof approval gate.
- **Deliverables:**
  - Secure upload handler validating extension, MIME type, and binary magic bytes (JPEG, PNG, PDF).
  - Random UUID file storage outside web root (`~/storage/infiknit_uploads/`).
  - Admin proof upload workflow (v1, v2, v3...) with admin notes.
  - Customer review screen: Revision request (with feedback) or Approval action.
  - **Critical Gate Enforcement:** Approved proof is permanently locked. Backend strictly blocks transition to `Production/Processing` unless latest proof is approved and locked.
  - Append-only `ProofAuditLog`.
- **Verification Gate:** Automated tests proving corrupted/fake files rejected; stale proof version approval rejected with 409; production start blocked without approved proof.

---

### Phase 6: Pricing & Quotations (Target: 29 Nov 2026 - Evening)
- **Scope:** Fixed volume tiers, custom quote builder, and immutable price snapshots.
- **Deliverables:**
  - Multi-tier quantity pricing calculation engine.
  - Admin custom quotation builder (line items, sampling fees, setup charges, GST).
  - Customer quotation review: Accept or Reject.
  - **Price Snapshot Engine:** Deep copies unit prices, tax amounts, and totals into `order_items` at confirmation. Subsequent product price changes never affect confirmed orders.
  - Decimal currency arithmetic (high-precision INR, no floating point errors).
- **Verification Gate:** Vitest tests prove snapshot immutability; total calculation verified; client cannot tamper with unit prices.

---

### Phase 7: Admin ERP Dashboard, Order Management & Payment Settings (UPI QR)
- **Scope:** ERP back-office dashboard, core module administration, and Addendum A Payment Settings.
- **Deliverables:**
  - Professional ERP interface with dark navy navigation (`#191A1C`) and soft-grey surfaces.
  - Dashboard analytics: Real DB queries for pending approvals, pending quotations, recent orders, and pending payments count (`PENDING_VERIFICATION`, initially 0 until Phase 8).
  - Business Management module: Verify/reject registrations with reason, view documents via private endpoints.
  - Product Catalog Management: Segregated Sample and Bulk product CRUD, variants, sizes, and colors.
  - Order Management & Lifecycle: State machine transitions, order details, and status history.
  - **Interim Dispatch Blocker:** Reject any transition to `DISPATCHED` with **HTTP 409 Conflict** and message `"Dispatch requires verified full payment (not yet available)"`. (Dispatch Management screen deferred to Phase 8).
  - **Payment Settings & UPI QR Management (Addendum A3):**
    - Upload, preview, and replace UPI QR with sequential versioning in `payment_qr_assets`.
    - Edit payee name, UPI ID, instructions text, advance %, and balance % (validated: advance % + balance % = 100).
    - Clear warning banner while QR, payee name, or UPI ID is missing.
    - Security checks: PNG/JPG only, extension/MIME/magic-byte checks, 2 MB max, `sharp` re-encode to strip metadata, UUID filename outside web root, authenticated admin-only endpoint.
    - Comprehensive audit logs on all setting mutations. Zero hardcoded QR/UPI fixtures.
  - Reports module: Order, customer, and quotation reports with CSV export gated by `reports:export`, with formula-injection escaping (`=`, `+`, `-`, `@`).
- **Verification Gate:** Vitest suite verifies permission matrix, customer tokens blocked from `/api/admin/*`, QR upload attacks rejected, percentage validation (must total 100), dispatch transition blocked with 409, and CSV formula injection escaped.

---

### Phase 8: Invoices, UPI Payment Verification, Dispatch Gate & Notifications
- **Scope:** Server-side invoice generation with QR, customer UTR submission, admin verification, real dispatch gate, and notification subsystem.
- **Deliverables:**
  - **Sequential Invoices & PDF Generation:** Unique sequential server-generated invoice numbers; blocked if Payment Settings are incomplete; stores immutable snapshot of QR asset version, payee name, UPI ID, totals, and percentages. Server-side PDF generation embedding QR with "Scan & Pay via UPI" section and instructions.
  - **Invoice Email:** Automated dispatch via Hostinger SMTP with PDF attached; DB-backed email queue with retry.
  - **Customer Payment Submission:** UTR/reference number, amount, date, and screenshot upload (JPG/PNG/PDF, magic-byte checked, private storage); status saved as `PENDING_VERIFICATION` (never changes order status or balance before verification); DB unique constraint on UTR per business and invoice.
  - **Admin Payment Verification (Finance Queue):** Admin verifies actual received amount or enters mandatory rejection reason; atomic DB transaction with row-level concurrency protection updating invoice balance, audit logs, and customer notifications; list pages for Payments, Pending Payments, Invoices, and Receipts.
  - **Real Dispatch Gate & Dispatch Management:** Transition to `DISPATCHED` allowed ONLY when verified total \(\ge\) full invoice amount (`paymentStatus === 'FULLY_PAID'`). Production gated on verified advance \(\ge 50\%\) and approved proof. Dispatch Management screen (courier name, tracking number, dispatch date, customer-facing tracking timeline).
  - **Notification Engine:** In-app and email alerts for invoice issuance, payment submission, verification, rejection, balance due, and dispatch.
- **Verification Gate:** Automated tests verify submission leaves order status untouched, admin verification recomputes balance, rejection requires reason, dispatch rejected with outstanding balance and succeeds only when fully paid, duplicate UTRs blocked, and PDF/email attachment verified.

---

### Phase 9: SEO, Security Hardening, Deployment & Handover (Target: 1 Dec 2026)
- **Scope:** Final optimization, production hardening, deployment on Hostinger, and handover documentation.
- **Deliverables:**
  - SEO metadata, Open Graph tags, canonical URLs, `robots.txt`, and dynamic `sitemap.xml`.
  - Security audit: Helmet security headers, CORS allowlist, rate limits, SQL injection protection, CSRF verification.
  - Hostinger standalone build packaging and migration script execution.
  - Handover manuals: `README.md`, `docs/DEPLOYMENT.md`, `docs/ADMIN_GUIDE.md`, `docs/API.md`, `docs/ER_DIAGRAM.md`, `docs/TESTING.md`.
- **Verification Gate:** Full platform operational on Hostinger with SSL; all tests green; final walkthrough with MSR Solutions.
