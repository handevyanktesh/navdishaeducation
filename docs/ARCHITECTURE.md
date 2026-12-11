# Architecture

## Current Stack
- **Frontend (`frontend/`):** Next.js `16.4.6` (App Router, Turbopack), React `19.3.1`, TypeScript `6.0.3`, Tailwind CSS `4.3.5`, `lucide-react`.
- **Deployment (Frontend):** Hosted on **Vercel** with Root Directory set to `frontend`.
- **Email Notifications:** Resend API (`POST /api/enquiry` in `frontend/src/app/api/enquiry/route.ts`) delivering enquiries to `navdishaeducation@gmail.com`.
- **Backend (`backend/`):** **Supabase** (free tier PostgreSQL, Auth, Storage, Edge Functions). Currently scaffolded with `migrations/` and `functions/`; `public` schema has 0 tables as of this restructure.

## Authentication Plan (Upcoming — Phase 3)
- **Google OAuth** login + **Email OTP** signup via Supabase Auth.
- **Admin-invited accounts only** for `teacher` and `student` roles.
- **Single Admin:** `navdishaeducation@gmail.com`.
- **Deferred:** Mobile SMS OTP and React Native / Expo Android app are deferred to post-Phase 4.

## Separation of Concerns
- Public marketing home page (`/`) remains decoupled from the authenticated EdTech application shell (`/app` / `/dashboard`).
- All Supabase CLI operations (`supabase init`, `supabase db pull`, `supabase migration new`) must run inside `backend/`.
