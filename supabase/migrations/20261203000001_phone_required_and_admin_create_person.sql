-- Make submitter_email optional (phone-first elder-friendly registration)
-- and add admin direct member creation RPC.

alter table public.submissions
  alter column submitter_email drop not null;

-- Update update_submission_admin so submitter_email is optional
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

  if p_submission_patch is null then p_submission_patch := '{}'::jsonb; end if;
  if p_member_patches is null then p_member_patches := '[]'::jsonb; end if;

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

  if p_submission_patch ? 'submitter_name' then
    v_text := trim(coalesce(p_submission_patch->>'submitter_name', ''));
    if char_length(v_text) < 2 then
      raise exception 'Applicant name must be at least 2 characters';
    end if;
  end if;

  if p_submission_patch ? 'submitter_email' then
    v_text := nullif(trim(coalesce(p_submission_patch->>'submitter_email', '')), '');
    if v_text is not null and v_text !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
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
      where id = v_parent_person_id and approval_status = 'approved' and generation_number = 21
    ) then
      raise exception 'The selected 21st-generation ancestor must be an approved generation 21 record';
    end if;
  end if;

  if p_submission_patch ? 'selected_gen22_person_id' then
    v_parent_person_id := nullif(p_submission_patch->>'selected_gen22_person_id', '')::uuid;
    if v_parent_person_id is not null and not exists (
      select 1 from public.persons
      where id = v_parent_person_id and approval_status = 'approved' and generation_number = 22
    ) then
      raise exception 'The selected 22nd-generation ancestor must be an approved generation 22 record';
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
      when p_submission_patch ? 'submitter_email'
        then nullif(trim(coalesce(p_submission_patch->>'submitter_email', '')), '')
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

    if v_patch ? 'full_name' and char_length(trim(coalesce(v_patch->>'full_name', ''))) < 2 then
      raise exception 'Full name must be at least 2 characters for every proposed member';
    end if;

    if v_patch ? 'generation_number' then
      if nullif(v_patch->>'generation_number', '') is null or (v_patch->>'generation_number')::integer < 1 then
        raise exception 'Valid generation number is required';
      end if;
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
          where sm.submission_id = p_submission_id and sm.id <> v_member_id and sm.bansha_number = v_text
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

    update public.submission_members
    set
      full_name = case when v_patch ? 'full_name' then trim(v_patch->>'full_name') else full_name end,
      full_name_ne = case when v_patch ? 'full_name_ne' then nullif(trim(coalesce(v_patch->>'full_name_ne', '')), '') else full_name_ne end,
      bansha_number = case when v_patch ? 'bansha_number' then nullif(trim(coalesce(v_patch->>'bansha_number', '')), '') else bansha_number end,
      generation_number = case when v_patch ? 'generation_number' then (v_patch->>'generation_number')::integer else generation_number end,
      birth_date = case when v_patch ? 'birth_date' then nullif(trim(coalesce(v_patch->>'birth_date', '')), '') else birth_date end,
      birth_date_precision = case when v_patch ? 'birth_date_precision' then v_patch->>'birth_date_precision' else birth_date_precision end,
      gender = case when v_patch ? 'gender' then nullif(trim(coalesce(v_patch->>'gender', '')), '') else gender end,
      is_living = case
        when v_patch ? 'is_living' and nullif(v_patch->>'is_living', '') is null then null
        when v_patch ? 'is_living' then (v_patch->>'is_living')::boolean
        else is_living
      end,
      pending_photo_path = case when v_patch ? 'pending_photo_path' then nullif(trim(coalesce(v_patch->>'pending_photo_path', '')), '') else pending_photo_path end,
      biography_summary = case when v_patch ? 'biography_summary' then nullif(trim(coalesce(v_patch->>'biography_summary', '')), '') else biography_summary end,
      notes = case when v_patch ? 'notes' then nullif(trim(coalesce(v_patch->>'notes', '')), '') else notes end,
      parent_submission_member_id = case when v_patch ? 'parent_submission_member_id' then nullif(v_patch->>'parent_submission_member_id', '')::uuid else parent_submission_member_id end,
      parent_person_id = case when v_patch ? 'parent_person_id' then nullif(v_patch->>'parent_person_id', '')::uuid else parent_person_id end,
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

  if to_jsonb(v_sub) is distinct from to_jsonb(v_before) or jsonb_array_length(v_member_changes) > 0 then
    insert into public.audit_logs (actor_admin_id, entity_type, entity_id, action, description, changes)
    values (
      v_admin_id,
      'submission',
      p_submission_id,
      'submission_edited',
      'Administrator updated submission details for ' || v_sub.submitter_name,
      jsonb_build_object('members', v_member_changes)
    );
  end if;

  return v_sub;
end;
$$;

