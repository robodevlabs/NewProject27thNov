# Architecture — Basistra Rishi Banshawali

## Overview

**Basistra Rishi Banshawali** is a serverless, long-term digital genealogy platform built with **Astro**, **React**, **TypeScript**, **Tailwind CSS**, and **Supabase**.

- **Astro** renders the public archival pages, layouts, and route structure with minimal JavaScript overhead.
- **React** powers interactive islands (navigation drawer, future family-tree explorer, multi-step descendant registration, and administrative review tools).
- **Supabase** provides PostgreSQL storage, Row Level Security (RLS), authentication, private/public object storage, and Edge Functions for privileged workflows (such as approving submissions and writing audit logs).

There is no separate backend server (e.g., Express, NestJS, Laravel, or Django).

## Layering & Separation of Concerns

| Layer | Location | Responsibility |
| --- | --- | --- |
| Routes & Pages | `src/pages/` | Public and administrative route entry points |
| Layouts | `src/layouts/` | Shared document shell, public chrome, admin chrome |
| UI Components | `src/components/` | Accessible primitives (`ui/`) and domain components |
| Services | `src/services/` | Data-access and storage abstractions (`persons`, `submissions`, `storage`) |
| Validation & Schemas | `src/schemas/`, `src/lib/validation/` | Zod schemas shared across forms and service boundaries |
| Configuration & Clients | `src/lib/config/`, `src/lib/supabase/` | Environment validation and Supabase client initialization |
| Types & Constants | `src/types/`, `src/constants/` | Strict TypeScript contracts and route/site constants |

Presentation components must never embed raw database queries; all data access flows through `src/services/`.

## Security & Permission Model

All data access is governed by **Supabase Row Level Security (RLS)** and Supabase Auth:

1. **Public Visitors (Anonymous)**
   - Can read `persons` where `approval_status = 'approved'`.
   - Can read approved public profile photographs from the `public-member-photos` bucket.
   - Cannot read `person_private_details`, `submissions`, `submission_members`, `admin_users`, or `audit_logs`.
   - Cannot modify any approved family record.

2. **Submitters (Descendant Contributors)**
   - Can create `submissions` and `submission_members` rows (via validated service / Edge Function flow).
   - Can upload pending member photographs to `pending-member-photos` and supporting documents to `private-supporting-documents` (write-only / non-public).
   - Cannot read other people's submissions or private details, and cannot approve or modify `persons`.

3. **Administrators (`admin_users` with `is_active = true`)**
   - Authenticated via Supabase Auth and verified against `admin_users` in RLS policies.
   - Can read `person_private_details`, `submissions`, `submission_members`, and `audit_logs`.
   - Can generate short-lived signed URLs for pending photographs and supporting documents.
   - Can approve, reject, or update records through controlled workflows that record every administrative change in `audit_logs`.

The browser only ever receives `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Secret/service-role keys are strictly excluded from client code.

## Storage Architecture

Media operations are isolated inside `src/services/storage.service.ts` behind three logical buckets:

- `public-member-photos` — Publicly readable photographs for approved profiles.
- `pending-member-photos` — Private photographs attached to unapproved submissions.
- `private-supporting-documents` — Private verification documents accessible only via short-lived signed URLs for authorized administrators.

Isolating storage behind `storage.service.ts` allows migrating media hosting to Cloudflare Images or Cloudflare R2 in the future without rewriting UI or genealogy domain logic.
