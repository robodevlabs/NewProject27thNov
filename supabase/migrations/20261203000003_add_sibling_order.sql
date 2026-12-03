-- Add sibling_order column to public.persons (1 = eldest, ascending)
-- Unique only among non-archived children of the same parent.

alter table public.persons
  add column if not exists sibling_order integer
  check (sibling_order is null or sibling_order >= 1);

create unique index if not exists idx_persons_parent_sibling_order
  on public.persons (parent_id, sibling_order)
  where parent_id is not null
    and sibling_order is not null
    and approval_status <> 'archived';

-- Ensure root ancestor has sibling_order = null
update public.persons
set sibling_order = null
where parent_id is null
  and sibling_order is not null;

-- Assign provisional sibling_order 1..N to existing children without one
-- (ordered deterministically by created_at, id; admin confirmation required when birth dates are unknown)
with ranked as (
  select
    id,
    row_number() over (partition by parent_id order by created_at asc, id asc) as rn
  from public.persons
  where parent_id is not null
    and approval_status <> 'archived'
    and sibling_order is null
),
max_existing as (
  select
    parent_id,
    coalesce(max(sibling_order), 0) as base_order
  from public.persons
  where parent_id is not null
    and approval_status <> 'archived'
  group by parent_id
)
update public.persons p
set sibling_order = coalesce(m.base_order, 0) + r.rn
from ranked r
left join max_existing m on m.parent_id = (select parent_id from public.persons where id = r.id)
where p.id = r.id;

-- Update create_person_admin to auto-assign next sibling_order under parent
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
  v_sibling_order integer;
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
    where id = v_parent_id and approval_status = 'approved'
    for update;

    if not found then
      raise exception 'Selected parent must be an approved family member';
    end if;

    v_gen := v_parent.generation_number + 1;
    v_branch := coalesce(
      v_parent.branch_index,
      nullif(trim(coalesce(p_person_data->>'branch_index', '')), '')::integer
    );

    -- Auto-assign next sibling_order under this parent
    select coalesce(max(sibling_order), 0) + 1 into v_sibling_order
    from public.persons
    where parent_id = v_parent_id
      and approval_status <> 'archived';
  else
    select exists (
      select 1 from public.persons where approval_status = 'approved'
    ) into v_has_approved;

    if v_has_approved then
      raise exception 'An approved parent ancestor is required when the archive already has approved members';
    end if;

    v_gen := coalesce(nullif(trim(coalesce(p_person_data->>'generation_number', '')), '')::integer, 19);
    v_branch := nullif(trim(coalesce(p_person_data->>'branch_index', '')), '')::integer;
    v_sibling_order := null;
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
    sibling_order,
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
    v_sibling_order,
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
    jsonb_build_object(
      'generation_number', v_created.generation_number,
      'parent_id', v_created.parent_id,
      'sibling_order', v_created.sibling_order
    )
  );

  return v_created;
end;
$$;

-- Atomic RPC to reorder all non-archived children of a parent
create or replace function public.reorder_siblings_admin(
  p_parent_id uuid,
  p_ordered_child_ids uuid[]
)
returns setof public.persons
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_id uuid;
  v_existing_count integer;
  v_input_count integer;
  v_distinct_count integer;
  v_child_id uuid;
  v_pos integer := 1;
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

  if p_parent_id is null then
    raise exception 'Parent id is required to reorder siblings';
  end if;

  -- Lock all non-archived children of this parent
  perform id
  from public.persons
  where parent_id = p_parent_id
    and approval_status <> 'archived'
  for update;

  select count(*) into v_existing_count
  from public.persons
  where parent_id = p_parent_id
    and approval_status <> 'archived';

  v_input_count := coalesce(array_length(p_ordered_child_ids, 1), 0);

  select count(distinct x) into v_distinct_count
  from unnest(p_ordered_child_ids) as x;

  if v_input_count <> v_existing_count or v_distinct_count <> v_existing_count then
    raise exception 'Ordered child list must include every active child of this parent exactly once';
  end if;

  if exists (
    select 1
    from unnest(p_ordered_child_ids) as x
    where not exists (
      select 1 from public.persons p
      where p.id = x and p.parent_id = p_parent_id and p.approval_status <> 'archived'
    )
  ) then
    raise exception 'One or more provided members are not active children of this parent';
  end if;

  -- Clear sibling_order first to avoid transient unique index collisions
  update public.persons
  set sibling_order = null
  where parent_id = p_parent_id
    and approval_status <> 'archived';

  foreach v_child_id in array p_ordered_child_ids
  loop
    update public.persons
    set sibling_order = v_pos
    where id = v_child_id;
    v_pos := v_pos + 1;
  end loop;

  insert into public.audit_logs (
    actor_admin_id, entity_type, entity_id, action, description, changes
  ) values (
    v_admin_id,
    'person',
    p_parent_id,
    'siblings_reordered',
    'Administrator updated sibling order for children of parent ' || p_parent_id::text,
    jsonb_build_object('ordered_child_ids', to_jsonb(p_ordered_child_ids))
  );

  return query
  select *
  from public.persons
  where parent_id = p_parent_id
    and approval_status <> 'archived'
  order by sibling_order asc nulls last, full_name asc;
end;
$$;

revoke execute on function public.reorder_siblings_admin(uuid, uuid[]) from public, anon;
grant execute on function public.reorder_siblings_admin(uuid, uuid[]) to authenticated;
