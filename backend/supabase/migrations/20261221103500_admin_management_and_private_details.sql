-- Stage 2: Admin management, user private details (gender), audit logs, and delete-safety triggers.
-- Backwards compatible with main: only widens profiles.status to include 'rejected', adds new tables
-- (user_private_details, audit_logs), adds delete-protection triggers, and preserves handle_auth_user_created
-- behaviour for existing signups/invitations.

-- 1. Allow 'rejected' in profiles.status (preserving existing 'active', 'pending', 'suspended')
alter table public.profiles
  drop constraint if exists profiles_status_check;

alter table public.profiles
  add constraint profiles_status_check
  check (status in ('active', 'pending', 'suspended', 'rejected'));

-- 2. Private user details (gender stored separately from profiles)
create table if not exists public.user_private_details (
  user_id uuid primary key references auth.users (id) on delete cascade,
  gender text check (gender in ('male', 'female', 'other', 'prefer_not_to_say')),
  created_at timestamptz not null default now()
);

alter table public.user_private_details enable row level security;

revoke all on public.user_private_details from public;
revoke all on public.user_private_details from anon;
revoke all on public.user_private_details from authenticated;
grant select, insert on public.user_private_details to authenticated;
grant update (gender) on public.user_private_details to authenticated;

create policy "Users can view their own private details"
  on public.user_private_details
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert their own private details"
  on public.user_private_details
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own private details"
  on public.user_private_details
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Admin can view all private details"
  on public.user_private_details
  for select
  to authenticated
  using (public.is_admin());

-- 3. Update handle_auth_user_created based on the live definition, adding optional safe gender capture
create or replace function public.handle_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_gender text;
begin
  v_full_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    ''
  );

  insert into public.profiles (id, email, full_name, role, status)
  values (new.id, lower(trim(new.email)), v_full_name, 'pending', 'pending')
  on conflict (id) do nothing;

  v_gender := lower(trim(coalesce(new.raw_user_meta_data ->> 'gender', '')));
  if v_gender in ('male', 'female', 'other', 'prefer_not_to_say') then
    insert into public.user_private_details (user_id, gender)
    values (new.id, v_gender)
    on conflict (user_id) do nothing;
  end if;

  if new.email_confirmed_at is not null then
    perform public.claim_invitation_for_user(new.id, new.email);
  end if;

  return new;
end;
$$;

-- 4. Admin audit logs (admin read-only via RLS; inserts via service role only)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_created_at_idx
  on public.audit_logs (created_at desc);

alter table public.audit_logs enable row level security;

revoke all on public.audit_logs from public;
revoke all on public.audit_logs from anon;
revoke all on public.audit_logs from authenticated;
grant select on public.audit_logs to authenticated;

create policy "Admin can view audit logs"
  on public.audit_logs
  for select
  to authenticated
  using (public.is_admin());

-- 5. Before-delete trigger on schools: block deletion if referenced by profiles or invitations
create or replace function public.prevent_school_delete_if_referenced()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.profiles where school_id = old.id)
     or exists (select 1 from public.invitations where school_id = old.id) then
    raise exception 'Cannot delete school while users or invitations reference it.'
      using errcode = '23503';
  end if;
  return old;
end;
$$;

revoke all on function public.prevent_school_delete_if_referenced() from public, anon, authenticated;

create trigger schools_prevent_delete_if_referenced
  before delete on public.schools
  for each row
  execute function public.prevent_school_delete_if_referenced();

-- 6. Before-delete trigger on profiles: refuse deleting an admin profile
create or replace function public.prevent_admin_profile_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'admin' then
    raise exception 'Cannot delete an admin profile.'
      using errcode = '42501';
  end if;
  return old;
end;
$$;

revoke all on function public.prevent_admin_profile_delete() from public, anon, authenticated;

create trigger profiles_prevent_admin_delete
  before delete on public.profiles
  for each row
  execute function public.prevent_admin_profile_delete();
