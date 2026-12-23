-- Rollback 02 (run third): reverses 20261223102000_enrolments_and_teacher_assignments.sql

drop policy if exists "Assigned teachers can view active chapters" on public.chapters;
drop policy if exists "Enrolled students can view active chapters" on public.chapters;
drop policy if exists "Assigned teachers can view active subjects" on public.subjects;
drop policy if exists "Enrolled students can view active subjects" on public.subjects;
drop policy if exists "Assigned teachers can view active courses" on public.courses;
drop policy if exists "Enrolled students can view active courses" on public.courses;

drop policy if exists "Active teachers can view own subject assignments" on public.subject_teachers;
drop policy if exists "Admin can view all subject teacher assignments" on public.subject_teachers;
drop policy if exists "Active students can view own enrolments" on public.course_enrolments;
drop policy if exists "Admin can view all enrolments" on public.course_enrolments;

drop trigger if exists subject_teachers_validate_teacher on public.subject_teachers;
drop trigger if exists course_enrolments_validate_student on public.course_enrolments;
drop trigger if exists subject_teachers_set_updated_at on public.subject_teachers;
drop trigger if exists course_enrolments_set_updated_at on public.course_enrolments;

drop table if exists public.subject_teachers;
drop table if exists public.course_enrolments;

drop function if exists public.validate_subject_teacher();
drop function if exists public.validate_enrolment_student();

drop function if exists public.teacher_can_access_chapter(uuid);
drop function if exists public.is_teacher_assigned_to_course(uuid);
drop function if exists public.is_teacher_assigned_to_subject(uuid);
drop function if exists public.student_can_access_chapter(uuid);
drop function if exists public.student_can_access_subject(uuid);
drop function if exists public.student_can_access_course(uuid);
