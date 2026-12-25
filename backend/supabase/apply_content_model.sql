-- GENERATED FILE, do not edit by hand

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

-- Migration: 20261223102000_enrolments_and_teacher_assignments.sql
-- Purpose: Student course enrolments, teacher subject assignments,
--          SECURITY DEFINER access helpers, and student/teacher SELECT policies.

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table if not exists public.course_enrolments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete restrict,
  is_active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  enrolled_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint course_enrolments_student_course_uidx unique (student_id, course_id),
  constraint course_enrolments_valid_date_range
    check (ends_at is null or starts_at is null or ends_at >= starts_at)
);

create index if not exists course_enrolments_student_active_idx
  on public.course_enrolments (student_id, is_active);

create index if not exists course_enrolments_course_active_idx
  on public.course_enrolments (course_id, is_active);

create table if not exists public.subject_teachers (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subject_teachers_teacher_subject_uidx unique (teacher_id, subject_id)
);

create index if not exists subject_teachers_teacher_idx
  on public.subject_teachers (teacher_id);

create index if not exists subject_teachers_subject_idx
  on public.subject_teachers (subject_id);

-- ============================================================================
-- 2. TRIGGERS (UPDATED_AT + ROLE VALIDATION)
-- ============================================================================

drop trigger if exists course_enrolments_set_updated_at on public.course_enrolments;
create trigger course_enrolments_set_updated_at
  before update on public.course_enrolments
  for each row execute function public.set_updated_at();

drop trigger if exists subject_teachers_set_updated_at on public.subject_teachers;
create trigger subject_teachers_set_updated_at
  before update on public.subject_teachers
  for each row execute function public.set_updated_at();

create or replace function public.validate_enrolment_student()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
      from public.profiles p
     where p.id = new.student_id
       and p.role = 'student'
  ) then
    raise exception 'Enrolled user must have a student profile.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

revoke all on function public.validate_enrolment_student() from public, anon, authenticated;

drop trigger if exists course_enrolments_validate_student on public.course_enrolments;
create trigger course_enrolments_validate_student
  before insert or update of student_id on public.course_enrolments
  for each row execute function public.validate_enrolment_student();

create or replace function public.validate_subject_teacher()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
      from public.profiles p
     where p.id = new.teacher_id
       and p.role = 'teacher'
  ) then
    raise exception 'Assigned user must have a teacher profile.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

revoke all on function public.validate_subject_teacher() from public, anon, authenticated;

drop trigger if exists subject_teachers_validate_teacher on public.subject_teachers;
create trigger subject_teachers_validate_teacher
  before insert or update of teacher_id on public.subject_teachers
  for each row execute function public.validate_subject_teacher();

-- ============================================================================
-- 3. ACCESS HELPER FUNCTIONS
-- ============================================================================

