# Work Log

## 2026-12-11 — Phase 1: Repository Restructure (`chore/restructure`)
- Created branch `chore/restructure` from `main`.
- Captured viewport baseline screenshots at 1440, 1024, 768, and 390px into `docs/baseline/`.
- Moved Next.js app into `frontend/` via `git mv` (100% renames preserved) and moved `.env.local` + `next-env.d.ts` without exposing secrets.
- Regenerated `frontend/node_modules` via `npm install` using existing `package-lock.json`.
- Created `backend/` Supabase scaffold (`README.md`, `supabase/migrations/.gitkeep`, `supabase/functions/.gitkeep`).
- Created root `README.md` and `docs/` markdown documentation.
- **Verification (`frontend/`):**
  - `npm run lint` failed with exit code `2` (pre-existing issue: ESLint v9.39.5 could not find an `eslint.config.(js|mjs|cjs)` file; left unfixed per Phase 1 scope).
  - `npm run build` passed with exit code `0` (`/` Static, `/api/enquiry` Dynamic).
  - `npm run dev` verified at `1440x900` (`356858` bytes), `1024x900` (`454300` bytes), `768x900` (`633266` bytes), and `390x844` — all viewport screenshots byte-for-byte identical to `docs/baseline/`.
  - `POST /api/enquiry` verified responding cleanly (`400` validation JSON on empty payload; route moved intact).
  - Removed old generated root `node_modules/`, `.next/`, and `tsconfig.tsbuildinfo` after `frontend/` build succeeded.

## 2026-12-13 — Phase 2 (Step 2): Database Schema, RLS & Single-Admin Lock (`feat/supabase-auth`)
- Created branch `feat/supabase-auth` from `main`.
- Added [20261211112000_init_schema_and_rls.sql](backend/supabase/migrations/20261211112000_init_schema_and_rls.sql) and applied it to DEV Supabase (`20261211112000_init_schema_and_rls`).
- Implemented `schools`, `profiles`, `invitations`, and `enquiries` tables, single-admin unique index (`profiles_single_admin_idx`) + email check constraint, fail-closed `guard_profile_privileged_columns()` trigger, verified-email `claim_invitation_for_user()` trigger, column-level privileges, and RLS on all tables.
- Verified on DEV: unverified signups remain `pending`; email verification claims invitations cleanly; `authenticated` self-role updates are rejected (`42501`).
- Security advisor (`get_advisors`) flagged 3 `WARN` notices (`0029_authenticated_security_definer_function_executable`) for `is_admin()`, `current_user_school_id()`, and `is_active_teacher()`, which are intentionally executable by `authenticated` for RLS evaluation.

## 2026-12-13 — Phase 2 (Step 3): Auth, `proxy.ts` & Role-Protected Portal (`feat/supabase-auth`)
- Verified `list_migrations` on DEV matches `20261211112000_init_schema_and_rls` with zero out-of-band DDL.
- Verified additional DEV profile checks (rolled back): `authenticated` can update own `full_name`; cannot update another user's profile; cannot update `role`, `status`, `school_id`, or `email`.
- Installed `@supabase/supabase-js` and `@supabase/ssr` inside `frontend/`.
- Added Supabase SSR/browser/admin helpers (`frontend/src/lib/supabase/*`), role redirect helper (`frontend/src/lib/auth/redirects.ts`), and Next.js 16 `frontend/src/proxy.ts` (skips `/`, static assets, and `/api/enquiry`).
- Added `/login` (Google OAuth + Email/Password + `"Portal opening soon"` fallback when env vars missing), `/signup` (6-digit email OTP), `/forgot-password` (OTP recovery), `/auth/callback`, `/auth/signout`, `PortalShell` left rail, and server-authorized `/admin`, `/teacher`, `/student`, and `/pending` pages.
- Verified `npx tsc --noEmit` and `npm run build` inside `frontend/` pass with exit code `0`.

## 2026-12-13 — Phase 2 (Step 4): Admin Schools, Invitations & Users (`feat/supabase-auth`)
- Added `frontend/src/lib/auth/requireAdmin.ts` for server-side admin API authorization (`getUser()` + `profiles` check).
- Added `/api/admin/schools` (`GET`, `POST`) and `/admin/schools` (`SchoolsManager.tsx`) for creating and listing partner schools.
- Added `/api/admin/invitations` (`GET`, `POST`, `DELETE`) and `/admin/users` (`UsersAndInvitesManager.tsx`) to invite `teacher`/`student` accounts, revoke pending invitations, list registered users, and send best-effort Resend invite emails (invitation succeeds even if email fails).
- Verified `npx tsc --noEmit` and `npm run build` inside `frontend/` pass with exit code `0`.
- Added migration [20261213235000_claim_invitation_on_invite_insert.sql](backend/supabase/migrations/20261213235000_claim_invitation_on_invite_insert.sql) (`on_invitation_inserted` trigger on `public.invitations`) and applied to DEV.
- Verified (rolled back) on DEV: invite-then-signup, signup-then-invite (verified user activates immediately when invited), and invitation for `navdishaeducation@gmail.com` leaves admin untouched.

