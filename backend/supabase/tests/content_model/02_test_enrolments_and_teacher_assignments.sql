-- Test 02: 20261223102000_enrolments_and_teacher_assignments.sql
-- Live-DB safe: covers role validation triggers, student isolation, suspended/expired/inactive
-- enrolments, inactive course hiding, unassigned teacher isolation, and 42501 write denial.

begin;

-- ============================================================================
-- 1. FIXTURES & ROLE-VALIDATION TRIGGER TESTS
-- ============================================================================
do $$
declare
  v_admin_id uuid;
  v_student1 uuid := 'aaaaaaaa-0000-4000-8000-000000000001';
  v_student2 uuid := 'aaaaaaaa-0000-4000-8000-000000000002';
  v_unenroll uuid := 'aaaaaaaa-0000-4000-8000-000000000003';
  v_pending  uuid := 'cccccccc-0000-4000-8000-000000000001';
  v_suspend  uuid := 'dddddddd-0000-4000-8000-000000000001';
  v_teacher1 uuid := 'bbbbbbbb-0000-4000-8000-000000000001';
  v_teacher2 uuid := 'bbbbbbbb-0000-4000-8000-000000000002';
  v_board_id uuid;
  v_c_active uuid := '30000000-0000-4000-8000-000000000001';
  v_c_inact  uuid := '30000000-0000-4000-8000-000000000002';
  v_c_exp    uuid := '30000000-0000-4000-8000-000000000003';
  v_c_off    uuid := '30000000-0000-4000-8000-000000000004';
  v_s_active uuid := '40000000-0000-4000-8000-000000000001';
  v_s_inact  uuid := '40000000-0000-4000-8000-000000000002';
  v_ch_act   uuid := '50000000-0000-4000-8000-000000000001';
  v_ch_inact uuid := '50000000-0000-4000-8000-000000000002';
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
    (v_student2, 't_student2@example.invalid', now(), '{"full_name":"Student Two"}'::jsonb),
    (v_unenroll, 't_unenroll@example.invalid', now(), '{"full_name":"Unenrolled"}'::jsonb),
    (v_pending,  't_pending@example.invalid',  now(), '{"full_name":"Pending User"}'::jsonb),
    (v_suspend,  't_suspend@example.invalid',  now(), '{"full_name":"Suspended"}'::jsonb),
    (v_teacher1, 't_teacher1@example.invalid', now(), '{"full_name":"Teacher One"}'::jsonb),
    (v_teacher2, 't_teacher2@example.invalid', now(), '{"full_name":"Teacher Two"}'::jsonb)
  on conflict (id) do nothing;

  update public.profiles set role = 'student', status = 'active',    full_name = 'Student One'  where id = v_student1;
  update public.profiles set role = 'student', status = 'active',    full_name = 'Student Two'  where id = v_student2;
  update public.profiles set role = 'student', status = 'active',    full_name = 'Unenrolled'   where id = v_unenroll;
  update public.profiles set role = 'pending', status = 'pending',   full_name = 'Pending User' where id = v_pending;
  update public.profiles set role = 'student', status = 'suspended', full_name = 'Suspended'    where id = v_suspend;
  update public.profiles set role = 'teacher', status = 'active',    full_name = 'Teacher One'  where id = v_teacher1;
  update public.profiles set role = 'teacher', status = 'active',    full_name = 'Teacher Two'  where id = v_teacher2;

  select id into v_board_id from public.boards where slug = 'cbse' limit 1;

  insert into public.courses (id, board_id, grade, kind, title, is_active) values
    (v_c_active, v_board_id, 10, 'board', 'Active Course Test', true),
    (v_c_inact,  v_board_id, 10, 'board', 'Inactive Course Test', false),
    (v_c_exp,    v_board_id, 10, 'board', 'Expired Enrol Course Test', true),
    (v_c_off,    v_board_id, 10, 'board', 'Disabled Enrol Course Test', true);

  insert into public.subjects (id, course_id, title, is_active) values
    (v_s_active, v_c_active, 'Math Test', true),
    (v_s_inact,  v_c_inact,  'Science Hidden Test', true);

  insert into public.chapters (id, subject_id, title, is_active) values
    (v_ch_act,   v_s_active, 'Algebra Test', true),
    (v_ch_inact, v_s_inact,  'Physics Hidden Test', true);

  -- Role validation triggers: teacher/pending cannot be enrolled as student; student/pending cannot be assigned as teacher
  begin
    insert into public.course_enrolments (student_id, course_id) values (v_teacher1, v_c_active);
    raise exception 'enrolling a teacher as student should fail with 23514';
  exception when sqlstate '23514' then null;
  end;

  begin
    insert into public.course_enrolments (student_id, course_id) values (v_pending, v_c_active);
    raise exception 'enrolling a pending user as student should fail with 23514';
  exception when sqlstate '23514' then null;
  end;

  begin
    insert into public.subject_teachers (teacher_id, subject_id) values (v_student1, v_s_active);
    raise exception 'assigning a student as teacher should fail with 23514';
  exception when sqlstate '23514' then null;
  end;

  begin
    insert into public.subject_teachers (teacher_id, subject_id) values (v_pending, v_s_active);
    raise exception 'assigning a pending user as teacher should fail with 23514';
  exception when sqlstate '23514' then null;
  end;

  -- Valid enrolments (including suspended student with role = 'student')
  insert into public.course_enrolments (student_id, course_id, is_active, starts_at, ends_at) values
    (v_student1, v_c_active, true,  now() - interval '1 day', now() + interval '10 days'),
    (v_student1, v_c_inact,  true,  null, null),
    (v_student1, v_c_exp,    true,  now() - interval '10 days', now() - interval '1 day'),
    (v_student1, v_c_off,    false, null, null),
    (v_student2, v_c_active, true,  null, null),
    (v_suspend,  v_c_active, true,  null, null);

  insert into public.subject_teachers (teacher_id, subject_id) values
    (v_teacher1, v_s_active);
