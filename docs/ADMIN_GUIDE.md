# InfiKnit Apparel: Admin & ERP Operations Guide
**Client:** InfiKnit Apparel  
**Platform Version:** 1.0.0 (Production Release)  
**Access URL:** `https://infiknitapparel.in/admin`

---

## 1. Initial Setup: Payment Settings & UPI QR Activation

> [!CAUTION]
> **No Invoices Can Be Issued Until This Step Is Completed**: Under Addendum A compliance rules, the backend strictly rejects tax invoice generation until a verified UPI QR Code, Payee Name, and UPI ID are active in Payment Settings.

1. Navigate to **Administration > Payment Settings** (`/admin/payment-settings`).
2. Verify or update:
   - **Payee Legal Name:** `InfiKnit Apparel Private Limited`
   - **Official UPI ID / VPA:** `infiknit@icici` (or your corporate VPA)
   - **Payment Instructions:** Specific instructions for bank remittance.
   - **Milestone Splits:** Advance % (default: 50) and Balance % (default: 50). Must total exactly 100%.
3. Click **Upload New UPI QR Code**:
   - Choose a square (1:1 aspect ratio) PNG or JPG image at least 300x300 px (max 2 MB).
   - Once saved, the QR code is versioned (e.g., Version 1, 2...) and becomes active immediately.
   - All subsequent invoices freeze an immutable snapshot of this QR asset.

---

## 2. Customer Registration Verification

1. Navigate to **Businesses** (`/admin/businesses`).
2. Filter by `Pending Verification`.
3. Click on a business to review:
   - Company Name, GSTIN, PAN, and corporate address.
   - Click **View Document** to securely inspect uploaded registration certificates (GST/Incorporation).
4. Select **Approve Business** or **Reject** (with required audit rejection reason).
5. Only verified businesses can browse custom prices, request quotes, or place orders.

---

## 3. Order Processing & Manufacturing State Machine

Factory orders follow a strict, linear 8-stage state machine:

```mermaid
stateDiagram-v2
    [*] --> ORDER_RECEIVED
    ORDER_RECEIVED --> ADMIN_REVIEW: Line items verified
    ADMIN_REVIEW --> ADVANCE_PAYMENT_PENDING: Generate Tax Invoice
    ADVANCE_PAYMENT_PENDING --> PRODUCTION_PROCESSING: Advance (50%) Verified
    PRODUCTION_PROCESSING --> PROCESSING_COMPLETED: Knitting, Cutting & QC Finished
    PROCESSING_COMPLETED --> BALANCE_PAYMENT_PENDING: Balance Invoice Active
    BALANCE_PAYMENT_PENDING --> FULLY_PAID: Balance (50%) Verified
    FULLY_PAID --> DISPATCHED: Dispatch Consignment Released
    DISPATCHED --> DELIVERED: Consignment Received
```

---

## 4. Invoicing & Offline Payment Verification (Addendum A)

### A. Generating a Tax Invoice
1. In **Orders** (`/admin/orders`), locate the order in `ORDER_RECEIVED` or `ADMIN_REVIEW`.
2. Click **Gen Invoice**.
3. The system assigns a sequential invoice number (`INV-YYYY-XXXX`), captures the active UPI snapshot, advances the order to `ADVANCE_PAYMENT_PENDING`, and emails the client with PDF details.

### B. Verifying a Customer Payment Submission
1. Navigate to **Payments** (`/admin/payments`).
2. In the **Pending Verification** tab, review incoming customer UTR submissions.
3. Click **Inspect Receipt** to view the customer's transfer screenshot binary.
4. Cross-reference the 12-digit UTR and transfer amount against your corporate ICICI bank statement.
5. Click **Verify / Reject**:
   - **To Approve:** Select **Verify & Credit**, enter the exact credited amount, and confirm. The system updates invoice paid totals, marks payment as `VERIFIED`, and automatically transitions the order to `PRODUCTION_PROCESSING` (for advance) or `FULLY_PAID` (for balance).
   - **To Reject:** Select **Reject Submission**, enter an explicit explanation (e.g., "UTR not found in bank ledger as of 25 Nov"), and confirm.

---

## 5. Dispatch Management & Gate Release

> [!WARNING]
> **Strict Payment Gate**: Attempting to dispatch an order that has any outstanding balance will return **HTTP 409 Conflict**. Full payment must be verified in the bank ledger before releasing goods.

1. Once an order reaches `FULLY_PAID`:
2. Click **Dispatch** in the Orders table.
3. In the Dispatch modal:
   - Select or enter the **Logistics Carrier** (e.g., *Blue Dart Express*, *DTDC*, *Delhivery*).
   - Enter the **Waybill / AWB Tracking Number** (e.g., `BLUEDART-847291039`).
   - Enter optional packaging remarks (e.g., "5 sealed export cartons handed over").
4. Confirm release. The order status updates to `DISPATCHED`, recording `dispatchedAt`, and live consignment tracking becomes immediately visible on the customer's order portal.
