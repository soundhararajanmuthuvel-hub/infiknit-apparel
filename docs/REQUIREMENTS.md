# Comprehensive B2B System Requirements
**Project:** InfiKnit Apparel – B2B Custom Apparel Ordering Platform  
**Client:** InfiKnit Apparel  
**Solution Provider:** MSR Solutions  
**Delivery Deadline:** 1 December 2026  
**Budget:** ₹12,000  

---

## 1. Core Business Model & Actors

InfiKnit Apparel operates strictly as a **B2B manufacturer and custom apparel supplier**. No retail purchases, guest checkouts, single-unit orders, or consumer marketplace features are permitted.

### Actor Roles
1. **Business Customer (Client B2B Buyer):**
   - Must register an official business entity (Company Name, GSTIN/Business Registration, Contact Person, Official Email, Billing/Shipping Addresses).
   - Account requires **manual Admin verification & approval** before an order or quotation request can be placed.
   - Can submit pre-designed catalog orders, custom artwork design requests, review and approve design proofs, accept/reject formal quotations, and upload payment UTR proofs.
2. **Administrator / Production Manager (InfiKnit Team):**
   - Approves or rejects business registrations.
   - Manages separate Sample and Bulk catalogs.
   - Uploads design proofs (v1, v2, v3...) and reviews customer revisions.
   - Generates and manages customized quotation line items with price snapshots.
   - Manages the order state machine transitions.
   - Verifies UTR payment proofs (Advance 50% and Balance 50%).
   - Authorizes production commencement and final dispatch.
3. **Super Admin (MSR Solutions / Leadership):**
   - Full RBAC role management, website global settings, audit logs, and security controls.

---

## 2. Catalogues & Order Quantity Rules (The Non-Negotiable Source of Truth)

The platform maintains **two completely independent catalogues**. They must never be merged into a single listing or shared shopping cart.

```
       +---------------------------------------------+
       |         INFIKNIT APPAREL CATALOGUES         |
       +---------------------------------------------+
                     /                 \
                    /                   \
  +-----------------------+       +------------------------+
  |    SAMPLE CATALOG     |       |      BULK CATALOG      |
  +-----------------------+       +------------------------+
  | Distinct products     |       | Distinct products      |
  | Tailored photography  |       | Production specs       |
  | Sample tier pricing   |       | Volume tier pricing    |
  | RULE: EXACTLY 50 PCS  |       | RULE: MINIMUM 500 PCS  |
  +-----------------------+       +------------------------+
```

### 1. Sample Products Catalogue
- **Target Audience:** Businesses seeking physical verification of fabric, cut, drape, stitching, and branding before committing to full-scale bulk production.
- **Strict Quantity Rule:** The total aggregate quantity across all selected variants (sizes and colors) must equal **EXACTLY 50 pieces**.
  \[ \sum (\text{Quantity}_i) = 50 \]
  *Validation:* An order with 49 pieces or 51 pieces must be strictly rejected on the backend with HTTP 422.
- Dedicated product images, fabric composition details, and sample pricing.

### 2. Bulk Products Catalogue
- **Target Audience:** Corporate orders, private labels, institutional uniforms, retail brands.
- **Strict Quantity Rule (MOQ):** The total aggregate quantity across all selected variants (sizes and colors) must be **AT LEAST 500 pieces**.
  \[ \sum (\text{Quantity}_i) \ge 500 \]
  *Validation:* An order with fewer than 500 pieces must be strictly rejected on the backend with HTTP 422.
- Quantity defaults and thresholds are stored in `website_settings` (`SAMPLE_QTY=50`, `BULK_MOQ=500`).
- **Combined Design MOQ Rule:** Setting `allowCombinedDesignMOQ` defaults to **`false`**. Different designs or custom artwork requests cannot be combined to meet the 500 MOQ unless explicitly enabled.

---

## 3. Order Types & Design Sources

Every order (Sample or Bulk) originates from one of two design pathways:

### Pathway A: Pre-Designed Catalogue Products
- Customer selects an existing product from either the Sample or Bulk catalog.
- Customer configures size breakdown (e.g., S: 100, M: 200, L: 150, XL: 50 = 500) and available fabric colorways.
- Pricing utilizes predefined fixed volume tiers or triggers a custom quotation.

### Pathway B: Customer-Designed (Full Custom Manufacturing)
- Customer submits a custom manufacturing brief via a secure multipart form:
  - Garment category (T-shirts, Polos, Hoodies, Sweatshirts, Knit Pullovers, Joggers).
  - Fabric specifications (GSM, 100% Combed Cotton, Cotton-Poly blend, French Terry, Fleece, Pique).
  - Artwork, logos, tech packs, and reference photos (JPG, PNG, PDF only).
  - Branding requirements (Screen print, puff print, direct-to-garment, high-density embroidery, woven neck labels).
  - Colorway specifications (Pantone / hex references).
  - Exact size matrix breakdown.
  - Total order quantity (enforcing 50 exact for samples, \(\ge 500\) for bulk).
  - Special construction / stitching instructions.