end $$;

-- ============================================================================
-- 2. PRIVILEGE & ANON CHECKS
-- ============================================================================
do $$
declare
  v_tbl text;
begin
  foreach v_tbl in array array['public.course_enrolments','public.subject_teachers'] loop
    assert not has_table_privilege('anon', v_tbl, 'SELECT'), format('anon should not have SELECT on %s', v_tbl);
    assert not has_table_privilege('anon', v_tbl, 'INSERT'), format('anon should not have INSERT on %s', v_tbl);
    assert not has_table_privilege('anon', v_tbl, 'UPDATE'), format('anon should not have UPDATE on %s', v_tbl);
    assert not has_table_privilege('anon', v_tbl, 'DELETE'), format('anon should not have DELETE on %s', v_tbl);
    assert has_table_privilege('authenticated', v_tbl, 'SELECT'), format('authenticated needs SELECT on %s', v_tbl);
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
    perform public.student_can_access_course('30000000-0000-4000-8000-000000000001');
    raise exception 'anon should fail calling student_can_access_course';
  exception when sqlstate '42501' then null;
  end;
  begin
    perform public.is_teacher_assigned_to_course('30000000-0000-4000-8000-000000000001');
    raise exception 'anon should fail calling is_teacher_assigned_to_course';
  exception when sqlstate '42501' then null;
  end;
end $$;

-- ============================================================================
-- 3. ROLE IMPERSONATION TESTS (SCOPED TO FIXTURE IDS)
-- ============================================================================
set local role authenticated;

do $$
declare
  v_cnt integer;
begin
  -- Student 1
  perform set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);
  select count(*) into v_cnt from public.course_enrolments where student_id <> 'aaaaaaaa-0000-4000-8000-000000000001';
  assert v_cnt = 0, 'student 1 must not see student 2 enrolment';
  select count(*) into v_cnt from public.courses  where id in ('30000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000004');
  assert v_cnt = 1, format('student 1 should see 1 active enrolled course, got %s', v_cnt);
  select count(*) into v_cnt from public.subjects where id in ('40000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000002');
  assert v_cnt = 1, 'student 1 must not see subjects of inactive course';
  select count(*) into v_cnt from public.chapters where id in ('50000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000002');
  assert v_cnt = 1, 'student 1 must not see chapters of inactive course';
  select count(*) into v_cnt from public.subject_teachers;
  assert v_cnt = 0, 'student must see 0 subject_teachers';

  begin
    insert into public.course_enrolments (student_id, course_id) values ('aaaaaaaa-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001');
    raise exception 'student insert on course_enrolments should fail';
  exception when sqlstate '42501' then null;
  end;

  -- Unenrolled student
  perform set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000003","role":"authenticated"}', true);
  select count(*) into v_cnt from public.courses where id in ('30000000-0000-4000-8000-000000000001');
  assert v_cnt = 0, 'unenrolled student must see 0 courses';

  -- Suspended student WITH valid enrolment
  perform set_config('request.jwt.claims', '{"sub":"dddddddd-0000-4000-8000-000000000001","role":"authenticated"}', true);
  select count(*) into v_cnt from public.course_enrolments; assert v_cnt = 0, 'suspended student must see 0 enrolments';
  select count(*) into v_cnt from public.courses;  assert v_cnt = 0, 'suspended student must see 0 courses';
  select count(*) into v_cnt from public.subjects; assert v_cnt = 0, 'suspended student must see 0 subjects';
  select count(*) into v_cnt from public.chapters; assert v_cnt = 0, 'suspended student must see 0 chapters';

  -- Teacher 1 (assigned) vs Teacher 2 (unassigned)
  perform set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-4000-8000-000000000001","role":"authenticated"}', true);
  select count(*) into v_cnt from public.courses  where id in ('30000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000002');
  assert v_cnt = 1, 'teacher 1 should see 1 assigned course';
  select count(*) into v_cnt from public.subjects where id in ('40000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000002');
  assert v_cnt = 1, 'teacher 1 should see 1 assigned subject';
  select count(*) into v_cnt from public.chapters where id in ('50000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000002');
  assert v_cnt = 1, 'teacher 1 should see 1 assigned chapter';
  select count(*) into v_cnt from public.course_enrolments;
  assert v_cnt = 0, 'teacher must see 0 student enrolments';

  perform set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}', true);
  select count(*) into v_cnt from public.courses where id = '30000000-0000-4000-8000-000000000001';
  assert v_cnt = 0, 'unassigned teacher 2 must see 0 courses';
  select count(*) into v_cnt from public.subjects where id = '40000000-0000-4000-8000-000000000001';
  assert v_cnt = 0, 'unassigned teacher 2 must see 0 subjects';
  select count(*) into v_cnt from public.subject_teachers where teacher_id = 'bbbbbbbb-0000-4000-8000-000000000002';
  assert v_cnt = 0, 'unassigned teacher 2 must see 0 assignments';

  -- Admin
  perform set_config('request.jwt.claims', json_build_object('sub', current_setting('test.admin_id'), 'role', 'authenticated')::text, true);
  select count(*) into v_cnt from public.course_enrolments where course_id in ('30000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000004');
  assert v_cnt = 6, format('admin should see 6 fixture enrolments, got %s', v_cnt);
end $$;

do $$ begin raise notice 'ALL TESTS PASSED'; end $$;

rollback;
