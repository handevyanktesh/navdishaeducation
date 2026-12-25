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
