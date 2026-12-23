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

do $$ begin raise notice 'ALL TESTS PASSED'; end $$;

rollback;
