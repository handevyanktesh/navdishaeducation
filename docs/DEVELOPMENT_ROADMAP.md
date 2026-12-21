# Development Roadmap

## Phase 1 — Repository Restructure (Done)
- Split repo into `frontend/` (Next.js 16 on Vercel) and `backend/` (Supabase scaffold).
- Preserved the existing marketing home page (`/`) and `/api/enquiry` route.
- Established root `README.md` and `docs/` documentation.

## Phase 2 — Portal Shell, Supabase Auth, Roles, Invitations & Enquiries DB (Done on `feat/supabase-auth`)
- Created versioned Supabase migrations in `backend/supabase/migrations/` (`schools`, `profiles`, `invitations`, `enquiries`, single-admin lock, fail-closed role guard, verified-email invitation claim, RLS).
- Implemented Google OAuth + 6-digit email OTP signup + OTP forgot-password reset, `proxy.ts`, `PortalShell` left rail, and server-authorized `/admin`, `/teacher`, `/student`, `/pending` routes.
- Implemented admin `/admin/schools`, `/admin/users` (invitations + best-effort Resend invite emails), and `/admin/enquiries` (status management).
- Persisted `/api/enquiry` submissions to `public.enquiries` alongside Resend email notifications, with honeypot and per-IP rate limiting.
- Verified launch safety (without Supabase env vars) and full DEV security tests (`docs/SECURITY_GUIDE.md`).

## Phase 3 — Courses, Lessons, Materials & Tests (Next)
- Build course/subject management, lesson modules, study materials, and assessment/test workflows for teachers and students.
- ~~Block deleting a school that still has users (`profiles`) or `invitations`~~ (Done on `feat/admin-management`).
- Add ESLint flat config (`eslint.config.mjs`) so `npm run lint` passes.
- Enable Supabase Auth leaked password protection (HaveIBeenPwned) if the plan allows it.

## Future (Deferred)
- Mobile SMS OTP authentication.
- React Native / Expo Android application.
