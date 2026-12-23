# NavDisha Education — Content & Live Class Model (Phase 2A Design)

> **Status:** Read-only design proposal on branch `feat/content-model`. No migrations, code changes, or live database changes have been made.  
> **Safety Context:** There is **one** live Supabase project; all future migrations must be strictly additive, idempotent, and tested via role-impersonation SQL before applying. Student data belongs to **minors**.

---

## 1. Audit of the Existing System

### Existing Tables (`backend/supabase/migrations/`)
| Table | Purpose | Key Protections |
|---|---|---|
| `public.schools` | Partner schools (`id`, `name`, `city`, `board`) | RLS enabled; `schools_prevent_delete_if_referenced` trigger |
| `public.profiles` | User identity & access (`id`, `email`, `full_name`, `role`, `status`, `school_id`) | Single-admin index/check; `REVOKE UPDATE` + `GRANT UPDATE (full_name)`; `profiles_guard_privileged_columns` trigger; `profiles_prevent_admin_delete` trigger |
| `public.invitations` | Admin-issued email invites (`teacher` / `student`) | Unique pending index on `lower(email)`; claimed only when `email_confirmed_at IS NOT NULL` |
| `public.enquiries` | Public partnership enquiries | `anon` revoked; service-role insert; admin-only select/update(`status`) |
| `public.user_private_details` | Isolated `gender` (`user_id` PK) | Self-access + admin-only read via RLS; `GRANT UPDATE (gender)` |
| `public.audit_logs` | Immutable admin activity log | `anon` revoked; admin `SELECT` only; service-role insert |

### Existing Helper Functions & Conventions
- **Trigger helper:** `public.set_updated_at()` (`before update`, `set search_path = ''`).
- **RLS helpers:** `public.is_admin()`, `public.current_user_school_id()`, `public.is_active_teacher()` — all `language sql stable security definer set search_path = ''`, using `(select auth.uid())`, with `revoke all ... from public, anon` and `grant execute ... to authenticated`.
- **Privilege & policy conventions:**
  - `alter table ... enable row level security;`
  - `revoke all on ... from anon, authenticated;` followed by minimal `grant` statements.
  - Descriptive sentence policy names (e.g., `"Admin full access on schools"`, `"Users can view own profile"`).
- **Audit helper:** `recordAuditLog(adminClient, input)` in `frontend/src/lib/admin/auditLog.ts` (currently restricts `targetType` to `"user" | "invitation" | "school" | "enquiry"`).
- **Admin routes & pages pattern:**
  - Server pages (`/admin/schools`, `/admin/users`, `/admin/enquiries`, `/admin/audit-logs`) verify `getAuthenticatedContext()` + `role === "admin" && status === "active"`, fetch initial data with user-session `createSupabaseServerClient()`, and pass props to `"use client"` managers inside `PortalShell`.
  - API routes (`/api/admin/*`) call `requireAdminApi()`, use `ctx.supabase` for `GET`, use `createSupabaseAdminClient()` (service role) for `POST`/`PATCH`/`DELETE`, validate inputs manually (trimmed strings, regex/allow-list checks; no Zod), and record an `audit_logs` entry on every write.
  - Reusable UI patterns: `PortalShell`, `lucide-react` icons, Tailwind `rounded-2xl bg-white border border-slate-200` cards/tables/modals, inline `error`/`warning`/`success` banners.

---

## 2. Proposed Tables

All content tables live in `public`, have `created_at timestamptz not null default now()`, `updated_at timestamptz not null default now()`, and attach `before update ... execute function public.set_updated_at()`.  
**Design principle:** Courses are **one global catalogue** owned by the Navdisha admin (no `school_id` on courses/subjects/chapters). Schools remain on `profiles.school_id` for student/teacher affiliation.

### 2.1 `public.boards`
Admin-managed curriculum boards (e.g., `CBSE`, `Maharashtra State Board`, `ICSE`).
- `id uuid primary key default gen_random_uuid()`
- `name text not null`
- `slug text not null unique`
- `display_order integer not null default 0`
- `is_active boolean not null default true`
- `created_at`, `updated_at`
- **Indexes:** `create unique index boards_name_lower_uidx on public.boards (lower(trim(name)));`

