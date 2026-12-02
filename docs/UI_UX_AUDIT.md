# InfiKnit Apparel – UI/UX Audit & Transformation Plan

**Document Version:** 1.0  
**Audit Date:** 26 November 2026  
**Auditor:** Senior Product Designer & Frontend Specialist (Antigravity)  
**Target Deadline:** 1 December 2026 (Preserved)  
**Agreed Budget:** ₹12,000 (Preserved)  

---

## 1. Executive Summary

This audit evaluates the current frontend state of the **InfiKnit Apparel** platform across public visitor flows, customer order portals, and the administrative ERP console. 

While the underlying technical foundation (Next.js 14 App Router, Prisma ORM, strict 50/500 quantity logic, manual UPI QR verification, and RBAC security) is rock-solid and verified against live MariaDB, the current user interface appears as a functional enterprise web application rather than an **international bespoke fashion & knitwear manufacturer**.

By executing a focused, purely visual transformation that leverages existing data models, components, and APIs, we can elevate the platform into an editorial-grade fashion storefront while strictly adhering to the **₹12,000 budget** and **1 December 2026 deadline** with **zero chargeable backend bloat**.

---

## 2. Current UI Issues & Gaps

### 2.1 Homepage & Public Pages
* **Text-Heavy Hero Section:** The current hero is centered and typographic with a light gradient background, lacking the large-scale editorial apparel imagery characteristic of luxury bespoke textile manufacturers.
* **Absence of Category Cards:** Categories (Men, Women, Boys, Girls, Polos, Hoodies, Uniforms) are currently represented only as text links rather than high-impact visual entry cards.
* **Product Card Presentation:** Product cards display basic specification text but lack consistent aspect ratios, hover zoom micro-interactions, and clear visual hierarchy for commercial MOQs.
* **Section Transitions:** Abrupt borders and uniform background colors fail to create natural editorial pacing between manufacturing capabilities, sample ordering, and custom tech pack submission.

### 2.2 Customer Login & Business Registration
* **Centered Card Pattern:** Both `/login` and `/register` use traditional centered form containers on a blank ivory background.
* **Lack of Brand Immersion:** Prospective business clients do not see brand photography, factory imagery, or trust markers during onboarding.
* **Multi-Step Friction:** The registration form presents 15 fields in a single column without progressive visual chunking.

### 2.3 Customer Dashboard & Business Portal
* **Dense Information Architecture:** While functional, the dashboard lacks visual distinction between active milestones (e.g. Deposit Pending vs In Production).
* **Sidebar Hierarchy:** The portal sidebar is functional but lacks refined typography and consistent active-state indicator styling.

### 2.4 Administrative Console
* **Navigation Contrast:** The admin top bar and sidebar require crisp visual separation between operational modules (Orders, Invoices, Businesses) and content management.
* **Metric Cards:** Overview cards display raw numbers without visual hierarchy or context.

---

## 3. Design Inconsistencies & Responsive Bottlenecks

1. **Typography Hierarchy:** Headings across different routes vary between `font-semibold` and `font-bold` with uneven letter spacing.
2. **Spacing Cadence:** Vertical spacing alternates between `space-y-12`, `space-y-16`, and `space-y-24`, creating minor visual rhythm disruptions.
3. **Button Tokens:** Variations exist between `variant="secondary"` (Gold) and `variant="primary"` (Navy) usage for primary conversion goals across different pages.
4. **Mobile Drawer:** Mobile navigation drawer requires tighter padding and distinct category grouping to avoid vertical crowding on 360px–390px viewports.

---

## 4. Component Reusability & Inventory

The existing component library in `apps/web/components/ui/` provides a robust foundation for the redesign without creating redundant primitives:

| Component | File Path | Current Capabilities | Redesign Enhancement |
| :--- | :--- | :--- | :--- |
| **Button** | `components/ui/Button.tsx` | Variants: primary, secondary, outline, ghost, danger. Sizes: sm, md, lg. | Add subtle hover scale (`active:scale-[0.98]`), gold glow border accent on secondary buttons. |
| **Badge** | `components/ui/Badge.tsx` | Variants: gold, success, warning, danger, neutral, info. | Standardize for Sample (50 pcs) and Bulk (500 MOQ) badges with consistent typography. |
| **Card** | `components/ui/Card.tsx` | Standard card container with Header, Title, Description, Content, Footer. | Add `overflow-hidden`, subtle hairline border `#E2DFD8`, and hover elevation. |
| **DataTable** | `components/ui/DataTable.tsx` | Pagination, sorting, zebra striping, sticky headers. | Refine typography, padding density, and mobile card fallbacks. |
| **Input / Select** | `components/ui/Input.tsx` | Focus rings, error states, helper text. | Add crisp hairline borders, gold focus highlights (`focus:border-brand-gold`). |
| **Modal / Alert** | `components/ui/Modal.tsx` | Accessible backdrop, keyboard escape, accessible dialogs. | Enhance enter/leave transition timing and subtle backdrop blur. |

---

## 5. Visual Transformation Plan (Purely Visual / Zero Backend Scope)

### 5.1 Public Homepage
1. **Editorial Hero Section:**
   - Full-width hero banner with deep navy scrim (`#191A1C`), crisp gold accent typography, and dual CTAs: "Explore Catalogue" and "Request Bulk Quote".
   - Structured container reserving 560px height on desktop / 440px on mobile to eliminate cumulative layout shift (CLS).
2. **Category Showcase Grid:**
   - 4-column desktop / 2-column mobile cards representing core segments: Men, Women, Boys, Girls, Polo T-shirts, Oversized T-shirts, Corporate Uniforms, and Custom Apparel.
   - High-contrast typography overlay with smooth image zoom on hover (`group-hover:scale-105 transition-transform duration-300`).
3. **Editorial Product Cards:**
   - 4-column responsive grid with crisp aspect-ratio containers (4:5 portrait ratio).
   - Prominent badges: `Sample (50 pcs)` vs `Bulk (MOQ 500 pcs)`.
   - Contextual actions: `View Details`, `Enquire Now`, and `Request Bulk Quote`.
4. **Dual-Catalogue Presentation:**
   - Visually segregated sections highlighting the mathematical 50-piece sample rule and 500-piece bulk MOQ.
5. **Manufacturing & Quality Showcase:**
   - Editorial dark section highlighting client-verified capabilities (circular knitting, reactive dyeing, automated cutting, precision finishing).
6. **Custom Design Introduction:**
   - Tech pack submission banner linking seamlessly to `/custom-design`.

### 5.2 Auth Screens (`/login` & `/register`)
- **Split-Screen Layout:** Left panel features an editorial textile photography showcase with brand infinity logo and B2B verification trust badges; right panel hosts the clean, accessible authentication form.

### 5.3 Customer Portal & Admin Console
- **Polished Business Portal:** Dark slate navy sidebar (`#191A1C`) with crisp gold active indicators, streamlined summary cards, and clean data tables.

---

## 6. Commercial & Scope Control

* **Agreed Budget:** ₹12,000 (Fixed).
* **Agreed Deadline:** **1 December 2026** (Maintained).
* **Backend Additions:** **None**. All improvements are executed within existing Next.js frontend components, Tailwind utility classes, and existing API endpoints (`/api/v1/catalogue`, `/api/v1/contact`, `/api/v1/auth/*`).
* **Boundary Safeguards:** Zero retail cart, zero payment gateways, zero fake testimonials or statistics.
