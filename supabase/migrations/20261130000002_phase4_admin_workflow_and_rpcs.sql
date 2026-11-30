-- Phase 4: Admin Dashboard Schema Additions, Transactional RPCs & Audit Triggers

-- 1. Extend existing tables with required administrative & review fields
alter table public.persons
  add column if not exists gender text,
  add column if not exists occupation text;

alter table public.submissions
  add column if not exists submitter_name_ne text,
  add column if not exists submitter_address text,
  add column if not exists correction_message text,
  add column if not exists rejection_reason text;

alter table public.submissions
  drop constraint if exists submissions_status_check;

alter table public.submissions
  add constraint submissions_status_check
  check (status in ('draft', 'submitted', 'under_review', 'correction_requested', 'approved', 'rejected'));

alter table public.submission_members
  add column if not exists bansha_number text,
  add column if not exists gender text,
  add column if not exists is_living boolean,
  add column if not exists biography_summary text,
  add column if not exists notes text,
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists updated_by uuid references public.admin_users(id) on delete set null;

alter table public.audit_logs
  add column if not exists description text;

-- 2. Trigger for submission_members updated_at
create trigger trg_submission_members_updated_at
  before update on public.submission_members
  for each row execute function private.set_updated_at();

-- 3. Automatic audit log on new public submission
create or replace function private.log_submission_received()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_logs (
    actor_admin_id,
    entity_type,
    entity_id,
    action,
    description,
    changes
  ) values (
    null,
    'submission',
    new.id,
    'submission_received',
    'New descendant registration submitted by ' || new.submitter_name,
    jsonb_build_object('status', new.status, 'submitter_name', new.submitter_name)
  );
  return new;
end;
$$;

create trigger trg_submissions_log_received
  after insert on public.submissions
  for each row execute function private.log_submission_received();

