# NavDisha Education — Content & Live Class Model (Phase 2B Design)

> **Status:** Revised & decided design on branch `feat/content-model`. No migrations have been applied and no live database has been touched.  
> **Safety Context:** There is **one** live Supabase project; all migrations are strictly additive, idempotent, and verified via role-impersonation SQL tests before applying. Student data belongs to **minors**.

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

## 2. Proposed Tables (Decided)

All new tables live in `public`, have `created_at timestamptz not null default now()`, `updated_at timestamptz not null default now()`, and attach `before update ... execute function public.set_updated_at()`.  
**Decided conventions:**
- **Read-only table privileges for `authenticated`:** Every new table executes `enable row level security; revoke all on ... from anon, authenticated; grant select on ... to authenticated;`. No `INSERT`, `UPDATE`, or `DELETE` grants for `anon` or `authenticated`, and no admin `FOR ALL` policies. All admin writes go through service-role API routes with `audit_logs`.
- **Text constraints:** Titles/names enforce `char_length(trim(...)) between 1 and 200`; descriptions enforce `char_length(...) <= 4000`; URLs (`meeting_url`, `banners.link_url`) enforce `~* '^https://[^\s]+$' and char_length(...) <= 2048`. All title uniqueness uses `lower(trim(...))` unique indexes.
- **Lifecycle & timezones (Decided):** Admin UI defaults to archiving (`is_active = false`) rather than hard-deleting content. All timestamps are stored as `timestamptz` (UTC) and converted from/to IST (`Asia/Kolkata`) in the Admin UI.

### 2.1 `public.boards`
- `id uuid primary key default gen_random_uuid()`
- `name text not null check (char_length(trim(name)) between 1 and 200)`
- `slug text not null unique`
- `display_order integer not null default 0`
- `is_active boolean not null default true`
- `created_at`, `updated_at`
- **Unique index:** `boards_name_lower_uidx` on `(lower(trim(name)))`
- **Seeds:** `CBSE`, `Maharashtra State Board`, `ICSE` (`on conflict do nothing`).

### 2.2 `public.courses`
Global course catalogue (no `school_id`, no `courses.slug`).
- `id uuid primary key default gen_random_uuid()`
- `board_id uuid references public.boards(id) on delete restrict` (nullable for Foundation)
- `grade smallint check (grade is null or (grade between 5 and 12))` (nullable for Foundation)
- `kind text not null default 'board' check (kind in ('board', 'foundation'))`
- `title text not null check (char_length(trim(title)) between 1 and 200)`
- `description text not null default '' check (char_length(description) <= 4000)`
- `is_active boolean not null default true`
- `display_order integer not null default 0`
- `created_at`, `updated_at`
- **Check (`courses_kind_scope_check`):** `kind = 'foundation' or (board_id is not null and grade is not null)`
- **Unique index:** `courses_scope_title_lower_uidx` on `(coalesce(board_id, '00000000-0000-0000-0000-000000000000'::uuid), coalesce(grade, 0), kind, lower(trim(title)))`

### 2.3 `public.subjects`
- `id uuid primary key default gen_random_uuid()`
- `course_id uuid not null references public.courses(id) on delete restrict`
- `title text not null check (char_length(trim(title)) between 1 and 200)`
- `display_order integer not null default 0`
- `is_active boolean not null default true`
- `created_at`, `updated_at`
- **Unique index:** `subjects_course_title_lower_uidx` on `(course_id, lower(trim(title)))`

### 2.4 `public.chapters`
- `id uuid primary key default gen_random_uuid()`
- `subject_id uuid not null references public.subjects(id) on delete restrict`
- `title text not null check (char_length(trim(title)) between 1 and 200)`
- `description text not null default '' check (char_length(description) <= 4000)`
- `display_order integer not null default 0`
- `is_active boolean not null default true`
- `created_at`, `updated_at`
- **Unique index:** `chapters_subject_title_lower_uidx` on `(subject_id, lower(trim(title)))`

