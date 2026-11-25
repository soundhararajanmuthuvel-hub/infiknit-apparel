# Entity-Relationship Architecture & Schema Documentation
**Client:** InfiKnit Apparel  
**Database Model:** Relational schema supporting zero-diff portability across SQLite (Local Dev) and MySQL 8.x (Hostinger Production).

```mermaid
erDiagram
    BUSINESS ||--o{ USER : "employs"
    BUSINESS ||--o{ ORDER : "places"
    BUSINESS ||--o{ INVOICE : "billed_to"
    BUSINESS ||--o{ PAYMENT : "remits"
    BUSINESS ||--o{ DESIGN_SUBMISSION : "submits"
    BUSINESS ||--o{ QUOTATION : "receives"

    USER ||--o{ USER_ROLE : "assigned"
    ROLE ||--o{ USER_ROLE : "assigned_to"
    ROLE ||--o{ ROLE_PERMISSION : "grants"
    PERMISSION ||--o{ ROLE_PERMISSION : "granted_by"

    PRODUCT ||--o{ PRODUCT_VARIANT : "has"
    PRODUCT ||--o{ PRODUCT_IMAGE : "displays"
    PRODUCT ||--o{ QUANTITY_PRICE_TIER : "tiers"

    ORDER ||--o{ ORDER_ITEM : "contains"
    ORDER ||--o{ ORDER_STATUS_HISTORY : "tracks"
    ORDER ||--o{ INVOICE : "invoiced_under"
    ORDER ||--o{ PAYMENT : "funded_by"

    INVOICE ||--o{ PAYMENT : "settled_via"

    DESIGN_SUBMISSION ||--o{ DESIGN_ARTWORK_FILE : "attaches"
    DESIGN_SUBMISSION ||--o{ DESIGN_PROOF : "proofed_as"
    DESIGN_PROOF ||--o{ PROOF_REVISION : "revises"

    PAYMENT_QR_ASSET ||--o{ INVOICE : "frozen_snapshot_reference"
```

---

## Key Schema Entities & Constraints

1. **`Business`**
   - Tenant isolation anchor (`businessId`).
   - Fields: `companyName`, `gstin`, `pan`, `verificationStatus` (`PENDING_APPROVAL`, `APPROVED`, `REJECTED`).

2. **`Order`**
   - Sequential identifier (`orderNumber`: `ORD-YYYY-XXXX`).
   - Milestone tracking: `advanceAmount`, `balanceAmount`, `advancePaid`, `balancePaid`.
   - Dispatch Gate: `trackingCourier`, `trackingNumber`, `dispatchedAt`.
   - State machine: `orderStatus` (8 strict stages), `paymentStatus` (`UNPAID`, `ADVANCE_PAID`, `FULLY_PAID`).

3. **`Invoice`** (Addendum A Compliance)
   - Sequential identifier (`invoiceNumber`: `INV-YYYY-XXXX`).
   - **Immutable Frozen Snapshots at Generation:**
     - `snapshotQrAssetVersionId`: Foreign reference to exact QR version on disk.
     - `snapshotPayeeName`: Frozen payee name at generation.
     - `snapshotUpiId`: Frozen VPA at generation.
     - `snapshotInstructions`: Frozen payment instructions.
     - `snapshotAdvancePercentage` & `snapshotBalancePercentage`: Frozen milestone splits.

4. **`Payment`** (Addendum A Offline Verification Queue)
   - `utrNumber`: Customer 12-character transfer reference.
   - Unique constraint: `@@unique([businessId, invoiceId, utrNumber])` blocks duplicate submissions.
   - Status: `PENDING_VERIFICATION`, `VERIFIED`, `REJECTED`.
   - `screenshotPath`: Private storage path to transfer receipt binary.
