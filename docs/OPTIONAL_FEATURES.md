# InfiKnit Apparel: Optional & Future Features Catalog
**Client:** InfiKnit Apparel  
**Delivered by:** MSR Solutions  
**Status:** Out of Scope for Phase 0–9 Core Delivery (Available for Future Scoping)

Under Non-Negotiable Rule 0 ("Budget is ₹12,000 and the delivery deadline is 15 December 2026... You must not buy or add paid services without written approval"), the following features were deliberately scoped out of the initial platform launch to maintain data integrity, eliminate recurring monthly SaaS costs, and ensure zero-bug delivery.

---

## 1. Automated Online Payment Gateways (Razorpay / Cashfree / Stripe)

- **Description:** Direct checkout integration allowing clients to pay invoices via Netbanking, Corporate Credit Cards, or auto-reconciled dynamic UPI intent links.
- **Why Excluded in V1:**
  - Standard transaction fee of 2% + GST per transaction (on a ₹1,00,000 bulk order, ₹2,360 is lost to payment gateway fees).
  - Webhook edge cases, network dropouts during bank reconciliation, and chargeback risks.
  - V1 successfully implements the client-approved **Addendum A: Offline UPI QR Settlement** with manual bank reconciliation and zero transaction fees.
- **Implementation Path for V2:**
  - Add `razorpay` or `cashfree-sdk` package.
  - Add Razorpay webhook endpoint verifying HMAC signatures.
  - Toggle between UPI QR mode and automated gateway mode via `WebsiteSetting`.

---

## 2. Real-Time Logistics API Webhooks (Shiprocket / Blue Dart API)

- **Description:** Automated AWB number generation, pickup scheduling, and live tracking webhooks directly from Blue Dart or Shiprocket.
- **Why Excluded in V1:** Requires paid commercial carrier API keys, monthly developer plan subscriptions, and complex courier SLAs.
- **V1 Solution:** Admin enters carrier name and AWB tracking number upon dispatch release, providing instant customer visibility with zero external API fees.

---

## 3. SMS OTP Authentication

- **Description:** Two-factor authentication via SMS OTP (e.g., Twilio, MSG91, Fast2SMS).
- **Why Excluded in V1:** Requires DLT registration in India, template approvals, and monthly SMS credit purchases.
- **V1 Solution:** Enterprise bcrypt password authentication with rate-limited brute-force lockout and session cookies.

---

## 4. International Multi-Currency & Cross-Border Export Invoicing

- **Description:** Pricing and payments in USD, EUR, and GBP with SWIFT wire transfer details.
- **Why Excluded in V1:** InfiKnit's initial phase focuses on domestic B2B knitwear clients registered in India with GSTIN.
- **V1 Solution:** High-precision statutory Indian Rupee (INR) arithmetic with 5% / 12% GST brackets.