---

## 4. File Upload & Security Architecture

1. **Permitted File Formats:** JPG, PNG, and PDF only.
2. **Triple-Layer Validation:**
   - **Layer 1:** File extension check (`.jpg`, `.jpeg`, `.png`, `.pdf`).
   - **Layer 2:** HTTP MIME type check (`image/jpeg`, `image/png`, `application/pdf`).
   - **Layer 3:** **Magic Bytes (File Signature) Inspection:**
     - JPEG: `FF D8 FF`
     - PNG: `89 50 4E 47 0D 0A 1A 0A`
     - PDF: `25 50 44 46` (`%PDF`)
3. **Storage & Access Controls:**
   - Files are sanitized and renamed to random UUIDs (e.g., `8f1c4e9b-321a-4d7a-8b89-b5f7e6a12345.pdf`).
   - Files are stored on server disk **completely outside the public web root** (`/storage/private_uploads/`).
   - Private assets are never accessible via static web URLs. They are served exclusively through authenticated, ownership-verified API endpoints (`GET /api/v1/files/:fileId`).
   - Max file size: 10 MB per file (configurable in settings). Max file count: 5 files per submission.

---

## 5. Design Proof and Approval Gate (Critical Production Blocker)

The design proof process is a legally binding approval gate separating the pre-production phase from factory manufacturing.

```mermaid
sequenceDiagram
    autonumber
    actor Customer as B2B Customer
    actor Admin as Admin / InfiKnit Production
    participant System as Platform Backend & DB

    Customer->>System: Submit Custom Design Request / Artwork
    System->>Admin: Notify: New Design Submission
    Admin->>System: Upload Design Proof Version 1 (v1)
    System->>Customer: Notify: Proof v1 Ready for Review
    alt Customer Requests Revision
        Customer->>System: Submit Revision Notes (v1 -> Revision Requested)
        System->>Admin: Notify: Revision Feedback
        Admin->>System: Upload Proof v2 (v2)
        System->>Customer: Notify: Proof v2 Ready
    else Customer Approves Latest Proof
        Customer->>System: Approve Latest Proof Version
        Note over System: Lock Approved Proof<br/>Write Append-Only Audit Log
        System->>Admin: Proof Approved - Production Gate Cleared
    end
```

### Strict Backend Enforcement Rules
1. **Latest Version Restriction:** The customer can only approve or request revisions on the **latest** proof version. Attempting to approve a superseded version must return `HTTP 409 Conflict`.
2. **Immutable Locking:** Once a proof is approved, it is locked. Neither admin nor customer can delete, replace, or alter it.
3. **Append-Only Audit Trail:** Every proof upload, revision note, viewing timestamp, and approval action writes to `proof_audit_logs` capturing `userId`, `ipAddress`, `userAgent`, `proofId`, `version`, `action`, and `timestamp`.
4. **Hard Production Gate:** The backend **MUST REJECT** any transition to `Production/Processing` or `Dispatched` if the order does not have an approved, locked design proof.

---

## 6. Pricing, Quotations & Snapshot Immutability

1. **Fixed Pricing & Quantity Tiers:** Pre-designed products support multi-tier quantity pricing (e.g., 500-999 pcs: ₹350/pc, 1000-2499 pcs: ₹310/pc, 2500+ pcs: ₹280/pc).
2. **Quotation Workflow:**
   - Customer submits a quotation request (with size breakdown and custom specifications).
   - Admin prepares an itemized quotation with unit prices, setup/screen costs, sampling fees, GST (18% / 5% textile), and validity dates.
   - Customer can Accept or Reject the quotation online.
   - Upon acceptance, an official order is instantiated.
3. **Price Snapshot Immutability:**
   - At the exact moment of order placement or quotation acceptance, all item prices, applicable taxes, and fee components are **deeply copied (snapshotted)** into `order_items`.
   - **Subsequent edits to catalog base prices, tax rates, or variant tiers must never retroactively modify past orders or active quotations.**
4. **Financial Arithmetic:**
   - All monetary calculations are performed exclusively on the server using high-precision Decimal types. No floating-point math is allowed in financial pathways. Currency is Indian Rupee (INR, `₹`).

---

## 7. Payment Terms & Addendum A Manual UPI QR Workflow