### 2.2 `public.courses`
Global course catalogue. `board_id` and `grade` are **nullable** so Foundation courses can omit either or both.
- `id uuid primary key default gen_random_uuid()`
- `board_id uuid references public.boards(id) on delete restrict` (nullable)
- `grade smallint check (grade is null or (grade between 5 and 12))` (nullable)
- `title text not null`
- `slug text not null unique`
- `description text not null default ''`
- `is_active boolean not null default true`
- `display_order integer not null default 0`
- `created_at`, `updated_at`
- **Indexes:** `(board_id, grade, is_active)`, `(display_order)`

### 2.3 `public.subjects`
Subjects within a course (teacher assignments attach here).
- `id uuid primary key default gen_random_uuid()`
- `course_id uuid not null references public.courses(id) on delete restrict`
- `title text not null`
- `display_order integer not null default 0`
- `is_active boolean not null default true`
- `created_at`, `updated_at`
- **Constraints:** `unique (course_id, title)` (or case-insensitive unique index on `(course_id, lower(trim(title)))`)
- **Indexes:** `(course_id, display_order)`

### 2.4 `public.chapters`
Chapters within a subject.
- `id uuid primary key default gen_random_uuid()`
- `subject_id uuid not null references public.subjects(id) on delete restrict`
- `title text not null`
- `description text not null default ''`
- `display_order integer not null default 0`
- `is_active boolean not null default true`
- `created_at`, `updated_at`
- **Indexes:** unique index on `(subject_id, lower(trim(title)))`; index on `(subject_id, display_order)`

### 2.5 `public.course_enrolments`
Manual admin enrolment of a student into a course.
- `id uuid primary key default gen_random_uuid()`
- `student_id uuid not null references public.profiles(id) on delete cascade`
- `course_id uuid not null references public.courses(id) on delete restrict`
- `is_active boolean not null default true`
- `starts_at timestamptz` (nullable)
- `ends_at timestamptz` (nullable)
- `enrolled_by uuid references public.profiles(id) on delete set null`
- `created_at`, `updated_at`
- **Constraints:**
  - `unique (student_id, course_id)` — one enrolment row per student per course.
  - `check (ends_at is null or starts_at is null or ends_at >= starts_at)`
- **Indexes:** `(student_id, is_active)`, `(course_id, is_active)`
- **Non-obvious choice:** Enrolment is at the `course` level (not per school) so students in any partner school can be enrolled in the shared catalogue; `on delete restrict` on `course_id` prevents deleting courses with active/historical enrolments.

### 2.6 `public.subject_teachers`
Admin assignment of teachers to subjects within a course.
- `id uuid primary key default gen_random_uuid()`
- `teacher_id uuid not null references public.profiles(id) on delete cascade`
- `subject_id uuid not null references public.subjects(id) on delete restrict`
- `assigned_by uuid references public.profiles(id) on delete set null`
- `created_at`, `updated_at`
- **Constraints:** `unique (teacher_id, subject_id)`
- **Indexes:** `(teacher_id)`, `(subject_id)`

### 2.7 `public.live_classes`
Scheduled live sessions (metadata only; **meeting link is NOT stored here**).
- `id uuid primary key default gen_random_uuid()`
- `course_id uuid not null references public.courses(id) on delete restrict`
- `subject_id uuid not null references public.subjects(id) on delete restrict`
- `chapter_id uuid references public.chapters(id) on delete set null` (nullable)
- `teacher_id uuid not null references public.profiles(id) on delete restrict`
- `title text not null`
- `description text not null default ''`
- `starts_at timestamptz not null`
- `duration_minutes integer not null check (duration_minutes between 5 and 480)`
- `status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled'))`
- `created_at`, `updated_at`
- **Consistency trigger:** `BEFORE INSERT OR UPDATE` trigger verifies `subject_id` belongs to `course_id` and (if `chapter_id` is non-null) `chapter_id` belongs to `subject_id`.
- **Indexes:** `(course_id, starts_at)`, `(subject_id, starts_at)`, `(teacher_id, starts_at)`

