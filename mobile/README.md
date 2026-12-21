# Navdisha Education — Mobile App

Android app for **Navdisha Education** (`com.navdishaeducation.app`), built as part of the `navdishaeducation` monorepo and sharing the same Supabase project and database as `frontend/`.

## Planned Stack

- **Framework:** React Native + Expo + Expo Router
- **Language:** TypeScript
- **Backend Client:** `@supabase/supabase-js` (publishable/anon key only)
- **Session Storage:** `expo-secure-store`
- **Server State / Caching:** TanStack Query (`@tanstack/react-query`)

## v1 Scope & Constraints

- **Audience:** Invited, approved students and teachers only (`status = 'active'` and `role IN ('student', 'teacher')`). Admin remains on the web.
- **Auth:** Email + password sign-in only. Registration, email verification, invitation acceptance, Google sign-in, and password reset remain on the website.
- **Boundaries:** `mobile/` must never import from `frontend/`. Shared types/constants live in `packages/contracts/`.
- **Security:** Never reference or bundle `SUPABASE_SERVICE_ROLE_KEY` in `mobile/`. Only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` may be used.

## Setup

> Expo initialization is planned for the next phase. Do not run `create-expo-app` until the Foundation phase begins.

Copy `.env.example` to `.env` when initializing local development and populate with the DEV Supabase project URL and publishable key.