## 2026-12-13 — Phase 2 (Step 5): Enquiries DB Persistence, Honeypot, Rate Limit & Admin Enquiries (`feat/supabase-auth`)
- Updated `POST /api/admin/invitations` to reject inviting the admin email (`navdishaeducation@gmail.com`).
- Updated `POST /api/enquiry` to save enquiries to `public.enquiries` via `service_role` and send Resend email independently (succeeds if at least one works; updates `email_sent = true`), plus hidden honeypot (`website`) and per-IP in-memory rate limit.
- Added invisible, non-focusable honeypot input to `EnquiryForm.tsx` without altering visible UI.
- Added `/api/admin/enquiries` (`GET`, `PATCH` status limited to `new`/`contacted`/`closed`) and `/admin/enquiries` (`EnquiriesManager.tsx`).
- Verified on DEV: normal enquiry created DB row + sent email (`email_sent: true`), honeypot enquiry was silently dropped, and anonymous Supabase REST `GET`/`POST` on `enquiries` returned `401`. Cleaned up test row.
- Verified `npx tsc --noEmit` and `npm run build` inside `frontend/` pass with exit code `0`.

## 2026-12-15 — Phase 2 (Step 6): Launch-Safety Test, DEV Security Audit & Documentation (`feat/supabase-auth`)
- Ran launch-safety test with all Supabase env vars absent (`RESEND_API_KEY` active): `GET /` (`200`), `GET /login` (`200`, `"Portal opening soon"`), `/admin`, `/teacher`, `/student` (`307` -> `/login`), `POST /api/enquiry` (`200`, Resend email sent).
- Ran full DEV security test suite (DB triggers/constraints/RLS, anonymous REST API checks, and `/admin` + `/api/admin/*` non-admin route checks) and cleaned up all test rows.
- Created [SECURITY_GUIDE.md](docs/SECURITY_GUIDE.md), [ADMIN_SETUP.md](docs/ADMIN_SETUP.md), and [DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md).
- Updated [DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md), [ARCHITECTURE.md](docs/ARCHITECTURE.md), [CHANGELOG.md](docs/CHANGELOG.md), and [WORK_LOG.md](docs/WORK_LOG.md).

## 2026-12-15 — Left Rail Navigation & Favicon (`feat/home-rail`)
- Created `frontend/src/components/SideNav.tsx` (72px desktop left rail expanding over content on hover/pin, minimal mobile top bar + drawer, `Login` & `Create account` links).
- Updated `frontend/src/app/globals.css` (`body:has([data-home-sidenav])` 72px desktop gutter + responsive `scroll-padding-top`) and swapped `<header>` for `<SideNav />` in `frontend/src/app/page.tsx`.
- Added `frontend/src/app/favicon.ico` (48×48), `icon.png` (512×512), and `apple-icon.png` (180×180) from `frontend/public/img/logo.jpg`.
- Added `AGENTS.md` and `frontend/AGENTS.md` to `.gitignore`, cleaned duplicate lines in `frontend/.env.example`, and updated `DECISIONS.md`, `CHANGELOG.md`, `DEVELOPMENT_ROADMAP.md`, and `WORK_LOG.md`.

## 2026-12-21 — Admin Management, Gender Privacy, Audit Logs & Delete Guards (`feat/admin-management`)
- Committed staged mobile foundation files on `feat/mobile-foundation` (`908177b`) and carried web changes onto `feat/admin-management` (`ded9c38`).
- Authored and applied `20261221103500_admin_management_and_private_details.sql` (`'rejected'` status, `user_private_details`, `audit_logs`, `handle_auth_user_created` gender capture preserving claim order, and delete-safety triggers on `schools` and `profiles`).
- Implemented Stage 3 (`/signup` gender field, `/pending` profile completion & rejected state) and Stage 4 (`/admin/users`, `/admin/invitations`, `/admin/schools`, `/admin/enquiries`, `/admin/audit-logs`, `PortalShell` pending badge, `recordAuditLog`).
- Verified `npx tsc --noEmit`, `npm run build`, and Stage 5 DB/HTTP security checks with `TEST-` accounts (all cleaned up; baseline counts and admin profile verified unchanged).

## 2026-12-24 — Phase 2C Part A: Admin Content Catalogue, Enrolments & Teacher Assignments (`feat/admin-content`)
- Extended `AuditLogInput` (`targetType`) in `frontend/src/lib/admin/auditLog.ts` and added shared validation/error-mapping (`contentValidation.ts`) and IST formatting (`istTime.ts`) helpers.
- Added pure TypeScript content types in `packages/contracts/src/content.ts` (without importing them in `frontend/`).
- Implemented `/api/admin/boards`, `/api/admin/courses`, `/api/admin/subjects`, `/api/admin/chapters`, `/api/admin/enrolments`, and `/api/admin/subject-teachers` using `requireAdminApi()`, service-role writes, Postgres error mapping, IST→UTC conversion, and `recordAuditLog()`.
- Added `/admin/catalogue` (`CatalogueManager.tsx`), `/admin/enrolments` (`EnrolmentsManager.tsx`), and updated `PortalShell.tsx` and `/admin` overview cards.
- Updated `docs/CONTENT_MODEL.md` and `docs/WORK_LOG.md`.
- **Verification (`frontend/`):** `npx tsc --noEmit` and `npm run build` passed (`exit 0`).

## 2026-12-24 — Phase 2D: Admin Live Classes & Banners (`feat/admin-content`)
- Implemented `/api/admin/live-classes` (`GET`, `POST`, `PATCH`) with IST→UTC conversion, compensating delete if `live_class_links` insert fails, DB trigger error mapping (`23514`), and `recordAuditLog()` (never logging `meeting_url`).
- Implemented `/api/admin/banners` (`GET`, `POST`, `PATCH`, `DELETE`) and `/api/admin/banners/upload` (multipart `FormData`, max 2 MB, PNG/JPEG/WebP magic-byte verification, random UUID path in `banners` bucket via service role, best-effort old image cleanup).
- Added `/admin/live-classes` (`LiveClassesManager.tsx`), `/admin/banners` (`BannersManager.tsx`), and updated `PortalShell.tsx` and `/admin` overview cards.
