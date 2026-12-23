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
