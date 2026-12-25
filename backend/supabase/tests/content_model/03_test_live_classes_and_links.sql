-- Test 03: 20261223103000_live_classes_and_links.sql
-- Live-DB safe: covers trigger enforcement (unassigned teacher rejected, teacher_name refreshed
-- on update, editing completed class after teacher suspension), join-window boundaries,
-- cancelled/completed link hiding, teacher link isolation, and 42501 write denial.

begin;

-- ============================================================================
-- 1. FIXTURES & TRIGGER BEHAVIOR TESTS
-- ============================================================================
do $$
declare
  v_admin_id uuid;
  v_student1 uuid := 'aaaaaaaa-0000-4000-8000-000000000001';
  v_unenroll uuid := 'aaaaaaaa-0000-4000-8000-000000000003';
  v_suspend  uuid := 'dddddddd-0000-4000-8000-000000000001';
  v_teacher1 uuid := 'bbbbbbbb-0000-4000-8000-000000000001';
  v_teacher2 uuid := 'bbbbbbbb-0000-4000-8000-000000000002';
  v_teacher3 uuid := 'bbbbbbbb-0000-4000-8000-000000000003';
  v_board_id uuid;
  v_c_active uuid := '30000000-0000-4000-8000-000000000001';
  v_c_inact  uuid := '30000000-0000-4000-8000-000000000002';
  v_s_active uuid := '40000000-0000-4000-8000-000000000001';
  v_s_inact  uuid := '40000000-0000-4000-8000-000000000002';
  v_ch_act   uuid := '50000000-0000-4000-8000-000000000001';
  v_lc_exact_start uuid := '60000000-0000-4000-8000-000000000001';
  v_lc_too_early   uuid := '60000000-0000-4000-8000-000000000002';
  v_lc_exact_end   uuid := '60000000-0000-4000-8000-000000000003';
  v_lc_expired     uuid := '60000000-0000-4000-8000-000000000004';
  v_lc_cancelled   uuid := '60000000-0000-4000-8000-000000000005';
  v_lc_completed   uuid := '60000000-0000-4000-8000-000000000006';
  v_lc_inact_c     uuid := '60000000-0000-4000-8000-000000000007';
  v_lc_susp_done   uuid := '60000000-0000-4000-8000-000000000008';
  v_tname text;
