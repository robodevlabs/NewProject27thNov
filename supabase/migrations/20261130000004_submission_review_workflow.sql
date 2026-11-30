-- Simplified submission review & approval workflow
-- Adds review metadata, validates edited submission data, and hardens the
-- atomic approval transaction.

-- ============================================================================
-- 1. Review metadata
-- ============================================================================

alter table public.submissions
  add column if not exists selected_branch_index integer,
  add column if not exists selected_gen21_person_id uuid
    references public.persons(id) on delete set null,
  add column if not exists selected_gen22_person_id uuid
    references public.persons(id) on delete set null;

alter table public.submission_members
  add column if not exists person_id uuid
    references public.persons(id) on delete set null;

create index if not exists idx_submission_members_person_id
  on public.submission_members(person_id);

-- ============================================================================
-- 2. RPC: Edit an applicant's submission before approval
-- ============================================================================

create or replace function public.update_submission_admin(
  p_submission_id uuid,
  p_submission_patch jsonb default '{}'::jsonb,
  p_member_patches jsonb default '[]'::jsonb
)
returns public.submissions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_id uuid;
  v_sub public.submissions;
  v_before public.submissions;
  v_member public.submission_members;
  v_before_member public.submission_members;
  v_patch jsonb;
  v_member_id uuid;
  v_text text;
  v_parent_member_id uuid;
  v_parent_person_id uuid;
  v_walk uuid;
  v_depth integer;
  v_member_changes jsonb := '[]'::jsonb;
