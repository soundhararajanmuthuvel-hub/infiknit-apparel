# Architectural & Business Assumptions Log
**Project:** InfiKnit Apparel – B2B Custom Apparel Ordering Platform  
**Delivery Partner:** MSR Solutions  
**Date:** 24 November 2026  
**Status:** Canonical Assumption Register (Non-Guessing Policy)  

---

## 1. Business & Workflow Assumptions

### ASM-01: Combined Design MOQ Rule (`allowCombinedDesignMOQ = false`)
- **Assumption:** Customers cannot combine different custom designs or unrelated catalog items to satisfy the 500-piece Bulk Minimum Order Quantity (MOQ). Each distinct design artwork requires its own screen setups, dyeing batches, and production runs, necessitating an independent 500-unit threshold.
- **Implementation:** Governed by setting `allowCombinedDesignMOQ` in `website_settings`, which defaults to **`false`**. Can be toggled by Admin if InfiKnit agrees to multi-design pooling in the future.
- **Client Action:** Client must explicitly notify MSR Solutions if cross-design aggregation should be permitted.

### ASM-02: Sample Order Quantity Invariance (`SAMPLE_QTY = 50`)
- **Assumption:** Sampling is strictly for pre-production quality verification. Total order quantity across all selected sizes and colors must equal **exactly 50 pieces** (neither 49 nor 51).
- **Implementation:** Backend validation rejects any aggregate sum \(\neq 50\) with `HTTP 422 Unprocessable Entity`. Stored in `website_settings`.

### ASM-03: Bulk Order Minimum Threshold (`BULK_MOQ = 500`)
- **Assumption:** Bulk production requires a minimum aggregate run of **500 pieces** across all selected sizes and colorways for that product.
- **Implementation:** Backend validation rejects any aggregate sum \(< 500\) with `HTTP 422 Unprocessable Entity`. Stored in `website_settings`.

### ASM-04: Payment Milestone Schedule (50% Advance / 50% Balance)
- **Assumption:** All production orders follow a two-stage milestone split:
  1. **50% Advance:** Required before factory tooling, fabric knitting, and dyeing commence (`Production/Processing`).
  2. **50% Balance:** Required upon completion of manufacturing (`Processing Completed`). Goods are strictly detained at the dispatch dock until the balance is verified as `Fully Paid`.
- **Implementation:** Configured via `ADVANCE_PERCENTAGE = 50` and `BALANCE_PERCENTAGE = 50` in `website_settings`.

### ASM-05: Manual UPI QR Payment & Verification (Addendum A)
- **Assumption:** All platform payments utilize manual UPI transfer via an Admin-managed dynamic QR code and UPI ID. No automated online payment gateways (Razorpay, Stripe, Cashfree) are implemented.
- **Workflow:** Invoices embed the active QR with immutable snapshotting. Customers submit UTR and receipt screenshots, creating `PENDING_VERIFICATION` records without affecting order balances. Admins verify received funds in the bank account, and only verified payments increment the paid total.
- **Dispatch Gate:** Phase 7 strictly rejects transitions to `DISPATCHED` (HTTP 409). Phase 8 enforces dispatch clearance only when verified total \(\ge\) full invoice amount. Dispatch management screens are implemented in Phase 8.

### ASM-06: Stock / Inventory Tracking Disabled by Default
- **Assumption:** As a custom made-to-order manufacturing business, InfiKnit does not sell from off-the-shelf finished goods inventory. Production starts upon order confirmation and advance clearance. Finished goods inventory tracking is omitted by default to avoid unnecessary complexity.

### ASM-07: Delivery Deadline Confirmation
- **Assumption:** Planning maintains support for both the Standard Approved Master Plan (15 December 2026) and the Compressed Fast-Track Schedule (1 December 2026). In both schedules, no security, automated testing, or verification gates are bypassed or weakened.

---

## 2. Infrastructure & Technical Assumptions

### ASM-07: Database Engine (Hostinger Managed MySQL 8.x)
- **Assumption:** Hostinger Business Web Hosting provides MySQL/MariaDB and does not natively support PostgreSQL. To respect the ₹12,000 budget and avoid recurring external database costs, the system uses MySQL 8.x via Prisma ORM.
- **Portability Guard:** The Prisma schema uses standard relational types (`Decimal`, `DateTime`, `VarChar`, `Text`, `Json`), ensuring that switching to PostgreSQL requires only updating `provider = "postgresql"` in `schema.prisma`.

### ASM-08: Deployment Packaging (Unified Standalone Next.js App)
- **Assumption:** Given Hostinger's 1.5 GB RAM shared hosting limits, deploying two separate Node.js processes (`apps/web` and `apps/api`) introduces unnecessary process management overhead and risks out-of-memory restarts.
- **Implementation:** The platform compiles into a unified Next.js standalone server hosting both the customer/admin UI and the full REST API layer (`/api/v1/*`), supported by the shared business packages.

### ASM-09: Local Disk Asset Storage Outside Web Root
- **Assumption:** High-resolution artwork files, tech packs, and proof PDFs are sensitive corporate assets. They are stored on server disk in `~/storage/infiknit_uploads/` outside the public web root (`public_html/`) and served strictly via authenticated Next.js route handlers with ownership checks.
- **Limits:** 10 MB maximum file size per upload, maximum 5 files per submission, formats limited to JPG, PNG, and PDF with magic-byte validation.

### ASM-10: Email Notification Transport
- **Assumption:** System emails (registration approvals, quotation notifications, proof alerts, payment receipts) will be delivered using Hostinger's standard SMTP service (`smtp.hostinger.com`, port 465 SSL) using credentials configured in `.env`.

---

## 3. Explicit Client-Confirmation Sign-Off Checklist (Phase 9 Handover)

Prior to public launch, the client (InfiKnit Apparel) must formally confirm the following parameters in writing:

| Item | System Default | Client Confirmation Required | Admin Interface for Modification |
| :--- | :--- | :--- | :--- |
| **Official Payee Name** | `InfiKnit Apparel Private Limited` | Confirm exact legal bank account beneficiary name. | Admin > Payment Settings (`/admin/payment-settings`) |
| **Official UPI ID (VPA)** | Client to provide (e.g., `infiknit@icici`) | Confirm primary corporate bank Virtual Payment Address. | Admin > Payment Settings (`/admin/payment-settings`) |
| **Official UPI QR Code** | Client to upload square image ($\ge 300\times 300$ px) | Upload high-resolution corporate QR code image. | Admin > Payment Settings (`/admin/payment-settings`) |
| **Payment Milestone %** | 50% Advance / 50% Balance | Confirm milestone percentages (must sum to 100%). | Admin > Payment Settings (`/admin/payment-settings`) |
| **Invoice Snapshot Immutability** | Enabled | Acknowledge that issued invoices permanently lock the UPI QR and payee name at issue time. | Immutable (governed by DB transaction) |
| **MOQ Combining Policy** | `allowCombinedDesignMOQ = false` | Confirm whether different designs can be aggregated to meet the 500-pc bulk MOQ. | Admin > System Settings |