### 2.8 `public.live_class_links`
Separate table holding the sensitive meeting URL so `live_classes` schedules can be viewed without exposing join links outside the join window.
- `live_class_id uuid primary key references public.live_classes(id) on delete cascade`
- `meeting_url text not null check (meeting_url ~* '^https://')`
- `updated_by uuid references public.profiles(id) on delete set null`
- `created_at`, `updated_at`

### 2.9 `public.banners`
Announcement/promotional banners for active app users.
- `id uuid primary key default gen_random_uuid()`
- `title text not null`
- `description text not null default ''`
- `image_path text` (nullable; path inside `banners` Storage bucket)
- `link_url text check (link_url is null or link_url ~* '^https://')` (nullable)
- `status text not null default 'hidden' check (status in ('shown', 'hidden'))`
- `display_order integer not null default 0`
- `starts_at timestamptz` (nullable)
- `ends_at timestamptz` (nullable)
- `created_at`, `updated_at`
- **Constraints:** `check (ends_at is null or starts_at is null or ends_at >= starts_at)`
- **Indexes:** `(status, display_order)`

### Extension Points (Out of Scope Now)
Future phases will attach: `recorded_lectures` (`chapter_id` FK), `questions` / `assessments` (`chapter_id` / `subject_id` FK), `notifications`, `payments` / `subscriptions`, localized `marathi_*` columns, `trials`, and `support_requests`.

---

## 3. RLS Matrix & Privacy Controls

### New Helper Functions (`security definer set search_path = ''`, `authenticated` only)
1. `public.is_active_student()` — `profiles` has `id = (select auth.uid())`, `role = 'student'`, `status = 'active'`.
2. `public.is_student_enrolled_in_course(p_course_id uuid)` — `is_active_student()` AND exists `course_enrolments` row with `student_id = (select auth.uid())`, `course_id = p_course_id`, `is_active = true`, `(starts_at is null or starts_at <= now())`, `(ends_at is null or ends_at >= now())`.
3. `public.is_teacher_assigned_to_subject(p_subject_id uuid)` — `is_active_teacher()` AND exists `subject_teachers` row with `teacher_id = (select auth.uid())` and `subject_id = p_subject_id`.
4. `public.can_join_live_class(p_live_class_id uuid)` — returns `true` iff:
   - `public.is_admin()`, OR
   - `public.is_active_teacher()` and `live_classes.teacher_id = (select auth.uid())`, OR
   - `public.is_student_enrolled_in_course(live_classes.course_id)` AND `live_classes.status = 'scheduled'` AND `now() >= live_classes.starts_at - interval '15 minutes'` AND `now() <= live_classes.starts_at + make_interval(mins => live_classes.duration_minutes)`.

### Access Matrix (`anon` and `pending/rejected/suspended` get **DENIED** on all tables below)

| Table | Active Student | Active Teacher | Admin |
|---|---|---|---|
| `boards` | `SELECT` where `is_active = true` | `SELECT` where `is_active = true` | `ALL` (`is_admin()`) |
| `courses` | `SELECT` where `is_active = true` AND `is_student_enrolled_in_course(id)` | `SELECT` where `is_active = true` AND exists assigned subject in course | `ALL` |
| `subjects` | `SELECT` where `is_active = true` AND `is_student_enrolled_in_course(course_id)` | `SELECT` where `is_active = true` AND `is_teacher_assigned_to_subject(id)` | `ALL` |
| `chapters` | `SELECT` where `is_active = true` AND enrolled in parent course | `SELECT` where `is_active = true` AND assigned to parent `subject_id` | `ALL` |
| `course_enrolments` | `SELECT` where `student_id = (select auth.uid())` | **DENIED** (0 rows) | `ALL` |
| `subject_teachers` | **DENIED** (0 rows) | `SELECT` where `teacher_id = (select auth.uid())` | `ALL` |
| `live_classes` | `SELECT` where `is_student_enrolled_in_course(course_id)` | `SELECT` where `teacher_id = (select auth.uid())` or `is_teacher_assigned_to_subject(subject_id)` | `ALL` |
| `live_class_links` | `SELECT` ONLY when `can_join_live_class(live_class_id)` (15 min before start → end, `scheduled` only) | `SELECT` where class `teacher_id = (select auth.uid())`; `UPDATE (meeting_url, updated_by)` where `teacher_id = (select auth.uid())` (future UI) | `ALL` |
| `banners` | `SELECT` where `is_active_student()` AND `status = 'shown'` AND within `starts_at`/`ends_at` | `SELECT` where `is_active_teacher()` AND `status = 'shown'` AND within `starts_at`/`ends_at` | `ALL` |

