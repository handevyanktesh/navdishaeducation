-- GENERATED FILE, do not edit by hand

-- Test 01: 20261223101000_content_catalogue.sql
-- Live-DB safe: wrapped in BEGIN; ... ROLLBACK;, uses @example.invalid fixtures,
-- reuses existing admin if present, never touches pre-existing rows.

begin;

-- ============================================================================
-- 1. FIXTURES & CONSTRAINT TESTS
-- ============================================================================
do $$
declare
  v_admin_id uuid;
  v_student1 uuid := 'aaaaaaaa-0000-4000-8000-000000000001';
  v_teacher1 uuid := 'bbbbbbbb-0000-4000-8000-000000000001';
  v_pending  uuid := 'cccccccc-0000-4000-8000-000000000001';
  v_suspend  uuid := 'dddddddd-0000-4000-8000-000000000001';
  v_board_id uuid;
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
    (v_teacher1, 't_teacher1@example.invalid', now(), '{"full_name":"Teacher One"}'::jsonb),
    (v_pending,  't_pending@example.invalid',  now(), '{"full_name":"Pending User"}'::jsonb),
    (v_suspend,  't_suspend@example.invalid',  now(), '{"full_name":"Suspended User"}'::jsonb)
  on conflict (id) do nothing;

  update public.profiles set role = 'student', status = 'active',    full_name = 'Student One'    where id = v_student1;
  update public.profiles set role = 'teacher', status = 'active',    full_name = 'Teacher One'    where id = v_teacher1;
  update public.profiles set role = 'pending', status = 'pending',   full_name = 'Pending User'   where id = v_pending;
  update public.profiles set role = 'student', status = 'suspended', full_name = 'Suspended User' where id = v_suspend;

  -- Inactive board
  insert into public.boards (id, name, slug, display_order, is_active)
  values ('10000000-0000-4000-8000-000000000099', 'Archived Board Test', 'archived-board-test', 99, false);

  select id into v_board_id from public.boards where slug = 'cbse' limit 1;

  -- courses_kind_scope_check: board course without board_id or grade must fail (23514)
  begin
    insert into public.courses (board_id, grade, kind, title)
    values (null, 10, 'board', 'Invalid Board Course No Board');
    raise exception 'board course without board_id should fail';
  exception when sqlstate '23514' then null;
  end;

  begin
    insert into public.courses (board_id, grade, kind, title)
    values (v_board_id, null, 'board', 'Invalid Board Course No Grade');
    raise exception 'board course without grade should fail';
  exception when sqlstate '23514' then null;
  end;

  -- Foundation course without board_id and grade must succeed
  insert into public.courses (id, board_id, grade, kind, title, is_active)
  values ('30000000-0000-4000-8000-000000000091', null, null, 'foundation', 'Foundation Bridge Test', true);

  -- banners_image_path_check: bad paths must fail (23514), good path succeeds
  begin
    insert into public.banners (title, image_path) values ('Bad Traversal', '../secret.png');
    raise exception 'banner image_path with .. should fail';
  exception when sqlstate '23514' then null;
  end;

  begin
    insert into public.banners (title, image_path) values ('Bad Leading Slash', '/banners/hero.png');
    raise exception 'banner image_path with leading slash should fail';
  exception when sqlstate '23514' then null;
  end;

  begin
    insert into public.banners (title, image_path) values ('Bad Space', 'banners/my image.png');
    raise exception 'banner image_path with space should fail';
  exception when sqlstate '23514' then null;
  end;

  begin
    insert into public.banners (title, image_path) values ('Bad Length', repeat('a', 301));
    raise exception 'banner image_path > 300 chars should fail';
  exception when sqlstate '23514' then null;
  end;

  -- Banners across audience / status / date windows (including valid image_path)
  insert into public.banners (id, title, image_path, audience, status, display_order, starts_at, ends_at) values
    ('20000000-0000-4000-8000-000000000001', 'Shown All',       'banners/hero-01.webp', 'all',      'shown',  1, now() - interval '1 day', now() + interval '1 day'),
    ('20000000-0000-4000-8000-000000000002', 'Shown Students',  null,                   'students', 'shown',  2, null, null),
    ('20000000-0000-4000-8000-000000000003', 'Shown Teachers',  null,                   'teachers', 'shown',  3, null, null),
    ('20000000-0000-4000-8000-000000000004', 'Hidden Banner',   null,                   'all',      'hidden', 4, null, null),
    ('20000000-0000-4000-8000-000000000005', 'Expired Banner',  null,                   'all',      'shown',  5, now() - interval '5 days', now() - interval '1 day'),
    ('20000000-0000-4000-8000-000000000006', 'Future Banner',   null,                   'all',      'shown',  6, now() + interval '1 day',  now() + interval '5 days');
end $$;

-- ============================================================================
-- 2. PRIVILEGE CHECKS (NO INSERT/UPDATE/DELETE FOR ANON OR AUTHENTICATED)
-- ============================================================================
do $$
declare
  v_tbl text;
