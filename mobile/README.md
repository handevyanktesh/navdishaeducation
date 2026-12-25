# Navdisha Education — Mobile App

Android app for **Navdisha Education** (`com.navdishaeducation.app`, not final until first Play upload), built as part of the `navdishaeducation` monorepo and sharing the same Supabase project and database as `frontend/`.

## Stack

- **Framework:** React Native + Expo + Expo Router
- **Language:** TypeScript
- **Backend Client:** `@supabase/supabase-js` (publishable/anon key only)
- **Session Storage:** Chunked `expo-secure-store` (OS Keystore-backed)
- **Server State / Caching:** TanStack Query (`@tanstack/react-query`)
- **Shared Contracts:** `@navdisha/contracts` (`../packages/contracts`) resolved via Metro `watchFolders`

## v1 Scope & Constraints

- **Audience:** Invited, active students and teachers only (`status = 'active'` and `role IN ('student', 'teacher')`). Admin remains on the web.
- **Auth:** Email + password sign-in only. Registration, email verification, invitation acceptance, Google sign-in, and password reset remain on `navdishaeducation.com`.
- **Boundaries:** `mobile/` must never import from `frontend/`. Shared types/constants live in `packages/contracts/`.
- **Security:** Never reference or bundle `SUPABASE_SERVICE_ROLE_KEY` in `mobile/`. Only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` may be used.

## Local Development

1. Copy `.env.example` to `.env` and fill in your **DEV** Supabase project URL and publishable key:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Install dependencies and start Expo:
   ```powershell
   npm install
   npx expo start
   ```
3. Open **Expo Go** on an Android device on the same Wi-Fi and scan the QR code.

## Shared Contracts Unit Tests

From `packages/contracts/`:
```powershell
npm test
```

## EAS Build (Android Preview APK & Play Production AAB)

Run all EAS commands from `mobile/`:

1. Log in to your Expo account and link the project:
   ```powershell
   npx eas login
   npx eas init
   ```
2. Create the two public Supabase environment variables for **preview** (use your DEV project):
   ```powershell
   npx eas env:create --environment preview --name EXPO_PUBLIC_SUPABASE_URL --value "<DEV_SUPABASE_URL>" --visibility plaintext
   npx eas env:create --environment preview --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value "<DEV_PUBLISHABLE_KEY>" --visibility plaintext
   ```
3. Create the two public Supabase environment variables for **production** (use your PROD project):
   ```powershell
   npx eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_URL --value "<PROD_SUPABASE_URL>" --visibility plaintext
   npx eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value "<PROD_PUBLISHABLE_KEY>" --visibility plaintext
   ```
4. Build an internal preview APK (installable directly on Android):
   ```powershell
   npx eas build --platform android --profile preview
   ```
5. Later, build the Google Play production App Bundle (AAB):
   ```powershell
   npx eas build --platform android --profile production
   ```
