# Master Development Roadmap & Delivery Schedule
**Project:** InfiKnit Apparel – B2B Custom Apparel Ordering Platform  
**Delivery Partner:** MSR Solutions  
**Client:** InfiKnit Apparel  
**Final Delivery Deadline:** 1 December 2026  
**Budget:** ₹12,000 | **Current Date:** 24 November 2026  

---

## 1. Schedule Overview & Phase Milestones

```
+-----------------------------------------------------------------------------------------+
|                                7-DAY DELIVERY SCHEDULE                                   |
+-----------------------------------------------------------------------------------------+
| Nov 24-25 | Phase 0: Audit & Architecture (No feature code)                 [COMPLETED] |
| Nov 26    | Phase 1: Setup & Design System (Monorepo, Tokens, Prisma, Vitest)           |
| Nov 27    | Phase 2: Public Customer Website (Catalogues, Responsive UI, Contact Form)  |
| Nov 27    | Phase 3: Authentication & RBAC (Business Approval, Sessions, Anti-IDOR)     |
| Nov 28    | Phase 4: Catalogue & Ordering (50-Exact & 500-MOQ Validation Engine)        |
| Nov 29    | Phase 5: Custom Design & Approval Gate (Magic Bytes, Proof Versions, Lock)  |
| Nov 29    | Phase 6: Pricing & Quotations (Tiers, Snapshots, Formal Acceptance)         |
| Nov 30    | Phase 7: Admin ERP Dashboard & Order Management (Full State Machine)        |
| Nov 30    | Phase 8: Payments & Notifications (50/50 Split, UTR Verification, Dispatch) |
| Dec 01    | Phase 9: SEO, Security Hardening, Hostinger Deployment & Handover           |
+-----------------------------------------------------------------------------------------+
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

### Phase 7: Admin ERP Dashboard & Order Management (Target: 30 Nov 2026 - Morning)
- **Scope:** Comprehensive ERP back-office dashboard.
- **Deliverables:**
  - Professional ERP interface with dark navy navigation (`#191A1C`) and light surfaces.
  - Dashboard analytics: Pending registrations, active proofs, orders by status, revenue metrics.
  - Business Management module: Verify/reject registrations, assign credit terms.
  - Product Catalog Management module: Manage sample and bulk items, variants, and tiers.
  - Order Lifecycle Management: Filterable data table, detailed view, status transition controls.
  - State machine transition guard rejecting illegal jumps with HTTP 409.
  - CSV report export gated by `reports:export` permission.
- **Verification Gate:** All CRUD and state transition actions persist to database; illegal transitions return 409; audit logs recorded.

---

### Phase 8: Payments & Notifications (Target: 30 Nov 2026 - Evening)
- **Scope:** 50/50 milestone payment tracking and dispatch clearance gate.
- **Deliverables:**
  - Server-side calculation of 50% Advance and 50% Balance amounts.
  - Customer UTR submission interface with receipt image upload.
  - Admin manual payment verification queue (`PENDING_VERIFICATION` \(\to\) `VERIFIED` / `REJECTED`).
  - **Dispatch Gate:** Backend blocks any status change to `DISPATCHED` unless `paymentStatus === 'FULLY_PAID'`.
  - Transactional receipt generation.
  - Transactional email notifications via Hostinger SMTP.
- **Verification Gate:** Vitest tests prove dispatch rejected with balance outstanding; duplicate UTR submissions prevented; advance payment unlocks production.

---

### Phase 9: SEO, Security Hardening, Deployment & Handover (Target: 1 Dec 2026)
- **Scope:** Final optimization, production hardening, deployment on Hostinger, and handover documentation.
- **Deliverables:**
  - SEO metadata, Open Graph tags, canonical URLs, `robots.txt`, and dynamic `sitemap.xml`.
  - Security audit: Helmet security headers, CORS allowlist, rate limits, SQL injection protection, CSRF verification.
  - Hostinger standalone build packaging and migration script execution.
  - Handover manuals: `README.md`, `docs/DEPLOYMENT.md`, `docs/ADMIN_GUIDE.md`, `docs/API.md`, `docs/ER_DIAGRAM.md`, `docs/TESTING.md`.
- **Verification Gate:** Full platform operational on Hostinger with SSL; all tests green; final walkthrough with MSR Solutions.