### 2.5 `public.banners`
- `id uuid primary key default gen_random_uuid()`
- `title text not null check (char_length(trim(title)) between 1 and 200)`
- `description text not null default '' check (char_length(description) <= 4000)`
- `image_path text` (nullable; `banners_image_path_check`: `image_path is null or (char_length(image_path) <= 300 and image_path ~ '^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$' and image_path !~ '\.\.')`)
- `link_url text check (link_url is null or (link_url ~* '^https://[^\s]+$' and char_length(link_url) <= 2048))`
- `audience text not null default 'all' check (audience in ('all', 'students', 'teachers'))`
- `status text not null default 'hidden' check (status in ('shown', 'hidden'))`
- `display_order integer not null default 0`
- `starts_at timestamptz` (nullable)
- `ends_at timestamptz` (nullable)
- `created_at`, `updated_at`
- **Check:** `check (ends_at is null or starts_at is null or ends_at >= starts_at)`

### 2.6 `public.course_enrolments`
- `id uuid primary key default gen_random_uuid()`
- `student_id uuid not null references public.profiles(id) on delete cascade`
- `course_id uuid not null references public.courses(id) on delete restrict`
- `is_active boolean not null default true`
- `starts_at timestamptz` (nullable)
- `ends_at timestamptz` (nullable)
- `enrolled_by uuid references public.profiles(id) on delete set null`
- `created_at`, `updated_at`
- **Constraints:** `unique (student_id, course_id)`, `check (ends_at is null or starts_at is null or ends_at >= starts_at)`
- **Trigger (`validate_enrolment_student`):** `BEFORE INSERT OR UPDATE OF student_id` verifies `profiles.role = 'student'` (any status; SQLSTATE `23514`).

### 2.7 `public.subject_teachers`
- `id uuid primary key default gen_random_uuid()`
- `teacher_id uuid not null references public.profiles(id) on delete cascade`
- `subject_id uuid not null references public.subjects(id) on delete restrict`
- `assigned_by uuid references public.profiles(id) on delete set null`
- `created_at`, `updated_at`
- **Constraints:** `unique (teacher_id, subject_id)`
- **Trigger (`validate_subject_teacher`):** `BEFORE INSERT OR UPDATE OF teacher_id` verifies `profiles.role = 'teacher'` (any status; SQLSTATE `23514`).

### 2.8 `public.live_classes`
- `id uuid primary key default gen_random_uuid()`
- `course_id uuid not null references public.courses(id) on delete restrict`
- `subject_id uuid not null references public.subjects(id) on delete restrict`
- `chapter_id uuid references public.chapters(id) on delete set null` (nullable)
- `teacher_id uuid not null references public.profiles(id) on delete restrict`
- `teacher_name text not null` (maintained by `BEFORE INSERT OR UPDATE` trigger from `profiles.full_name`)
- `title text not null check (char_length(trim(title)) between 1 and 200)`
- `description text not null default '' check (char_length(description) <= 4000)`
- `starts_at timestamptz not null`
- `duration_minutes integer not null check (duration_minutes between 5 and 480)`
- `status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled'))`
- `created_at`, `updated_at`
- **Trigger (`validate_live_class_write`):** Enforces `subject_id` belongs to `course_id` and `chapter_id` (if non-null) belongs to `subject_id` on every insert/update; verifies `teacher_id` is an active teacher assigned to `subject_id` in `public.subject_teachers` on `INSERT` or when `teacher_id`/`subject_id` changes (allowing admins to edit existing/completed classes even if the teacher is later suspended); refreshes `teacher_name` from `profiles.full_name` on every insert/update (keeping the previous value if the profile row is missing).

### 2.9 `public.live_class_links`
- `live_class_id uuid primary key references public.live_classes(id) on delete cascade`
- `meeting_url text not null check (meeting_url ~* '^https://[^\s]+$' and char_length(meeting_url) <= 2048)`
- `updated_by uuid references public.profiles(id) on delete set null`
- `created_at`, `updated_at`

### Extension Points (Out of Scope Now)
Future phases will attach: `recorded_lectures` (`chapter_id` FK), `questions` / `assessments` (`chapter_id` / `subject_id` FK), `notifications`, `payments` / `subscriptions`, localized `marathi_*` columns, `trials`, and `support_requests`.

---

## 3. RLS Matrix & Privacy Controls (Decided)