begin
  select id into v_admin_id from public.profiles where role = 'admin' limit 1;
  if v_admin_id is null then
    v_admin_id := '99999999-0000-4000-8000-000000000001';
    insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
    values (v_admin_id, 'navdishaeducation@gmail.com', now(), '{"full_name":"Admin"}'::jsonb)
    on conflict (id) do nothing;
    update public.profiles set role = 'admin', status = 'active', full_name = 'Admin' where id = v_admin_id;
  end if;
  perform set_config('test.admin_id', v_admin_id::text, true);

  insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
    (v_student1, 't_student1@example.invalid', now(), '{"full_name":"Student One"}'::jsonb),
    (v_unenroll, 't_unenroll@example.invalid', now(), '{"full_name":"Unenrolled"}'::jsonb),
    (v_suspend,  't_suspend@example.invalid',  now(), '{"full_name":"Suspended"}'::jsonb),
    (v_teacher1, 't_teacher1@example.invalid', now(), '{"full_name":"Prof. Sharma"}'::jsonb),
    (v_teacher2, 't_teacher2@example.invalid', now(), '{"full_name":"Prof. Verma"}'::jsonb),
    (v_teacher3, 't_teacher3@example.invalid', now(), '{"full_name":"Prof. Joshi"}'::jsonb)
  on conflict (id) do nothing;

  update public.profiles set role = 'student', status = 'active',    full_name = 'Student One'  where id = v_student1;
  update public.profiles set role = 'student', status = 'active',    full_name = 'Unenrolled'   where id = v_unenroll;
  update public.profiles set role = 'student', status = 'suspended', full_name = 'Suspended'    where id = v_suspend;
  update public.profiles set role = 'teacher', status = 'active',    full_name = 'Prof. Sharma' where id = v_teacher1;
  update public.profiles set role = 'teacher', status = 'active',    full_name = 'Prof. Verma'  where id = v_teacher2;
  update public.profiles set role = 'teacher', status = 'active',    full_name = 'Prof. Joshi'  where id = v_teacher3;

  select id into v_board_id from public.boards where slug = 'cbse' limit 1;

  insert into public.courses (id, board_id, grade, kind, title, is_active) values
    (v_c_active, v_board_id, 10, 'board', 'Live Course Test', true),
    (v_c_inact,  v_board_id, 10, 'board', 'Inactive Live Course Test', false);

  insert into public.subjects (id, course_id, title, is_active) values
    (v_s_active, v_c_active, 'Physics Test', true),
    (v_s_inact,  v_c_inact,  'Chemistry Test', true);

  insert into public.chapters (id, subject_id, title, is_active) values
    (v_ch_act, v_s_active, 'Optics Test', true);

  insert into public.course_enrolments (student_id, course_id, is_active) values
    (v_student1, v_c_active, true),
    (v_student1, v_c_inact,  true),
    (v_suspend,  v_c_active, true);

  insert into public.subject_teachers (teacher_id, subject_id) values
    (v_teacher1, v_s_active),
    (v_teacher1, v_s_inact),
    (v_teacher3, v_s_active);

  -- Trigger must reject unassigned teacher2
  begin
    insert into public.live_classes (course_id, subject_id, teacher_id, teacher_name, title, starts_at, duration_minutes)
    values (v_c_active, v_s_active, v_teacher2, 'ignored', 'Bad Class', now(), 60);
    raise exception 'trigger should reject unassigned teacher2';
  exception when sqlstate '23514' then null;
  end;

  -- Insert boundary test classes (transaction now() is frozen in PostgreSQL)
  insert into public.live_classes (id, course_id, subject_id, chapter_id, teacher_id, teacher_name, title, starts_at, duration_minutes, status) values
    (v_lc_exact_start, v_c_active, v_s_active, v_ch_act, v_teacher1, 'placeholder', 'Exact -15m',    now() + interval '15 minutes', 60, 'scheduled'),
    (v_lc_too_early,   v_c_active, v_s_active, v_ch_act, v_teacher1, 'placeholder', 'Too Early',     now() + interval '15 minutes 1 second', 60, 'scheduled'),
    (v_lc_exact_end,   v_c_active, v_s_active, v_ch_act, v_teacher1, 'placeholder', 'Exact End',     now() - interval '60 minutes', 60, 'scheduled'),
    (v_lc_expired,     v_c_active, v_s_active, v_ch_act, v_teacher1, 'placeholder', '1s Past End',   now() - interval '60 minutes 1 second', 60, 'scheduled'),
    (v_lc_cancelled,   v_c_active, v_s_active, v_ch_act, v_teacher1, 'placeholder', 'Cancelled',     now(), 60, 'cancelled'),
    (v_lc_completed,   v_c_active, v_s_active, v_ch_act, v_teacher1, 'placeholder', 'Completed',     now(), 60, 'completed'),
    (v_lc_inact_c,     v_c_inact,  v_s_inact,  null,     v_teacher1, 'placeholder', 'Hidden Course', now(), 60, 'scheduled'),
    (v_lc_susp_done,   v_c_active, v_s_active, v_ch_act, v_teacher3, 'placeholder', 'Done By T3',    now() - interval '2 days', 60, 'completed');

  select teacher_name into v_tname from public.live_classes where id = v_lc_exact_start;
  assert v_tname = 'Prof. Sharma', format('trigger should populate teacher_name, got %s', v_tname);

  -- Refresh teacher_name when teacher full_name changes and class is edited
  update public.profiles set full_name = 'Dr. Sharma' where id = v_teacher1;
  update public.live_classes set title = 'Exact -15m Updated' where id = v_lc_exact_start;
  select teacher_name into v_tname from public.live_classes where id = v_lc_exact_start;
  assert v_tname = 'Dr. Sharma', format('teacher_name should refresh on class edit, got %s', v_tname);

  -- Admin can still edit a completed class after its teacher is suspended (without changing teacher_id/subject_id)
  update public.profiles set status = 'suspended' where id = v_teacher3;
  update public.live_classes set description = 'Archived notes added' where id = v_lc_susp_done;

  insert into public.live_class_links (live_class_id, meeting_url) values
    (v_lc_exact_start, 'https://meet.example.invalid/1'),
    (v_lc_too_early,   'https://meet.example.invalid/2'),
    (v_lc_exact_end,   'https://meet.example.invalid/3'),
    (v_lc_expired,     'https://meet.example.invalid/4'),
    (v_lc_cancelled,   'https://meet.example.invalid/5'),
    (v_lc_completed,   'https://meet.example.invalid/6'),
    (v_lc_inact_c,     'https://meet.example.invalid/7');
end $$;

-- ============================================================================
-- 2. PRIVILEGE & ANON CHECKS
-- ============================================================================
do $$
declare
  v_tbl text;
