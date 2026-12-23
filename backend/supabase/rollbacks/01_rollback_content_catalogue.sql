-- Rollback 01 (run last): reverses 20261223101000_content_catalogue.sql

drop policy if exists "Active teachers can view shown teacher banners" on public.banners;
drop policy if exists "Active students can view shown student banners" on public.banners;
drop policy if exists "Admin can view all banners" on public.banners;
drop policy if exists "Admin can view all chapters" on public.chapters;
drop policy if exists "Admin can view all subjects" on public.subjects;
drop policy if exists "Admin can view all courses" on public.courses;
drop policy if exists "Active students and teachers can view active boards" on public.boards;
drop policy if exists "Admin can view all boards" on public.boards;

drop trigger if exists banners_set_updated_at on public.banners;
drop trigger if exists chapters_set_updated_at on public.chapters;
drop trigger if exists subjects_set_updated_at on public.subjects;
drop trigger if exists courses_set_updated_at on public.courses;
drop trigger if exists boards_set_updated_at on public.boards;

drop table if exists public.banners;
drop table if exists public.chapters;
drop table if exists public.subjects;
drop table if exists public.courses;
drop table if exists public.boards;

drop function if exists public.is_active_student();