### Helper Functions (`security definer set search_path = ''`, `revoke all from public, anon`, `grant execute to authenticated`)
All RLS policies use **only** these helper functions for cross-table checks (no direct subqueries on other RLS-protected tables, preventing recursion):
1. `public.is_active_student()` — `profiles` has `id = (select auth.uid())`, `role = 'student'`, `status = 'active'`.
2. `public.student_can_access_course(p_course_id uuid)` — `is_active_student()` AND `courses.is_active = true` AND valid active `course_enrolments` row at `now()`.
3. `public.student_can_access_subject(p_subject_id uuid)` — `subjects.is_active = true` AND `student_can_access_course(subjects.course_id)`.
4. `public.student_can_access_chapter(p_chapter_id uuid)` — `chapters.is_active = true` AND `student_can_access_subject(chapters.subject_id)`.
5. `public.student_can_access_live_class(p_course_id uuid, p_subject_id uuid, p_chapter_id uuid)` — `student_can_access_course(p_course_id)` AND `subject.is_active = true` AND (`p_chapter_id is null` OR `chapter.is_active = true`).
6. `public.is_teacher_assigned_to_subject(p_subject_id uuid)` — `is_active_teacher()` AND exists `subject_teachers` row for `(select auth.uid())` + `p_subject_id`.
7. `public.is_teacher_assigned_to_course(p_course_id uuid)` — `is_active_teacher()` AND `courses.is_active = true` AND exists `subject_teachers` joined to active `subjects` in `p_course_id`.
8. `public.teacher_can_access_chapter(p_chapter_id uuid)` — `chapters.is_active = true` AND `is_teacher_assigned_to_subject(chapters.subject_id)`.
9. `public.can_join_live_class(p_live_class_id uuid)` — `is_admin()`, OR (`is_active_teacher()` and `lc.teacher_id = (select auth.uid())`), OR (`student_can_access_live_class(lc.course_id, lc.subject_id, lc.chapter_id)` AND `lc.status = 'scheduled'` AND `now() >= lc.starts_at - interval '15 minutes'` AND `now() <= lc.starts_at + make_interval(mins => lc.duration_minutes)`).

### Access Matrix (`SELECT` only for `authenticated`; **all** `INSERT`/`UPDATE`/`DELETE` denied for `anon` & `authenticated`)

| Table | `anon` & `pending/rejected/suspended` | Active Student | Active Teacher | Admin |
|---|---|---|---|---|
| `boards` | **DENIED** | `SELECT` (`is_active_student() and is_active`) | `SELECT` (`is_active_teacher() and is_active`) | `SELECT` (`is_admin()`) |
| `courses` | **DENIED** | `SELECT` (`student_can_access_course(id)`) | `SELECT` (`is_teacher_assigned_to_course(id)`) | `SELECT` (`is_admin()`) |
| `subjects` | **DENIED** | `SELECT` (`is_active and student_can_access_course(course_id)`) | `SELECT` (`is_active and is_teacher_assigned_to_subject(id)`) | `SELECT` (`is_admin()`) |
| `chapters` | **DENIED** | `SELECT` (`student_can_access_chapter(id)`) | `SELECT` (`teacher_can_access_chapter(id)`) | `SELECT` (`is_admin()`) |
| `banners` | **DENIED** | `SELECT` (`is_active_student() and status = 'shown' and audience in ('all','students')` and valid dates) | `SELECT` (`is_active_teacher() and status = 'shown' and audience in ('all','teachers')` and valid dates) | `SELECT` (`is_admin()`) |
| `course_enrolments` | **DENIED** | `SELECT` (`is_active_student() and student_id = (select auth.uid())`) | **DENIED** (0 rows) | `SELECT` (`is_admin()`) |
| `subject_teachers` | **DENIED** | **DENIED** (0 rows) | `SELECT` (`is_active_teacher() and teacher_id = (select auth.uid())`) | `SELECT` (`is_admin()`) |
| `live_classes` | **DENIED** | `SELECT` (`student_can_access_live_class(course_id, subject_id, chapter_id)`) — includes `scheduled`, `completed`, `cancelled` | `SELECT` (`is_active_teacher() and (teacher_id = (select auth.uid()) or is_teacher_assigned_to_subject(subject_id))`) | `SELECT` (`is_admin()`) |
| `live_class_links` | **DENIED** | `SELECT` (`can_join_live_class(live_class_id)` — 15m before start → end, `scheduled` only) | `SELECT` (`can_join_live_class(live_class_id)` — owning active teacher only) | `SELECT` (`is_admin()`) |

*Note:* Teacher link editing is deferred to Phase 4 (via an audited `SECURITY DEFINER` RPC).

---

## 4. Storage (`banners` Bucket — Decided)

