# InfiKnit Apparels — E2E & Verification Report

| # | Area | Status | Observed Evidence |
|---|---|---|---|
| 1 | `npm run typecheck` | **PASS** | Exited `0` across `@infiknit/database`, `@infiknit/shared`, and `web`. |
| 2 | `npm run lint` | **PASS** | Exited `0` (`next lint`, existing warnings only). |
| 3 | `npm run build` | **PASS** | `next build && node scripts/copy-standalone-assets.js` generated 58/58 static pages. |
| 4 | Uniform Customization Upload & Enquiry API | **PASS** | Valid PNG/JPG/WEBP (`200`), invalid TXT/spoofed PNG/empty/missing/>25MB (`400`), invalid Origin (`403`), `POST /api/v1/contact` (`201`, persisted in MySQL & cleaned up). |
| 5 | Uniform Customization Browser UI (`375px`–`1920px`) | **PARTIAL** | `375/390/430/768/1920px` passed (`0` overflow); `1440px` had `48px` navbar overflow; `uniform-size-chart.webp` returned `404` (**BLOCKED** — asset missing). |
| 6 | Admin Sidebar Browser QA (Desktop & Mobile) | **PASS** | All 10 tested routes loaded `200` with zero console errors, exact 1 gold active highlight, 6 collapsible groups, independent scroll, and working mobile drawer. |
| 7 | Invoice / PI RBAC (`401`) | **PASS** | Unauthenticated `GET /pdf` and `POST /send-email` return `401`. |
| 8 | Live SMTP Email Delivery | **BLOCKED** | `SMTP_USER` and `SMTP_PASSWORD` not configured in `.env`. |
| 9 | Full 28-step E2E & `npm test` (with server running) | **NOT TESTED** | `npm test` previously failed `75` integration tests with `ECONNREFUSED ::1:3001` when dev server was stopped; `69` unit tests passed. |

## Marketing CRM Acceptance Test (2026-12-15)
- **CSV Template Download (`infiknit-leads-import-template.csv`)**: **PASS**
- **CSV `dryRun=true` Preview (2 valid + 1 invalid)**: **PASS** (`2 valid, 0 duplicates, 1 invalid`; no DB records created)
- **CSV Confirm Import**: **PASS** (`Imported 2 leads (0 duplicates skipped, 1 failed)`; verified in MySQL & `AuditLog`, then cleaned up)
- **CSV Duplicate Detection**: **PASS** (`0 valid, 2 duplicates (skipped), 0 invalid`)
- **All 5 Marketing Pages (`375px`–`1440px`)**: **PASS** (`200`, `0` console errors, `0` horizontal overflow)
- **CSV Import RBAC (`403` without `marketing:leads:create`)**: **PASS** (`403 {"success":false,"error":"Access denied. Missing required permission: marketing:leads:create"}`, `Enquiry created: false`, temporary test user cleaned up)