begin
  foreach v_tbl in array array['public.boards','public.courses','public.subjects','public.chapters','public.banners'] loop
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

-- ============================================================================
-- 3. ANON IMPERSONATION
-- ============================================================================
set local role anon;
select set_config('request.jwt.claims', '{}', true);

do $$
declare
  v_cnt integer;
begin
  begin
    select count(*) into v_cnt from public.boards;
    raise exception 'anon should fail SELECT on boards';
  exception when sqlstate '42501' then null;
  end;

  begin
    perform public.is_active_student();
    raise exception 'anon should fail calling is_active_student()';
  exception when sqlstate '42501' then null;
  end;
end $$;

-- ============================================================================
-- 4. PENDING & SUSPENDED USERS SEE 0 ROWS AND CANNOT WRITE
-- ============================================================================
set local role authenticated;

do $$
declare
  v_cnt integer;
begin
  perform set_config('request.jwt.claims', '{"sub":"cccccccc-0000-4000-8000-000000000001","role":"authenticated"}', true);
  select count(*) into v_cnt from public.boards;  assert v_cnt = 0, 'pending must see 0 boards';
  select count(*) into v_cnt from public.banners; assert v_cnt = 0, 'pending must see 0 banners';

  perform set_config('request.jwt.claims', '{"sub":"dddddddd-0000-4000-8000-000000000001","role":"authenticated"}', true);
  select count(*) into v_cnt from public.boards;  assert v_cnt = 0, 'suspended must see 0 boards';
  select count(*) into v_cnt from public.banners; assert v_cnt = 0, 'suspended must see 0 banners';
end $$;

-- ============================================================================
-- 5. ACTIVE STUDENT, TEACHER & ADMIN (SCOPED TO FIXTURE IDS)
-- ============================================================================
do $$
declare
  v_cnt integer;
begin
  -- Active student
  perform set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);
  select count(*) into v_cnt from public.boards where slug = 'archived-board-test';
  assert v_cnt = 0, 'student must not see inactive board';
  select count(*) into v_cnt from public.boards where slug in ('cbse','maharashtra-state-board','icse');
  assert v_cnt = 3, 'student must see 3 seeded active boards';

  select count(*) into v_cnt
    from public.banners
   where id between '20000000-0000-4000-8000-000000000001' and '20000000-0000-4000-8000-000000000006';
  assert v_cnt = 2, format('student should see 2 test banners (all + students), got %s', v_cnt);

  -- Write denial (42501)
  begin
    insert into public.boards (name, slug) values ('Hack', 'hack');
    raise exception 'student insert on boards should fail';
  exception when sqlstate '42501' then null;
  end;

  -- Active teacher
  perform set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-4000-8000-000000000001","role":"authenticated"}', true);
  select count(*) into v_cnt
    from public.banners
   where id between '20000000-0000-4000-8000-000000000001' and '20000000-0000-4000-8000-000000000006';
  assert v_cnt = 2, format('teacher should see 2 test banners (all + teachers), got %s', v_cnt);
  select count(*) into v_cnt
    from public.banners
   where id = '20000000-0000-4000-8000-000000000002';
  assert v_cnt = 0, 'teacher must not see students-only banner';

  -- Admin
  perform set_config('request.jwt.claims', json_build_object('sub', current_setting('test.admin_id'), 'role', 'authenticated')::text, true);
  select count(*) into v_cnt
    from public.banners
   where id between '20000000-0000-4000-8000-000000000001' and '20000000-0000-4000-8000-000000000006';
  assert v_cnt = 6, format('admin should see all 6 test banners, got %s', v_cnt);
  select count(*) into v_cnt from public.boards where slug = 'archived-board-test';
  assert v_cnt = 1, 'admin should see inactive board';
end $$;


rollback;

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


rollback;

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


rollback;

-- Test 04: 20261223104000_storage_banners_bucket.sql
-- Live-DB safe: verifies banners bucket configuration and confirms storage.objects has
-- no policy granting anon or authenticated access to the banners bucket.

begin;

do $$
declare
  v_public boolean;
  v_limit bigint;
  v_mimes text[];
  v_pol_count integer;
begin
  select public, file_size_limit, allowed_mime_types
    into v_public, v_limit, v_mimes
    from storage.buckets
   where id = 'banners';

  assert found, 'banners bucket must exist';
  assert v_public = true, 'banners bucket must be public';
  assert v_limit = 2097152, format('banners file_size_limit must be 2097152, got %s', v_limit);
  assert v_mimes @> array['image/png','image/jpeg','image/webp'], 'banners allowed_mime_types mismatch';

  select count(*)
    into v_pol_count
    from pg_policies
   where schemaname = 'storage'
     and tablename = 'objects'
     and (
       coalesce(qual, '') ilike '%banners%'
       or coalesce(with_check, '') ilike '%banners%'
     );

  assert v_pol_count = 0, format('storage.objects must have 0 policies referencing banners, found %s', v_pol_count);
end $$;


rollback;

select 'ALL TESTS PASSED' as result;
