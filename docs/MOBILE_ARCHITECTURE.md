# Mobile Architecture

## Overview & Fixed Decisions

- **App Name:** Navdisha Education
- **Android Package ID:** `com.navdishaeducation.app`
- **Stack:** React Native + Expo + Expo Router + TypeScript, `@supabase/supabase-js`, `expo-secure-store`, TanStack Query.
- **Shared Backend:** Uses the **same Supabase project and database** as `frontend/` (DEV for local/preview testing, PROD for release).
- **v1 Audience:** Invited, approved **students** and **teachers** only. Admin functionality remains strictly on the web (`frontend/`).
- **Authentication Scope:** Email + password sign-in screen **only**.
  - **No** sign-up flow in the app.
  - **No** Google Sign-In in the app.
  - **No** OTP signup in the app.
  - Registration, email verification, invitation acceptance, and password reset all stay on the website.

---

## Monorepo & Folder Boundaries

```text
navdishaeducation/
├── frontend/            # Next.js web app (Vercel Root Directory = frontend)
├── backend/             # Supabase migrations & Edge Functions
├── mobile/              # Expo / React Native Android app
├── packages/
│   └── contracts/       # Shared pure TypeScript types, constants & helpers
└── docs/                # Architecture, decisions, roadmaps, work logs
```

### Strict Import Rules
- `mobile/` **must never** import from `frontend/`.
- `frontend/` **must never** import from `mobile/`.
- Shared code is placed **only** in `packages/` (starting with `packages/contracts/`), written as pure TypeScript with zero framework or runtime dependencies (`next/headers`, `@supabase/ssr`, React Native, DOM APIs, etc. are forbidden in `packages/contracts/`).

---

## Access Rule & Session Gate

### Minimal Post-Sign-In / Launch Query
Using the authenticated user's session (`supabase.auth.getUser()` / `signInWithPassword()`), the app queries `public.profiles` with the publishable key (allowed by RLS policy `"Users can view own profile"`):

```ts
const { data: profile, error } = await supabase
  .from("profiles")
  .select("role, status, school_id, full_name")
  .eq("id", user.id)
  .maybeSingle();
```

### Entry Criteria
Entry is granted **only** when:
- `!error && profile !== null`
- `profile.status === "active"`
- `profile.role === "student" || profile.role === "teacher"`

If the user is `pending`, `suspended`, `admin`, or has no profile row, the app signs out (`supabase.auth.signOut()`) and displays a clear message directing them to the website or school administrator.

### Launch, Session Restore & Security Boundary
- **Runs on every launch and session restore:** The profile/status/role access check **must execute on every app launch and session restore**, not only immediately after `signInWithPassword`. If an account is suspended or changed on the backend, a restored session must be blocked and signed out.
- **UX Gate Only — Not a Security Boundary:** This client-side access check is strictly a **user-experience gate**. Real data protection **must** come from PostgreSQL Row Level Security (RLS) on every existing and future content table, explicitly restricted to active students and teachers (and scoped by `school_id` where appropriate).

---

## Security Rules

1. **No Service Role Key in `mobile/`:** `SUPABASE_SERVICE_ROLE_KEY` must **never** be referenced, stored in `.env*`, or bundled into `mobile/`.
2. **Public Env Vars Only:** `mobile/` may only use `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. **Secure Session Storage (Chunked `expo-secure-store`):** Android Keystore / `expo-secure-store` enforces a 2048-byte limit per value, which is smaller than a Supabase auth session payload. We chose **chunked `expo-secure-store`** (`mobile/src/lib/supabase/storage.ts`), splitting values larger than 1800 characters across `${key}__chunks` and `${key}__chunk_0..N-1` (cleaning up stale chunks on overwrite/removal). This keeps the entire session encrypted inside OS-backed SecureStore without storing tokens in `AsyncStorage` or adding extra JS crypto dependencies.
4. **Shared Contracts via Metro:** `mobile/metro.config.js` adds `../packages/contracts` to `watchFolders` and maps `@navdisha/contracts` via `resolver.extraNodeModules`, keeping a single source of truth for `isApprovedMobileUser` and role/status types.
5. **Profile Privilege Protection:** `public.profiles` is protected by column-level privileges (`GRANT UPDATE (full_name) ON public.profiles TO authenticated`) and the fail-closed `profiles_guard_privileged_columns` trigger, preventing any client from modifying `role`, `status`, `school_id`, or `email`.
