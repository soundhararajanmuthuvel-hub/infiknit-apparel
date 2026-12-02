# System Architecture & Technical Specifications
**Project:** InfiKnit Apparel – B2B Custom Apparel Ordering Platform  
**Delivery Partner:** MSR Solutions  
**Date:** 24 November 2026  

---

## 1. Monorepo Structure & Package Boundaries

The platform is structured as a modular TypeScript monorepo using npm/pnpm workspaces. This guarantees absolute separation of concerns while sharing validation rules, constants, and database models.

```
d:/InfiKnit Apparel/
├── apps/
│   └── web/                         # Next.js App Router (Public Site, Portals, REST API)
│       ├── app/
│       │   ├── (public)/             # Public pages (Home, About, Contact, Catalogues)
│       │   ├── (auth)/               # B2B Registration, Login, Forgot Password
│       │   ├── (portal)/             # Customer Dashboard & Order Management
│       │   ├── (admin)/              # Admin ERP Dashboard
│       │   └── api/                  # REST API Endpoints (/api/v1/*)
│       ├── components/              # Reusable UI Components (Design System)
│       ├── lib/                     # Auth, Session, Storage, and Middleware utilities
│       └── tailwind.config.ts       # Brand design tokens & theme
├── packages/
│   ├── shared/                      # Isomorphic Business Logic & Types
│   │   ├── src/
│   │   │   ├── schemas/             # Zod validation schemas (Registration, Order, Upload)
│   │   │   ├── constants/           # Workflow states, permissions, error codes
│   │   │   ├── types/               # TypeScript interfaces & DTOs
│   │   │   └── utils/               # Quantity & currency calculation functions
│   │   └── package.json
│   └── database/                    # Prisma ORM Layer
│       ├── prisma/
│       │   ├── schema.prisma        # Database-agnostic schema
│       │   └── seed.ts              # Seed script (Roles, Permissions, Settings, Admin)
│       └── src/
│           └── index.ts             # Instantiated Prisma client export
├── docs/                            # Architecture, Audit & Operations Documentation
├── package.json                     # Workspace root
└── tsconfig.base.json
```

---

## 2. Complete Database Schema (Prisma Specification)

The schema is database-agnostic, supporting **MySQL 8.x on Hostinger** (with seamless portability to PostgreSQL).

```mermaid
erDiagram
    BUSINESS ||--o{ USER : employs
    BUSINESS ||--o{ ORDER : places
    BUSINESS ||--o{ QUOTATION : requests
    BUSINESS ||--o{ DESIGN_SUBMISSION : submits

    USER ||--o{ USER_ROLE : has
    ROLE ||--o{ USER_ROLE : assigned_to
    ROLE ||--o{ ROLE_PERMISSION : contains
    PERMISSION ||--o{ ROLE_PERMISSION : defines

    CATEGORY ||--o{ PRODUCT : categorizes
    PRODUCT ||--o{ PRODUCT_VARIANT : has
    PRODUCT ||--o{ PRODUCT_IMAGE : displays

    ORDER ||--o{ ORDER_ITEM : contains
    ORDER ||--o{ ORDER_STATUS_HISTORY : tracks
    ORDER ||--o{ PAYMENT : records
    ORDER ||--o| DESIGN_PROOF : references

    DESIGN_SUBMISSION ||--o{ DESIGN_ARTWORK_FILE : includes
    DESIGN_SUBMISSION ||--o{ DESIGN_PROOF : produces
    DESIGN_PROOF ||--o{ PROOF_REVISION : logs
    DESIGN_PROOF ||--o{ PROOF_AUDIT_LOG : audits

    QUOTATION ||--o{ QUOTATION_ITEM : details
```

### Core Data Models

