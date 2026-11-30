-- Basistra Rishi Banshawali: Core Genealogy Schema, RLS, Indexes & Storage
-- Applied to Supabase PostgreSQL

create schema if not exists private;

-- ============================================================================
-- 1. Core Tables
-- ============================================================================

create table public.persons (
  id uuid primary key default gen_random_uuid(),
  bansha_number text unique,
  generation_number integer not null check (generation_number >= 1),
  parent_id uuid references public.persons(id) on delete set null,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  full_name_ne text,
  birth_date text,
  birth_date_precision text not null default 'unknown'
    check (birth_date_precision in ('exact', 'year', 'approximate', 'unknown')),
  death_date text,
  is_living boolean,
  photo_path text,
  biography_summary text,
  biography_summary_ne text,
  branch_index integer check (branch_index is null or branch_index >= 1),
  approval_status text not null default 'pending'
    check (approval_status in ('pending', 'approved', 'rejected', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.person_private_details (
  person_id uuid primary key references public.persons(id) on delete cascade,
  email text,
  phone text,
  secondary_phone text,
  current_location text,
  permanent_address text,
  notes text,
  updated_at timestamptz not null default now()
);

create table public.admin_users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  role text not null check (role in ('reviewer', 'editor', 'super_admin')),
  display_name text not null check (char_length(trim(display_name)) >= 1),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  submitter_name text not null check (char_length(trim(submitter_name)) >= 2),
  submitter_email text not null,
  submitter_phone text,
  target_parent_person_id uuid references public.persons(id) on delete set null,
  status text not null default 'submitted'
    check (status in ('draft', 'submitted', 'under_review', 'approved', 'rejected')),
  reviewer_notes text,
  reviewed_by uuid references public.admin_users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.submission_members (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  parent_person_id uuid references public.persons(id) on delete set null,
  parent_submission_member_id uuid references public.submission_members(id) on delete set null,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  full_name_ne text,
  generation_number integer check (generation_number is null or generation_number >= 1),
  birth_date text,
  birth_date_precision text not null default 'unknown'
    check (birth_date_precision in ('exact', 'year', 'approximate', 'unknown')),
  pending_photo_path text,
  supporting_document_path text,
  contact_email text,
  contact_phone text,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_admin_id uuid references public.admin_users(id) on delete set null,
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  changes jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. Indexes
-- ============================================================================

create index idx_persons_parent_id on public.persons(parent_id);
create index idx_persons_approval_generation on public.persons(approval_status, generation_number, full_name);

create index idx_submissions_status_created_at on public.submissions(status, created_at desc);
create index idx_submissions_target_parent on public.submissions(target_parent_person_id);
create index idx_submissions_reviewed_by on public.submissions(reviewed_by);

create index idx_submission_members_submission_id on public.submission_members(submission_id);
create index idx_submission_members_parent_person_id on public.submission_members(parent_person_id);
create index idx_submission_members_parent_sub_member_id on public.submission_members(parent_submission_member_id);

create index idx_admin_users_active_auth on public.admin_users(auth_user_id) where is_active = true;

create index idx_audit_logs_entity on public.audit_logs(entity_type, entity_id, created_at desc);
create index idx_audit_logs_actor on public.audit_logs(actor_admin_id);

-- ============================================================================
-- 3. Trigger Functions & Triggers
-- ============================================================================

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_persons_updated_at
  before update on public.persons
  for each row execute function private.set_updated_at();

create trigger trg_person_private_details_updated_at
  before update on public.person_private_details
  for each row execute function private.set_updated_at();

create trigger trg_submissions_updated_at
  before update on public.submissions
  for each row execute function private.set_updated_at();

-- ============================================================================
-- 4. Security Helper Function (in non-exposed `private` schema)
-- ============================================================================

create or replace function private.is_active_admin(
  required_roles text[] default array['reviewer', 'editor', 'super_admin']
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where auth_user_id = (select auth.uid())
      and is_active = true
      and role = any(required_roles)
  );
$$;

-- ============================================================================
-- 5. Row Level Security (RLS)
-- ============================================================================

alter table public.persons enable row level security;
alter table public.person_private_details enable row level security;
alter table public.admin_users enable row level security;
alter table public.submissions enable row level security;
alter table public.submission_members enable row level security;
alter table public.audit_logs enable row level security;

-- persons
create policy "Public can read approved persons"
  on public.persons for select
  to anon, authenticated
  using (approval_status = 'approved');

create policy "Admins can read all persons"
  on public.persons for select
  to authenticated
  using ((select private.is_active_admin()));

create policy "Editors and super admins can insert persons"
  on public.persons for insert
  to authenticated
  with check ((select private.is_active_admin(array['editor', 'super_admin'])));

create policy "Editors and super admins can update persons"
  on public.persons for update
  to authenticated
  using ((select private.is_active_admin(array['editor', 'super_admin'])))
  with check ((select private.is_active_admin(array['editor', 'super_admin'])));

create policy "Super admins can delete persons"
  on public.persons for delete
  to authenticated
  using ((select private.is_active_admin(array['super_admin'])));

-- person_private_details
create policy "Admins can read private person details"
  on public.person_private_details for select
  to authenticated
  using ((select private.is_active_admin()));

create policy "Editors and super admins can insert private person details"
  on public.person_private_details for insert
  to authenticated
  with check ((select private.is_active_admin(array['editor', 'super_admin'])));

create policy "Editors and super admins can update private person details"
  on public.person_private_details for update
  to authenticated
  using ((select private.is_active_admin(array['editor', 'super_admin'])))
  with check ((select private.is_active_admin(array['editor', 'super_admin'])));

create policy "Super admins can delete private person details"
  on public.person_private_details for delete
  to authenticated
  using ((select private.is_active_admin(array['super_admin'])));

-- admin_users
create policy "Admins can read own record or super admins read all"
  on public.admin_users for select
  to authenticated
  using (
    auth_user_id = (select auth.uid())
    or (select private.is_active_admin(array['super_admin']))
  );

create policy "Super admins can insert admin users"
  on public.admin_users for insert
  to authenticated
  with check ((select private.is_active_admin(array['super_admin'])));

create policy "Super admins can update admin users"
  on public.admin_users for update
  to authenticated
  using ((select private.is_active_admin(array['super_admin'])))
  with check ((select private.is_active_admin(array['super_admin'])));

create policy "Super admins can delete admin users"
  on public.admin_users for delete
  to authenticated
  using ((select private.is_active_admin(array['super_admin'])));

-- submissions
create policy "Public can submit descendant registrations"
  on public.submissions for insert
  to anon, authenticated
  with check (
    status = 'submitted'
    and reviewed_by is null
    and reviewed_at is null
    and reviewer_notes is null
  );

create policy "Admins can read submissions"
  on public.submissions for select
  to authenticated
  using ((select private.is_active_admin()));

create policy "Admins can update submissions"
  on public.submissions for update
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

create policy "Super admins can delete submissions"
  on public.submissions for delete
  to authenticated
  using ((select private.is_active_admin(array['super_admin'])));

-- submission_members
create policy "Public can attach members to submissions"
  on public.submission_members for insert
  to anon, authenticated
  with check (true);

create policy "Admins can read submission members"
  on public.submission_members for select
  to authenticated
  using ((select private.is_active_admin()));

create policy "Admins can update submission members"
  on public.submission_members for update
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

create policy "Super admins can delete submission members"
  on public.submission_members for delete
  to authenticated
  using ((select private.is_active_admin(array['super_admin'])));

-- audit_logs (append-only)
create policy "Admins can read audit logs"
  on public.audit_logs for select
  to authenticated
  using ((select private.is_active_admin()));

create policy "Admins can insert audit logs"
  on public.audit_logs for insert
  to authenticated
  with check ((select private.is_active_admin()));

-- ============================================================================
-- 6. Storage Buckets & Policies
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-member-photos', 'public-member-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('pending-member-photos', 'pending-member-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('private-supporting-documents', 'private-supporting-documents', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

-- public-member-photos
create policy "Public can view approved member photos"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'public-member-photos');

create policy "Editors and super admins can upload public member photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'public-member-photos'
    and (select private.is_active_admin(array['editor', 'super_admin']))
  );

create policy "Editors and super admins can update public member photos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'public-member-photos'
    and (select private.is_active_admin(array['editor', 'super_admin']))
  )
  with check (
    bucket_id = 'public-member-photos'
    and (select private.is_active_admin(array['editor', 'super_admin']))
  );

create policy "Editors and super admins can delete public member photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'public-member-photos'
    and (select private.is_active_admin(array['editor', 'super_admin']))
  );

-- pending-member-photos
create policy "Public can upload pending member photos"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'pending-member-photos');

create policy "Admins can view pending member photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'pending-member-photos'
    and (select private.is_active_admin())
  );

create policy "Admins can delete pending member photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'pending-member-photos'
    and (select private.is_active_admin(array['editor', 'super_admin']))
  );

-- private-supporting-documents
create policy "Public can upload supporting documents"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'private-supporting-documents');

create policy "Admins can view supporting documents"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'private-supporting-documents'
    and (select private.is_active_admin())
  );

create policy "Admins can delete supporting documents"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'private-supporting-documents'
    and (select private.is_active_admin(array['editor', 'super_admin']))
  );
