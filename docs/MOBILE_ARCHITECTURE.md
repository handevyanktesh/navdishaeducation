# Mobile Architecture

## Overview & Fixed Decisions

- **App Name:** Navdisha Education
- **Android Package ID:** `com.navdishaeducation.app` *(defined in `mobile/app.json` only; **not final** until the first Google Play upload)*.
- **Expo Slug / Scheme:** `navdisha-education` / `navdisha` (`portrait`, `light` UI, Android only).
- **Stack:** React Native + Expo (SDK 58) + Expo Router + TypeScript, `@supabase/supabase-js`, `expo-secure-store`, `@tanstack/react-query`.
- **Shared Backend:** Uses the **same Supabase project and database** as `frontend/` (DEV for local/preview testing, PROD for release).
- **v1 Audience:** Invited, approved **students** and **teachers** only. Admin functionality remains strictly on the web (`frontend/`).
- **Authentication Scope:** Email + password sign-in screen **only**.
  - **No** sign-up flow in the app.
  - **No** Google Sign-In in the app.
  - **No** OTP signup in the app.
  - Registration, email verification, invitation acceptance, and password reset all stay on `navdishaeducation.com`.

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
- Shared code is placed **only** in `packages/` (`packages/contracts/`), written as pure TypeScript with zero framework or runtime dependencies.

---

## Access Rule, Outcome Table & Session Gate

### Minimal Post-Sign-In / Launch Query
Using the authenticated user's session, the app queries `public.profiles` with the publishable key (allowed by RLS policy `"Users can view own profile"`):

```ts
const { data: profile, error } = await supabase
  .from("profiles")
  .select("id, full_name, role, status, school_id")
  .eq("id", userId)
  .maybeSingle();
```

### Access Outcome Table (`getMobileAccessOutcome` in `packages/contracts`)
`getMobileAccessOutcome(profile)` is the **single source of truth** that maps `(role, status)` to the mobile screen and **fails closed** (any `null`, unknown, or malformed value maps to `"missing"`):

| State / `(role, status)` | Outcome | Screen & Behaviour |
|---|---|---|
| Signed out | — | **Sign-in screen** (email + password, website links) |
| `("student", "active")` | `"student"` | **Student Home** (`full_name`, role, school, Sign out) |
| `("teacher", "active")` | `"teacher"` | **Teacher Home** (`full_name`, role, school, Sign out) |
| `(*, "pending")` | `"pending"` | **Status screen** (stays signed in; **Check again**, **Open website**, **Sign out**) |
| `(*, "rejected")` | `"rejected"` | **Status screen** (stays signed in; **Check again**, **Open website**, **Sign out**) |
| `(*, "suspended")` | `"suspended"` | **Status screen** (stays signed in; **Check again**, **Open website**, **Sign out**) |
| `("admin", *)` | `"admin"` | **Admin-uses-website screen** (**Open website**, **Sign out**) |
| Missing profile / unknown / query error | `"missing"` | **Could not verify your account** (**Retry**, **Sign out**; never grants access) |

### Launch, Session Restore, Foreground & Security Boundary
- **Runs on every launch, session restore, auth state change, and foreground return (`AppState`):** Re-evaluating on `AppState` `"active"` ensures status changes (e.g., suspended or approved) take effect when returning to the app.
- **UX Gate Only — Not a Security Boundary:** This client-side access check is strictly a **user-experience gate**. Real data protection **must** come from PostgreSQL Row Level Security (RLS) on every existing and future content table, explicitly restricted to active students and teachers (and scoped by `school_id` where appropriate).

---

## EAS Build Profiles (`mobile/eas.json`)

- **`cli.appVersionSource`:** `"remote"`
- **`preview`:** `distribution: "internal"`, `android.buildType: "apk"` (for direct Android sideloading / QA).
- **`production`:** `android.buildType: "app-bundle"` (AAB for Google Play), `autoIncrement: true`.
- **No secrets in `eas.json`:** `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are configured via `eas env:create` per environment (`preview` → DEV, `production` → PROD).

---

## Security Rules

1. **No Service Role Key in `mobile/`:** `SUPABASE_SERVICE_ROLE_KEY` must **never** be referenced, stored in `.env*`, `eas.json`, or bundled into `mobile/`.
2. **Public Env Vars Only:** `mobile/` may only use `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. **Secure Session Storage (Chunked `expo-secure-store`):** Android Keystore / `expo-secure-store` enforces a 2048-byte limit per value, which is smaller than a Supabase auth session payload. We chose **chunked `expo-secure-store`** (`mobile/src/lib/supabase/storage.ts`), splitting values larger than 1800 characters across `${key}__chunks` and `${key}__chunk_0..N-1` (cleaning up stale chunks on overwrite/removal). This keeps the entire session encrypted inside OS-backed SecureStore without storing tokens in unencrypted `AsyncStorage` or adding extra JS crypto dependencies.
4. **Shared Contracts via Metro:** `mobile/metro.config.js` adds `../packages/contracts` to `watchFolders` and maps `@navdisha/contracts` via `resolver.extraNodeModules`, keeping a single source of truth for `getMobileAccessOutcome` and role/status types.
5. **Teacher Queries & Student Privacy:** When teacher screens are added later, select **only** the columns needed and **never** query or display email addresses of students.
6. **Profile Privilege Protection:** `public.profiles` is protected by column-level privileges (`GRANT UPDATE (full_name) ON public.profiles TO authenticated`) and the fail-closed `profiles_guard_privileged_columns` trigger, preventing any client from modifying `role`, `status`, `school_id`, or `email`.

---

## Student Screens & Read-Only Data Access (Phase 3)

- **Navigation (`mobile/src/app/student/`):** 4 bottom tabs (**Home**, **Courses**, **Live**, **Profile**), with a nested Stack under `courses/` (`index` → `[courseId]` → `chapter/[chapterId]`) for native Android back-button behavior.
- **Read-Only Queries (`mobile/src/lib/student/queries.ts`):** All student screens use the signed-in user's session + publishable key via TanStack Query (`banners`, `courses`, `subjects`, `chapters`, `live_classes`). Queries select only required display columns and **never** select email addresses.
- **What Is Intentionally NOT Cached:** `public.live_class_links` (`meeting_url`) is **never** prefetched, **never** stored in TanStack Query cache, and **never** logged or displayed. When the student taps **Join Class**, the app performs a direct on-demand `maybeSingle()` lookup (`fetchLiveClassJoinUrl`) so PostgreSQL RLS (`can_join_live_class`) enforces the 15-minute join window at tap time.