#### 1. Identity, Business & RBAC
- **`Business`:**
  - `id`: UUID (Primary Key)
  - `companyName`: String
  - `gstin`: String (Optional / Validated if provided)
  - `businessType`: Enum (`PRIVATE_LIMITED`, `LLP`, `PROPRIETORSHIP`, `PARTNERSHIP`, `OTHER`)
  - `addressLine1`, `addressLine2`, `city`, `state`, `postalCode`, `country`
  - `verificationStatus`: Enum (`PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `SUSPENDED`)
  - `rejectionReason`: Text (Nullable)
  - `verifiedAt`: DateTime (Nullable), `verifiedByUserId`: UUID (Nullable)
  - `createdAt`, `updatedAt`
- **`User`:**
  - `id`: UUID
  - `businessId`: UUID (Nullable for InfiKnit Staff/Super Admin)
  - `email`: String (Unique, Indexed)
  - `passwordHash`: String (Argon2 / Bcrypt)
  - `fullName`: String
  - `phone`: String
  - `isActive`: Boolean (Default: true)
  - `isEmailVerified`: Boolean
  - `failedLoginAttempts`: Integer (Default: 0)
  - `lockoutUntil`: DateTime (Nullable)
  - `refreshToken`: String (Hashed, Nullable)
- **`Role` & `Permission`:**
  - `Role`: `id`, `name` (`SUPER_ADMIN`, `PRODUCTION_MANAGER`, `SALES_ADMIN`, `CUSTOMER_ADMIN`, `CUSTOMER_BUYER`), `description`
  - `Permission`: `id`, `slug` (`module:action`, e.g., `orders:view`, `orders:approve`, `quotations:create`), `module`, `action`
  - `UserRole`, `RolePermission`: Many-to-many join tables

#### 2. Products & Separate Catalogues
- **`Product`:**
  - `id`: UUID
  - `catalogueType`: Enum (`SAMPLE`, `BULK`) -- **Strictly Enforced Segregation**
  - `title`: String
  - `slug`: String (Unique)
  - `description`: Text
  - `fabricComposition`: String (e.g., "100% Combed Compact Cotton")
  - `gsm`: Integer (e.g., 220)
  - `basePrice`: Decimal(10, 2)
  - `isPublished`: Boolean
  - `createdAt`, `updatedAt`
- **`ProductVariant`:**
  - `id`: UUID
  - `productId`: UUID
  - `sku`: String (Unique)
  - `size`: String (e.g., "S", "M", "L", "XL", "2XL", "3XL")
  - `colorName`: String, `colorHex`: String
  - `priceAdjustment`: Decimal(10, 2) (Default: 0.00)
  - `isActive`: Boolean
- **`QuantityPriceTier`:**
  - `id`: UUID
  - `productId`: UUID
  - `minQuantity`: Integer (e.g., 500, 1000, 2500)
  - `maxQuantity`: Integer (Nullable)
  - `unitPrice`: Decimal(10, 2)

#### 3. Custom Design & Proof Approval Gate
- **`DesignSubmission`:**
  - `id`: UUID
  - `businessId`: UUID
  - `userId`: UUID
  - `garmentType`: String
  - `fabricPreferences`: String
  - `colorSpecifications`: String
  - `sizeBreakdown`: Json (Matrix of sizes & quantities)
  - `totalQuantity`: Integer
  - `instructions`: Text
  - `status`: Enum (`SUBMITTED`, `IN_REVIEW`, `PROOF_GENERATED`, `REVISION_REQUESTED`, `APPROVED`)
- **`DesignArtworkFile`:**
  - `id`: UUID
  - `submissionId`: UUID
  - `fileName`: String, `storagePath`: String, `mimeType`: String, `fileSize`: Integer, `magicBytes`: String
- **`DesignProof`:**
  - `id`: UUID
  - `submissionId`: UUID
  - `currentVersion`: Integer (Default: 1)
  - `status`: Enum (`PENDING_CUSTOMER_REVIEW`, `REVISION_REQUESTED`, `APPROVED_AND_LOCKED`)
  - `isLocked`: Boolean (Default: false)
  - `approvedAt`: DateTime (Nullable), `approvedByUserId`: UUID (Nullable)
- **`ProofRevision`:**
  - `id`: UUID
  - `proofId`: UUID
  - `version`: Integer
  - `proofFilePath`: String
  - `adminNotes`: Text
  - `customerNotes`: Text (Nullable)
  - `status`: Enum (`ACTIVE`, `SUPERSEDED`, `APPROVED`)
  - `createdAt`: DateTime
- **`ProofAuditLog`:**
  - `id`: UUID, `proofId`: UUID, `version`: Integer, `userId`: UUID, `action`: String, `ipAddress`: String, `userAgent`: String, `createdAt`: DateTime

#### 4. Orders, Invoices, Payments & UPI QR Assets (Addendum A: UPI QR Only)
- **`Order`:**
  - `id`: UUID
  - `orderNumber`: String (Unique, e.g., `INF-2026-0001`)
  - `businessId`: UUID
  - `catalogueType`: Enum (`SAMPLE`, `BULK`, `CUSTOM_DESIGN`)
  - `orderStatus`: Enum (`ORDER_RECEIVED`, `ADMIN_REVIEW`, `DESIGN_REVIEW`, `DESIGN_PROOF_SENT`, `CUSTOMER_DESIGN_APPROVED`, `QUOTATION_SENT`, `CUSTOMER_CONFIRMED`, `ADVANCE_PAYMENT_PENDING`, `PRODUCTION_PROCESSING`, `PROCESSING_COMPLETED`, `BALANCE_PAYMENT_PENDING`, `FULLY_PAID`, `DISPATCHED`, `DELIVERED`, `CANCELLED`)
  - `paymentStatus`: Enum (`UNPAID`, `ADVANCE_PENDING`, `ADVANCE_PAID`, `BALANCE_PENDING`, `FULLY_PAID`)
  - `totalQuantity`: Integer
  - `subtotal`: Decimal(12, 2)
  - `taxTotal`: Decimal(12, 2)
  - `grandTotal`: Decimal(12, 2)
  - `advanceAmount`: Decimal(12, 2) (Computed server-side from settings %)
  - `balanceAmount`: Decimal(12, 2) (Computed server-side from settings %)
  - `designProofId`: UUID (Nullable, foreign key to approved proof)
  - `idempotencyKey`: String (Nullable, Indexed)
  - `createdAt`, `updatedAt`
- **`OrderItem` (Price Snapshot):**
  - `id`: UUID
  - `orderId`: UUID
  - `productId`: UUID (Nullable for pure custom manufacturing)
  - `productTitleSnapshot`: String
  - `skuSnapshot`: String
  - `size`: String, `color`: String
  - `quantity`: Integer
  - `unitPriceSnapshot`: Decimal(10, 2)
  - `totalPriceSnapshot`: Decimal(12, 2)
- **`PaymentQrAsset` (Addendum A: Versioned Admin UPI QR):**
  - `id`: UUID
  - `version`: Integer (Sequential version number)
  - `storagePath`: String (Stored strictly outside web root)
  - `originalFilename`: String
  - `mimeType`: String (`image/png` or `image/jpeg`)
  - `fileSize`: Integer (Max 2 MB)
  - `width`: Integer (Minimum resolution verified)
  - `height`: Integer
  - `isActive`: Boolean (Only one active version at a time)
  - `uploadedByUserId`: UUID
  - `createdAt`: DateTime
- **`Invoice` (Addendum A: Sequential with Immutable UPI Snapshot):**
  - `id`: UUID
  - `invoiceNumber`: String (Unique, sequential, server-generated e.g. `INV-2026-0001`)
  - `orderId`: UUID
  - `businessId`: UUID
  - `totalAmount`: Decimal(12, 2)
  - `advanceAmount`: Decimal(12, 2)
  - `balanceAmount`: Decimal(12, 2)
  - `advancePaid`: Decimal(12, 2) (Sum of VERIFIED advance payments)
  - `balancePaid`: Decimal(12, 2) (Sum of VERIFIED balance payments)
  - `status`: Enum (`ISSUED`, `PARTIALLY_PAID`, `PAID`, `CANCELLED`)
  - **Immutable UPI Snapshots at Generation:**
    - `snapshotQrAssetVersionId`: UUID
    - `snapshotPayeeName`: String
    - `snapshotUpiId`: String
    - `snapshotInstructions`: Text
    - `snapshotAdvancePercentage`: Integer
    - `snapshotBalancePercentage`: Integer
  - `pdfStoragePath`: String (Generated server-side with embedded QR)
  - `issuedAt`: DateTime
- **`Payment` (Addendum A: Manual UPI UTR Submission & Admin Verification):**
  - `id`: UUID
  - `invoiceId`: UUID
  - `orderId`: UUID
  - `businessId`: UUID
  - `enteredAmount`: Decimal(12, 2)
  - `verifiedAmount`: Decimal(12, 2) (Nullable until verified by admin)
  - `utrNumber`: String
  - `paymentDate`: DateTime
  - `screenshotPath`: String (Private disk storage, UUID filename)
  - `status`: Enum (`PENDING_VERIFICATION`, `VERIFIED`, `REJECTED`)
  - `rejectionReason`: Text (Nullable, mandatory on rejection)
  - `notes`: Text (Nullable)
  - `verifiedAt`: DateTime (Nullable)
  - `verifiedByUserId`: UUID (Nullable)
  - `idempotencyKey`: String (Nullable, Indexed)
  - `createdAt`, `updatedAt`
  - Constraint: `@@unique([businessId, invoiceId, utrNumber])`
- **`PaymentSettings` / `WebsiteSettings`:**
  - Key-value store and settings table:
    - `payeeName`: String
    - `upiId`: String
    - `paymentInstructions`: Text
    - `ADVANCE_PERCENTAGE`: 50 (Advance % + Balance % must equal 100)
    - `BALANCE_PERCENTAGE`: 50
    - `SAMPLE_QTY`: 50
    - `BULK_MOQ`: 500
    - `allowCombinedDesignMOQ`: false
    - `MAX_UPLOAD_SIZE_MB`: 10
    - `MAX_QR_SIZE_MB`: 2

---

## 3. Order Workflow State Machine Implementation

Order state transitions are strictly governed by an allowed transition graph. Any illegal transition request is rejected immediately with **`HTTP 409 Conflict`**.

```typescript
// packages/shared/src/constants/orderWorkflow.ts

export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  ORDER_RECEIVED: ['ADMIN_REVIEW', 'CANCELLED'],
  ADMIN_REVIEW: ['DESIGN_REVIEW', 'QUOTATION_SENT', 'CUSTOMER_CONFIRMED', 'CANCELLED'],
  DESIGN_REVIEW: ['DESIGN_PROOF_SENT', 'CANCELLED'],
  DESIGN_PROOF_SENT: ['DESIGN_PROOF_SENT', 'CUSTOMER_DESIGN_APPROVED', 'CANCELLED'],
  CUSTOMER_DESIGN_APPROVED: ['QUOTATION_SENT', 'CUSTOMER_CONFIRMED', 'CANCELLED'],
  QUOTATION_SENT: ['CUSTOMER_CONFIRMED', 'CANCELLED'],
  CUSTOMER_CONFIRMED: ['ADVANCE_PAYMENT_PENDING', 'CANCELLED'],
  ADVANCE_PAYMENT_PENDING: ['PRODUCTION_PROCESSING', 'CANCELLED'],
  PRODUCTION_PROCESSING: ['PROCESSING_COMPLETED'],
  PROCESSING_COMPLETED: ['BALANCE_PAYMENT_PENDING'],
  BALANCE_PAYMENT_PENDING: ['FULLY_PAID'],
  FULLY_PAID: ['DISPATCHED'],
  DISPATCHED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: []
};
```

### State Transition Validation Middleware
Before any status modification:
1. Validate requested `toStatus` exists in `ALLOWED_TRANSITIONS[currentStatus]`.
2. **Production Gate Check:** If transitioning to `PRODUCTION_PROCESSING`, verify that:
   - If the order contains custom artwork, `designProof.isLocked === true` and `designProof.status === 'APPROVED_AND_LOCKED'`.
   - Verified advance payment meets or exceeds the required advance percentage (`verifiedAdvancePaid >= advanceAmount`).
3. **Dispatch Gate Check (Phased Implementation):**
   - **Phase 7 Implementation:** Blanket rejection on any attempt to transition to `DISPATCHED` returning `HTTP 409 Conflict` with message: `"Dispatch requires verified full payment (not yet available)"`. (Dispatch Management screen is deliberately deferred to Phase 8 to avoid dead UI buttons or premature dispatches).
   - **Phase 8 Implementation:** Real backend verification gate. Transition to `DISPATCHED` succeeds only if `verifiedPaidTotal >= invoiceTotal` (`paymentStatus === 'FULLY_PAID'`). Dispatch management (courier, tracking number, tracking events) is deployed in Phase 8.
4. Wrap status update and `OrderStatusHistory` creation inside an atomic `prisma.$transaction`.

---

## 4. Security & RBAC Enforcement Flow

```mermaid
sequenceDiagram
    autonumber
    actor Client as B2B Customer / Admin Client
    participant Proxy as Next.js API Middleware
    participant Auth as Session & Token Verifier
    participant RBAC as requirePermission Guard
    participant Scope as Tenant / Business Scoper
    participant DB as MySQL Database

    Client->>Proxy: HTTP Request with httpOnly Cookie
    Proxy->>Auth: Extract & Verify Access Token (JWT / Session)
    alt Invalid / Expired Token
        Auth-->>Client: 401 Unauthorized
    end
    Auth->>RBAC: Check User Role & Permissions (e.g. orders:approve)
    alt Missing Permission
        RBAC-->>Client: 403 Forbidden
    end
    RBAC->>Scope: Apply businessId Isolation Check
    Scope->>DB: Query WHERE id = :id AND businessId = :businessId
    alt Foreign Customer Record Access
        DB-->>Client: 404 Not Found (Anti-IDOR: No existence leak)
    else Authorized
        DB-->>Client: 200 OK + Payload
    end
