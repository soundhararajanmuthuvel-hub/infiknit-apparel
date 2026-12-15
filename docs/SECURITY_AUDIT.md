# InfiKnit Apparels — Security & RBAC Audit

- **Middleware (`apps/web/middleware.ts`)**: Enforces Origin/CSRF checks on API mutations and `Content-Type: application/json` except exempted multipart upload routes (`/files`, `/receipt`, `/payments/utr`, `/payment-settings/qr`, `/banners`, `/custom-design/upload`).
- **RBAC (`requirePermission`)**: Enforced server-side on all `/api/v1/admin/*` routes. Verified `401` on unauthenticated `GET /api/v1/admin/invoices/[id]/pdf` and `POST /api/v1/admin/invoices/[id]/send-email`.
- **File Upload Security (`/api/v1/custom-design/upload`)**: Validates allowed extensions (`.pdf`, `.ai`, `.png`, `.jpg`, `.jpeg`, `.webp`), magic-byte file headers, 25 MB size limit, non-empty content, and private storage outside `public/` and `.next/standalone`.
- **PDFKit Externalization**: `next.config.mjs` sets `experimental.serverComponentsExternalPackages: ['pdfkit']` to prevent Webpack bundling `ERR_INVALID_ARG_TYPE` crashes.
- **Secrets**: `.env` is excluded from Git; `scripts/stitch-client.js` was removed from Git history before pushing to `origin/main`.