begin
  select id into v_admin_id
  from public.admin_users
  where auth_user_id = (select auth.uid())
    and is_active = true
    and role in ('reviewer', 'editor', 'super_admin')
  limit 1;

  if v_admin_id is null then
    raise exception 'Unauthorized: active administrator role required';
  end if;

  if p_submission_patch is null then
    p_submission_patch := '{}'::jsonb;
  end if;
  if p_member_patches is null then
    p_member_patches := '[]'::jsonb;
  end if;

  if jsonb_typeof(p_submission_patch) <> 'object' then
    raise exception 'Submission patch must be a JSON object';
  end if;
  if jsonb_typeof(p_member_patches) <> 'array' then
    raise exception 'Member patches must be a JSON array';
  end if;

  select * into v_sub
  from public.submissions
  where id = p_submission_id
  for update;

  if not found then
    raise exception 'Submission not found';
  end if;

  if v_sub.status in ('approved', 'rejected') then
    raise exception 'Submission cannot be edited after it has been %', v_sub.status;
  end if;

  v_before := v_sub;

  -- Applicant information ---------------------------------------------------
  if p_submission_patch ? 'submitter_name' then
    v_text := trim(coalesce(p_submission_patch->>'submitter_name', ''));
    if char_length(v_text) < 2 then
      raise exception 'Applicant name must be at least 2 characters';
    end if;
  end if;

  if p_submission_patch ? 'submitter_email' then
    v_text := trim(coalesce(p_submission_patch->>'submitter_email', ''));
    if v_text !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
      raise exception 'Enter a valid applicant email address';
    end if;
  end if;

  if p_submission_patch ? 'target_parent_person_id' then
    v_parent_person_id := nullif(p_submission_patch->>'target_parent_person_id', '')::uuid;
    if v_parent_person_id is not null and not exists (
      select 1 from public.persons
      where id = v_parent_person_id and approval_status = 'approved'
    ) then
      raise exception 'The selected existing ancestor must be an approved family record';
    end if;
  end if;

  if p_submission_patch ? 'selected_gen21_person_id' then
    v_parent_person_id := nullif(p_submission_patch->>'selected_gen21_person_id', '')::uuid;
    if v_parent_person_id is not null and not exists (
      select 1 from public.persons
      where id = v_parent_person_id
        and approval_status = 'approved'
        and generation_number = 21
    ) then
      raise exception 'The selected 21st-generation ancestor must be an approved generation 21 record';
    end if;
  end if;

  if p_submission_patch ? 'selected_gen22_person_id' then
    v_parent_person_id := nullif(p_submission_patch->>'selected_gen22_person_id', '')::uuid;
    if v_parent_person_id is not null and not exists (
      select 1 from public.persons
      where id = v_parent_person_id
        and approval_status = 'approved'
        and generation_number = 22
    ) then
      raise exception 'The selected 22nd-generation ancestor must be an approved generation 22 record';
    end if;
  end if;

  if p_submission_patch ? 'selected_branch_index' then
    if nullif(p_submission_patch->>'selected_branch_index', '') is not null
       and (p_submission_patch->>'selected_branch_index')::integer < 1 then
      raise exception 'Family branch must be a positive number';
    end if;
  end if;

  update public.submissions
  set
    submitter_name = case
      when p_submission_patch ? 'submitter_name' then trim(p_submission_patch->>'submitter_name')
      else submitter_name
    end,
    submitter_name_ne = case
      when p_submission_patch ? 'submitter_name_ne'
        then nullif(trim(coalesce(p_submission_patch->>'submitter_name_ne', '')), '')
      else submitter_name_ne
    end,
    submitter_email = case
      when p_submission_patch ? 'submitter_email' then trim(p_submission_patch->>'submitter_email')
      else submitter_email
    end,
    submitter_phone = case
      when p_submission_patch ? 'submitter_phone'
        then nullif(trim(coalesce(p_submission_patch->>'submitter_phone', '')), '')
      else submitter_phone
    end,
    submitter_address = case
      when p_submission_patch ? 'submitter_address'
        then nullif(trim(coalesce(p_submission_patch->>'submitter_address', '')), '')
      else submitter_address
    end,
    target_parent_person_id = case
      when p_submission_patch ? 'target_parent_person_id'
        then nullif(p_submission_patch->>'target_parent_person_id', '')::uuid
      else target_parent_person_id
    end,
    selected_branch_index = case
      when p_submission_patch ? 'selected_branch_index'
        then nullif(p_submission_patch->>'selected_branch_index', '')::integer
      else selected_branch_index
    end,
    selected_gen21_person_id = case
      when p_submission_patch ? 'selected_gen21_person_id'
        then nullif(p_submission_patch->>'selected_gen21_person_id', '')::uuid
      else selected_gen21_person_id
    end,
    selected_gen22_person_id = case
      when p_submission_patch ? 'selected_gen22_person_id'
        then nullif(p_submission_patch->>'selected_gen22_person_id', '')::uuid
      else selected_gen22_person_id
    end,
    reviewer_notes = case
      when p_submission_patch ? 'reviewer_notes'
        then nullif(trim(coalesce(p_submission_patch->>'reviewer_notes', '')), '')
      else reviewer_notes
    end
  where id = p_submission_id
  returning * into v_sub;

  -- Proposed member edits ---------------------------------------------------
  for v_patch in select value from jsonb_array_elements(p_member_patches)
  loop
    v_member_id := nullif(v_patch->>'id', '')::uuid;
    if v_member_id is null then
      raise exception 'Each member patch must include an id';
    end if;

    select * into v_member
    from public.submission_members
    where id = v_member_id and submission_id = p_submission_id
    for update;

    if not found then
      raise exception 'Proposed member % does not belong to this submission', v_member_id;
    end if;

    v_before_member := v_member;

    if v_patch ? 'full_name' then
      v_text := trim(coalesce(v_patch->>'full_name', ''));
      if char_length(v_text) < 2 then
        raise exception 'Full name must be at least 2 characters for every proposed member';
      end if;
    end if;

    if v_patch ? 'generation_number' then
      if nullif(v_patch->>'generation_number', '') is null then
        raise exception 'Generation number is required for every proposed member';
      end if;
      if (v_patch->>'generation_number')::integer < 1 then
        raise exception 'Generation number must be at least 1';
      end if;
    end if;

    if v_patch ? 'birth_date_precision'
       and (v_patch->>'birth_date_precision') not in ('exact', 'year', 'approximate', 'unknown') then
      raise exception 'Invalid birth date precision';
    end if;

    if v_patch ? 'bansha_number' then
      v_text := nullif(trim(coalesce(v_patch->>'bansha_number', '')), '');
      if v_text is not null then
        if exists (
          select 1 from public.persons p
          where p.bansha_number = v_text
            and (v_member.person_id is null or p.id <> v_member.person_id)
        ) then
          raise exception 'Duplicate Bamsa number already exists: %', v_text;
        end if;
        if exists (
          select 1 from public.submission_members sm
          where sm.submission_id = p_submission_id
            and sm.id <> v_member_id
            and sm.bansha_number = v_text
        ) then
          raise exception 'Duplicate Bamsa number within this submission: %', v_text;
        end if;
      end if;
    end if;

    if v_patch ? 'parent_submission_member_id' then
      v_parent_member_id := nullif(v_patch->>'parent_submission_member_id', '')::uuid;
      if v_parent_member_id = v_member_id then
        raise exception 'A proposed member cannot be their own parent';
      end if;
      if v_parent_member_id is not null then
        if not exists (
          select 1 from public.submission_members
          where id = v_parent_member_id and submission_id = p_submission_id
        ) then
          raise exception 'The selected parent must be another proposed member in this submission';
        end if;

        v_walk := v_parent_member_id;
        v_depth := 0;
        while v_walk is not null and v_depth < 100 loop
          if v_walk = v_member_id then
            raise exception 'Circular parent relationship detected';
          end if;
          select parent_submission_member_id into v_walk
          from public.submission_members
          where id = v_walk and submission_id = p_submission_id;
          v_depth := v_depth + 1;
        end loop;
      end if;
    end if;

    if v_patch ? 'parent_person_id' then
      v_parent_person_id := nullif(v_patch->>'parent_person_id', '')::uuid;
      if v_parent_person_id is not null and not exists (
        select 1 from public.persons
        where id = v_parent_person_id and approval_status = 'approved'
      ) then
        raise exception 'A proposed member can only be attached to an approved family record';
      end if;
    end if;

    update public.submission_members
    set
      full_name = case
        when v_patch ? 'full_name' then trim(v_patch->>'full_name')
        else full_name
      end,
      full_name_ne = case
        when v_patch ? 'full_name_ne'
          then nullif(trim(coalesce(v_patch->>'full_name_ne', '')), '')
        else full_name_ne
      end,
      bansha_number = case
        when v_patch ? 'bansha_number'
          then nullif(trim(coalesce(v_patch->>'bansha_number', '')), '')
        else bansha_number
      end,
      generation_number = case
        when v_patch ? 'generation_number' then (v_patch->>'generation_number')::integer
        else generation_number
      end,
      birth_date = case
        when v_patch ? 'birth_date'
          then nullif(trim(coalesce(v_patch->>'birth_date', '')), '')
        else birth_date
      end,
      birth_date_precision = case
        when v_patch ? 'birth_date_precision' then v_patch->>'birth_date_precision'
        else birth_date_precision
      end,
      gender = case
        when v_patch ? 'gender'
          then nullif(trim(coalesce(v_patch->>'gender', '')), '')
        else gender
      end,
      is_living = case
        when v_patch ? 'is_living' and nullif(v_patch->>'is_living', '') is null then null
        when v_patch ? 'is_living' then (v_patch->>'is_living')::boolean
        else is_living
      end,
      pending_photo_path = case
        when v_patch ? 'pending_photo_path'
          then nullif(trim(coalesce(v_patch->>'pending_photo_path', '')), '')
        else pending_photo_path
      end,
      biography_summary = case
        when v_patch ? 'biography_summary'
          then nullif(trim(coalesce(v_patch->>'biography_summary', '')), '')
        else biography_summary
      end,
      notes = case
        when v_patch ? 'notes'
          then nullif(trim(coalesce(v_patch->>'notes', '')), '')
        else notes
      end,
      contact_email = case
        when v_patch ? 'contact_email'
          then nullif(trim(coalesce(v_patch->>'contact_email', '')), '')
        else contact_email
      end,
      contact_phone = case
        when v_patch ? 'contact_phone'
          then nullif(trim(coalesce(v_patch->>'contact_phone', '')), '')
        else contact_phone
      end,
      parent_submission_member_id = case
        when v_patch ? 'parent_submission_member_id'
          then nullif(v_patch->>'parent_submission_member_id', '')::uuid
        else parent_submission_member_id
      end,
      parent_person_id = case
        when v_patch ? 'parent_person_id'
          then nullif(v_patch->>'parent_person_id', '')::uuid
        else parent_person_id
      end,
      updated_by = v_admin_id
    where id = v_member_id
    returning * into v_member;

    v_member_changes := v_member_changes || jsonb_build_array(jsonb_build_object(
      'member_id', v_member_id,
      'full_name', v_member.full_name,
      'before', to_jsonb(v_before_member),
      'after', to_jsonb(v_member)
    ));
  end loop;

  if to_jsonb(v_sub) is distinct from to_jsonb(v_before)
     or jsonb_array_length(v_member_changes) > 0 then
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
      'submission_edited',
      'Administrator updated submission details for ' || v_sub.submitter_name,
      jsonb_build_object(
        'before', jsonb_build_object(
          'submitter_name', v_before.submitter_name,
          'submitter_name_ne', v_before.submitter_name_ne,
          'submitter_email', v_before.submitter_email,
          'submitter_phone', v_before.submitter_phone,
          'submitter_address', v_before.submitter_address,
          'target_parent_person_id', v_before.target_parent_person_id,
          'reviewer_notes', v_before.reviewer_notes
        ),
        'after', jsonb_build_object(
          'submitter_name', v_sub.submitter_name,
          'submitter_name_ne', v_sub.submitter_name_ne,
          'submitter_email', v_sub.submitter_email,
          'submitter_phone', v_sub.submitter_phone,
          'submitter_address', v_sub.submitter_address,
          'target_parent_person_id', v_sub.target_parent_person_id,
          'reviewer_notes', v_sub.reviewer_notes
        ),
        'members', v_member_changes
      )
    );
  end if;

  return v_sub;
