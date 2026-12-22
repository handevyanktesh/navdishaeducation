# Architecture

## Current Stack
- **Frontend (`frontend/`):** Next.js `16.4.6` (App Router, Turbopack), React `19.3.1`, TypeScript `6.0.3`, Tailwind CSS `4.3.5`, `lucide-react`, `@supabase/supabase-js`, `@supabase/ssr`.
- **Deployment (Frontend):** Hosted on **Vercel** with Root Directory set to `frontend`.
- **Email Notifications:** Resend API (`POST /api/enquiry` and best-effort invitation emails in `POST /api/admin/invitations`).
- **Backend (`backend/`):** **Supabase** (PostgreSQL, Auth, RLS, migrations in `backend/supabase/migrations/`).

## Database & Security Model
- **Tables:** `public.schools`, `public.profiles`, `public.invitations`, `public.enquiries`, `public.user_private_details`, `public.audit_logs`.
- **Single-Admin Lock:** `profiles_single_admin_idx` + `profiles_only_owner_admin` (`navdishaeducation@gmail.com`) + `profiles_prevent_admin_delete` trigger.
- **Role Guard:** Column-level `REVOKE`/`GRANT` + fail-closed `guard_profile_privileged_columns()` trigger.
- **School Delete Guard:** `schools_prevent_delete_if_referenced` trigger blocks deleting schools referenced by `profiles` or `invitations`.
- **Invitation Claim:** Triggers on `auth.users` insert/verify and `public.invitations` insert claim roles only when `email_confirmed_at IS NOT NULL`, and mark invitations accepted only after updating a non-admin profile.

## Authentication & Routing
- **Google OAuth** + **Email/Password + 6-digit Email OTP** signup & recovery (`/login`, `/signup`, `/forgot-password`, `/auth/callback`, `/auth/signout`).
- **Next.js 16 `proxy.ts`:** Refreshes session cookies and redirects unauthenticated portal requests; never interferes with `/`, static assets, or `POST /api/enquiry`.
- **Server Authorization:** Every protected route (`/admin*`, `/teacher`, `/student`, `/pending`, `/api/admin/*`) validates `supabase.auth.getUser()` + `public.profiles` on the server.
- **Launch-Safety Fallback:** When Supabase env vars are absent, `/` and `/api/enquiry` (Resend) continue working and `/login` renders `"Portal opening soon"`.
- **Deferred:** Mobile SMS OTP and React Native / Expo Android app.
