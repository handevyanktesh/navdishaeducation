-- Migration: 20261211112000_init_schema_and_rls.sql
-- Purpose: Initial schema, single-admin lock, verified-email invitation claim,
--          role-guard trigger, column privileges, and RLS for NavDisha Education.

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text,
  board text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role text not null default 'pending'
    check (role in ('admin', 'teacher', 'student', 'pending')),
  status text not null default 'pending'
    check (status in ('active', 'pending', 'suspended')),
  school_id uuid references public.schools(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_only_owner_admin
    check (role <> 'admin' or lower(email) = 'navdishaeducation@gmail.com')
);

-- Enforce at most ONE admin row in the entire database.
create unique index if not exists profiles_single_admin_idx
  on public.profiles ((true))
  where role = 'admin';

create index if not exists profiles_school_id_idx
  on public.profiles (school_id);

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role text not null check (role in ('teacher', 'student')),
  school_id uuid not null references public.schools(id) on delete cascade,
  invited_by uuid references public.profiles(id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Only one pending (unaccepted) invitation per email at a time.
create unique index if not exists invitations_pending_email_idx
  on public.invitations (lower(email))
  where accepted_at is null;

create index if not exists invitations_school_id_idx
  on public.invitations (school_id);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null,
  school_name text not null,
  city text,
  email text not null,
  phone text not null,
  enquiry_type text not null,
  grades text,
  student_count text,
  message text,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'closed')),
  email_sent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 2. UPDATED_AT TRIGGER HELPER
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger schools_set_updated_at
  before update on public.schools
  for each row execute function public.set_updated_at();

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger invitations_set_updated_at
  before update on public.invitations
  for each row execute function public.set_updated_at();

create trigger enquiries_set_updated_at
  before update on public.enquiries
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 3. NORMALIZE INVITATION EMAIL ON WRITE
-- ============================================================================

create or replace function public.normalize_invitation_email()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.email := lower(trim(new.email));
  return new;
end;
$$;

create trigger invitations_normalize_email
  before insert or update of email on public.invitations
  for each row execute function public.normalize_invitation_email();

-- ============================================================================
-- 4. ROLE-GUARD TRIGGER ON PROFILES
--    Fail-closed: when role, status, school_id, or email change, allow ONLY
--    if current_user is postgres, service_role, or supabase_admin.
--    SECURITY DEFINER functions owned by postgres (e.g. claim_invitation_for_user)
--    run with current_user = 'postgres' and pass this allow-list.
-- ============================================================================

create or replace function public.guard_profile_privileged_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (
    new.role is distinct from old.role
    or new.status is distinct from old.status
    or new.school_id is distinct from old.school_id
    or new.email is distinct from old.email
  ) then
    if current_user in ('postgres', 'service_role', 'supabase_admin') then
      return new;
    end if;

    raise exception 'You are not allowed to modify role, status, school_id, or email.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger profiles_guard_privileged_columns
  before update on public.profiles
  for each row execute function public.guard_profile_privileged_columns();

-- ============================================================================
-- 5. VERIFIED-EMAIL INVITATION CLAIM & AUTH.USERS TRIGGERS
--    Only claims an invitation when email_confirmed_at IS NOT NULL.
-- ============================================================================

create or replace function public.claim_invitation_for_user(
  p_user_id uuid,
  p_email text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv record;
begin
  if p_email is null or trim(p_email) = '' then
    return;
  end if;

  select id, role, school_id
    into v_inv
    from public.invitations
   where lower(email) = lower(trim(p_email))
     and accepted_at is null
   order by created_at desc
   limit 1
   for update;

  if not found then
    return;
  end if;

  update public.profiles
     set role = v_inv.role,
         status = 'active',
         school_id = v_inv.school_id
   where id = p_user_id
     and role <> 'admin';

  update public.invitations
     set accepted_at = now()
   where id = v_inv.id;
end;
$$;

create or replace function public.handle_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
begin
  v_full_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    ''
  );

  insert into public.profiles (id, email, full_name, role, status)
  values (new.id, lower(trim(new.email)), v_full_name, 'pending', 'pending')
  on conflict (id) do nothing;

  -- Only claim invitation immediately if email is already verified (e.g. Google OAuth).
  if new.email_confirmed_at is not null then
    perform public.claim_invitation_for_user(new.id, new.email);
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_auth_user_created();

create or replace function public.handle_auth_user_verified()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then
    perform public.claim_invitation_for_user(new.id, new.email);
  end if;
  return new;
end;
$$;

create trigger on_auth_user_verified
  after update of email_confirmed_at on auth.users
  for each row execute function public.handle_auth_user_verified();

-- Lock down internal SECURITY DEFINER trigger/claim functions from RPC calls.
revoke all on function public.claim_invitation_for_user(uuid, text) from public, anon, authenticated;
revoke all on function public.handle_auth_user_created() from public, anon, authenticated;
revoke all on function public.handle_auth_user_verified() from public, anon, authenticated;

-- ============================================================================
-- 6. RLS HELPER FUNCTIONS
-- ============================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.profiles
     where id = (select auth.uid())
       and role = 'admin'
       and status = 'active'
  );
$$;

create or replace function public.current_user_school_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select school_id
    from public.profiles
   where id = (select auth.uid())
     and status = 'active';
$$;

create or replace function public.is_active_teacher()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.profiles
     where id = (select auth.uid())
       and role = 'teacher'
       and status = 'active'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

revoke all on function public.current_user_school_id() from public, anon;
grant execute on function public.current_user_school_id() to authenticated;

revoke all on function public.is_active_teacher() from public, anon;
grant execute on function public.is_active_teacher() to authenticated;

-- ============================================================================
-- 7. COLUMN-LEVEL PRIVILEGES & ROW LEVEL SECURITY
-- ============================================================================

-- Schools
alter table public.schools enable row level security;
revoke all on public.schools from anon, authenticated;
grant select, insert, update, delete on public.schools to authenticated;

create policy "Admin full access on schools"
  on public.schools for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Active users can view their own school"
  on public.schools for select
  to authenticated
  using (id = public.current_user_school_id());

-- Profiles
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy "Admin can view all profiles"
  on public.profiles for select
  to authenticated
  using (public.is_admin());

create policy "Active teachers can view profiles in own school"
  on public.profiles for select
  to authenticated
  using (
    public.is_active_teacher()
    and school_id is not null
    and school_id = public.current_user_school_id()
  );

create policy "Users can update own full_name"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Invitations
alter table public.invitations enable row level security;
revoke all on public.invitations from anon, authenticated;
grant select, insert, update, delete on public.invitations to authenticated;

create policy "Admin full access on invitations"
  on public.invitations for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Enquiries (inserted server-side via service_role; readable/updatable by admin only)
alter table public.enquiries enable row level security;
revoke all on public.enquiries from anon, authenticated;
grant select on public.enquiries to authenticated;
grant update (status) on public.enquiries to authenticated;

create policy "Admin can view enquiries"
  on public.enquiries for select
  to authenticated
  using (public.is_admin());

create policy "Admin can update enquiry status"
  on public.enquiries for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