-- 4. RPC: Get current authenticated active admin profile
create or replace function public.get_current_admin_profile()
returns table (
  id uuid,
  auth_user_id uuid,
  role text,
  display_name text,
  is_active boolean,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.auth_user_id, a.role, a.display_name, a.is_active, a.created_at
  from public.admin_users a
  where a.auth_user_id = (select auth.uid())
    and a.is_active = true
  limit 1;
$$;

-- 5. RPC: Database-side aggregated dashboard statistics
create or replace function public.get_admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_approved_members bigint;
  v_min_gen integer;
  v_max_gen integer;
  v_generations_count bigint;
  v_pending bigint;
  v_under_review bigint;
  v_correction_requested bigint;
  v_approved_subs bigint;
  v_rejected_subs bigint;
begin
  if not (select private.is_active_admin()) then
    raise exception 'Unauthorized: active administrator role required';
  end if;

  select
    count(*),
    min(generation_number),
    max(generation_number),
    count(distinct generation_number)
  into v_approved_members, v_min_gen, v_max_gen, v_generations_count
  from public.persons
  where approval_status = 'approved';

  select
    count(*) filter (where status = 'submitted'),
    count(*) filter (where status = 'under_review'),
    count(*) filter (where status = 'correction_requested'),
    count(*) filter (where status = 'approved'),
    count(*) filter (where status = 'rejected')
  into v_pending, v_under_review, v_correction_requested, v_approved_subs, v_rejected_subs
  from public.submissions;

  return jsonb_build_object(
    'approved_members_count', coalesce(v_approved_members, 0),
    'min_generation', v_min_gen,
    'max_generation', v_max_gen,
    'generations_count', coalesce(v_generations_count, 0),
    'pending_submissions_count', coalesce(v_pending, 0),
    'under_review_submissions_count', coalesce(v_under_review, 0),
    'correction_requested_count', coalesce(v_correction_requested, 0),
    'approved_submissions_count', coalesce(v_approved_subs, 0),
    'rejected_submissions_count', coalesce(v_rejected_subs, 0)
  );
end;
$$;

-- 6. RPC: Transition submission status (Under Review / Correction Requested / Rejected)
create or replace function public.transition_submission_status(
  p_submission_id uuid,
  p_new_status text,
  p_reason text default null
)
returns public.submissions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_id uuid;
  v_sub public.submissions;
  v_old_status text;
  v_trimmed_reason text;
  v_action text;
begin
  select id into v_admin_id
  from public.admin_users
  where auth_user_id = (select auth.uid())
    and is_active = true
  limit 1;

  if v_admin_id is null then
    raise exception 'Unauthorized: active administrator role required';
  end if;

  select * into v_sub
  from public.submissions
  where id = p_submission_id
  for update;

  if not found then
    raise exception 'Submission not found';
  end if;

  v_old_status := v_sub.status;
  v_trimmed_reason := nullif(trim(coalesce(p_reason, '')), '');

  if p_new_status not in ('under_review', 'correction_requested', 'rejected') then
    raise exception 'Invalid target status: %', p_new_status;
  end if;

  if v_old_status in ('approved', 'rejected') then
    raise exception 'Cannot transition a submission that is already %', v_old_status;
  end if;

  if v_old_status = p_new_status then
    raise exception 'Submission is already in status %', p_new_status;
  end if;

  if p_new_status in ('correction_requested', 'rejected') and v_trimmed_reason is null then
    raise exception 'A reason/message is required when requesting correction or rejecting';
  end if;

  update public.submissions
  set
    status = p_new_status,
    reviewed_by = v_admin_id,
    reviewed_at = now(),
    reviewer_notes = coalesce(v_trimmed_reason, reviewer_notes),
    correction_message = case when p_new_status = 'correction_requested' then v_trimmed_reason else correction_message end,
    rejection_reason = case when p_new_status = 'rejected' then v_trimmed_reason else rejection_reason end
  where id = p_submission_id
  returning * into v_sub;

  v_action := case
    when p_new_status = 'under_review' then 'submission_under_review'
    when p_new_status = 'correction_requested' then 'submission_correction_requested'
    else 'submission_rejected'
  end;

  insert into public.audit_logs (
    actor_admin_id,
    entity_type,
    entity_id,
    action,
    description,
    changes
  ) values (
    v_admin_id,
    'submission',
    p_submission_id,
    v_action,
    'Submission status changed from ' || v_old_status || ' to ' || p_new_status,
    jsonb_build_object(
      'previous_status', v_old_status,
      'new_status', p_new_status,
      'reason', v_trimmed_reason
    )
  );

  return v_sub;
end;
$$;

-- 7. RPC: Atomic Submission Approval
create or replace function public.approve_submission(
  p_submission_id uuid,
  p_reviewer_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_id uuid;
  v_sub public.submissions;
  v_member record;
  v_anchor_id uuid;
  v_anchor_person public.persons;
  v_prev_person_id uuid;
  v_prev_gen integer;
  v_new_person_id uuid;
  v_created_ids uuid[] := array[]::uuid[];
  v_member_count integer := 0;
  v_approved_persons_exist boolean;
  v_trimmed_bansha text;
begin
  select id into v_admin_id
  from public.admin_users
  where auth_user_id = (select auth.uid())
    and is_active = true
  limit 1;

  if v_admin_id is null then
    raise exception 'Unauthorized: active administrator role required';
  end if;

  select * into v_sub
  from public.submissions
  where id = p_submission_id
  for update;

  if not found then
    raise exception 'Submission not found';
  end if;

  if v_sub.status not in ('submitted', 'under_review', 'correction_requested') then
    raise exception 'Submission cannot be approved from status: %', v_sub.status;
  end if;

  select count(*) into v_member_count
  from public.submission_members
  where submission_id = p_submission_id;

  if v_member_count = 0 then
    raise exception 'Submission has no proposed family members to approve';
  end if;

  select exists (
    select 1 from public.persons where approval_status = 'approved'
  ) into v_approved_persons_exist;

  v_anchor_id := v_sub.target_parent_person_id;
  if v_anchor_id is null then
    select parent_person_id into v_anchor_id
    from public.submission_members
    where submission_id = p_submission_id
    order by generation_number asc nulls last, created_at asc
    limit 1;
  end if;

  if v_anchor_id is not null then
    select * into v_anchor_person
    from public.persons
    where id = v_anchor_id and approval_status = 'approved';

    if not found then
      raise exception 'Selected parent ancestor is not an approved record in the family tree';
    end if;

    v_prev_person_id := v_anchor_person.id;
    v_prev_gen := v_anchor_person.generation_number;
  elsif v_approved_persons_exist then
    raise exception 'An approved existing parent ancestor is required before approving';
  else
    v_prev_person_id := null;
    v_prev_gen := null;
  end if;

  for v_member in
    select *
    from public.submission_members
    where submission_id = p_submission_id
    order by generation_number asc nulls last, created_at asc
  loop
    if v_member.generation_number is null then
      raise exception 'Generation number is required for member: %', v_member.full_name;
    end if;

    if v_prev_gen is not null and v_member.generation_number <> v_prev_gen + 1 then
      raise exception 'Non-consecutive generation number for % (expected %, got %)',
        v_member.full_name, v_prev_gen + 1, v_member.generation_number;
    end if;

    v_trimmed_bansha := nullif(trim(coalesce(v_member.bansha_number, '')), '');
    if v_trimmed_bansha is not null then
      if exists (select 1 from public.persons where bansha_number = v_trimmed_bansha) then
        raise exception 'Duplicate Bansha number already exists: %', v_trimmed_bansha;
      end if;
    end if;

    insert into public.persons (
      bansha_number,
      generation_number,
      parent_id,
      full_name,
      full_name_ne,
      birth_date,
      birth_date_precision,
      gender,
      is_living,
      photo_path,
      biography_summary,
      branch_index,
      approval_status
    ) values (
      v_trimmed_bansha,
      v_member.generation_number,
      v_prev_person_id,
      trim(v_member.full_name),
      nullif(trim(coalesce(v_member.full_name_ne, '')), ''),
      nullif(trim(coalesce(v_member.birth_date, '')), ''),
      v_member.birth_date_precision,
      nullif(trim(coalesce(v_member.gender, '')), ''),
      v_member.is_living,
      nullif(trim(coalesce(v_member.pending_photo_path, '')), ''),
      nullif(trim(coalesce(v_member.biography_summary, '')), ''),
      coalesce(v_anchor_person.branch_index, null),
      'approved'
    )
    returning id into v_new_person_id;

    if nullif(trim(coalesce(v_member.contact_email, '')), '') is not null
       or nullif(trim(coalesce(v_member.contact_phone, '')), '') is not null
       or nullif(trim(coalesce(v_member.notes, '')), '') is not null then
      insert into public.person_private_details (
        person_id,
        email,
        phone,
        notes
      ) values (
        v_new_person_id,
        nullif(trim(coalesce(v_member.contact_email, '')), ''),
        nullif(trim(coalesce(v_member.contact_phone, '')), ''),
        nullif(trim(coalesce(v_member.notes, '')), '')
      );
    end if;

    v_created_ids := array_append(v_created_ids, v_new_person_id);
    v_prev_person_id := v_new_person_id;
    v_prev_gen := v_member.generation_number;
  end loop;

  update public.submissions
  set
    status = 'approved',
    reviewed_by = v_admin_id,
    reviewed_at = now(),
    reviewer_notes = coalesce(nullif(trim(coalesce(p_reviewer_notes, '')), ''), reviewer_notes)
  where id = p_submission_id;

  insert into public.audit_logs (
    actor_admin_id,
    entity_type,
    entity_id,
    action,
    description,
    changes
  ) values (
    v_admin_id,
    'submission',
    p_submission_id,
    'submission_approved',
    'Approved submission with ' || v_member_count || ' family member(s)',
    jsonb_build_object(
      'previous_status', v_sub.status,
      'new_status', 'approved',
      'created_person_ids', to_jsonb(v_created_ids)
    )
  );

  return jsonb_build_object(
    'submission_id', p_submission_id,
    'created_person_ids', to_jsonb(v_created_ids),
    'approved_count', v_member_count
  );
end;
$$;

-- 8. RPC: Update approved member + private details with audit log
create or replace function public.update_person_admin(
  p_person_id uuid,
  p_person_patch jsonb,
  p_private_patch jsonb default '{}'::jsonb
)
returns public.persons
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_id uuid;
  v_old public.persons;
  v_new public.persons;
  v_new_parent_id uuid;
  v_new_bansha text;
begin
  select id into v_admin_id
  from public.admin_users
  where auth_user_id = (select auth.uid())
    and is_active = true
    and role in ('editor', 'super_admin')
  limit 1;

  if v_admin_id is null then
    raise exception 'Unauthorized: editor or super_admin role required';
  end if;

  select * into v_old
  from public.persons
  where id = p_person_id
  for update;

  if not found then
    raise exception 'Person record not found';
  end if;

  v_new_bansha := case
    when p_person_patch ? 'bansha_number' then nullif(trim(coalesce(p_person_patch->>'bansha_number', '')), '')
    else v_old.bansha_number
  end;

  if v_new_bansha is not null and v_new_bansha is distinct from v_old.bansha_number then
    if exists (select 1 from public.persons where bansha_number = v_new_bansha and id <> p_person_id) then
      raise exception 'Bansha number already in use: %', v_new_bansha;
    end if;
  end if;

  v_new_parent_id := case
    when p_person_patch ? 'parent_id' then nullif(p_person_patch->>'parent_id', '')::uuid
    else v_old.parent_id
  end;

  if v_new_parent_id = p_person_id then
    raise exception 'A person cannot be their own parent';
  end if;

  update public.persons
  set
    full_name = coalesce(nullif(trim(p_person_patch->>'full_name'), ''), full_name),
    full_name_ne = case when p_person_patch ? 'full_name_ne' then nullif(trim(p_person_patch->>'full_name_ne'), '') else full_name_ne end,
    bansha_number = v_new_bansha,
    generation_number = coalesce((p_person_patch->>'generation_number')::integer, generation_number),
    parent_id = v_new_parent_id,
    birth_date = case when p_person_patch ? 'birth_date' then nullif(trim(p_person_patch->>'birth_date'), '') else birth_date end,
    birth_date_precision = coalesce(nullif(p_person_patch->>'birth_date_precision', ''), birth_date_precision),
    death_date = case when p_person_patch ? 'death_date' then nullif(trim(p_person_patch->>'death_date'), '') else death_date end,
    gender = case when p_person_patch ? 'gender' then nullif(trim(p_person_patch->>'gender'), '') else gender end,
    occupation = case when p_person_patch ? 'occupation' then nullif(trim(p_person_patch->>'occupation'), '') else occupation end,
    is_living = case when p_person_patch ? 'is_living' then (p_person_patch->>'is_living')::boolean else is_living end,
    photo_path = case when p_person_patch ? 'photo_path' then nullif(trim(p_person_patch->>'photo_path'), '') else photo_path end,
    biography_summary = case when p_person_patch ? 'biography_summary' then nullif(trim(p_person_patch->>'biography_summary'), '') else biography_summary end,
    biography_summary_ne = case when p_person_patch ? 'biography_summary_ne' then nullif(trim(p_person_patch->>'biography_summary_ne'), '') else biography_summary_ne end
  where id = p_person_id
  returning * into v_new;

  if p_private_patch is not null and p_private_patch <> '{}'::jsonb then
    insert into public.person_private_details (
      person_id, email, phone, secondary_phone, current_location, permanent_address, notes
    ) values (
      p_person_id,
      nullif(trim(p_private_patch->>'email'), ''),
      nullif(trim(p_private_patch->>'phone'), ''),
      nullif(trim(p_private_patch->>'secondary_phone'), ''),
      nullif(trim(p_private_patch->>'current_location'), ''),
      nullif(trim(p_private_patch->>'permanent_address'), ''),
      nullif(trim(p_private_patch->>'notes'), '')
    )
    on conflict (person_id) do update set
      email = case when p_private_patch ? 'email' then nullif(trim(p_private_patch->>'email'), '') else public.person_private_details.email end,
      phone = case when p_private_patch ? 'phone' then nullif(trim(p_private_patch->>'phone'), '') else public.person_private_details.phone end,
      secondary_phone = case when p_private_patch ? 'secondary_phone' then nullif(trim(p_private_patch->>'secondary_phone'), '') else public.person_private_details.secondary_phone end,
      current_location = case when p_private_patch ? 'current_location' then nullif(trim(p_private_patch->>'current_location'), '') else public.person_private_details.current_location end,
      permanent_address = case when p_private_patch ? 'permanent_address' then nullif(trim(p_private_patch->>'permanent_address'), '') else public.person_private_details.permanent_address end,
      notes = case when p_private_patch ? 'notes' then nullif(trim(p_private_patch->>'notes'), '') else public.person_private_details.notes end;
  end if;

  insert into public.audit_logs (
    actor_admin_id,
    entity_type,
    entity_id,
    action,
    description,
    changes
  ) values (
    v_admin_id,
    'person',
    p_person_id,
    case when v_old.parent_id is distinct from v_new.parent_id then 'relationship_changed' else 'person_edited' end,
    'Updated member record for ' || v_new.full_name,
    jsonb_build_object(
      'before', jsonb_build_object('full_name', v_old.full_name, 'parent_id', v_old.parent_id, 'bansha_number', v_old.bansha_number, 'generation_number', v_old.generation_number),
      'after', jsonb_build_object('full_name', v_new.full_name, 'parent_id', v_new.parent_id, 'bansha_number', v_new.bansha_number, 'generation_number', v_new.generation_number)
    )
  );

  return v_new;
end;
$$;

-- 9. RPC: Safe Archive Member (blocks if active descendants exist)
create or replace function public.archive_person_admin(
  p_person_id uuid,
  p_reason text default null
)
returns public.persons
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_id uuid;
  v_person public.persons;
  v_has_children boolean;
begin
  select id into v_admin_id
  from public.admin_users
  where auth_user_id = (select auth.uid())
    and is_active = true
    and role in ('editor', 'super_admin')
  limit 1;

  if v_admin_id is null then
    raise exception 'Unauthorized: editor or super_admin role required';
  end if;

  select exists (
    select 1 from public.persons
    where parent_id = p_person_id and approval_status <> 'archived'
  ) into v_has_children;

  if v_has_children then
    raise exception 'Cannot archive a member who still has active descendants in the family tree';
  end if;

  update public.persons
  set approval_status = 'archived'
  where id = p_person_id
  returning * into v_person;

  if not found then
    raise exception 'Person record not found';
  end if;

  insert into public.audit_logs (
    actor_admin_id,
    entity_type,
    entity_id,
    action,
    description,
    changes
  ) values (
    v_admin_id,
    'person',
    p_person_id,
    'person_archived',
    'Archived member record for ' || v_person.full_name,
    jsonb_build_object('reason', nullif(trim(coalesce(p_reason, '')), ''))
  );

  return v_person;
end;
$$;