```

---

## 5. File Upload Verification Protocol

```
Uploaded File Buffer
  ├── 1. Filename Sanitization & Extension Whitelist (.jpg, .jpeg, .png, .pdf)
  ├── 2. Header Content-Type Validation (image/jpeg, image/png, application/pdf)
  ├── 3. Binary Magic Bytes Inspection:
  │     • JPEG: bytes[0..2] == 0xFF 0xD8 0xFF
  │     • PNG:  bytes[0..7] == 0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A
  │     • PDF:  bytes[0..3] == 0x25 0x50 0x44 0x46 (%PDF)
  ├── 4. Generate Random UUID Filename (e.g., 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d.pdf)
  └── 5. Write to Private Disk Directory outside web root (~/storage/infiknit_uploads/)
```

---

## 6. Frontend Architecture & Design System Implementation (Addendum D)

### 6.1 Design Tokens & Typography
- **Typography:** `@font-face` Cormorant Garamond (`fontFamily.serif`) and Inter (`fontFamily.sans`) configured in `apps/web/tailwind.config.ts` and `apps/web/app/globals.css`.
- **Palette Tokens:**
  - `brand-navy`: `#191A1C` (Primary)
  - `brand-gold`: `#C59B4B` (Accent)
  - `brand-canvas`: `#FBFAF8` (Neutral Background)
  - `brand-border`: `#E2DFD8` (Structural Borders)
  - `brand-surface-alt`: `#F4F0E8` (Card Surfaces)