### Minor-Data & Leak Prevention Callouts
- **Student-to-student isolation:** `course_enrolments` is strictly `student_id = auth.uid()`. Students cannot see who else is enrolled in their course.
- **Teacher-to-student isolation:** Teachers get **0 rows** on `course_enrolments`, preventing teachers from enumerating enrolled minors across schools.
- **Existing `profiles` teacher policy note:** Existing migration `20261211112000` has `"Active teachers can view profiles in own school"` on `public.profiles`. Mobile teacher queries must **never** select `email`, and any future teacher roster feature should avoid exposing student email addresses.
- **Join-window enforcement:** Keeping `meeting_url` in `live_class_links` with `can_join_live_class()` ensures students cannot fetch meeting URLs via PostgREST before the 15-minute window or after the class ends.

---

## 4. Storage (`banners` Bucket)

- **Bucket:** `banners`
- **Visibility:** **Public** (`public = true`) — stores only non-PII banner graphics, allowing direct CDN image URLs in React Native without signed-URL churn.
- **Limits:** `file_size_limit = 2097152` (2 MB), `allowed_mime_types = ['image/png', 'image/jpeg', 'image/webp']`.
- **RLS on `storage.objects` (`bucket_id = 'banners'`):**
  - `SELECT`: public / `authenticated` (read-only).
  - `INSERT`, `UPDATE`, `DELETE`: `to authenticated using (public.is_admin()) with check (public.is_admin())` — admin only.

---

## 5. Admin Pages Plan (`frontend/`)

Follow the exact `requireAdminApi()` + `createSupabaseAdminClient()` + `recordAuditLog()` pattern:
- **Routes:**
  - `/admin/catalogue` — Manage `boards`, `courses`, `subjects`, `chapters` (tabs/sections, `PortalShell`).
  - `/admin/enrolments` — Enrol students in courses (toggle active, start/end dates) & assign teachers to subjects.
  - `/admin/live-classes` — Schedule/edit/cancel live classes and set `live_class_links.meeting_url`.
  - `/admin/banners` — Create/edit/reorder banners and upload images to `banners` Storage bucket.
- **API Route Handlers (`/api/admin/*`):** `boards`, `courses`, `subjects`, `chapters`, `enrolments`, `subject-teachers`, `live-classes`, `banners` (`GET`, `POST`, `PATCH`, `DELETE` as needed).
- **Validation:** Trim strings, validate UUIDs, enforce `grade` in `5..12` (or null), `duration_minutes` in `5..480`, `https://` prefix on `meeting_url` and `link_url`, and `ends_at >= starts_at`.
- **Audit Logging:** Extend `AuditLogInput["targetType"]` in `frontend/src/lib/admin/auditLog.ts` to include `"board" | "course" | "subject" | "chapter" | "enrolment" | "subject_teacher" | "live_class" | "banner"`, and call `recordAuditLog()` on every write.

---

## 6. Types for `packages/contracts` (Types Only)

Add pure TypeScript interfaces/unions in `packages/contracts` for mobile consumption:
- `Board`, `Course`, `Subject`, `Chapter`
- `CourseEnrolment`, `SubjectTeacher`
- `LiveClassStatus` (`"scheduled" | "completed" | "cancelled"`), `LiveClass`, `LiveClassLink`
- `BannerStatus` (`"shown" | "hidden"`), `Banner`

