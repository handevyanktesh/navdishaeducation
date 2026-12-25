-- Rollback 03 (run second): reverses 20261223103000_live_classes_and_links.sql

drop policy if exists "Authorized users can view live class links" on public.live_class_links;
drop policy if exists "Active teachers can view assigned live classes" on public.live_classes;
drop policy if exists "Enrolled students can view live classes" on public.live_classes;
drop policy if exists "Admin can view all live classes" on public.live_classes;

drop trigger if exists live_classes_validate_write on public.live_classes;
drop trigger if exists live_class_links_set_updated_at on public.live_class_links;
drop trigger if exists live_classes_set_updated_at on public.live_classes;

drop table if exists public.live_class_links;
drop table if exists public.live_classes;

drop function if exists public.can_join_live_class(uuid);
drop function if exists public.student_can_access_live_class(uuid, uuid, uuid);
drop function if exists public.validate_live_class_write();