```
+-----------------------------------------------------------------------------------------+
|                                    TOTAL ORDER VALUE                                    |
+-----------------------------------------------------------------------------------------+
                    /                                                 \
                   /                                                   \
+-------------------------------------+             +-------------------------------------+
|        ADVANCE PAYMENT (%)          |             |         BALANCE PAYMENT (%)         |
+-------------------------------------+             +-------------------------------------+
| Percentage configured in Settings   |             | Percentage configured in Settings   |
| (Default: 50%, must total 100%)     |             | (Default: 50%, must total 100%)     |
| Unlocks Production / Processing     |             | Unlocks Dispatch Clearance          |
+-------------------------------------+             +-------------------------------------+
```

1. **Strict Gateway Prohibition (Addendum A):**
   - **Zero third-party online payment gateways** (no Razorpay, Cashfree, Stripe, or PayU). Pure manual UPI QR payment mechanism only.
2. **Payment Settings & UPI QR Management (Admin):**
   - Versioned QR asset management in `payment_qr_assets`. Uploading a new QR deactivates the old one and generates a new version.
   - Configurable: Payee Name, UPI ID, Payment Instructions, Advance %, and Balance % (strictly validated to sum to 100).
   - Warning banner prominently displayed across admin while QR, Payee Name, or UPI ID is unconfigured.
   - File validation: PNG/JPG only, extension/MIME/magic-byte checks, 2 MB max, `sharp` re-encode to strip metadata, stored outside web root, authenticated admin-only serving endpoint.
3. **Sequential Invoices & Immutable Snapshots:**
   - Race-safe sequential invoice numbering (`INV-2026-XXXX`). Blocked if payment settings are incomplete.
   - Generates server-side PDF embedding the active QR, payee name, UPI ID, and instructions in a dedicated "Scan & Pay via UPI" section.
   - **Immutable Snapshotting:** At invoice generation, deep-copies active QR asset version ID, payee name, UPI ID, instructions text, advance %, and balance %. Subsequent QR or UPI changes never alter issued invoices.
4. **Customer Payment Submission:**
   - Customer submits payment details against issued invoice: entered amount, UTR/reference number, payment date, and screenshot receipt.
   - Status saved as `PENDING_VERIFICATION` with clear message "Submitted for verification" (never "Payment successful").
   - **Strict Data Integrity:** Customer submission **never** mutates the invoice paid amount, remaining balance, or order status.
   - Enforce UTR uniqueness per business and invoice via DB constraint. Idempotency key required.
5. **Admin Payment Verification (Finance Queue):**
   - Admin reviews screenshot, entered amount, and bank statement.
   - **Verify (requires `payments:approve`):** Admin enters the verified amount actually received.
   - **Reject:** Mandatory rejection reason required.
   - Executed inside a single atomic DB transaction with row-level concurrency protection (`status = 'PENDING_VERIFICATION'`), recomputing invoice verified total and balance, writing audit logs, and dispatching customer notifications.
6. **Dispatch Restriction & Phasing:**
   - **Phase 7 Interim Gate:** Any transition to `DISPATCHED` is rejected with `HTTP 409 Conflict` and message: `"Dispatch requires verified full payment (not yet available)"`. (Dispatch Management screen is built in Phase 8).
   - **Phase 8 Real Gate:** Backend rejects transition to `DISPATCHED` unless the verified payment total is at least the full invoice amount (`paymentStatus === 'FULLY_PAID'`). Dispatch management and tracking details screens are deployed in Phase 8.

---

## 8. State Machine & Order Lifecycle

The system enforces a strict finite state machine. Transitions are defined centrally in `packages/shared/src/constants/orderWorkflow.ts`. Illegal transitions return `HTTP 409 Conflict`.

```mermaid
stateDiagram-v2
    [*] --> ORDER_RECEIVED
    ORDER_RECEIVED --> ADMIN_REVIEW
    
    state "Design Approval Sub-Flow" as DesignFlow {
        ADMIN_REVIEW --> DESIGN_REVIEW: Custom Artwork Order
        DESIGN_REVIEW --> DESIGN_PROOF_SENT
        DESIGN_PROOF_SENT --> DESIGN_PROOF_SENT: Revision Requested
        DESIGN_PROOF_SENT --> CUSTOMER_DESIGN_APPROVED: Approved & Locked
    }
    
    state "Quotation Sub-Flow" as QuoteFlow {
        ADMIN_REVIEW --> QUOTATION_SENT: Custom Quote Order
        CUSTOMER_DESIGN_APPROVED --> QUOTATION_SENT
        QUOTATION_SENT --> CUSTOMER_CONFIRMED: Customer Accepts
        QUOTATION_SENT --> CANCELLED: Customer Rejects
    }
    
    ADMIN_REVIEW --> CUSTOMER_CONFIRMED: Pre-priced Catalog Order
    
    CUSTOMER_CONFIRMED --> ADVANCE_PAYMENT_PENDING
    ADVANCE_PAYMENT_PENDING --> ADVANCE_PAID: Admin Verifies UTR
    
    ADVANCE_PAID --> PRODUCTION_PROCESSING: Production Gate (Proof Approved)
    PRODUCTION_PROCESSING --> PROCESSING_COMPLETED
    
    PROCESSING_COMPLETED --> BALANCE_PAYMENT_PENDING
    BALANCE_PAYMENT_PENDING --> FULLY_PAID: Admin Verifies Balance UTR
    
    FULLY_PAID --> DISPATCHED: Dispatch Clearance Gate Passed
    DISPATCHED --> DELIVERED: Proof of Delivery Confirmed
    DELIVERED --> [*]
    
    ORDER_RECEIVED --> CANCELLED: Admin/Customer Cancellation
    ADMIN_REVIEW --> CANCELLED
    ADVANCE_PAYMENT_PENDING --> CANCELLED
```