end;
$$;

-- ============================================================================
-- 3. RPC: Status transitions (Pending Review -> Under Review -> Rejected)
-- ============================================================================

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

  if p_new_status not in ('under_review', 'rejected') then
    raise exception 'Invalid target status: %', p_new_status;
  end if;

  if v_old_status in ('approved', 'rejected') then
    raise exception 'Cannot transition a submission that is already %', v_old_status;
  end if;

  if v_old_status = p_new_status then
    raise exception 'Submission is already in status %', p_new_status;
  end if;

  if p_new_status = 'rejected' and v_trimmed_reason is null then
    raise exception 'A reason is required when rejecting a submission';
  end if;

  update public.submissions
  set
    status = p_new_status,
    reviewed_by = v_admin_id,
    reviewed_at = now(),
    reviewer_notes = case
      when v_trimmed_reason is not null then v_trimmed_reason
      else reviewer_notes
    end,
    rejection_reason = case
      when p_new_status = 'rejected' then v_trimmed_reason
      else rejection_reason
    end
  where id = p_submission_id
  returning * into v_sub;

  v_action := case
    when p_new_status = 'under_review' then 'submission_under_review'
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

-- ============================================================================
-- 4. RPC: Atomic approval of the complete proposed family chain
-- ============================================================================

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
  v_anchor public.persons;
  v_parent_person public.persons;
  v_existing_person public.persons;
  v_member record;
  v_parent_member record;
  v_anchor_id uuid;
  v_anchor_gen integer;
  v_member_count integer;
  v_parent_person_id uuid;
  v_parent_gen integer;
  v_parent_branch integer;
  v_new_person_id uuid;
  v_member_map jsonb := '{}'::jsonb;
  v_created_ids uuid[] := array[]::uuid[];
  v_promoted_ids uuid[] := array[]::uuid[];
  v_all_ids uuid[] := array[]::uuid[];
  v_member_ids uuid[] := array[]::uuid[];
  v_seen_bansha text[] := array[]::text[];
  v_bansha text;
  v_branch_index integer;
  v_has_approved boolean;
  v_has_explicit_links boolean;
  v_root_count integer;
  v_first_member_id uuid;
  v_walk uuid;
  v_depth integer;
  v_prev_person_id uuid;
  v_prev_gen integer;
  v_first_gen integer;
