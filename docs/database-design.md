# Database Design — Basistra Rishi Banshawali

## Core Architectural Principles

1. **Relational Adjacency Model:** Every individual is an independent row in `persons` with a UUID primary key (`id`) and a self-referencing `parent_id` UUID foreign key.
2. **Unlimited Generations:** The schema supports arbitrary generational depth (starting at Generation 19 with Sirapati Rishi, Generation 20 with his six children, Generations 21–22 from archival import, and Generations 23+ via submissions) without schema changes or nested JSON blobs.
3. **Bansha Number as Text:** Family-assigned Bansha numbers are stored as `text` (`bansha_number`) and are **never** used as database primary keys or foreign keys.
4. **Public/Private Separation:** Public biographical data lives in `persons`; sensitive contact details live in `person_private_details` with strict admin-only RLS.
5. **Auditability:** All administrative approvals and modifications are recorded in `audit_logs`.

## Planned Core Entities

### 1. `persons`
Canonical record for every approved (or archived) family member.
- `id` (`uuid`, PK) — Immutable database identity.
- `bansha_number` (`text`, nullable) — Family-assigned Bansha identifier.
- `generation_number` (`integer`, not null) — Generation index (e.g., `19` for Sirapati Rishi).
- `parent_id` (`uuid`, nullable, FK -> `persons.id`) — Biological or designated lineage parent.
- `full_name` (`text`, not null)
- `birth_date` (`date` or `text`, nullable) — See `open-decisions.md` regarding calendar/unknown dates.
- `birth_date_precision` (`text`, not null, default `'unknown'`) — `'exact' | 'year' | 'approximate' | 'unknown'`.
- `is_living` (`boolean`, nullable)
- `photo_path` (`text`, nullable) — Object path in approved public photo storage.
- `biography_summary` (`text`, nullable)
- `approval_status` (`text`, not null) — `'pending' | 'approved' | 'rejected' | 'archived'`.
- `created_at`, `updated_at` (`timestamptz`)

**Key Constraints & Indexes:**
- Index on `(parent_id)` for fast tree traversal.
- Index on `(generation_number)` for generation filtering.
- Check constraint preventing self-parenting (`id <> parent_id`).

### 2. `person_private_details`
Sensitive contact and administrative notes separated from public queries.
- `person_id` (`uuid`, PK, FK -> `persons.id` ON DELETE CASCADE)
- `email` (`text`, nullable)
- `phone` (`text`, nullable)
- `current_location` (`text`, nullable)
- `notes` (`text`, nullable)
- `updated_at` (`timestamptz`)

### 3. `submissions`
Tracks descendant registration requests submitted via `/contribute`.
- `id` (`uuid`, PK)
- `submitter_name` (`text`, not null)
- `submitter_email` (`text`, not null)
- `submitter_phone` (`text`, nullable)
- `target_parent_person_id` (`uuid`, nullable, FK -> `persons.id`) — Existing approved ancestor where the submitted branch attaches.
- `status` (`text`, not null) — `'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected'`.
- `reviewer_notes` (`text`, nullable)
- `reviewed_by` (`uuid`, nullable, FK -> `admin_users.id`)
- `reviewed_at` (`timestamptz`, nullable)
- `created_at`, `updated_at` (`timestamptz`)

### 4. `submission_members`
One or more proposed descendants within a submission.
- `id` (`uuid`, PK)
- `submission_id` (`uuid`, not null, FK -> `submissions.id` ON DELETE CASCADE)
- `parent_person_id` (`uuid`, nullable, FK -> `persons.id`) — Parent if already in `persons`.
- `parent_submission_member_id` (`uuid`, nullable, FK -> `submission_members.id`) — Parent if also newly submitted in the same batch (multi-generation submission).
- `full_name` (`text`, not null)
- `generation_number` (`integer`, nullable)
- `birth_date` (`text`, nullable)
- `birth_date_precision` (`text`, not null, default `'unknown'`)
- `pending_photo_path` (`text`, nullable)
- `supporting_document_path` (`text`, nullable)
- `contact_email` (`text`, nullable)
- `contact_phone` (`text`, nullable)
- `created_at` (`timestamptz`)

### 5. `admin_users`
Authorized archive administrators linked to Supabase Auth.
- `id` (`uuid`, PK)
- `auth_user_id` (`uuid`, unique, not null) — References `auth.users(id)`.
- `role` (`text`, not null) — `'reviewer' | 'editor' | 'super_admin'`.
- `display_name` (`text`, not null)
- `is_active` (`boolean`, not null, default `true`)
- `created_at` (`timestamptz`)

### 6. `audit_logs`
Append-only administrative modification history.
- `id` (`uuid`, PK)
- `actor_admin_id` (`uuid`, nullable, FK -> `admin_users.id`)
- `entity_type` (`text`, not null)
- `entity_id` (`uuid`, not null)
- `action` (`text`, not null)
- `changes` (`jsonb`, nullable)
- `created_at` (`timestamptz`, not null)