Every state transition records an entry in `order_status_history` storing `orderId`, `fromStatus`, `toStatus`, `changedByUserId`, `changeReason`, and `createdAt`.

---

## 9. Security, RBAC & Data Integrity Standards

1. **Authentication:**
   - Passwords hashed with `argon2id` (or `bcrypt` with cost factor 12).
   - Session management via `httpOnly`, `Secure`, `SameSite=Lax` cookies. Access tokens expire in 15 minutes; rotating refresh tokens stored securely in the database.
   - CSRF protection enabled for all mutating state operations (`POST`, `PUT`, `PATCH`, `DELETE`).
   - Rate limiting on authentication routes (maximum 5 attempts per 15-minute window with exponential backoff).
2. **Role-Based Access Control (RBAC):**
   - Tables: `User`, `Role`, `Permission`, `UserRole`, `RolePermission`.
   - Granular permissions using `module:action` syntax (e.g., `orders:view`, `orders:create`, `orders:approve`, `quotations:price`, `payments:verify`, `reports:export`).
   - Reusable backend middleware: `requirePermission('orders:approve')`.
3. **Data Scoping & Anti-IDOR:**
   - Every customer data query is filtered by the authenticated user's `businessId`.
   - Accessing a record owned by another business returns **`HTTP 404 Not Found`** (not 403) to prevent resource enumeration.
4. **Transactional Writes:**
   - Multi-table writes (orders + order items + status history; proof approval + lock + audit log; payment verification + order status update) are wrapped in atomic database transactions (`prisma.$transaction`).
5. **Idempotency:**
   - Order creation and payment submission endpoints require an `Idempotency-Key` HTTP header to prevent double submissions.

---

## 10. Addendum D: Premium Storefront UI/UX Transformation & Stitch MCP Design System

In compliance with Addendum D and the Google Stitch MCP Design System (`projects/264684752509208687`):
1. **Design Direction & Typography:**
   - High-fashion editorial lookbook aesthetics inspired by international knitwear ateliers.
   - Cormorant Garamond luxury serif for display headings, paired with Inter for crisp B2B data density.
   - Luxury Dark Navy (`#191A1C`), Gold Accent (`#C59B4B`), Off-White Canvas (`#FBFAF8`), and Border (`#E2DFD8`).
2. **Dynamic Editorial Hero & Category Architecture:**
   - Dual-column hero: Left-hand editorial copy with B2B certifications (ISO 9001:2015, OEKO-TEX Class I) and quick spec telemetry ribbon (50 pcs exact sample / 500+ MOQ bulk / 180–320 GSM / AQL 2.5); Right-hand campaign visual with `/catalog/stitch_asset_2.jpg` and floating mill telemetry tag.
   - 8-card luxury category grid (Men, Women, Boys, Girls, Polo T-Shirts, Oversized Tees, Corporate Uniforms, Custom Silhouettes) with local high-resolution photography (`/catalog/stitch_asset_3.jpg` to `stitch_asset_10.jpg`).
3. **Dedicated Public Shop Browse Page (`/shop`):**
   - Unified browse-and-enquire interface with server-side filters for Category, Material, Audience, and Size.
   - Direct B2B lead generation: Click-through to quote requests with pre-filled query parameters.
4. **Local Asset Hosting & Zero External Network Latency:**
   - All 24 Stitch knitwear photography assets downloaded locally to `apps/web/public/catalog/` (`stitch_asset_1.jpg` through `stitch_asset_24.jpg`).
   - Zero remote external image dependencies in production; zero `remotePatterns` vulnerability surface.
5. **Commercial Governance:**
   - Strict ₹12,000 budget and 1 December 2026 delivery timeline preserved.
   - Zero retail shopping cart, retail checkout, per-product payment, or B2C accounts. UPI QR manual verification and 50/500 quantity rules remain strictly immutable.
