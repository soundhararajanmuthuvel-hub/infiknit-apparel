# InfiKnit Apparel: Brand Identity & Style Guide
**Source:** Salvaged from `https://infiknitapparel.in/` (Figma Vector Export `Infinit-Logo.pdf`, `logo.avif`, theme CSS)  
**Verification Date:** 24 November 2026  
**Status:** Approved Client Asset Reference  

---

## 1. Brand Mark & Logo Geometry

The official InfiKnit brand mark combines a continuous infinity loop (\(\infty\)) stylized into a sharp needle/textile apex at its upper center, symbolizing enduring knitwear craftsmanship and infinite customization possibilities.

```
       /\
      /  \
  (  /    \  )
   )(  /\  )(
  (  \/  \/  )
```

### Logo Anatomy
1. **The Emblem:**
   - **Main Loop:** Continuous ribbon forming an infinity sign with a rising triangle/peak.
   - **Primary Color:** Deep Slate Navy / Charcoal Black.
   - **Accent Element:** The lower right diagonal returning strand features a contrast **Warm Golden Ochre** tip, representing quality knit fiber / golden needle point.
2. **The Wordmark:**
   - Primary: **`I N F I K N I T`** (Uppercase, bold geometric sans-serif, wide kerning / tracking `0.25em`).
   - Secondary: **`A P P A R E L S`** (Uppercase, medium weight, extra-wide tracking `0.45em`).

### Asset References
- **Original Client Figma Vector PDF:** `docs/assets/Infinit-Logo.pdf` (MediaBox: `240x120pt`, High-res 1774x887 master render with alpha SMask).
- **Extracted High-Res Master:** `docs/assets/extracted_logo.jpg`
- **Web-Optimized AVIF:** `docs/assets/logo.avif`

---

## 2. Color Palette & Design Tokens

The brand palette is inspired by natural textile fibers, premium worsted wools, and industrial tailoring precision.

### Primary Brand Palette

| Token Name | Hex Code | RGB | Tailwind Utility | Role / Usage |
| :--- | :--- | :--- | :--- | :--- |
| **`brand-navy`** | `#191A1C` / `#2B303A` | `25, 26, 28` / `43, 48, 58` | `bg-brand-navy`, `text-brand-navy` | Primary brand color, dark surfaces, admin header, deep typography. |
| **`brand-gold`** | `#C59B4B` | `197, 155, 75` | `bg-brand-gold`, `text-brand-gold` | Primary accent, CTA highlights, active states, logo accent strand. |
| **`brand-gold-soft`** | `#E8D5B5` | `232, 213, 181` | `bg-brand-gold-soft` | Subtle badges, quotation highlights, pending status tints. |
| **`brand-canvas`** | `#FBFAF8` | `251, 250, 248` | `bg-brand-canvas` | Main website background, warm organic off-white / natural ivory. |
| **`brand-surface`** | `#FFFFFF` | `255, 255, 255` | `bg-white` | Card containers, modal backgrounds, input fields. |
| **`brand-surface-alt`**| `#F3F2EE` | `243, 242, 238` | `bg-brand-surface-alt` | Section dividers, table zebra stripes, tag chips. |
| **`brand-slate`** | `#686869` | `104, 104, 105` | `text-brand-slate` | Secondary text, specifications, timestamps, table column headers. |
| **`brand-border`** | `#E2DFD8` | `226, 223, 216` | `border-brand-border` | Subtle hairline borders, card frames. |

### Status & Feedback Tokens

| State | Background Tint | Border | Text |
| :--- | :--- | :--- | :--- |
| **Success / Approved** | `#ECFDF5` (`emerald-50`) | `#A7F3D0` (`emerald-200`) | `#065F46` (`emerald-800`) |
| **Warning / Action Needed** | `#FFFBEB` (`amber-50`) | `#FDE68A` (`amber-200`) | `#92400E` (`amber-800`) |
| **In Production** | `#EFF6FF` (`blue-50`) | `#BFDBFE` (`blue-200`) | `#1E40AF` (`blue-800`) |
| **Danger / Rejected** | `#FEF2F2` (`red-50`) | `#FECACA` (`red-200`) | `#991B1B` (`red-800`) |

---

## 3. Typography Hierarchy

The brand uses **Lato** (retained from the live site) paired with a clean modern geometric sans-serif for high-impact editorial headings.

- **Display & Headings:** `font-sans` (Lato / Inter with refined weights and letter-spacing).
- **Body & Captions:** `font-sans` (Lato, 400 regular, 500 medium, line-height 1.55).
- **Code / Reference / UTR / Order IDs:** `font-mono` (Consolas, Courier New, monospace, uppercase).

### Scale & Tracking Rules
- **H1 (Hero / Page Titles):** `text-3xl md:text-5xl font-semibold tracking-tight text-brand-navy`
- **H2 (Section Titles):** `text-2xl md:text-3xl font-medium tracking-normal text-brand-navy`
- **H3 (Card Headings):** `text-lg md:text-xl font-medium text-brand-navy`
- **Body (Regular):** `text-base text-brand-navy/90 leading-relaxed`
- **Metadata / Labels:** `text-xs uppercase tracking-wider text-brand-slate font-medium`

---

## 4. UI/UX & Editorial Standards

1. **Editorial B2B Aesthetic:**
   - Spacious white and ivory surfaces with dark charcoal typography.
   - High-contrast, sharp borders (`1px solid #E2DFD8`) rather than blurry drop shadows.
   - Strict avoidance of retail e-commerce gimmicks: **NO** flashing sale countdowns, **NO** consumer star ratings, **NO** aggressive popups.
2. **Admin ERP Surface Standards:**
   - Light theme throughout with white and soft-grey (`#F8F9FA`) workspaces.
   - **Dark navy navigation** (`#191A1C` sidebar / top bar) providing high contrast and visual stability.
   - Dense, professional data grids with sticky headers, sortable columns, inline status badges, and actionable row menus.
3. **Strict Visual Prohibitions:**
   - **NEVER** use glassmorphism, blur filters, glowing neon borders, or excessive animated gradients.
   - **NEVER** use Belluniform branding or another apparel client's assets.
   - **NEVER** invent marketing claims (e.g., "50 years of experience", "Zero carbon footprint") unless verified in writing by InfiKnit Apparel.
