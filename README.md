# InfiKnit Apparel: B2B Custom Apparel Ordering Platform

**Client:** InfiKnit Apparel (Tirupur, Tamil Nadu, India)  
**Delivered by:** MSR Solutions  
**Production Site:** `https://infiknitapparel.in/`  
**License:** Proprietary (Commercial Client Deliverable)

---

## 1. Platform Overview & Core Business Rules

InfiKnit Apparel is a dedicated B2B knitwear and corporate apparel ordering and manufacturing execution platform.

### Non-Negotiable Business Rules
1. **B2B-Only Model:** Customer registrations require manual administrative verification (`PENDING_APPROVAL` $\to$ `APPROVED`) before access to custom pricing or ordering is permitted. Zero retail checkout, zero guest purchasing.
2. **Strict Catalogue Segregation:**
   - **Sample Products:** Exactly **50 pieces** total across all size/color matrices ($\sum Q_i = 50$).
   - **Bulk Products:** Minimum Order Quantity (MOQ) of **500 pieces** ($\sum Q_i \ge 500$).
   - No merging or mixing of sample and bulk products in cart or ordering flows.
3. **Addendum A: Offline UPI QR Settlement:**
   - Zero automated third-party online payment gateways (no Razorpay, Cashfree, or Stripe).
   - Invoices capture an immutable snapshot of active UPI QR code, payee name, and VPA.
   - Customers submit 12-digit UTR reference with bank receipt screenshot (`PENDING_VERIFICATION`).
   - Admins cross-reference bank ledger and verify/credit payments manually.
4. **Mandatory Dispatch Gate:**
   - Transitions to `DISPATCHED` are strictly blocked by the backend (returns **HTTP 409 Conflict**) unless the verified paid total equals or exceeds the grand total.
   - Released dispatches require verified logistics carrier and AWB tracking numbers.
5. **Anti-IDOR Tenant Isolation:**
   - Cross-business data access attempts return **HTTP 404** (not 403) to prevent resource existence enumeration.

---

## 2. Architecture & Monorepo Structure

```
InfiKnit Apparel/
├── apps/
│   └── web/                     # Unified Next.js 14 App Router (UI + REST API)
│       ├── app/                 # Public site, client portal, admin console, API routes
│       ├── components/          # Reusable UI component library (Tailwind CSS)
│       └── lib/                 # Auth, JWT, session, storage, and rate-limiting
├── packages/
│   ├── database/                # Prisma ORM schema, migrations, seed, and client
│   └── shared/                  # Zod validation schemas, business constants, order workflow
├── storage/                     # Persistent private file storage outside web root
│   └── infiknit_uploads/        # Tech packs, versioned QR assets, transfer receipts
├── scripts/                     # Packaging, disaster recovery backup and restore scripts
└── docs/                        # Complete technical and handover documentation
```

---

## 3. Quickstart & Local Development

### Prerequisites
- Node.js v20.x or v22.x
- npm v10.x+

### Setup
```bash
# Install dependencies
npm install

# Run database migrations / push
npm run db:push --workspace=@infiknit/database

# Seed initial roles, permissions, settings & admin account
npm run db:seed --workspace=@infiknit/database

# Start development server
npm run dev
```

---

## 4. Automated Testing Suite

All 119 automated tests across 10 test suites pass with 100% success rate:

```bash
# Run full automated regression suite
npm test

# Run TypeScript typecheck
npm run typecheck
```

---

## 5. Hostinger Production Deployment

Follow the step-by-step instructions in [`docs/DEPLOYMENT.md`](file:///d:/InfiKnit%20Apparel/docs/DEPLOYMENT.md):

```powershell
# 1. Package deployment bundle
powershell -File scripts/package-hostinger.ps1

# 2. Upload dist/infiknit-hostinger-bundle.zip to Hostinger
# 3. Follow database push and Node.js manager instructions in docs/DEPLOYMENT.md
```

---

## 6. Project Documentation Index

- [`docs/ADMIN_GUIDE.md`](file:///d:/InfiKnit%20Apparel/docs/ADMIN_GUIDE.md): Admin ERP Operations Manual (UPI QR, Payments, Dispatch)
- [`docs/DEPLOYMENT.md`](file:///d:/InfiKnit%20Apparel/docs/DEPLOYMENT.md): Hostinger Production Deployment Guide
- [`docs/SECURITY.md`](file:///d:/InfiKnit%20Apparel/docs/SECURITY.md): Security Review & Hardening Audit Report
- [`docs/BACKUP.md`](file:///d:/InfiKnit%20Apparel/docs/BACKUP.md): Disaster Recovery & Storage Continuity Protocol
- [`docs/API.md`](file:///d:/InfiKnit%20Apparel/docs/API.md): Complete REST API Reference Documentation
- [`docs/ER_DIAGRAM.md`](file:///d:/InfiKnit%20Apparel/docs/ER_DIAGRAM.md): Database Entity-Relationship Architecture
- [`docs/TESTING.md`](file:///d:/InfiKnit%20Apparel/docs/TESTING.md): Comprehensive Automated Test Matrix
- [`docs/ASSUMPTIONS.md`](file:///d:/InfiKnit%20Apparel/docs/ASSUMPTIONS.md): Canonical Business Assumptions & Client Sign-off Items
- [`docs/OPTIONAL_FEATURES.md`](file:///d:/InfiKnit%20Apparel/docs/OPTIONAL_FEATURES.md): Catalog of Future Paid Features (Gateways, SMS, Shipping APIs)
