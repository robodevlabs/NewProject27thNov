# Project Summary — Bhattarai Bamsa Sirapati Sakha

> Living project reference for **Bhattarai Bamsa Sirapati Sakha (भट्टराई वंश सिरपति शाखा)**. Summarizes everything implemented so far and what remains before production launch.
>
> Last updated: 2026-12-04 · branch `main`

---

## 1. Project Overview & Stack

A serverless genealogy and family-archive web application for **Bhattarai Bamsa Sirapati Sakha**, preserving the lineage from **Maharshi Basistha (Founding Gotra Progenitor)** and **Sirapati Rishi (Generation 19)** through his six ancestral branches (Generation 20) and modern descendants.

| Layer | Technology |
| --- | --- |
| Framework | Astro 7 (static output) + React 19 interactive islands (`client:load`) |
| Language | TypeScript (strict + `noUncheckedIndexedAccess`) |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`), custom 7-color heritage design tokens |
| Icons | `lucide-react` |
| Tree Visualization | `@xyflow/react` (React Flow) |
| Validation | Zod 4 + React Hook Form |
| Backend | Supabase (Postgres, Auth, Row Level Security, RPCs, Storage) |
| Bilingual i18n | Custom English (`en`) / Nepali (`ne`) dictionaries + `useLanguage()` hook |

**Commands**
```bash
npm install
npm run dev        # Astro dev server (http://localhost:4321)
npm run typecheck  # tsc --noEmit (passes with 0 errors)
npm run check      # astro check && tsc --noEmit
npm run build      # static build to dist/
npm run preview
```

---

## 2. Everything Completed So Far

### A. Brand Identity & Bilingual Support (`en` / `ne`)
- Updated website name across translations and Astro page metadata to **Bhattarai Bamsa Sirapati Sakha** / **भट्टराई वंश सिरपति शाखा** (`src/constants/site.ts`, `src/data/translations/en.ts`, `src/data/translations/ne.ts`, `AdminLayout.astro`, `src/pages/*`).
- Full English and Nepali translations with Devanagari numerals (`formatLocaleNumber`), generation headers (`formatGenerationHeader`), and traditional sibling position naming (`Eldest`, `Second`, ..., `Youngest` / `जेठो`, `माइलो`, `साइलो`, `काइलो`, `ठाइलो`, `अन्तरे`, `जन्तरे`, `खन्तरे`, `मन्तरे`, `कान्छो` via `formatSiblingPosition`).

### B. Navigation & Public Pages
- **Navbar (`src/components/layout/PublicNavbar.tsx`)**:
  - Desktop horizontal navigation + single `LanguageSwitch`.
  - Mobile **Facebook-style 4-tab navigation bar** (`Home`, `History`, `Family Tree`, `Contribute`) with icons, labels, and active bottom underline.
- **Home Page (`/`, `src/components/history/HomePageView.tsx`)**:
  - **Mobile-first Hero (`ArchivalLineageHero.tsx`)**: Interactive lineage index chart (showing branch names instead of numbers, clickable to open the family tree) and prominent **Explore the Family Tree** CTA shown first on mobile.
  - **Direct Registration Section (`#register-family`)**: Embedded 5-step registration wizard directly below the hero.
  - **Founding Ancestor Section (`FoundingAncestorSection.tsx`)**: Features 19th Generation Sirapati Rishi with `/images/basistharishi.jpg` portrait fallback.
  - **Archival Branch Directory (`AncestralBranchesDirectory.tsx`)**: Sibling-ordered 6 branches below the registration form (removed redundant Continuity Across Time section).
- **History Page (`/history`, `src/components/history/HistoryPageView.tsx`)**:
  - Dedicated **Founding Ancestor: Maharshi Basistha (Basistha Rishi)** narrative section with `/images/basistharishi.jpg`.
  - Sirapati Rishi (19th Generation) profile and sibling-ordered Generation 20 branches.
- **Family Tree Explorer (`/family-tree`, `src/components/family-tree/*`)**:
  - Live Supabase data via `listApprovedPersons()`.
  - Unified **React Flow graph** on both desktop (`176×248` nodes) and **compact mobile (`128×176` nodes)** (`tree-layout.ts`, `FamilyMemberNode.tsx`, `GenerationHeaderNode.tsx`, `DesktopFlowCanvas.tsx`).
  - Siblings arranged in ascending `sibling_order` (eldest to youngest).
  - Search by name, generation filter, branch filter (visible on mobile & desktop), ancestry breadcrumb bar, zoom/fit-to-screen controls, and duplicate language switcher removed.
- **Member Detail Page (`/family-tree/detail?id=...`, `src/components/member/MemberProfileView.tsx`)**:
  - Compact, clean mobile-first layout with large circular profile photo (no cover banner), generation & sibling position badges, 3-stat summary bar (**Generation**, **Direct Children**, **Total Descendants**), and **Explore Descendants in Tree** CTA.
  - Displays all recorded `persons` columns (`full_name`, `full_name_ne`, `generation_number`, `sibling_order` position, `branch_index`, `bansha_number`, `birth_date` + `birth_date_precision`, `death_date`, `is_living`, `gender`, `occupation`, `biography_summary`).
  - Displays `person_private_details` (`phone`, `secondary_phone`, `email`, `current_location`, `permanent_address`, `notes`) when accessible to signed-in administrators (strictly respecting RLS).
  - Interactive ancestry path, parent & sibling-ordered children cards, and collapsible descendant tree.
- **Registration Wizard (`/contribute` & `/#register-family`, `src/components/registration/*`)**:
  - 5-step descendant registration flow (`StepProgressBar`, `StepBranchSelect`, `StepAncestorSelect`, `StepMissingGenerations`, `StepPersonalDetails`, `StepReviewSubmit`).
  - Uses sibling position labels (instead of raw numbers) in branch selection and ancestor dropdowns.
  - Compact mobile-optimized spacing, 2-column branch grid, `h-10` mobile inputs/buttons, required phone validation, and direct submission to Supabase `submissions` + `submission_members`.

### C. Database Schema, Migrations & Sibling Order (`supabase/migrations/`)
1. `20261130000001_create_genealogy_schema.sql` — Core tables (`persons`, `person_private_details`, `admin_users`, `submissions`, `submission_members`, `audit_logs`), indexes, RLS policies, and 3 storage buckets.
2. `20261130000002_phase4_admin_workflow_and_rpcs.sql` — Admin dashboard stats, submission status transitions, atomic submission approval, member update/archive RPCs, and audit logging.
3. `20261130000003_revoke_anon_rpc_execute.sql` — Security hardening revoking `anon` execution on admin RPCs.
4. `20261203000001_phone_required_and_admin_create_person.sql` — Required phone enforcement and admin direct member creation RPC.
5. `20261203000002_allow_duplicate_bansha_numbers.sql` — Relaxes unique constraint to allow duplicate `bansha_number` where needed.
6. `20261203000003_add_sibling_order.sql` — Adds `sibling_order` (nullable integer, unique per parent), automatic next-order assignment, birth-date-based ordering suggestions, and atomic sibling reordering RPCs.

### D. Admin Portal (`/admin/*`)
- **Auth & Shell**: `/admin/sign-in`, `AdminShell.tsx`, `use-admin-auth` hook backed by Supabase Auth + `admin_users`.
- **Dashboard (`/admin`)**: Stats overview, recent submissions/activity, and dedicated **Add Family Member** quick action button.
- **Interactive Admin Tree (`/admin/family-tree`, `EditableAdminTree.tsx`, `SiblingOrderPanel.tsx`)**: Click nodes on the live family tree to view/edit members, add children directly, rearrange `sibling_order`, and confirm birth-date-based ordering suggestions.
- **Member & Submission Management**: `/admin/members`, `/admin/members/new`, `/admin/members/detail?id=`, `/admin/submissions`, `/admin/submissions/detail?id=`, `/admin/activity`, `/admin/settings`.

---

## 3. Remaining Tasks Before Production

### 1. Data Verification & Content Completeness
- [ ] **Confirm Generation 20 Sibling Order**: Verify and confirm the final `sibling_order` (1–6) of Sirapati Rishi's six children in the live Supabase database using the Admin Family Tree / `SiblingOrderPanel`.
- [ ] **Verify Historical Records & Photos**: Review all existing `persons` records, birth dates, Nepali names (`full_name_ne`), and biographies; upload approved portraits to `public-member-photos` where available.
- [ ] **Check `supabase/migrations` Parity**: Ensure all 7 migrations (especially `20261203000003_add_sibling_order.sql`) are applied on the production Supabase project.

### 2. Missing Feature Gaps
- [ ] **Photo & Document Upload UI**: `storage.service.ts` and storage buckets exist, but neither `/contribute` nor `/admin/members/detail` has a file-picker upload UI for member photos or verification documents yet.
- [ ] **Admin User Provisioning Documentation / UI**: Admin users are currently provisioned via Supabase Auth + `public.admin_users` SQL; ensure production admin accounts are created and test accounts removed.

### 3. Security & Anti-Abuse Hardening
- [ ] **Spam / Bot Protection on Public Registration**: Add Cloudflare Turnstile (or Supabase Captcha / rate limiting) on `/contribute` / `#register-family` to prevent automated spam submissions into `submissions`.
- [ ] **Environment Configuration Audit**: Confirm production `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set in the hosting platform environment (and verify `src/lib/config/env.ts` fallback behavior is intentional for static builds).
- [ ] **RLS & Storage Policy Audit**: Test as an unauthenticated (`anon`) user that `person_private_details`, `submissions`, `submission_members`, and `audit_logs` cannot be read publicly, and only `approved` `persons` are visible.

### 4. Build, SEO & Deployment Setup
- [ ] **Run Full `astro check` & `astro build` in CI/Deploy Environment**: Local Windows App Control policy blocks executing `astro` CLI binaries (`tsc --noEmit` passes cleanly); verify `npm run check` and `npm run build` succeed cleanly on the target CI/CD or hosting platform (Vercel, Netlify, or Cloudflare Pages).
- [ ] **SEO & Social Sharing Metadata**: Add Open Graph tags (`og:title`, `og:description`, `og:image`), canonical URLs, `robots.txt`, and `sitemap.xml` in `BaseLayout.astro`.
- [ ] **Hosting & Custom Domain**: Configure DNS, HTTPS, custom domain, and deploy the static `dist/` output.

### 5. QA & Testing
- [ ] **Automated Tests**: Add unit tests (e.g., `tree-layout.ts`, sibling position formatting, Zod schemas) and basic E2E smoke tests for `/`, `/family-tree`, `/contribute`, and `/admin`.
- [ ] **Cross-Device QA**: Test end-to-end on real mobile devices (Android Chrome & iOS Safari) for the Facebook-style mobile navbar, compact ReactFlow family tree pan/zoom, compact registration form submission, and admin approval flow.
