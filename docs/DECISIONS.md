# Architectural Decisions

## ADR-001: Split Repository into `frontend/` and `backend/`
- **Decision:** Move the Next.js application into `frontend/` and establish `backend/` for Supabase migrations and edge functions, keeping `docs/` and `README.md` at the repository root.
- **Rationale:** Clean separation between Vercel frontend deployment (`Root Directory = frontend`) and Supabase backend artifacts without rewriting application code.

## ADR-002: Keep Marketing Home Page Identical
- **Decision:** Preserve the marketing home page (`/`) and `/api/enquiry` route unchanged during restructuring.
- **Rationale:** The live business site on Vercel (`www.navdishaeducation.com`) is actively used for school partnership demos and enquiry capture.

## ADR-003: Supabase Backend with Email OTP + Google OAuth
- **Decision:** Use Supabase (free tier) for PostgreSQL, RLS, and Auth (Google OAuth + Email OTP), with a single admin (`navdishaeducation@gmail.com`) and admin-invited teacher/student accounts.
- **Rationale:** Eliminates separate backend hosting overhead initially while supporting strict RLS and role-based access. Mobile SMS OTP and Expo app are deferred.

## ADR-004: No Public Fee, Pricing, or Revenue Content
- **Decision:** Keep all fee structures, pricing comparisons, and revenue-sharing models off the public website.
- **Rationale:** Commercial terms are discussed privately during school partnership consultations.

## ADR-005: Collapsible Left Rail (`SideNav`) on Home Page
- **Decision:** Replace the home page's sticky top navbar with a fixed `72px` collapsible left rail (`SideNav.tsx`) on desktop (`>= 768px`) and a minimal top bar + drawer on mobile (`< 768px`), reserving the `72px` gutter via `body:has([data-home-sidenav])` in `globals.css`.
- **Rationale:** Aligns navigation ergonomics with the upcoming portal shell without altering home page sections, cards, or `/login` / `/admin` / `/teacher` / `/student` / `/pending` layouts.

## ADR-006: Private User Details (`gender`), Audit Logs, and Delete-Safety Guards
- **Decision:** Store `gender` in a separate `public.user_private_details` table (self-access + admin-only read via RLS, column-level `UPDATE (gender)`), add `public.audit_logs` (admin read-only via RLS, service-role insert), add `'rejected'` to `profiles.status`, and enforce `BEFORE DELETE` triggers on `schools` (if referenced) and `profiles` (`role = 'admin'`).
- **Rationale:** Keeps sensitive personal attributes isolated from general profile queries, gives admins an immutable activity trail, and prevents accidental deletion of active schools or the sole admin account.

## ADR-007: Android Mobile App (`mobile/`) in Monorepo with `packages/contracts`
- **Decision:** Add an Android app ("Navdisha Education", `com.navdishaeducation.app`, not final until first Play upload) built with React Native + Expo + Expo Router + TypeScript in `mobile/`, sharing the same Supabase project as `frontend/`. Shared types and constants live in `packages/contracts/` (pure TypeScript, zero dependencies). `mobile/` and `frontend/` must never import from each other.
- **v1 Scope & Security:** Mobile v1 supports invited, active students and teachers only (`status = 'active'` and `role IN ('student', 'teacher')`) via email + password sign-in only (no sign-up, Google OAuth, or OTP signup; admin stays on web). `SUPABASE_SERVICE_ROLE_KEY` is strictly forbidden in `mobile/`.
- **Web Adoption Deferred:** Adopting `packages/contracts` in `frontend/` is deferred to a later, separate step that must be verified on a Vercel preview deployment first (since Vercel's Root Directory is `frontend`).