-- RPC: Admin direct member creation
create or replace function public.create_person_admin(
  p_person_data jsonb,
  p_private_data jsonb default '{}'::jsonb
)
returns public.persons
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_id uuid;
  v_parent public.persons;
  v_parent_id uuid;
  v_full_name text;
  v_bansha text;
  v_gen integer;
  v_branch integer;
  v_has_approved boolean;
  v_created public.persons;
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

  v_full_name := trim(coalesce(p_person_data->>'full_name', ''));
  if char_length(v_full_name) < 2 then
    raise exception 'Full name must be at least 2 characters';
  end if;

  v_parent_id := nullif(trim(coalesce(p_person_data->>'parent_id', '')), '')::uuid;
  if v_parent_id is not null then
    select * into v_parent
    from public.persons
    where id = v_parent_id and approval_status = 'approved';

    if not found then
      raise exception 'Selected parent must be an approved family member';
    end if;

    v_gen := v_parent.generation_number + 1;
    v_branch := coalesce(
      v_parent.branch_index,
      nullif(trim(coalesce(p_person_data->>'branch_index', '')), '')::integer
    );
  else
    select exists (
      select 1 from public.persons where approval_status = 'approved'
    ) into v_has_approved;

    if v_has_approved then
      raise exception 'An approved parent ancestor is required when the archive already has approved members';
    end if;

    v_gen := coalesce(nullif(trim(coalesce(p_person_data->>'generation_number', '')), '')::integer, 19);
    v_branch := nullif(trim(coalesce(p_person_data->>'branch_index', '')), '')::integer;
  end if;

  v_bansha := nullif(trim(coalesce(p_person_data->>'bansha_number', '')), '');
  if v_bansha is not null and exists (
    select 1 from public.persons where bansha_number = v_bansha
  ) then
    raise exception 'Duplicate Bamsa number already exists: %', v_bansha;
  end if;

  if exists (
    select 1 from public.persons p
    where p.approval_status = 'approved'
      and p.generation_number = v_gen
      and lower(p.full_name) = lower(v_full_name)
      and coalesce(p.parent_id::text, '') = coalesce(v_parent_id::text, '')
  ) then
    raise exception 'An approved record with this name already exists under the selected parent';
  end if;

  insert into public.persons (
    bansha_number,
    generation_number,
    parent_id,
    full_name,
    full_name_ne,
    birth_date,
    birth_date_precision,
    death_date,
    is_living,
    photo_path,
    biography_summary,
    biography_summary_ne,
    branch_index,
    gender,
    occupation,
    approval_status
  ) values (
    v_bansha,
    v_gen,
    v_parent_id,
    v_full_name,
    nullif(trim(coalesce(p_person_data->>'full_name_ne', '')), ''),
    nullif(trim(coalesce(p_person_data->>'birth_date', '')), ''),
    coalesce(nullif(trim(coalesce(p_person_data->>'birth_date_precision', '')), ''), 'unknown'),
    nullif(trim(coalesce(p_person_data->>'death_date', '')), ''),
    case
      when p_person_data ? 'is_living' and nullif(p_person_data->>'is_living', '') is not null
        then (p_person_data->>'is_living')::boolean
      else null
    end,
    nullif(trim(coalesce(p_person_data->>'photo_path', '')), ''),
    nullif(trim(coalesce(p_person_data->>'biography_summary', '')), ''),
    nullif(trim(coalesce(p_person_data->>'biography_summary_ne', '')), ''),
    v_branch,
    nullif(trim(coalesce(p_person_data->>'gender', '')), ''),
    nullif(trim(coalesce(p_person_data->>'occupation', '')), ''),
    'approved'
  )
  returning * into v_created;

  if p_private_data is not null and (
    nullif(trim(coalesce(p_private_data->>'email', '')), '') is not null
    or nullif(trim(coalesce(p_private_data->>'phone', '')), '') is not null
    or nullif(trim(coalesce(p_private_data->>'current_location', '')), '') is not null
    or nullif(trim(coalesce(p_private_data->>'permanent_address', '')), '') is not null
    or nullif(trim(coalesce(p_private_data->>'notes', '')), '') is not null
  ) then
    insert into public.person_private_details (
      person_id,
      email,
      phone,
      current_location,
      permanent_address,
      notes
    ) values (
      v_created.id,
      nullif(trim(coalesce(p_private_data->>'email', '')), ''),
      nullif(trim(coalesce(p_private_data->>'phone', '')), ''),
      nullif(trim(coalesce(p_private_data->>'current_location', '')), ''),
      nullif(trim(coalesce(p_private_data->>'permanent_address', '')), ''),
      nullif(trim(coalesce(p_private_data->>'notes', '')), '')
    );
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
    v_created.id,
    'person_created',
    'Administrator directly added approved family member: ' || v_created.full_name,
    jsonb_build_object('generation_number', v_created.generation_number, 'parent_id', v_created.parent_id)
  );

  return v_created;
end;
$$;

revoke execute on function public.create_person_admin(jsonb, jsonb) from public, anon;
grant execute on function public.create_person_admin(jsonb, jsonb) to authenticated;