- **Bucket:** `banners` (`public = true`, `file_size_limit = 2097152` (2 MB), `allowed_mime_types = ['image/png', 'image/jpeg', 'image/webp']`).
- **No policies on `storage.objects` for `authenticated` or `anon`:** All uploads/deletes happen server-side via the service-role client using random UUID file names (`banners/<uuid>.<ext>`).
- **Visibility note:** Because `banners` is a public bucket, images belonging to `hidden` banners remain reachable if someone already knows their direct UUID URL.

---

## 5. Admin Pages Plan (`frontend/`)

Follow the exact `requireAdminApi()` + `createSupabaseAdminClient()` + `recordAuditLog()` pattern:
- **Routes:** `/admin/catalogue`, `/admin/enrolments`, `/admin/live-classes`, `/admin/banners` inside `PortalShell`.
- **API Route Handlers (`/api/admin/*`):** `boards`, `courses`, `subjects`, `chapters`, `enrolments`, `subject-teachers`, `live-classes`, `banners` (`GET`, `POST`, `PATCH`, `DELETE` as needed).
- **Validation:** Trim strings, validate UUIDs, enforce `grade` in `5..12` (or null), `duration_minutes` in `5..480`, `https://` prefix on `meeting_url` and `link_url`, and `ends_at >= starts_at`.
- **Audit Logging:** Extend `AuditLogInput["targetType"]` in `frontend/src/lib/admin/auditLog.ts` to include `"board" | "course" | "subject" | "chapter" | "enrolment" | "subject_teacher" | "live_class" | "banner"`, and call `recordAuditLog()` on every write.

---

## 6. Types for `packages/contracts` (Types Only)

Add pure TypeScript interfaces/unions in `packages/contracts` for mobile consumption:
- `Board`, `Course`, `CourseKind` (`"board" | "foundation"`), `Subject`, `Chapter`
- `CourseEnrolment`, `SubjectTeacher`
- `LiveClassStatus` (`"scheduled" | "completed" | "cancelled"`), `LiveClass`, `LiveClassLink`
- `BannerStatus` (`"shown" | "hidden"`), `BannerAudience` (`"all" | "students" | "teachers"`), `Banner`

---

## 7. Migration Plan & Verification

### Ordered Additive Migrations (`backend/supabase/migrations/`)
1. `20261223101000_content_catalogue.sql`: `boards`, `courses`, `subjects`, `chapters`, `banners`, `is_active_student()`, `SELECT` grants/policies (admin `SELECT` on courses/subjects/chapters; student/teacher/admin `SELECT` on boards/banners), and board seeds.
2. `20261223102000_enrolments_and_teacher_assignments.sql`: `course_enrolments`, `subject_teachers`, student/teacher access helper functions, and `SELECT` policies on `courses`, `subjects`, `chapters`, `course_enrolments`, `subject_teachers`.
3. `20261223103000_live_classes_and_links.sql`: `live_classes`, `live_class_links`, `validate_live_class_write()` trigger, `student_can_access_live_class()`, `can_join_live_class()`, and `SELECT` policies.
4. `20261223104000_storage_banners_bucket.sql`: `storage.buckets` (`banners` public, 2 MB, png/jpeg/webp), zero `storage.objects` policies for `anon`/`authenticated`.

### Rollbacks & Tests
- **Rollbacks:** `backend/supabase/rollbacks/` (outside `migrations/`, in reverse-dependency order).
- **SQL Tests:** `backend/supabase/tests/content_model/` (one `BEGIN; ... ROLLBACK;` script per migration using fixed UUIDs, `set local role authenticated`, `request.jwt.claims`, `has_table_privilege` checks, `42501` write-denial checks, and boundary assertions).

---

## 8. Ranked Risks

1. **Single live Supabase project (High):** Migrations apply directly to the live database. *Mitigation:* Always run `backend/supabase/tests/content_model/` inside `BEGIN; ... ROLLBACK;` and review every SQL file before `supabase db push`.
2. **Existing `profiles` teacher policy exposes student `email` (Medium):** `"Active teachers can view profiles in own school"` allows `SELECT email` on `profiles`. *Mitigation:* Never select `email` in mobile teacher queries; tighten in a future dedicated security migration.
3. **Public `banners` bucket URLs (Low):** Hidden banner images remain reachable by direct UUID URL until deleted. *Mitigation:* Never upload sensitive/PII imagery to `banners`; delete unused files server-side.
