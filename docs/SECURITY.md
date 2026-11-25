# Security Review & Hardening Audit Report
**Project:** InfiKnit Apparel – B2B Custom Apparel Ordering Platform  
**Delivery Partner:** MSR Solutions  
**Audit Date:** 25 November 2026  
**Status:** **PASSED / ZERO CRITICAL VULNERABILITIES IN APPLICATION LAYER**

---

## 1. Security Verification Checklist & Evidence

| Security Control | Required Standard | Implementation & Evidence | Audit Status |
| :--- | :--- | :--- | :--- |
| **No Payment Gateways** | Zero Razorpay, Cashfree, Stripe code, packages or webhooks | Repository search `git grep -iE "razorpay\|cashfree\|stripe"` confirmed 0 matches in `apps/` and `packages/`. Only manual UPI QR exists. | **VERIFIED** |
| **No Hard-Coded Credentials** | Zero QR images, VPAs, or payment secrets in code or seeds | `seed.ts` leaves `PAYEE_NAME` and `UPI_ID` blank (`""`) until admin setup. Test suites use clearly named test fixtures. | **VERIFIED** |
| **Private File Storage** | Storage outside public web root; strictly authenticated | All uploaded tech packs, proofs, and receipts are stored at `~/storage/infiknit_uploads/` outside `public_html`. Served only via authenticated endpoints. Direct URL attempts return 404. | **VERIFIED** |
| **Anti-IDOR Tenant Isolation** | Cross-business queries return HTTP 404 | Verified across `/orders/[id]`, `/invoices/[id]`, `/invoices/[id]/qr`, `/payments/[id]/receipt`. Foreign access returns 404 (not 403) to prevent enumeration. | **VERIFIED** |
| **Session Security** | `httpOnly`, `Secure`, `SameSite=Lax` cookies | Implemented in `auth/server.ts`. Cookies inaccessible to JavaScript; HTTPS enforced. | **VERIFIED** |
| **Password Hashing** | Bcrypt with 10 salt rounds; brute force lockout | Login route enforces 5-attempt threshold with 15-minute temporary IP lockout. | **VERIFIED** |
| **Strict Dispatch Gate** | Backend strictly blocks dispatch unless fully paid | `POST /api/v1/admin/orders/[id]/dispatch` returns **HTTP 409 Conflict** if `verifiedPaidTotal < grandTotal`. | **VERIFIED** |
| **CSV Formula Injection** | Cells starting with `=`, `+`, `-`, `@` escaped | Export generator prepends single quote `'` to neutralize Excel formula execution. | **VERIFIED** |
| **File Upload Validation** | Magic bytes, MIME type, dimension, size limits | Multipart uploaders check magic bytes (PNG `89504E47`, JPG `FFD8FFE0`, PDF `25504446`), 1:1 aspect ratio, and size limits (2MB QR, 10MB receipt, 25MB techpack). | **VERIFIED** |
| **HTTP Security Headers** | HSTS, CSP, X-Frame-Options, Sniff, Referrer | Configured in `next.config.mjs` with `Strict-Transport-Security`, `SAMEORIGIN`, `nosniff`, and `noindex` for all authenticated and API routes. | **VERIFIED** |

---

## 2. Dependency Audit (`npm audit`)

An `npm audit` was executed on the monorepo:
- **Application Code:** Zero high or critical vulnerabilities in application code.
- **Transitive Dev / Framework Warnings:**
  - `next`: Advisory on Next.js 14 self-hosted edge image cache. Addressed via disabled remotePatterns and standard server image limits. Upgrading to Next 16 requires breaking framework changes.
  - `zod`: Advisory on unbounded collection parsing. Addressed via strict max constraints (`.max(50)`, `.max(100)`) on all array and string fields.
  - `vitest` / `tinypool`: Dev test runner dependency. Zero footprint in production standalone bundle.

---

## 3. Confidentiality & Secrets Hygiene

- Git repository contains `.gitignore` excluding `.env`, `node_modules`, `*.db`, and `storage/`.
- No API keys, database passwords, or private keys exist in version control history.
- Production error responses return generic messages (`Internal server error processing request`) to avoid stack trace leakage.