create or replace function public.student_can_access_course(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_active_student()
    and exists (
      select 1
        from public.courses c
        join public.course_enrolments ce on ce.course_id = c.id
       where c.id = p_course_id
         and c.is_active = true
         and ce.student_id = (select auth.uid())
         and ce.is_active = true
         and (ce.starts_at is null or ce.starts_at <= now())
         and (ce.ends_at is null or ce.ends_at >= now())
    );
$$;

create or replace function public.student_can_access_subject(p_subject_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.subjects s
     where s.id = p_subject_id
       and s.is_active = true
       and public.student_can_access_course(s.course_id)
  );
$$;

create or replace function public.student_can_access_chapter(p_chapter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.chapters ch
     where ch.id = p_chapter_id
       and ch.is_active = true
       and public.student_can_access_subject(ch.subject_id)
  );
$$;

create or replace function public.is_teacher_assigned_to_subject(p_subject_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_active_teacher()
    and exists (
      select 1
        from public.subject_teachers st
        join public.subjects s on s.id = st.subject_id
        join public.courses c on c.id = s.course_id
       where st.teacher_id = (select auth.uid())
         and st.subject_id = p_subject_id
         and s.is_active = true
         and c.is_active = true
    );
$$;

create or replace function public.is_teacher_assigned_to_course(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_active_teacher()
    and exists (
      select 1
        from public.courses c
        join public.subjects s on s.course_id = c.id
        join public.subject_teachers st on st.subject_id = s.id
       where c.id = p_course_id
         and c.is_active = true
         and s.is_active = true
         and st.teacher_id = (select auth.uid())
    );
$$;

create or replace function public.teacher_can_access_chapter(p_chapter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.chapters ch
     where ch.id = p_chapter_id
       and ch.is_active = true
       and public.is_teacher_assigned_to_subject(ch.subject_id)
  );
$$;

revoke all on function public.student_can_access_course(uuid) from public, anon;
grant execute on function public.student_can_access_course(uuid) to authenticated;

revoke all on function public.student_can_access_subject(uuid) from public, anon;
grant execute on function public.student_can_access_subject(uuid) to authenticated;

revoke all on function public.student_can_access_chapter(uuid) from public, anon;
grant execute on function public.student_can_access_chapter(uuid) to authenticated;

revoke all on function public.is_teacher_assigned_to_subject(uuid) from public, anon;
grant execute on function public.is_teacher_assigned_to_subject(uuid) to authenticated;

revoke all on function public.is_teacher_assigned_to_course(uuid) from public, anon;
grant execute on function public.is_teacher_assigned_to_course(uuid) to authenticated;

revoke all on function public.teacher_can_access_chapter(uuid) from public, anon;
grant execute on function public.teacher_can_access_chapter(uuid) to authenticated;

-- ============================================================================
-- 4. RLS & READ-ONLY PRIVILEGES
-- ============================================================================

alter table public.course_enrolments enable row level security;
revoke all on public.course_enrolments from anon, authenticated;
grant select on public.course_enrolments to authenticated;

drop policy if exists "Admin can view all enrolments" on public.course_enrolments;
create policy "Admin can view all enrolments"
  on public.course_enrolments for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Active students can view own enrolments" on public.course_enrolments;
create policy "Active students can view own enrolments"
  on public.course_enrolments for select
  to authenticated
  using (
    public.is_active_student()
    and student_id = (select auth.uid())
  );

alter table public.subject_teachers enable row level security;
revoke all on public.subject_teachers from anon, authenticated;
grant select on public.subject_teachers to authenticated;

drop policy if exists "Admin can view all subject teacher assignments" on public.subject_teachers;
create policy "Admin can view all subject teacher assignments"
  on public.subject_teachers for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Active teachers can view own subject assignments" on public.subject_teachers;
create policy "Active teachers can view own subject assignments"
  on public.subject_teachers for select
  to authenticated
  using (
    public.is_active_teacher()
    and teacher_id = (select auth.uid())
  );

-- Catalogue SELECT policies for students and teachers (using helpers only)
drop policy if exists "Enrolled students can view active courses" on public.courses;
create policy "Enrolled students can view active courses"
  on public.courses for select
  to authenticated
  using (public.student_can_access_course(id));

drop policy if exists "Assigned teachers can view active courses" on public.courses;
create policy "Assigned teachers can view active courses"
  on public.courses for select
  to authenticated
  using (public.is_teacher_assigned_to_course(id));

drop policy if exists "Enrolled students can view active subjects" on public.subjects;
create policy "Enrolled students can view active subjects"
  on public.subjects for select
  to authenticated
  using (
    is_active = true
    and public.student_can_access_course(course_id)
  );

drop policy if exists "Assigned teachers can view active subjects" on public.subjects;
create policy "Assigned teachers can view active subjects"
  on public.subjects for select
  to authenticated
  using (
    is_active = true
    and public.is_teacher_assigned_to_subject(id)
  );

drop policy if exists "Enrolled students can view active chapters" on public.chapters;
create policy "Enrolled students can view active chapters"
  on public.chapters for select
  to authenticated
  using (public.student_can_access_chapter(id));

drop policy if exists "Assigned teachers can view active chapters" on public.chapters;
create policy "Assigned teachers can view active chapters"
  on public.chapters for select
  to authenticated
  using (public.teacher_can_access_chapter(id));

-- Migration: 20261223103000_live_classes_and_links.sql
-- Purpose: Live classes, isolated meeting links, hierarchy/teacher-assignment trigger,
--          join-window RLS helper, and read-only SELECT policies.

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table if not exists public.live_classes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete restrict,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  chapter_id uuid references public.chapters(id) on delete set null,
  teacher_id uuid not null references public.profiles(id) on delete restrict,
  teacher_name text not null,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 4000),
  starts_at timestamptz not null,
  duration_minutes integer not null check (duration_minutes between 5 and 480),
  status text not null default 'scheduled'
    check (status in ('scheduled', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists live_classes_course_starts_idx
  on public.live_classes (course_id, starts_at);

create index if not exists live_classes_subject_starts_idx
  on public.live_classes (subject_id, starts_at);

create index if not exists live_classes_teacher_starts_idx
  on public.live_classes (teacher_id, starts_at);

create table if not exists public.live_class_links (
  live_class_id uuid primary key references public.live_classes(id) on delete cascade,
  meeting_url text not null check (
    meeting_url ~* '^https://[^\s]+$'
    and char_length(meeting_url) <= 2048
  ),
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 2. TRIGGERS (UPDATED_AT + HIERARCHY & TEACHER VALIDATION)
-- ============================================================================

drop trigger if exists live_classes_set_updated_at on public.live_classes;
create trigger live_classes_set_updated_at
  before update on public.live_classes
  for each row execute function public.set_updated_at();

drop trigger if exists live_class_links_set_updated_at on public.live_class_links;
create trigger live_class_links_set_updated_at
  before update on public.live_class_links
  for each row execute function public.set_updated_at();

create or replace function public.validate_live_class_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_subject_course_id uuid;
  v_chapter_subject_id uuid;
  v_teacher_name text;
begin
  select course_id
    into v_subject_course_id
    from public.subjects
   where id = new.subject_id;

  if v_subject_course_id is null or v_subject_course_id <> new.course_id then
    raise exception 'Subject does not belong to the selected course.'
      using errcode = '23514';
  end if;

  if new.chapter_id is not null then
    select subject_id
      into v_chapter_subject_id
      from public.chapters
     where id = new.chapter_id;

    if v_chapter_subject_id is null or v_chapter_subject_id <> new.subject_id then
      raise exception 'Chapter does not belong to the selected subject.'
        using errcode = '23514';
    end if;
  end if;

  if tg_op = 'INSERT'
     or new.teacher_id is distinct from old.teacher_id
     or new.subject_id is distinct from old.subject_id then
    if not exists (
      select 1
        from public.profiles p
       where p.id = new.teacher_id
         and p.role = 'teacher'
         and p.status = 'active'
    ) then
      raise exception 'Assigned teacher must be an active teacher account.'
        using errcode = '23514';
    end if;

    if not exists (
      select 1
        from public.subject_teachers st
       where st.teacher_id = new.teacher_id
         and st.subject_id = new.subject_id
    ) then
      raise exception 'Teacher is not assigned to the selected subject.'
        using errcode = '23514';
    end if;
  end if;

  select p.full_name
    into v_teacher_name
    from public.profiles p
   where p.id = new.teacher_id;

  if found then
    new.teacher_name := coalesce(v_teacher_name, '');
  elsif tg_op = 'INSERT' then
    new.teacher_name := coalesce(new.teacher_name, '');
  else
    new.teacher_name := old.teacher_name;
  end if;

  return new;
end;
$$;

revoke all on function public.validate_live_class_write() from public, anon, authenticated;

drop trigger if exists live_classes_validate_write on public.live_classes;
create trigger live_classes_validate_write
  before insert or update on public.live_classes
  for each row execute function public.validate_live_class_write();

-- ============================================================================
-- 3. ACCESS HELPER FUNCTIONS
-- ============================================================================

create or replace function public.student_can_access_live_class(
  p_course_id uuid,
  p_subject_id uuid,
  p_chapter_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.student_can_access_course(p_course_id)
    and exists (
      select 1
        from public.subjects s
       where s.id = p_subject_id
         and s.course_id = p_course_id
         and s.is_active = true
    )
    and (
      p_chapter_id is null
      or exists (
        select 1
          from public.chapters ch
         where ch.id = p_chapter_id
           and ch.subject_id = p_subject_id
           and ch.is_active = true
      )
    );
$$;

create or replace function public.can_join_live_class(p_live_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin()
    or exists (
      select 1
        from public.live_classes lc
       where lc.id = p_live_class_id
         and (
           (
             public.is_active_teacher()
             and lc.teacher_id = (select auth.uid())
           )
           or (
             public.student_can_access_live_class(lc.course_id, lc.subject_id, lc.chapter_id)
             and lc.status = 'scheduled'
             and now() >= (lc.starts_at - interval '15 minutes')
             and now() <= (lc.starts_at + make_interval(mins => lc.duration_minutes))
           )
         )
    );
$$;

revoke all on function public.student_can_access_live_class(uuid, uuid, uuid) from public, anon;
grant execute on function public.student_can_access_live_class(uuid, uuid, uuid) to authenticated;

revoke all on function public.can_join_live_class(uuid) from public, anon;
grant execute on function public.can_join_live_class(uuid) to authenticated;

-- ============================================================================
-- 4. RLS & READ-ONLY PRIVILEGES
-- ============================================================================

alter table public.live_classes enable row level security;
revoke all on public.live_classes from anon, authenticated;
grant select on public.live_classes to authenticated;

drop policy if exists "Admin can view all live classes" on public.live_classes;
create policy "Admin can view all live classes"
  on public.live_classes for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Enrolled students can view live classes" on public.live_classes;
create policy "Enrolled students can view live classes"
  on public.live_classes for select
  to authenticated
  using (public.student_can_access_live_class(course_id, subject_id, chapter_id));

drop policy if exists "Active teachers can view assigned live classes" on public.live_classes;
create policy "Active teachers can view assigned live classes"
  on public.live_classes for select
  to authenticated
  using (
    public.is_active_teacher()
    and (
      teacher_id = (select auth.uid())
      or public.is_teacher_assigned_to_subject(subject_id)
    )
  );

alter table public.live_class_links enable row level security;
revoke all on public.live_class_links from anon, authenticated;
grant select on public.live_class_links to authenticated;

drop policy if exists "Authorized users can view live class links" on public.live_class_links;
create policy "Authorized users can view live class links"
  on public.live_class_links for select
  to authenticated
  using (public.can_join_live_class(live_class_id));

-- Migration: 20261223104000_storage_banners_bucket.sql
-- Purpose: Public Storage bucket for promotional/announcement banners.
--          No storage.objects policies for anon or authenticated; uploads/deletes
--          happen server-side via service role with random UUID file names.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'banners',
  'banners',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