### 6.2 Standalone Build & Asset Pipeline
To prevent unstyled standalone SSR execution on production nodes, the build process automates asset synchronization via `apps/web/scripts/copy-standalone-assets.js`:
```
npm run build --workspace=web
  ├── next build (generates .next/standalone bundle and .next/static)
  └── node scripts/copy-standalone-assets.js
        ├── Copies .next/static -> .next/standalone/apps/web/.next/static
        ├── Copies public/ -> .next/standalone/apps/web/public
        └── Copies static/public -> .next/standalone/ (root fallback)
```

### 6.3 Localized Stitch Assets & Zero External Dependency
All 24 editorial imagery assets from the Google Stitch MCP Design System (`projects/264684752509208687`) are hosted directly in `apps/web/public/catalog/stitch_asset_1.jpg` through `stitch_asset_24.jpg`:
- Hero Editorial: `stitch_asset_2.jpg`
- Menswear Line: `stitch_asset_3.jpg`
- Womenswear Line: `stitch_asset_4.jpg`
- Boys Junior Line: `stitch_asset_5.jpg`
- Girls Youth Line: `stitch_asset_6.jpg`
- Pima & Mercerized Polos: `stitch_asset_7.jpg`
- Heavyweight Oversized: `stitch_asset_8.jpg`
- Corporate Uniforms: `stitch_asset_9.jpg`
- Custom Tech Pack Atelier: `stitch_asset_10.jpg`

Eliminates external image CDN round-trips, protects user privacy, and guarantees 0% broken image probability during offline/standalone runtime.