begin
  foreach v_tbl in array array['public.live_classes','public.live_class_links'] loop
    assert not has_table_privilege('anon', v_tbl, 'SELECT'), format('anon should not have SELECT on %s', v_tbl);
    assert not has_table_privilege('authenticated', v_tbl, 'INSERT'), format('authenticated should not have INSERT on %s', v_tbl);
    assert not has_table_privilege('authenticated', v_tbl, 'UPDATE'), format('authenticated should not have UPDATE on %s', v_tbl);
    assert not has_table_privilege('authenticated', v_tbl, 'DELETE'), format('authenticated should not have DELETE on %s', v_tbl);
  end loop;
end $$;

set local role anon;
select set_config('request.jwt.claims', '{}', true);
do $$
begin
  begin
    perform public.can_join_live_class('60000000-0000-4000-8000-000000000001');
    raise exception 'anon should fail calling can_join_live_class';
  exception when sqlstate '42501' then null;
  end;
end $$;

-- ============================================================================
-- 3. STUDENT, SUSPENDED, TEACHER & ADMIN IMPERSONATION (SCOPED TO FIXTURE IDS)
-- ============================================================================
set local role authenticated;

do $$
declare
  v_cnt integer;
begin
  -- Active enrolled student
  perform set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);
  select count(*) into v_cnt
    from public.live_classes
   where id between '60000000-0000-4000-8000-000000000001' and '60000000-0000-4000-8000-000000000008';
  assert v_cnt = 7, format('student should see 7 live_classes in active course, got %s', v_cnt);

  select count(*) into v_cnt
    from public.live_class_links
   where live_class_id between '60000000-0000-4000-8000-000000000001' and '60000000-0000-4000-8000-000000000008';
  assert v_cnt = 2, format('student should see exactly 2 join-window links, got %s', v_cnt);

  select count(*) into v_cnt from public.live_class_links where live_class_id = '60000000-0000-4000-8000-000000000001';
  assert v_cnt = 1, 'exact -15m boundary must be allowed';
  select count(*) into v_cnt from public.live_class_links where live_class_id = '60000000-0000-4000-8000-000000000002';
  assert v_cnt = 0, '-15m1s must be denied';
  select count(*) into v_cnt from public.live_class_links where live_class_id = '60000000-0000-4000-8000-000000000003';
  assert v_cnt = 1, 'exact end boundary must be allowed';
  select count(*) into v_cnt from public.live_class_links where live_class_id = '60000000-0000-4000-8000-000000000004';
  assert v_cnt = 0, '1s past end must be denied';
  select count(*) into v_cnt from public.live_class_links where live_class_id in ('60000000-0000-4000-8000-000000000005','60000000-0000-4000-8000-000000000006');
  assert v_cnt = 0, 'cancelled and completed classes must never expose links';

  -- Write denial
  begin
    update public.live_class_links set meeting_url = 'https://evil.example.invalid' where live_class_id = '60000000-0000-4000-8000-000000000001';
    raise exception 'student update on live_class_links should fail';
  exception when sqlstate '42501' then null;
  end;

  -- Suspended student
  perform set_config('request.jwt.claims', '{"sub":"dddddddd-0000-4000-8000-000000000001","role":"authenticated"}', true);
  select count(*) into v_cnt from public.live_classes;     assert v_cnt = 0, 'suspended sees 0 live_classes';
  select count(*) into v_cnt from public.live_class_links; assert v_cnt = 0, 'suspended sees 0 links';

  -- Owning active teacher (teacher1) sees all 7 own links
  perform set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-4000-8000-000000000001","role":"authenticated"}', true);
  select count(*) into v_cnt
    from public.live_class_links
   where live_class_id between '60000000-0000-4000-8000-000000000001' and '60000000-0000-4000-8000-000000000007';
  assert v_cnt = 7, format('owning teacher1 should see 7 own links, got %s', v_cnt);

  -- Teacher2 cannot read teacher1's links
  perform set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}', true);
  select count(*) into v_cnt
    from public.live_class_links
   where live_class_id between '60000000-0000-4000-8000-000000000001' and '60000000-0000-4000-8000-000000000007';
  assert v_cnt = 0, 'teacher2 must not see teacher1 links';

  -- Admin sees all 7 fixture links
  perform set_config('request.jwt.claims', json_build_object('sub', current_setting('test.admin_id'), 'role', 'authenticated')::text, true);
  select count(*) into v_cnt
    from public.live_class_links
   where live_class_id between '60000000-0000-4000-8000-000000000001' and '60000000-0000-4000-8000-000000000007';
  assert v_cnt = 7, 'admin sees all 7 fixture links';
end $$;

do $$ begin raise notice 'ALL TESTS PASSED'; end $$;

rollback;
