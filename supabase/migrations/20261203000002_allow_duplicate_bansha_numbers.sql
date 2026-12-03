-- Allow multiple family members (e.g. siblings in the same generation)
-- to share the same Bamsa / Bansha number.

alter table public.persons
  drop constraint if exists persons_bansha_number_key;

create index if not exists idx_persons_bansha_number
  on public.persons(bansha_number)
  where bansha_number is not null;

-- Update create_person_admin without unique bansha_number restriction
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
      person_id, email, phone, current_location, permanent_address, notes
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
    actor_admin_id, entity_type, entity_id, action, description, changes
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

-- Update update_person_admin without unique bansha_number restriction
create or replace function public.update_person_admin(
  p_person_id uuid,
  p_person_patch jsonb,
  p_private_patch jsonb default null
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
    actor_admin_id, entity_type, entity_id, action, description, changes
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
