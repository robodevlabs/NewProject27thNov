# Project Summary — Basistra Rishi Bamsawali

> Agent onboarding document. Read this before changing code. It describes what exists, what is real vs. demo, how the pieces fit, and what is still missing.
>
> Last verified: 2026-11-30 · branch `main` · commit `a9b18cd` · working tree clean.

---

## 1. What this project is

A digital genealogy / family-archive website for the **Basistra Rishi Bamsawali** lineage, built with **RoboDev Labs**. The archive starts at **Sirapati Rishi (Generation 19)**, whose six children form six ancestral branches in Generation 20. The long-term goals are:

1. Preserve lineage records and history publicly.
2. Let descendants register missing generations.
3. Let administrators review, approve, edit, and audit records.

It is a **serverless frontend + Supabase** application. There is no custom backend server.

**Stack**

| Layer | Choice |
| --- | --- |
| Framework | Astro 7 (`output` default = static, no SSR adapter) |
| Interactive islands | React 19 islands (`client:load`) |
| Language | TypeScript strict + `noUncheckedIndexedAccess` |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite`, custom design tokens |
| Components | shadcn/ui-style local primitives in `src/components/ui/` |
| Icons | `lucide-react` |
| Tree visualization | `@xyflow/react` (React Flow) |
| Forms / validation | React Hook Form + Zod 4 (schemas exist; wizard mostly uses local state) |
| Backend | Supabase Postgres, Auth, RLS, Storage |
| i18n | Custom English/Nepali dictionary + `useLanguage()` hook |

**Commands**

```bash
npm install
npm run dev        # Astro dev server (http://localhost:4321)
npm run check      # astro check + tsc --noEmit
npm run typecheck  # tsc only
npm run build      # static build to dist/
npm run preview
```

**Current health:** `npm run check` → **0 errors**, 6 hints (unused variables, deprecated `React.FormEvent`, unused `t`). `dist/` exists but is **stale** (built 2026-11-28; latest commits are 2026-11-30) and is gitignored.

---

## 2. High-level status

### Done / working

- Astro + React + Tailwind project scaffold, strict TypeScript, path alias `@/* → src/*`.
- Brand design system: 7-color heritage palette, global styles, reusable UI primitives.
- Public marketing/history pages, responsive navbar/footer, EN/NE language switch.
- Interactive family-tree explorer (desktop React Flow canvas + mobile vertical tree), search, generation filter, branch filter, ancestry breadcrumb, expandable branches.
- Demo member profile pages for every demo member (`getStaticPaths`).
- Five-step descendant contribution wizard with validation, lineage chain preview, review screen, and Supabase submission write.
- Complete Supabase SQL schema + indexes + triggers + RLS + three storage buckets.
- Phase-4 admin SQL RPCs: dashboard stats, status transitions, atomic approval, member update, archive, audit logging.
- Admin portal: sign-in, session/profile verification, dashboard overview, submissions list + detail/review actions, members directory + edit form, activity log, settings; skeleton loaders added.
- English and Nepali UI dictionaries; Devanagari numeral and generation-header formatting.
- Architecture / database / roadmap / open-decisions docs.

### Partial / important caveats

- **All public archive pages use hardcoded demo data**, not Supabase. `persons.service.ts` exists but is unused.
- **Contribution wizard uses demo members for ancestor selection**, then writes submissions to Supabase. Demo IDs are not UUIDs, so the chosen anchor is sent as `null`.
- **Admin family tree is the same demo explorer** — it does not read live `persons`.
- **No file-upload UI** although storage buckets, storage service, and DB path fields exist.
- **Admin security is client-side only** (no server middleware / SSR guard). Real protection comes from Supabase Auth + RLS.
- **No historical data import**; `supabase/seed.sql` is an explicit placeholder.
- **No tests** (unit, integration, or E2E).
- **`dist/` is outdated**; rebuild before deploying.

### Not implemented

- Real approved-person data loading on public pages / profiles.
- Dynamic `persons.service.ts`-backed profile routing (requires SSR adapter or static generation from data).
- Photo/document upload + signed URL handling in the contribute and admin flows.
- Admin user management UI (provisioning is manual via Supabase dashboard/SQL).
- Supabase Edge Function (approval was implemented as a transactional SQL RPC instead).
- Deployment configuration (hosting, adapter, CI).

---

## 3. Repository map

```text
NewProject27thNov/
├── astro.config.mjs              # React integration + Tailwind Vite plugin
├── package.json                  # scripts + dependencies
├── tsconfig.json                 # Astro strict + @/* alias
├── summary.md                    # this file
├── README.md
├── docs/
│   ├── architecture.md           # intended layering/security (partly aspirational)
│   ├── database-design.md        # intended schema (slightly behind migrations)
│   ├── implementation-roadmap.md # phase plan (status labels are stale)
│   └── open-decisions.md         # unresolved product/data decisions
├── public/
│   ├── favicon.svg
│   └── images/oldman.png         # shared placeholder portrait
├── supabase/
│   ├── config.toml               # local CLI config, auth signup disabled
│   ├── seed.sql                  # placeholder only, no data
│   └── migrations/
│       ├── 20261130000001_create_genealogy_schema.sql
│       ├── 20261130000002_phase4_admin_workflow_and_rpcs.sql
│       └── 20261130000003_revoke_anon_rpc_execute.sql
└── src/
    ├── constants/                # routes.ts, site.ts
    ├── data/
    │   ├── demo-family.ts        # 37 demo members, generations 19–26
    │   ├── demo-submissions.ts   # unused demo submission fixtures
    │   └── translations/         # en.ts, ne.ts
    ├── hooks/                    # use-language, use-admin-auth, useSupabaseStatus
    ├── layouts/                  # BaseLayout, PublicLayout, AdminLayout
    ├── lib/
    │   ├── config/env.ts         # Zod env validation + committed fallbacks
    │   ├── supabase/client.ts    # singleton browser client
    │   └── utils/cn.ts
    ├── pages/                    # public + admin routes
    ├── schemas/                  # Zod person/submission schemas
    ├── services/                 # persons, submissions, admin, storage
    ├── styles/                   # global.css, tokens.css
    ├── types/                    # database.ts, genealogy.ts
    └── components/
        ├── admin/                # Admin* views + skeletons
        ├── family-tree/          # explorer, React Flow nodes, layout
        ├── history/              # HomePageView, HistoryPageView
        ├── layout/               # navbar/footer/AdminShell (+ legacy Astro chrome)
        ├── member/               # MemberProfileView
        ├── navigation/           # LanguageSwitch
        ├── registration/         # 5 wizard steps + types
        └── ui/                   # button, card, input, label, badge, separator
```

---

## 4. Routes

### Public

| Route | File | Data source | Notes |
| --- | --- | --- | --- |
| `/` | `src/pages/index.astro` | Demo data | Home hero, Sirapati intro, six branches, generational overview |
| `/history` | `src/pages/history/index.astro` | Demo + translation strings | History narrative, six children, placeholder timeline |
| `/family-tree` | `src/pages/family-tree/index.astro` | Demo data | Full-screen explorer; uses `BaseLayout`, supports `?branch=1..6` and `?focus=<demoId>` |
| `/family-tree/[id]` | `src/pages/family-tree/[id].astro` | Demo data | `getStaticPaths` over all demo IDs; profile with lineage, contact visibility labels, descendants |
| `/contribute` | `src/pages/contribute/index.astro` | Demo for ancestor tree; writes to Supabase | Five-step wizard |
| `/admin/sign-in` | `src/pages/admin/sign-in.astro` | Supabase Auth | Redirects signed-in admins to `/admin` |
| `/admin` | `src/pages/admin/index.astro` | Supabase | Overview stats, recent submissions/audit logs |
| `/admin/submissions` | `src/pages/admin/submissions.astro` | Supabase | Search, status tabs, pagination |
| `/admin/submissions/detail?id=` | `src/pages/admin/submissions/detail.astro` | Supabase | Review, edit members, approve/correct/reject |
| `/admin/members` | `src/pages/admin/members.astro` | Supabase | Search, generation filter, edit/archive |
| `/admin/members/detail?id=` | `src/pages/admin/members/detail.astro` | Supabase | Edit public + private fields |
| `/admin/family-tree` | `src/pages/admin/family-tree.astro` | Demo data | Wraps `FamilyTreeExplorer` inside `AdminShell` |
| `/admin/activity` | `src/pages/admin/activity.astro` | Supabase | Audit log table + action filter |
| `/admin/settings` | `src/pages/admin/settings.astro` | Supabase session | Profile/language/platform/provisioning info |

All admin detail pages use **query-string IDs** (`?id=`), not Astro dynamic route params. All pages are pre-rendered static shells; data loading happens in the browser.

---

## 5. Backend / database

### Tables (`supabase/migrations/...001` + `...002`)

| Table | Purpose / key columns |
| --- | --- |
| `public.persons` | Canonical approved family members. `id`, `bansha_number` (unique text), `generation_number`, `parent_id` self-FK, `full_name`, `full_name_ne`, `birth_date` (text), `birth_date_precision`, `death_date`, `is_living`, `photo_path`, `biography_summary(_ne)`, `branch_index`, `gender`, `occupation`, `approval_status`, timestamps. |
| `public.person_private_details` | 1:1 sensitive contact data: email, phone, secondary phone, location, permanent address, notes. Admin-only. |
| `public.admin_users` | Admin allow-list linked to `auth.users`: role `reviewer | editor | super_admin`, display name, active flag. |
| `public.submissions` | Descendant registration batches: submitter info, target parent person, status, reviewer notes, correction/rejection fields, reviewer/timestamps. |
| `public.submission_members` | Proposed members inside a submission: name(s), generation, birth info, photo/document paths, contacts, Bamsa, gender, living flag, biography, notes, updater. |
| `public.audit_logs` | Append-only trail: actor admin, entity type/id, action, description, JSONB changes, timestamp. |

Status values: `persons.approval_status ∈ {pending, approved, rejected, archived}`; `submissions.status ∈ {draft, submitted, under_review, correction_requested, approved, rejected}`.

Indexes exist for parent traversal, approved/generation lookup, submission status/list, member relationships, active admin auth, audit queries.

### RPCs (`...002`, execute revoked from `anon` in `...003`)

| RPC | Who | Behavior |
| --- | --- | --- |
| `get_current_admin_profile()` | authenticated | Returns active admin row for `auth.uid()`. |
| `get_admin_dashboard_stats()` | active admin | Aggregated approved count, generation range, submission counts. |
| `transition_submission_status(id, status, reason)` | active admin | Allows `under_review`, `correction_requested`, `rejected`; requires reason for correction/reject; writes audit log. Blocks transitions away from approved/rejected. |
| `approve_submission(id, notes)` | active admin | Locks submission; validates ≥1 member; derives anchor from `target_parent_person_id` or first member's `parent_person_id`; requires anchor to be approved if approved persons exist; sorts members by generation; requires contiguous generations from anchor; rejects duplicate Bamsa; inserts `persons` + `person_private_details`; marks submission approved; writes audit log. |
| `update_person_admin(id, person_patch, private_patch)` | editor / super_admin | Validates Bamsa uniqueness and self-parent; updates person + upserts private details; audit action `person_edited` or `relationship_changed`. |
| `archive_person_admin(id, reason)` | editor / super_admin | Refuses if active descendants exist; sets `approval_status='archived'`; writes audit log. |

There is also a trigger on new submissions that writes a `submission_received` audit row.

### RLS summary

- **Anon/public:** read only `persons.approval_status='approved'`; read `public-member-photos`; insert `submissions` with `status='submitted'` and no review fields; insert any `submission_members`; insert into pending/private storage buckets.
- **Authenticated admin (verified via `private.is_active_admin()`):** read all persons/private details/submissions/members/audit logs; read private storage; insert/update according to role.
- **Editors/super admins:** insert/update persons and private details; upload public photos; archive/update.
- **Super admins:** delete persons, submissions, admins, private details.
- **Audit logs:** admin read + insert only (no update/delete policies).
- `private.is_active_admin(required_roles text[])` is `SECURITY DEFINER` with `search_path=''`, checking `admin_users` against `auth.uid()`.

### Storage buckets

| Bucket | Public | Limit | Notes |
| --- | --- | --- | --- |
| `public-member-photos` | yes | 5 MB | jpeg/png/webp; public read; editor/super admin write |
| `pending-member-photos` | no | 5 MB | public can upload; admins read/delete |
| `private-supporting-documents` | no | 10 MB | jpeg/png/webp/pdf; public can upload; admins read/delete |

`src/services/storage.service.ts` wraps upload, public URL, and signed URL creation, but **is not called anywhere yet**.

### Supabase config / setup

- Local `supabase/config.toml`: Postgres 15, API 54321, DB 54322, Studio 54323, auth signup **disabled**, site URL `http://localhost:4321`.
- Apply migrations in order. Remote project is pre-created (see fallback config below); migrations may or may not already be applied — verify before changing schema.
- Admin provisioning is manual: create a Supabase Auth user, then insert into `admin_users` with matching `auth_user_id` and a role.

---

## 6. Frontend architecture and conventions

### Layering

- Pages are thin Astro wrappers; visual/interactive logic lives in React views.
- `src/services/*` is the only place that talks to Supabase. Keep raw queries out of components.
- `src/types/database.ts` is the hand-maintained Supabase `Database` type. Update it whenever schema changes, then run `npm run check`.
- `src/types/genealogy.ts` exports row aliases and composite view models.
- `src/schemas/*` holds Zod contracts used by services/forms.
- Route strings are centralized in `src/constants/routes.ts`; site metadata in `src/constants/site.ts`.

### Layouts

- `BaseLayout.astro`: `<head>`, Google fonts (Inter + Noto Sans Devanagari), skip link, global CSS.
- `PublicLayout.astro`: navbar + `<main>` + footer; used by home/history/contribute/profile.
- `AdminLayout.astro`: only `BaseLayout` with client routing enabled; each admin view supplies `AdminShell`.
- `AdminShell.tsx`: auth guard, top bar, sidebar/drawer, language switch, sign-out, skeleton while auth resolves.

### Auth flow (`src/hooks/use-admin-auth.ts`)

1. Read Supabase session.
2. Call `get_current_admin_profile()`.
3. If no active admin row → sign out and redirect to `/admin/sign-in`.
4. Cache profile in `sessionStorage` for 5 minutes (`banshawali_admin_profile_v1`).
5. `AdminShell` redirects unauthenticated users; `AdminLoginView` redirects signed-in admins to `/admin`.

This is a **client-side UX guard only**; RLS is the real authorization boundary.

### i18n (`src/hooks/use-language.ts`)

- Language stored in `localStorage` under `brb_language` (`en` | `ne`).
- Static pages are built in English. A pre-paint script in `BaseLayout.astro` sets `<html lang>` and, for Nepali, marks `data-language-pending="ne"`; CSS hides `astro-island[ssr]` and shows a loader until Astro removes the `ssr` attribute after hydration. `useLanguage` applies the stored language in a layout effect, before paint. Preserve this guard unless the site moves to SSR/cookie-based language rendering.
- Cross-island sync via custom event `brb:language-change` + `storage` event.
- `t` is the current dictionary object; `formatLocaleNumber` converts digits to Devanagari for Nepali; `formatGenerationHeader` produces “19th Generation” / “१९ औं पुस्ता”.
- Dictionaries: `src/data/translations/en.ts` is the source shape; `ne.ts` must satisfy `TranslationDictionary` (deep-loosened strings).
- Prefer adding strings to both dictionaries. Some admin labels are currently hardcoded English (see gaps).

### Styling

- Seven tokens only (`src/styles/tokens.css`): primary `#243447`, accent `#B28B50`, background `#F6F3EC`, surface `#FFFFFF`, text `#252525`, muted `#707780`, border `#E4DED2`.
- Tailwind theme exposes `brand-*` colors plus `archive-*` compatibility aliases.
- `cn()` merges Tailwind classes; UI primitives live in `src/components/ui/`.
- Skeleton shimmer classes and reduced-motion handling are in `global.css`.

---

## 7. Critical distinction: demo data vs. live data

This is the single most important thing to understand before editing.

### Demo data

`src/data/demo-family.ts` contains **37 fictional members** across generations 19–26:

| Generation | Count |
| --- | --- |
| 19 | 1 (Sirapati Rishi, real root name) |
| 20 | 6 branches (`Ramesh`, `Suresh`, `Mahesh`, `Ganesh`, `Dinesh`, `Naresh`, all marked Demo) |
| 21 | 8 |
| 22 | 8 |
| 23 | 5 |
| 24 | 4 |
| 25 | 3 |
| 26 | 2 |

- Every Gen 20–26 record is explicitly a placeholder (`isDemoPlaceholder: true`, names containing “(Demo)”/“(नमुना)”) and uses `/images/oldman.png`.
- IDs are readable strings (`gen19-sirapati`, `gen20-son-a`, `gen25-201`, …), **not UUIDs**.
- Helper API: `getDemoMemberById`, `getDemoChildren`, `getDemoAncestryPath`, `getDemoDescendantCount`, `getMemberBranchIndex`, `getMemberDisplayName`, `getMemberInitials`, plus `ROOT_ANCESTOR_ID`.
- Consumers: every public page, `MemberProfileView`, `FamilyTreeExplorer`, all registration steps, admin family tree.
- `src/data/demo-submissions.ts` exists but is **not imported anywhere**.

### Live data

- Admin dashboard/list/detail/activity/settings read/write Supabase through `src/services/admin.service.ts`.
- Public contribution writes `submissions` + `submission_members` through `submissions.service.ts`.
- `persons.service.ts` can read approved persons and private details, but **no component uses it**.
- `storage.service.ts` is unused.

### Environment trap

`src/lib/config/env.ts` contains committed fallback values for `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_PUBLISHABLE_KEY`:

```ts
const FALLBACK_SUPABASE_URL = 'https://<project>.supabase.co';
const FALLBACK_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_...';
```

Consequences:

- `isSupabaseConfigured()` effectively always returns `true`.
- `/contribute` therefore attempts a real Supabase insert even with no `.env` file.
- The publishable key is intended to be browser-safe and RLS-protected, but the deployment is hard-wired to that Supabase project unless `PUBLIC_SUPABASE_*` env vars override it.
- `.env.local` exists locally and is gitignored. `.env.example` and README say `.env`; Astro accepts `.env.local`, so the docs are slightly inconsistent.
- **Never add a service-role/secret key anywhere under `PUBLIC_*` or in client code.**

---

## 8. User flows

### A. Public visitor

1. `/` → hero, six branch cards (link to `/family-tree?branch=N`), generational overview.
2. `/history` → narrative, Sirapati profile placeholder, six children, timeline.
3. `/family-tree` → desktop React Flow canvas / mobile expandable tree; search, generation filter, branch focus, ancestry breadcrumb; node click opens profile, +/- expands.
4. `/family-tree/[id]` → profile sections: personal, contact/visibility, family, lineage/descendants, additional info; back-links preserve `?focus=`.
5. All of the above use demo data and show “Demonstration Preview” disclaimers.

### B. Descendant contribution (`/contribute`)

Five steps, local React state; validation at each step:

1. **Branch** — choose one of the six Gen-20 demo branches.
2. **Existing ancestors** — cascading selects descend through demo children; confirm latest recorded ancestor. If the selected branch has Gen-21 children, a Gen-21 selection is required.
3. **Missing generations** — starts with one draft generation directly below the anchor; add/remove generations; each row is “child of” the previous one.
4. **Personal details** — per-generation English/Nepali name, birth date + precision, living status; one applicant email/phone. Requires every full name ≥2 chars and a valid email.
5. **Review & submit** — reviews lineage chain, new members, contact; submit calls `createSubmission`.

Submission mapping (current):

- `submitterName` = last/newest member's name (the applicant).
- `submitterEmail/Phone` = applicant contact.
- `targetParentPersonId` = anchor ID **only if it matches a UUID regex**, otherwise `null` (all demo anchors are non-UUID → always `null`).
- Each member: `fullName`, `generationNumber`, `birthDate`, `birthDatePrecision`; first member gets `parentPersonId = targetParentUuid`, others `null`; applicant gets contact fields.
- **Not sent:** `fullNameNe`, `livingStatus`, `notes`, `banshaNumber`, `gender`, photo/document paths.
- The service inserts `submissions` without `.select()` so anon does not need SELECT permission, then inserts member rows.

Success screen shows a reference ID (first 8 chars). If Supabase is unreachable the UI shows an error; there is no offline/demo-success fallback because `isSupabaseConfigured()` is always true.

### C. Admin

1. Sign in with Supabase email/password at `/admin/sign-in`.
2. `get_current_admin_profile()` must return an active `admin_users` row; otherwise signed out with “not admin” error.
3. Overview loads stats + recent submissions/audit logs via RPC/queries.
4. Submissions list: search (debounced), status tabs, server-side pagination.
5. Submission detail: validation warnings (missing generation, gaps, wrong first generation), inline member editing, “Mark Under Review”, “Request Correction”, “Reject”, “Approve”. Approval uses the atomic RPC.
6. Members list: search, generation filter, edit link, archive with confirm + reason.
7. Member edit: public fields (name, Bamsa, dates, gender, occupation, biography, living) + private contact fields; save via `update_person_admin`.
8. Activity: audit trail table, paginated, action filter; entity links to submission/member detail.
9. Settings: read-only profile/role, language switch, platform info, provisioning instructions.

---

## 9. Known gaps, bugs, and risks

Ordered roughly by impact. File references are starting points.

1. **Public site is demo-only.** `persons.service.ts` is unused; `/family-tree/[id]` static paths come from demo IDs. Real Supabase IDs would 404 unless the route is changed to SSR/dynamic or static-generated from live data. See open decision #4.
2. **Contribution anchor is always null.** Demo branch IDs fail the UUID check in `ContributePageView.tsx`, so `target_parent_person_id` is null. If any approved persons exist, `approve_submission()` raises “approved existing parent ancestor is required”, making such submissions unapprovable. This must be fixed when wiring the wizard to live persons.
3. **Submission relationship data is lossy.** `submissions.service.ts` does not persist `full_name_ne`, `livingStatus`, `bansha_number`, gender, biography, notes, or member parent links (`parent_submission_member_id`). Approval ignores the submitted parent fields and simply chains members in generation order. Any non-linear or sibling submission will be flattened.
4. **No uploads.** Storage service and paths exist but no form collects photos/documents; admin review cannot display pending media.
5. **Admin auth is client-only.** No Astro middleware, SSR guard, or route protection; static admin HTML is public, though data stays protected by RLS. Acceptable only if RLS is trusted and verified.
6. **Admin family tree is demo data.** It is not a live administrative view despite the label.
7. **Audit action mismatch.** `AdminActivityView.tsx` filters on `person_updated`, but the RPC writes `person_edited` and `relationship_changed`; both are missing from the filter options.
8. **Permissive public insert policy.** `submission_members` allows anon inserts with `with check (true)`, so anyone can attach rows to a known/guessed submission ID. Tighten by validating submission ownership/existence or routing through an RPC.
9. **Docs are stale.** Roadmap says Phase 1 pending while schema/RLS exist; database doc claims a self-parent check constraint that is not in migration 001; architecture mentions an Edge Function while approval is a SQL RPC; open decisions remain unresolved even where code made implicit choices.
10. **Env/config trap.** Hardcoded Supabase fallback makes “configured” always true; `.env` vs `.env.local` docs mismatch; committed key ties app to one project.
11. **i18n gaps.** Several admin strings are hardcoded English (`Display Name`, `Email`, `Role`, `Admin Notes`, `Save`, `Cancel`, `Previous`, `Next`, `Review →`, validation warning text, etc.). `AdminSettingsView` is only partially localized.
12. **No tests.** No test runner configured; no fixture tests for RLS/RPC behavior.
13. **Archive is one-way in the UI.** Members list can archive; there is no restore/unarchive flow, and archived members are filtered out of default lists.
14. **Relationship validation is weak.** `update_person_admin` only prevents self-parenting; it does not prevent cycles, generation mismatches, or moving a node under its own descendant.
15. **Stale build.** `dist/` lacks the newly added admin activity/settings/detail routes; never deploy it as-is.
16. **Minor code health.** 6 check hints (unused state in `AdminMembersView`, unused `t` in `MemberProfileView`, deprecated `React.FormEvent`), and `AdminSubmissionsView` has a no-op `setLoadError(... ? false : false)`.
17. **Unused/legacy files.** `PublicHeader.astro`, `AdminHeader.astro`, `MobileNav.tsx`, `PublicFooter.astro`, `demo-submissions.ts`, `useSupabaseStatus.ts`, and all `ui/` primitives are currently unused. Do not assume they are wired in.
18. **Branch preservation on approval.** `approve_submission` copies `v_anchor_person.branch_index` to every inserted person; without an anchor it inserts `NULL`. Verify this matches intended branch semantics.

---

## 10. Recommended next work (priority order)

1. **Decide public data strategy.** Either add an SSR adapter and load `persons`/`persons/[id]` from Supabase, or generate static pages from an approved dataset. Update `persons.service.ts` consumers and remove demo-only assumptions.
2. **Wire the contribution wizard to live approved persons.** Load branches/ancestors from `persons.service.ts`, send real UUID anchors, and persist all collected fields (Nepali name, living status, Bamsa, notes).
3. **Harden submission writes.** Add a transactional RPC or Edge Function for create-submission + members, with proper relationship modeling and abuse protection; tighten `submission_members` insert policy.
4. **Add photo/document upload** using `storage.service.ts`; show signed URLs in admin review; move approved photos to `public-member-photos` on approval.
5. **Make the admin family tree live** (or clearly label it demo) and add archive/restore/link-to-profile controls.
6. **Add server-side route protection** if admin pages should not be publicly served.
7. **Fix audit action taxonomy** and localize remaining admin strings.
8. **Import verified Generations 19–22** into `seed.sql`/a data migration once family historians provide records; remove/flag demo placeholders.
9. **Add tests** for RLS policies and the RPC state machine; add a CI pipeline (`check` + `build`).
10. **Refresh docs** (`implementation-roadmap.md`, `database-design.md`, `open-decisions.md`) to match the implemented schema and UI.

---

## 11. Guidance for AI agents working here

- **Read this file and the relevant service/component before editing.** Much of the public UI looks finished but is demo-backed.
- **Never put Supabase queries in components.** Extend the relevant `src/services/*.ts` module.
- **When changing the schema:** add a new timestamped migration; never edit an applied migration in place. Update `src/types/database.ts` and `src/types/genealogy.ts`, then run `npm run check`.
- **When adding UI strings:** add to both `en.ts` and `ne.ts`; keep `ne.ts` structurally compatible with `TranslationDictionary`.
- **Use existing tokens and `cn()`.** Do not introduce arbitrary colors that break the 7-token palette. Use `brand-*` classes for new code.
- **Respect the demo/live boundary.** If you replace demo data, update every consumer listed in §7 and the `getStaticPaths` route.
- **Keep routes centralized** in `src/constants/routes.ts`.
- **Do not commit secrets.** Only `PUBLIC_SUPABASE_*` is browser-safe. Do not remove RLS or bypass it with a service-role key in client code.
- **Before finishing:** run `npm run check` (must stay at 0 errors); run `npm run build` if routes/SSR behavior changed. Rebuild `dist/` or leave it stale knowingly (it is gitignored).
- **Do not delete** `docs/`, migrations, or demo data without confirming intent; they document product decisions and pending historical content.

---

## 12. Quick glossary

| Term | Meaning |
| --- | --- |
| Bamsawali / Bamsa | Family lineage; `bansha_number` is a family-assigned identifier stored as text, never a DB key |
| Sirapati Rishi | Foundational ancestor, Generation 19 |
| Generation 19 | Starting generation of the digital archive |
| Generation 20 | Sirapati Rishi's six children; six primary branches (`branch_index` 1–6) |
| Branch | A lineage descending from one Gen-20 child; used for filtering and contribution |
| Contributor / submitter | Descendant submitting missing generations via `/contribute` |
| Reviewer / editor / super_admin | Admin roles; reviewer can review/transition, editor can edit/archive persons, super_admin can also delete/manage admins |
| Approval | Atomic RPC that promotes submission members into approved `persons` rows |

---

## 13. Most important files to open first

| Purpose | File |
| --- | --- |
| Env + Supabase client | `src/lib/config/env.ts`, `src/lib/supabase/client.ts` |
| DB contract | `src/types/database.ts`, `supabase/migrations/*` |
| Admin data access | `src/services/admin.service.ts` |
| Public data access (unused) | `src/services/persons.service.ts` |
| Submission write | `src/services/submissions.service.ts` |
| Demo dataset | `src/data/demo-family.ts` |
| Contribution flow | `src/components/registration/ContributePageView.tsx` |
| Tree explorer | `src/components/family-tree/FamilyTreeExplorer.tsx`, `tree-layout.ts` |
| Admin shell/auth | `src/components/layout/AdminShell.tsx`, `src/hooks/use-admin-auth.ts` |
| Admin review screen | `src/components/admin/AdminSubmissionDetailView.tsx` |
| Admin member editor | `src/components/admin/AdminMemberDetailView.tsx` |
| i18n | `src/data/translations/en.ts`, `ne.ts`, `src/hooks/use-language.ts` |
| Styling | `src/styles/tokens.css`, `src/styles/global.css` |
