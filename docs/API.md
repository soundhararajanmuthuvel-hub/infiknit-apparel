# InfiKnit Apparel: REST API Reference Documentation
**Base URL:** `https://infiknitapparel.in/api/v1` (Production) / `http://localhost:3001/api/v1` (Local)  
**Authentication:** Cookie-based session (`httpOnly`, `Secure`, `SameSite=Lax`). Bearer token supported.  
**Content-Type:** `application/json` (or `multipart/form-data` for file uploads)

---

## 1. Authentication Endpoints

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Register new business entity (Pending admin review) | Public |
| `POST` | `/auth/login` | Authenticate user (Rate-limited, brute force lockout) | Public |
| `GET` | `/auth/me` | Retrieve active user profile, business scope & roles | User |
| `POST` | `/auth/refresh` | Rotate access token via refresh cookie | User |
| `POST` | `/auth/logout` | Invalidate active session and clear cookies | User |

---

## 2. Public & Catalogue Endpoints

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/catalogue` | List products (`?type=SAMPLE` or `?type=BULK`) | Public |
| `GET` | `/catalogue/:slug` | Retrieve single product details, variants & tiers | Public |
| `POST` | `/catalogue/validate-cart` | Validate 50 pcs exact (Sample) or 500+ MOQ (Bulk) | Public |
| `POST` | `/contact` | Submit general business inquiry | Public |

---

## 3. Orders & Custom Manufacturing Endpoints

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/orders` | Place sample or bulk order with frozen line items | Customer |
| `GET` | `/orders` | List customer's orders (Anti-IDOR protected) | Customer |
| `GET` | `/orders/:id` | Detailed order timeline, line items & tracking info | Customer |
| `PATCH` | `/orders/:id/status` | Advance state machine transition (Admin only) | Staff (`orders:edit`) |
| `POST` | `/designs` | Submit custom garment inquiry with tech pack upload | Customer |
| `GET` | `/designs/:id` | View custom submission and proofs | Customer |
| `GET` | `/quotations` | List quotations received | Customer |
| `POST` | `/quotations/:id/decision`| Accept or reject formal quotation | Customer |

---

## 4. Invoicing & Addendum A UPI Payment Endpoints

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/admin/invoices/generate` | Issue sequential tax invoice (`INV-YYYY-XXXX`) | Admin (`invoices:create`) |
| `GET` | `/invoices` | List invoices for authenticated business | Customer / Staff |
| `GET` | `/invoices/:id` | View detailed invoice, line items & milestones | Customer / Staff |
| `GET` | `/invoices/:id/qr` | Stream frozen immutable snapshot UPI QR binary | Customer / Staff |
| `POST` | `/payments/utr` | Submit UTR reference & receipt screenshot | Customer (`payments:create`) |
| `GET` | `/payments/:id/receipt` | Stream customer transfer receipt binary | Customer / Staff |
| `GET` | `/admin/payments` | Query finance verification queue with status filters | Staff (`payments:view`) |
| `POST` | `/admin/payments/:id/verify` | Verify or reject UTR against bank ledger | Staff (`payments:approve`) |
| `POST` | `/admin/orders/:id/dispatch` | Enforce full payment gate & release dispatch | Staff (`orders:approve`) |

---

## 5. Administration & Settings Endpoints

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/admin/overview` | ERP analytics & counts from real DB queries | Staff |
| `GET` | `/admin/businesses` | List business registrations for approval | Staff (`businesses:view`) |
| `PATCH` | `/admin/businesses/:id/verify` | Approve or reject business with reason | Staff (`businesses:approve`) |
| `GET` | `/admin/payment-settings` | View active UPI details & milestone splits | Staff (`settings:view`) |
| `PUT` | `/admin/payment-settings` | Update payee name, UPI ID, milestone splits | Staff (`settings:edit`) |
| `POST` | `/admin/payment-settings/qr` | Upload new versioned UPI QR code asset | Staff (`settings:edit`) |
| `GET` | `/admin/payment-settings/qr/preview` | Stream preview binary of active QR code | Staff (`settings:view`) |
| `GET` | `/admin/audit-logs` | Query immutable system audit logs | Staff (`audit:view`) |
