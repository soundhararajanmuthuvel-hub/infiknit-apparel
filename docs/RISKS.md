# Project Risk Assessment & Mitigation Matrix
**Project:** InfiKnit Apparel – B2B Custom Apparel Ordering Platform  
**Client:** InfiKnit Apparel  
**Delivery Partner:** MSR Solutions  
**Date:** 24 November 2026  
**Budget:** ₹12,000 | **Delivery Deadline:** 1 December 2026  

---

## 1. Risk Register & Impact Analysis

| Risk ID | Risk Description | Category | Severity | Probability | Impact on Delivery |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **RSK-01** | **Compressed Timeline (7 Days to 1 Dec 2026)** | Schedule | **CRITICAL** | **HIGH** | Tight execution window across 10 structured phases (Phase 0 to Phase 9). Any blocked phase risks delivery delay. |
| **RSK-02** | **Hostinger Shared Environment Constraints (1.5 GB RAM, Process Limiter)** | Technical / Infrastructure | **HIGH** | **HIGH** | Running separate frontend and backend Node.js daemons could exceed memory limits or trigger LVE process termination. |
| **RSK-03** | **No Native PostgreSQL on Hostinger Business Hosting** | Technical / Architecture | **HIGH** | **CONFIRMED** | Assuming PostgreSQL would cause complete staging deployment failure on client-provided hosting. |
| **RSK-04** | **Client Content / Product Asset Deficiency** | Content / Client | **MEDIUM** | **CONFIRMED** | Current live site has only demo packaging products. Client has not yet delivered apparel photos, GSM specs, or bulk price tables. |
| **RSK-05** | **Zero-Dollar Third-Party Budget Ceiling (₹12,000 Total Budget)** | Financial | **MEDIUM** | **HIGH** | Inability to use paid managed services (AWS S3, Cloudinary, SendGrid paid tiers, managed databases). |
| **RSK-06** | **Manual Payment Reconciliation Delays** | Operational | **MEDIUM** | **MEDIUM** | In Phase 8, manual UTR verification relies on human admin diligence. Delays in verification block production and dispatch. |
| **RSK-07** | **Security Vulnerabilities (IDOR, Tampered Quantity/Price)** | Security | **CRITICAL** | **LOW** | Malicious business customer attempting to bypass the 500 MOQ, modify approved proof, or access another business's quotations. |

---

## 2. Risk Mitigation Strategies

### Mitigation for RSK-01 (Compressed Timeline)
- **Strict Scope Boundaries:** No optional enhancements (Razorpay, SMS OTP, AI chatbots, multi-currency) will be built. All non-essential features are diverted to `docs/OPTIONAL_FEATURES.md`.
- **Phase Test Gates:** Code is written cleanly against automated business rule tests in Vitest. No phase advances without passing its verification checkpoint.
- **Pre-agreed Roadmap:** Daily phase milestones strictly monitored against the 1 December deadline.

### Mitigation for RSK-02 (Hostinger Shared RAM Limits)
- **Unified Next.js Production Build:** Deploy a single optimized standalone Node.js server (`output: 'standalone'`) rather than competing dual daemons. Next.js handles route handlers (`/api/v1/*`) and static page rendering inside a single 250–350 MB footprint, well beneath Hostinger's 1.5 GB ceiling.
- **Resource Cleanup:** Avoid in-memory file buffers; stream large uploads directly to disk.

### Mitigation for RSK-03 (Hostinger Database Limitation)
- **Prisma MySQL Implementation:** Configure Prisma with `provider = "mysql"` on Hostinger's local MySQL 8.x instance. Ensure schema definitions use database-agnostic types (`Decimal`, `DateTime`, `VarChar`, `Text`, `Json`), allowing an immediate 1-line change to PostgreSQL if migrated to a VPS in the future.

### Mitigation for RSK-04 (Client Content Deficiency)
- **Configurable Mock Placeholders:** Implement realistic apparel categories (Crewneck Tees, Hoodies, Polos) and sample specifications marked clearly as `[To be provided by client]`. Keep all temporary demo data out of production migration seeds.

### Mitigation for RSK-05 (Zero-Dollar Budget Ceiling)
- **Native Stack Optimization:**
  - Storage: Local server disk storage outside web root (`~/storage/infiknit_uploads/`) using Node.js filesystem APIs with random UUIDs and magic-byte validation (replaces paid S3/Cloudinary).
  - Email: Direct SMTP via client-provided Hostinger Business email account (replaces paid SendGrid/Postmark).
  - Database: Native Hostinger MySQL (replaces paid cloud database instances).

### Mitigation for RSK-06 (Manual Payment Verification)
- **Structured Audit Trails & Clear UI Status:** Provide structured UTR submission fields with compulsory receipt image upload, automated duplicate UTR checks, and high-visibility admin verification tables.

### Mitigation for RSK-07 (Security & Data Integrity)
- **Backend Authority:** All quantity rules (50 exact, 500 MOQ), price snapshotting, and proof lock gates are enforced exclusively in backend route handlers.
- **Tenant Scoping:** All database queries are scoped by `businessId`. Requests for unauthorized records return `HTTP 404 Not Found`.
- **Triple-layer Upload Verification:** Extension + MIME type + Magic bytes.
