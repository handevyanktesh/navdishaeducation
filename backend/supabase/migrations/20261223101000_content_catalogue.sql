-- Migration: 20261223101000_content_catalogue.sql
-- Purpose: Global content catalogue (boards, courses, subjects, chapters, banners),
--          is_active_student() helper, read-only authenticated privileges, and board seeds.

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table if not exists public.boards (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 200),
  slug text not null unique,
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists boards_name_lower_uidx
  on public.boards (lower(trim(name)));

create index if not exists boards_active_order_idx
  on public.boards (is_active, display_order);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  board_id uuid references public.boards(id) on delete restrict,
  grade smallint check (grade is null or (grade between 5 and 12)),
  kind text not null default 'board' check (kind in ('board', 'foundation')),
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 4000),
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint courses_kind_scope_check
    check (kind = 'foundation' or (board_id is not null and grade is not null))
);

do $$
begin
  if not exists (
    select 1
      from pg_constraint
     where conname = 'courses_kind_scope_check'
       and conrelid = 'public.courses'::regclass
  ) then
    alter table public.courses
      add constraint courses_kind_scope_check
      check (kind = 'foundation' or (board_id is not null and grade is not null));
  end if;
end $$;

create unique index if not exists courses_scope_title_lower_uidx
  on public.courses (
    coalesce(board_id, '00000000-0000-0000-0000-000000000000'::uuid),
    coalesce(grade, 0),
    kind,
    lower(trim(title))
  );

create index if not exists courses_board_grade_active_idx
  on public.courses (board_id, grade, is_active, display_order);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 200),
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists subjects_course_title_lower_uidx
  on public.subjects (course_id, lower(trim(title)));

create index if not exists subjects_course_order_idx
  on public.subjects (course_id, is_active, display_order);

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 4000),
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists chapters_subject_title_lower_uidx
  on public.chapters (subject_id, lower(trim(title)));

create index if not exists chapters_subject_order_idx
  on public.chapters (subject_id, is_active, display_order);

create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 4000),
  image_path text,
  link_url text check (
    link_url is null
    or (link_url ~* '^https://[^\s]+$' and char_length(link_url) <= 2048)
  ),
  audience text not null default 'all' check (audience in ('all', 'students', 'teachers')),
  status text not null default 'hidden' check (status in ('shown', 'hidden')),
  display_order integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint banners_valid_date_range
    check (ends_at is null or starts_at is null or ends_at >= starts_at),
  constraint banners_image_path_check
    check (
      image_path is null
      or (
        char_length(image_path) <= 300
        and image_path ~ '^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$'
        and image_path !~ '\.\.'
      )
    )
);

do $$
begin
  if not exists (
    select 1
      from pg_constraint
     where conname = 'banners_image_path_check'
       and conrelid = 'public.banners'::regclass
  ) then
    alter table public.banners
      add constraint banners_image_path_check
      check (
        image_path is null
        or (
          char_length(image_path) <= 300
          and image_path ~ '^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$'
          and image_path !~ '\.\.'
        )
      );
  end if;
end $$;

create index if not exists banners_status_audience_order_idx
  on public.banners (status, audience, display_order);

-- ============================================================================
-- 2. UPDATED_AT TRIGGERS
-- ============================================================================

drop trigger if exists boards_set_updated_at on public.boards;
create trigger boards_set_updated_at
  before update on public.boards
  for each row execute function public.set_updated_at();

drop trigger if exists courses_set_updated_at on public.courses;
create trigger courses_set_updated_at
  before update on public.courses
  for each row execute function public.set_updated_at();

drop trigger if exists subjects_set_updated_at on public.subjects;
create trigger subjects_set_updated_at
  before update on public.subjects
  for each row execute function public.set_updated_at();

drop trigger if exists chapters_set_updated_at on public.chapters;
create trigger chapters_set_updated_at
  before update on public.chapters
  for each row execute function public.set_updated_at();

drop trigger if exists banners_set_updated_at on public.banners;
create trigger banners_set_updated_at
  before update on public.banners
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 3. HELPER FUNCTION
-- ============================================================================

create or replace function public.is_active_student()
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
       and role = 'student'
       and status = 'active'
  );
$$;

revoke all on function public.is_active_student() from public, anon;
grant execute on function public.is_active_student() to authenticated;

-- ============================================================================
-- 4. RLS & READ-ONLY PRIVILEGES
-- ============================================================================

alter table public.boards enable row level security;
revoke all on public.boards from anon, authenticated;
grant select on public.boards to authenticated;

drop policy if exists "Admin can view all boards" on public.boards;
create policy "Admin can view all boards"
  on public.boards for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Active students and teachers can view active boards" on public.boards;
create policy "Active students and teachers can view active boards"
  on public.boards for select
  to authenticated
  using (
    is_active = true
    and (public.is_active_student() or public.is_active_teacher())
  );

alter table public.courses enable row level security;
revoke all on public.courses from anon, authenticated;
grant select on public.courses to authenticated;

drop policy if exists "Admin can view all courses" on public.courses;
create policy "Admin can view all courses"
  on public.courses for select
  to authenticated
  using (public.is_admin());

alter table public.subjects enable row level security;
revoke all on public.subjects from anon, authenticated;
grant select on public.subjects to authenticated;

drop policy if exists "Admin can view all subjects" on public.subjects;
create policy "Admin can view all subjects"
  on public.subjects for select
  to authenticated
  using (public.is_admin());

alter table public.chapters enable row level security;
revoke all on public.chapters from anon, authenticated;
grant select on public.chapters to authenticated;

drop policy if exists "Admin can view all chapters" on public.chapters;
create policy "Admin can view all chapters"
  on public.chapters for select
  to authenticated
  using (public.is_admin());

alter table public.banners enable row level security;
revoke all on public.banners from anon, authenticated;
grant select on public.banners to authenticated;

drop policy if exists "Admin can view all banners" on public.banners;
create policy "Admin can view all banners"
  on public.banners for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Active students can view shown student banners" on public.banners;
create policy "Active students can view shown student banners"
  on public.banners for select
  to authenticated
  using (
    public.is_active_student()
    and status = 'shown'
    and audience in ('all', 'students')
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at >= now())
  );

drop policy if exists "Active teachers can view shown teacher banners" on public.banners;
create policy "Active teachers can view shown teacher banners"
  on public.banners for select
  to authenticated
  using (
    public.is_active_teacher()
    and status = 'shown'
    and audience in ('all', 'teachers')
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at >= now())
  );

-- ============================================================================
-- 5. SEED DATA (IDEMPOTENT)
-- ============================================================================

insert into public.boards (name, slug, display_order, is_active)
values
  ('CBSE', 'cbse', 1, true),
  ('Maharashtra State Board', 'maharashtra-state-board', 2, true),
  ('ICSE', 'icse', 3, true)
on conflict (slug) do nothing;
