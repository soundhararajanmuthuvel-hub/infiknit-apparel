# Missing Client Information & Data Checklist
**Project:** InfiKnit Apparel – B2B Custom Apparel Ordering Platform  
**Client:** InfiKnit Apparel  
**Delivery Partner:** MSR Solutions  
**Date:** 24 November 2026  
**Status:** Action Items for Client Sign-Off  

---

## 1. Summary of Audit Findings

The audit of `https://infiknitapparel.in/` revealed that the current website is an uncustomized WordPress/WooCommerce starter template populated with packaging supplies (kraft boxes, packing paper, mailers). Real apparel product data, commercial terms, and legal details are absent.

Per Operating Rule 11:
> *"Never invent products, prices, policies, contact details or manufacturing capabilities. Use configurable placeholders clearly marked 'To be provided by client', and keep them out of production seed data."*

Below is the definitive list of information required from InfiKnit Apparel / MSR Solutions.

---

## 2. Product Catalog Information (Sample & Bulk)

| Item Required | Current State on Existing Site | Required Client Input | Temporary System Treatment |
| :--- | :--- | :--- | :--- |
| **Sample Products** (Min 4–6 representative items) | 0 items (only packing boxes & mailers exist). | Product titles, fabric compositions (e.g., 100% Combed Cotton), GSM (e.g., 200, 240, 280), sizing chart, high-res photography, and sample unit pricing. | Configured as configurable placeholders clearly labeled `[To be provided by client]` in admin panel. |
| **Bulk Products** (Min 4–6 core manufacturing styles) | 0 items. | Core categories (Crewneck Tees, Polo Shirts, Pullover Hoodies, Heavyweight Sweatshirts, Knitwear), tech specs, fabric options, volume tier pricing (500–999, 1000–2499, 2500+ pcs). | Configured as configurable placeholders in admin panel; excluded from production seed. |
| **Standard Garment Color Palette** | Generic colors from theme. | Available stock fabric colorways and Pantone textile codes. | Default neutral palette (Black, White, Heather Grey, Navy, Taupe). |
| **Size Breakdown Standards** | S, M, L in demo. | Standard manufacturing size grid (e.g., XS, S, M, L, XL, 2XL, 3XL, 4XL) with chest/length tolerance specifications. | Standard apparel sizing matrix (S to 3XL) implemented as default configurable options. |

---

## 3. Commercial & Payment Details

| Item Required | Current State on Existing Site | Required Client Input | Temporary System Treatment |
| :--- | :--- | :--- | :--- |
| **Bank Account for Manual Transfers** | Non-existent (WooCommerce dummy payment). | Beneficiary Name, Bank Name, Account Number, IFSC Code, Account Type, UPI VPA (if applicable). | Placeholder bank details displayed in customer invoice/payment screen: `[To be provided by client - Bank Name, Account Number, IFSC]`. |
| **Advance / Balance Milestone Split** | Standard 100% retail checkout. | Confirmation whether 50% advance and 50% balance before dispatch is acceptable for all order sizes. | Implemented as default settings `ADVANCE_PERCENTAGE = 50`, `BALANCE_PERCENTAGE = 50` in `website_settings`. |
| **Tax / GST Structure** | Bare `₹` symbol without tax breakdown. | Applicable GST rates for knitwear/apparel (e.g., 5% for apparel \(\le\) ₹1,000 unit value, 12% for apparel > ₹1,000, or standard 18%). | Admin-configurable tax rate field in quotation and invoice generator. |

---

## 4. Legal & Corporate Credentials

| Item Required | Current State on Existing Site | Required Client Input | Temporary System Treatment |
| :--- | :--- | :--- | :--- |
| **Legal Entity Name & GSTIN** | `© 2026 WooCommerce` in footer. | Registered Business Legal Name, Registered Office Address, GSTIN / CIN / MSME registration numbers. | Placeholder: `InfiKnit Apparel (Legal entity details to be provided by client)`. |
| **Official Phone Number** | `(+1) 23456789` (Demo template). | Official business inquiry phone number and WhatsApp business contact. | Placeholder: `Contact number to be provided by client`. |
| **Official Email** | `fiveelementsinternational@gmail.com` | Confirmation if this Gmail address is the official production inbox, or if domain email (`contact@infiknitapparel.in`) will be configured. | Email notification sender configurable via environment variables (`SMTP_FROM`). |
| **Terms of Service & Privacy Policy** | Missing / 404. | Formal B2B terms covering sampling approval, production tolerances (\(\pm 3\%\)), lead times, inspection periods, and non-cancellable custom orders. | Standard B2B contractual template clauses with `[Client legal review pending]` notice. |

---

## 5. Client Clarifications Checklist

- [ ] **MOQ Design Combination Rule:** Confirm that setting `allowCombinedDesignMOQ` should remain `false` (i.e., each distinct custom design must meet the 500 pcs bulk threshold independently).
- [ ] **Database Choice:** Confirm approval of **Hostinger native MySQL** (Option A, ₹0 extra cost) over external managed PostgreSQL.
- [ ] **Hostinger Access:** Provide SSH / FTP credentials or GitHub deployment webhook access for staging deployment.
