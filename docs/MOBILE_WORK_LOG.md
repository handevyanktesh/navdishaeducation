# Mobile Work Log

## 2026-12-22 — Sync `main`, `rejected` Status, Fail-Closed Contracts, Status/Admin Screens & EAS Config (`feat/mobile-foundation`)
- **Git Sync:** Committed WIP Phase 1 scaffolding (`0dfa4c5`), merged `main` (`550c434`) to bring in `feat/admin-management` migrations (`20261221101500` & `20261221103500`), and resolved `docs/DECISIONS.md` by renumbering the mobile ADR to `ADR-007`.
- **Contracts:** Added `"rejected"` to `USER_STATUSES` and added pure fail-closed `getMobileAccessOutcome(profile)` in `packages/contracts/src/index.ts`, with 7 unit tests in `packages/contracts/src/index.test.ts` (`npm test` in `packages/contracts/`).
- **Mobile App:** Updated `slug` to `"navdisha-education"`, derived placeholder icons/splash from the website logo, centralized website URLs in `mobile/src/config/links.ts`, added `AppState` foreground re-check in `AuthContext.tsx`, and added `status.tsx` (pending/rejected/suspended staying signed in) and `admin-web.tsx`.
- **EAS & Docs:** Added `mobile/eas.json` (`preview` APK, `production` AAB), updated `mobile/.gitignore` for keystores, documented manual EAS setup in `mobile/README.md`, and updated `docs/MOBILE_ARCHITECTURE.md` and `docs/MOBILE_ROADMAP.md`.
- **Verification:** `npm test` in `packages/contracts/` (7/7 passed), `tsc --noEmit` in `mobile/` (passed), `npx expo-doctor` (20/20 passed), and `npx expo export --platform android` (passed).

## 2026-12-21 — Phase 1: Expo Foundation & Auth Gate (`feat/mobile-foundation`)
- **Expo App:** Initialized Expo SDK 58 (`default@sdk-58`, TypeScript + Expo Router) in `mobile/` with Android-only config (`name: "Navdisha Education"`, `slug: "navdisha"`, `android.package: "com.navdishaeducation.app"`, `versionCode: 1`, `scheme: "navdisha"`, `portrait`).
- **Supabase & Storage:** Installed `@supabase/supabase-js`, `react-native-url-polyfill`, `expo-secure-store`, `@react-native-async-storage/async-storage`, and `@tanstack/react-query`. Implemented chunked `expo-secure-store` adapter (`mobile/src/lib/supabase/storage.ts`), startup env validation (`mobile/src/lib/supabase/env.ts`), and Supabase client (`autoRefreshToken: true`, `detectSessionInUrl: false`).
- **Shared Contracts:** Configured `mobile/metro.config.js` (`watchFolders` + `extraNodeModules`) and `mobile/tsconfig.json` to resolve `@navdisha/contracts` from `../packages/contracts`.
- **Auth & Screens:** Implemented `AuthProvider` + `verifyMobileAccess` running on app launch, session restore, auth state changes, and sign-in, plus Expo Router screens (`index`, `sign-in`, `student`, `teacher`) styled with NavDisha brand tokens (`mobile/src/theme/index.ts`).
- **Verification:** `npx expo-doctor` (20/20 passed), `tsc --noEmit` (passed), and `npx expo start` / Metro bundling verified.

## 2026-12-21 — Mobile Prep & Monorepo Scaffolding (`feat/mobile-prep`)
- **Audit:** Completed read-only audit of `frontend/`, `backend/supabase/migrations/`, and `docs/`. Verified `public.profiles` RLS (`"Users can view own profile"`), column-level `GRANT UPDATE (full_name)`, and `profiles_guard_privileged_columns` trigger protect `role`, `status`, `school_id`, and `email`.
- **Contracts:** Created `packages/contracts/` with `USER_ROLES`, `USER_STATUSES`, `MOBILE_ALLOWED_ROLES`, `UserRole`, `UserStatus`, `UserProfile`, and `isApprovedMobileUser` as pure TypeScript with zero dependencies. Left `frontend/` untouched for now.
- **Mobile Placeholder:** Created `mobile/README.md` and `mobile/.env.example` (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
- **Docs:** Added `docs/MOBILE_ARCHITECTURE.md`, `docs/MOBILE_ROADMAP.md`, `docs/MOBILE_WORK_LOG.md`, and updated `docs/ANTIGRAVITY_GUIDE.md` and `docs/DECISIONS.md`.
- **Verification:** Confirmed `frontend/` build, lint, and typecheck pass with zero frontend changes.
