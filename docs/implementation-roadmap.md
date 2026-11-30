# Implementation Roadmap — Basistra Rishi Banshawali

## Phase 0: Project Initialization (Completed)
- Initialize Astro, React, TypeScript (strict), Tailwind CSS, shadcn/ui-compatible primitives, and Lucide React.
- Establish folder structure, environment validation, Supabase client, service layer, storage abstraction, and route placeholders.
- Document architecture, database design, and open decisions.

## Phase 1: Database Schema, RLS & Historical Import
- Resolve open data-model decisions in `docs/open-decisions.md`.
- Author SQL migrations in `supabase/migrations/` for all core tables, constraints, indexes, and RLS policies.
- Configure Supabase Storage buckets (`public-member-photos`, `pending-member-photos`, `private-supporting-documents`) and storage RLS policies.
- Import verified family records for Generations 19–22 (starting with Sirapati Rishi and his six children).

## Phase 2: Public Archive & Interactive Family Tree
- Implement the historical narrative and verified media layout on `/history`.
- Build the interactive, mobile-first React family tree explorer on `/family-tree`.
- Implement individual member profile pages on `/family-tree/[id]` reading approved public records via `persons.service.ts`.

## Phase 3: Descendant Registration Workflow
- Build the guided multi-step registration wizard on `/contribute` using React Hook Form + Zod.
- Support ancestor search/selection, multi-generation member entry, and private photo/document uploads via `storage.service.ts`.

## Phase 4: Administrative Portal & Approval Workflow
- Implement Supabase Auth sign-in on `/admin/sign-in` with `admin_users` verification.
- Build `/admin`, `/admin/submissions`, `/admin/members`, and `/admin/family-tree`.
- Implement a Supabase Edge Function for atomic submission approval (promoting `submission_members` to `persons` + `person_private_details`, moving approved photos to `public-member-photos`, and writing `audit_logs`).

## Phase 5: Hardening & Future Enhancements
- Accessibility audit, performance tuning, and end-to-end verification.
- Optional migration of media storage from Supabase Storage to Cloudflare Images or Cloudflare R2 behind `storage.service.ts`.