begin
  select id into v_admin_id
  from public.admin_users
  where auth_user_id = (select auth.uid())
    and is_active = true
    and role in ('reviewer', 'editor', 'super_admin')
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

  -- Validate every proposed record before touching the approved tree.
  for v_member in
    select *
    from public.submission_members
    where submission_id = p_submission_id
    order by generation_number asc nulls last, created_at asc
  loop
    if v_member.generation_number is null then
      raise exception 'Generation number is required for member: %', v_member.full_name;
    end if;
    if char_length(trim(coalesce(v_member.full_name, ''))) < 2 then
      raise exception 'Full name is required for every proposed member';
    end if;
    if v_member.birth_date_precision not in ('exact', 'year', 'approximate', 'unknown') then
      raise exception 'Invalid birth date precision for member: %', v_member.full_name;
    end if;

    v_bansha := nullif(trim(coalesce(v_member.bansha_number, '')), '');
    if v_bansha is not null then
      if v_bansha = any(v_seen_bansha) then
        raise exception 'Duplicate Bamsa number within this submission: %', v_bansha;
      end if;
      if exists (
        select 1 from public.persons p
        where p.bansha_number = v_bansha
          and (v_member.person_id is null or p.id <> v_member.person_id)
      ) then
        raise exception 'Duplicate Bamsa number already exists: %', v_bansha;
      end if;
      v_seen_bansha := array_append(v_seen_bansha, v_bansha);
    end if;

    v_member_ids := array_append(v_member_ids, v_member.id);
  end loop;

  v_first_member_id := v_member_ids[1];

  -- Resolve the existing approved anchor.
  v_anchor_id := v_sub.target_parent_person_id;
  if v_anchor_id is null then
    select parent_person_id into v_anchor_id
    from public.submission_members
    where submission_id = p_submission_id
      and parent_person_id is not null
    order by generation_number asc nulls last, created_at asc
    limit 1;
  end if;

  if v_anchor_id is not null then
    select * into v_anchor
    from public.persons
    where id = v_anchor_id and approval_status = 'approved';

    if not found then
      raise exception 'Selected parent ancestor is not an approved record in the family tree';
    end if;

    v_anchor_gen := v_anchor.generation_number;
    v_branch_index := coalesce(v_anchor.branch_index, v_sub.selected_branch_index);
  else
    select exists (
      select 1 from public.persons where approval_status = 'approved'
    ) into v_has_approved;

    if v_has_approved then
      raise exception 'An approved existing parent ancestor is required before approving';
    end if;

    v_anchor_gen := null;
    v_branch_index := v_sub.selected_branch_index;
  end if;

  -- Validate parent-child relationships and generation continuity.
  select exists (
    select 1 from public.submission_members
    where submission_id = p_submission_id
      and (parent_submission_member_id is not null or parent_person_id is not null)
  ) into v_has_explicit_links;

  select count(*) into v_root_count
  from public.submission_members
  where submission_id = p_submission_id
    and parent_submission_member_id is null;

  if v_has_explicit_links and v_root_count <> 1 then
    raise exception 'Proposed members must form one connected family chain with exactly one root';
  end if;

  for v_member in
    select *
    from public.submission_members
    where submission_id = p_submission_id
    order by generation_number asc nulls last, created_at asc
  loop
    if v_member.parent_submission_member_id is not null then
      select * into v_parent_member
      from public.submission_members
      where id = v_member.parent_submission_member_id
        and submission_id = p_submission_id;

      if not found then
        raise exception 'Parent proposed member is missing for %', v_member.full_name;
      end if;
      if v_parent_member.generation_number is null
         or v_member.generation_number <> v_parent_member.generation_number + 1 then
        raise exception 'Non-consecutive generation number for % (parent is generation %, member is generation %)',
          v_member.full_name, v_parent_member.generation_number, v_member.generation_number;
      end if;

      v_walk := v_member.parent_submission_member_id;
      v_depth := 0;
      while v_walk is not null and v_depth < 100 loop
        if v_walk = v_member.id then
          raise exception 'Circular parent relationship detected for %', v_member.full_name;
        end if;
        select parent_submission_member_id into v_walk
        from public.submission_members
        where id = v_walk and submission_id = p_submission_id;
        v_depth := v_depth + 1;
      end loop;
    elsif v_member.parent_person_id is not null then
      select * into v_parent_person
      from public.persons
      where id = v_member.parent_person_id and approval_status = 'approved';

      if not found then
        raise exception 'Parent person for % is not an approved record', v_member.full_name;
      end if;
      if v_member.generation_number <> v_parent_person.generation_number + 1 then
        raise exception 'Non-consecutive generation number for % (parent is generation %, member is generation %)',
          v_member.full_name, v_parent_person.generation_number, v_member.generation_number;
      end if;
    elsif v_member.id <> v_first_member_id and v_has_explicit_links then
      raise exception 'Every proposed member after the first must have a parent relationship';
    end if;
  end loop;

  if not v_has_explicit_links then
    -- Legacy submissions were built as a single linear chain. Validate the
    -- sequence before approval so old records cannot create broken branches.
    v_prev_gen := v_anchor_gen;
    for v_member in
      select *
      from public.submission_members
      where submission_id = p_submission_id
      order by generation_number asc nulls last, created_at asc
    loop
      if v_prev_gen is not null and v_member.generation_number <> v_prev_gen + 1 then
        raise exception 'Non-consecutive generation number for % (expected %, got %)',
          v_member.full_name, v_prev_gen + 1, v_member.generation_number;
      end if;
      v_prev_gen := v_member.generation_number;
    end loop;
  end if;

  if v_anchor_gen is not null then
    select min(generation_number) into v_first_gen
    from public.submission_members
    where submission_id = p_submission_id;

    if v_first_gen <> v_anchor_gen + 1 then
      raise exception 'The first proposed generation must be %, but it is %',
        v_anchor_gen + 1, v_first_gen;
    end if;
  end if;

  -- Insert or promote members in generation order so parent ids are available.
  v_prev_person_id := v_anchor_id;
  v_prev_gen := v_anchor_gen;

  for v_member in
    select *
    from public.submission_members
    where submission_id = p_submission_id
    order by generation_number asc nulls last, created_at asc
  loop
    if v_member.parent_submission_member_id is not null then
      v_parent_person_id := nullif(v_member_map->>(v_member.parent_submission_member_id::text), '')::uuid;
      if v_parent_person_id is null then
        raise exception 'Parent member for % has not been created yet', v_member.full_name;
      end if;
    elsif v_member.parent_person_id is not null then
      v_parent_person_id := v_member.parent_person_id;
    elsif v_prev_person_id is not null then
      v_parent_person_id := v_prev_person_id;
    else
      v_parent_person_id := null;
    end if;

    v_parent_gen := null;
    v_parent_branch := null;
    if v_parent_person_id is not null then
      select generation_number, branch_index
      into v_parent_gen, v_parent_branch
      from public.persons
      where id = v_parent_person_id;

      if v_parent_gen is null or v_member.generation_number <> v_parent_gen + 1 then
        raise exception 'Non-consecutive generation number for %', v_member.full_name;
      end if;
    end if;

    v_branch_index := coalesce(v_parent_branch, v_branch_index);
    v_bansha := nullif(trim(coalesce(v_member.bansha_number, '')), '');

    if v_member.person_id is not null then
      select * into v_existing_person
      from public.persons
      where id = v_member.person_id
      for update;

      if not found then
        raise exception 'Linked family record for % no longer exists', v_member.full_name;
      end if;
      if v_existing_person.approval_status = 'approved' then
        raise exception 'Proposed member % is already an approved record', v_member.full_name;
      end if;

      update public.persons
      set
        bansha_number = v_bansha,
        generation_number = v_member.generation_number,
        parent_id = v_parent_person_id,
        full_name = trim(v_member.full_name),
        full_name_ne = nullif(trim(coalesce(v_member.full_name_ne, '')), ''),
        birth_date = nullif(trim(coalesce(v_member.birth_date, '')), ''),
        birth_date_precision = v_member.birth_date_precision,
        gender = nullif(trim(coalesce(v_member.gender, '')), ''),
        is_living = v_member.is_living,
        photo_path = coalesce(
          nullif(trim(coalesce(v_member.pending_photo_path, '')), ''),
          photo_path
        ),
        biography_summary = nullif(trim(coalesce(v_member.biography_summary, '')), ''),
        branch_index = coalesce(branch_index, v_branch_index),
        approval_status = 'approved'
      where id = v_member.person_id
      returning id into v_new_person_id;

      v_promoted_ids := array_append(v_promoted_ids, v_new_person_id);
    else
      -- Promote matching pending/rejected records when one clearly exists.
      select * into v_existing_person
      from public.persons p
      where p.approval_status in ('pending', 'rejected')
        and p.generation_number = v_member.generation_number
        and lower(p.full_name) = lower(trim(v_member.full_name))
        and coalesce(p.parent_id::text, '') = coalesce(v_parent_person_id::text, '')
        and (v_bansha is null or p.bansha_number = v_bansha)
      order by p.created_at asc
      limit 1
      for update;

      if found then
        update public.persons
        set
          bansha_number = v_bansha,
          full_name = trim(v_member.full_name),
          full_name_ne = nullif(trim(coalesce(v_member.full_name_ne, '')), ''),
          birth_date = nullif(trim(coalesce(v_member.birth_date, '')), ''),
          birth_date_precision = v_member.birth_date_precision,
          gender = nullif(trim(coalesce(v_member.gender, '')), ''),
          is_living = v_member.is_living,
          photo_path = coalesce(
            nullif(trim(coalesce(v_member.pending_photo_path, '')), ''),
            photo_path
          ),
          biography_summary = nullif(trim(coalesce(v_member.biography_summary, '')), ''),
          branch_index = coalesce(branch_index, v_branch_index),
          approval_status = 'approved'
        where id = v_existing_person.id
        returning id into v_new_person_id;

        v_promoted_ids := array_append(v_promoted_ids, v_new_person_id);
      else
        if exists (
          select 1 from public.persons p
          where p.approval_status = 'approved'
            and p.generation_number = v_member.generation_number
            and lower(p.full_name) = lower(trim(v_member.full_name))
            and coalesce(p.parent_id::text, '') = coalesce(v_parent_person_id::text, '')
            and (v_bansha is null or p.bansha_number = v_bansha)
        ) then
          raise exception 'An approved family record already exists for % (generation %)',
            v_member.full_name, v_member.generation_number;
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
          v_bansha,
          v_member.generation_number,
          v_parent_person_id,
          trim(v_member.full_name),
          nullif(trim(coalesce(v_member.full_name_ne, '')), ''),
          nullif(trim(coalesce(v_member.birth_date, '')), ''),
          v_member.birth_date_precision,
          nullif(trim(coalesce(v_member.gender, '')), ''),
          v_member.is_living,
          nullif(trim(coalesce(v_member.pending_photo_path, '')), ''),
          nullif(trim(coalesce(v_member.biography_summary, '')), ''),
          v_branch_index,
          'approved'
        )
        returning id into v_new_person_id;

        v_created_ids := array_append(v_created_ids, v_new_person_id);
      end if;
    end if;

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
      )
      on conflict (person_id) do update set
        email = coalesce(excluded.email, public.person_private_details.email),
        phone = coalesce(excluded.phone, public.person_private_details.phone),
        notes = coalesce(excluded.notes, public.person_private_details.notes);
    end if;

    v_member_map := jsonb_set(
      v_member_map,
      array[v_member.id::text],
      to_jsonb(v_new_person_id),
      true
    );
    v_all_ids := array_append(v_all_ids, v_new_person_id);
    v_prev_person_id := v_new_person_id;
    v_prev_gen := v_member.generation_number;
  end loop;

  update public.submissions
  set
    status = 'approved',
    reviewed_by = v_admin_id,
    reviewed_at = now(),
    reviewer_notes = coalesce(
      nullif(trim(coalesce(p_reviewer_notes, '')), ''),
      reviewer_notes
    )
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
      'created_person_ids', to_jsonb(v_created_ids),
      'promoted_person_ids', to_jsonb(v_promoted_ids),
      'all_person_ids', to_jsonb(v_all_ids)
    )
  );

  return jsonb_build_object(
    'submission_id', p_submission_id,
    'created_person_ids', to_jsonb(v_created_ids),
    'promoted_person_ids', to_jsonb(v_promoted_ids),
    'person_ids', to_jsonb(v_all_ids),
    'approved_count', v_member_count
  );
end;
$$;

-- ============================================================================
-- 5. Grants
-- ============================================================================

revoke execute on function public.update_submission_admin(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.update_submission_admin(uuid, jsonb, jsonb) to authenticated;

revoke execute on function public.transition_submission_status(uuid, text, text) from public, anon;
grant execute on function public.transition_submission_status(uuid, text, text) to authenticated;

revoke execute on function public.approve_submission(uuid, text) from public, anon;
grant execute on function public.approve_submission(uuid, text) to authenticated;