---

## 7. Migration Plan & Verification

### Ordered Additive Migrations (`backend/supabase/migrations/`)
1. `..._content_catalogue.sql`: `boards`, `courses`, `subjects`, `chapters`, `banners` + triggers + RLS + seed initial boards (`CBSE`, `Maharashtra State Board`, `ICSE`) with `on conflict do nothing`.
2. `..._enrolments_and_teacher_assignments.sql`: `course_enrolments`, `subject_teachers` + helper functions + RLS.
3. `..._live_classes_and_links.sql`: `live_classes`, `live_class_links` + hierarchy consistency trigger + `can_join_live_class()` + RLS.
4. `..._storage_banners_bucket.sql`: `storage.buckets` (`banners`) + `storage.objects` admin write policies.

### Rollback SQL (per migration, in reverse order)
- Migration 4: `drop policy ... on storage.objects; delete from storage.buckets where id = 'banners';`
- Migration 3: `drop table if exists public.live_class_links, public.live_classes cascade; drop function if exists public.can_join_live_class(uuid), public.validate_live_class_hierarchy();`
- Migration 2: `drop table if exists public.subject_teachers, public.course_enrolments cascade; drop function if exists public.is_teacher_assigned_to_subject(uuid), public.is_student_enrolled_in_course(uuid), public.is_active_student();`
- Migration 1: `drop table if exists public.banners, public.chapters, public.subjects, public.courses, public.boards cascade;`

### Role-Impersonation SQL Test Plan (Inside `BEGIN; ... ROLLBACK;`)
Run against a test/dev transaction using:
```sql
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '<USER_UUID>', 'role', 'authenticated')::text, true);
```
Verify both **allowed** and **DENIED** (`0` rows or `42501` error) across:
1. `anon`: `0` rows / `42501` on all 9 content tables.
2. `pending` / `rejected` / `suspended`: `0` rows on `boards`, `courses`, `subjects`, `chapters`, `course_enrolments`, `live_classes`, `live_class_links`, `banners`.
3. `active student` (enrolled vs unenrolled): sees only enrolled course/subjects/chapters/classes and own `course_enrolments`; `0` rows on other student's enrolment; `live_class_links` returns `1` row **only** inside `[starts_at - 15m, ends_at]` for `scheduled` class and `0` rows outside window or for `cancelled`/`completed`; `INSERT`/`UPDATE`/`DELETE` rejected (`42501`).
4. `active teacher` (assigned vs unassigned): sees only assigned subjects/classes; `0` rows on `course_enrolments`; can `UPDATE` `meeting_url` on own class link only (rejected on another teacher's class).
5. `admin`: full CRUD on all tables and `storage.objects` (`banners`).

---

## 8. Ranked Risks & Open Questions

1. **Single live Supabase project (High):** No separate `navdisha-dev` is currently in use; applying migrations directly affects production. *Mitigation:* Always wrap test scripts in `BEGIN; ... ROLLBACK;`, review every migration line-by-line, and test in a staging branch/project if available.
2. **Existing `profiles` teacher policy exposes student `email` in same school (Medium):** `"Active teachers can view profiles in own school"` allows `SELECT email` on `profiles`. *Mitigation:* Never select `email` in mobile teacher queries; consider tightening in a future dedicated security migration.
3. **Teacher display name on Student Live Class cards (Medium):** Students cannot read `profiles` of teachers (`"Users can view own profile"` only). *Open Question:* Should we expose a `teacher_display_name` (or a `security definer` view/function returning only `full_name`) on `live_classes` so students see their teacher's name without opening `profiles` RLS?
4. **Course deletion vs deactivation (Low):** `on delete restrict` protects enrolments/classes. *Confirmation:* Admin UI should default to archiving (`is_active = false`) rather than hard-deleting courses/subjects/chapters.
5. **Banner timezone handling (Low):** `starts_at` / `ends_at` use `timestamptz` (UTC in DB, IST `+05:30` in Admin UI). Ensure Admin date-time inputs convert local IST to ISO-8601 UTC before saving.
