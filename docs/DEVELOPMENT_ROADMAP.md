# Development Roadmap

## Phase 1 — Repository Restructure (Current)
- Split repo into `frontend/` (Next.js 16 on Vercel) and `backend/` (Supabase scaffold).
- Preserve the existing marketing home page (`/`) and `/api/enquiry` route identically.
- Establish root `README.md` and `docs/` documentation.

## Phase 2 — Left Navbar & Authenticated App Shell
- Build a dedicated application shell (with left sidebar navigation) separate from the marketing home page.
- Prepare role-aware navigation placeholders for `admin`, `teacher`, and `student`.

## Phase 3 — Supabase Auth, Roles, Invitations & Enquiries in DB
- Configure Supabase Auth: **Google OAuth** login + **Email OTP** signup.
- Implement PostgreSQL tables + RLS policies in `backend/supabase/migrations/`:
  - Single admin (`navdishaeducation@gmail.com`)
  - Admin-invited `teacher` and `student` accounts
  - School hierarchy & persistent `enquiries` table (while keeping Resend email notifications)

## Phase 4 — Courses, Lessons, Materials & Tests
- Build course/subject management, lesson modules, study materials, and assessment/test workflows.

## Future (Deferred)
- Mobile SMS OTP authentication.
- React Native / Expo Android application.
