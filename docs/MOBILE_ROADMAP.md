# Mobile Roadmap (`com.navdishaeducation.app`)

## Phase 0: Monorepo & Documentation Prep (Current)
- [x] Read-only audit of repo, Supabase schema, RLS policies, and web-only code.
- [x] Create `packages/contracts` with pure TypeScript role/status types and `isApprovedMobileUser`.
- [x] Scaffold `mobile/` placeholder (`README.md`, `.env.example`) without initializing Expo yet.
- [x] Document mobile architecture, roadmap, decisions, and agent rules.

## Phase 1: Foundation (Expo Setup)
- [x] Initialize Expo + TypeScript + Expo Router inside `mobile/`.
- [x] Configure `app.json` (`name: "Navdisha Education"`, `android.package: "com.navdishaeducation.app"`, `slug: "navdisha-education"`, `scheme: "navdisha"`).
- [x] Wire `@navdisha/contracts` into `mobile/` via Metro `watchFolders` and `extraNodeModules`, with fail-closed `getMobileAccessOutcome` unit tests.
- [x] Set up `supabase-js` client with chunked `expo-secure-store` storage adapter and `EXPO_PUBLIC_*` env validation.
- [x] Configure TanStack Query provider, EAS build profiles (`eas.json`), and base navigation shell.

## Phase 2: Sign-In & Access Gate
- [x] Build email + password sign-in screen (no sign-up, no Google OAuth, no OTP).
- [x] Implement launch / session-restore / auth-state-change / foreground (`AppState`) `public.profiles` check (`getMobileAccessOutcome`).
- [x] Handle denied/non-active states cleanly (`status` screen for `pending`/`rejected`/`suspended`, `admin-web` screen for `admin`, `verify_error` screen for query errors/missing profile).
- [x] Add sign-out action and placeholder Student/Teacher home screens (`full_name`, `role`, `school`).

## Phase 3: Student & Teacher Features
- [ ] Define and migrate Supabase content tables with strict RLS restricted to active students/teachers and scoped by `school_id`.
- [ ] Build Student home/dashboard, lessons, and practice flows.
- [ ] Build Teacher home/dashboard, classroom resources, and student progress views.

## Phase 4: Polish & QA
- [ ] Offline/poor-network handling and TanStack Query cache tuning.
- [ ] Accessibility, loading/empty/error states, and Android back-navigation testing.
- [ ] End-to-end verification against `navdisha-dev` Supabase project.

## Phase 5: Google Play Release
- [ ] Configure EAS Build (`eas.json`) for Android APK/AAB.
- [ ] App icon, splash screen, privacy policy, and store listing assets.
- [ ] Internal testing track → closed testing → production release on Google Play.
