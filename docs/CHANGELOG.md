# Changelog

## [Unreleased] — `feat/admin-management`
### Added
- Migrations `20261221101500_fix_invitation_claim_order.sql` and `20261221103500_admin_management_and_private_details.sql` (`user_private_details`, `audit_logs`, `'rejected'` profile status, `schools`/`profiles` delete-guard triggers).
- Required Gender field on `/signup` and `"Complete your profile"` form + rejected access screen on `/pending`.
- Pending approvals section + sidebar badge, user edit/suspend/reactivate/delete (with server-side email confirmation), pending invitation edit & any-invitation delete, school edit & safe delete, enquiry delete, and `/admin/audit-logs` viewer.
- Server-side `recordAuditLog` helper for all admin write actions.

## `feat/home-rail`
### Added
- Collapsible `72px` left navigation rail (`SideNav.tsx`) on desktop (`>= 768px`, expanding over content on hover/pin) and minimal top bar + drawer on mobile (`< 768px`), including `Login` (`/login`) and `Create account` (`/signup`) links.
- Next.js App Router favicon and icons (`favicon.ico` 48×48, `icon.png` 512×512, `apple-icon.png` 180×180) generated from `public/img/logo.jpg`.
- Ignored `AGENTS.md` and `frontend/AGENTS.md` in `.gitignore`, and removed duplicate Supabase lines in `frontend/.env.example`.

### Changed
- Replaced the sticky `<header>` in `frontend/src/app/page.tsx` with `<SideNav />` and reserved the `72px` desktop gutter via `body:has([data-home-sidenav])` in `globals.css`.

## `feat/supabase-auth`
### Added
- Database migrations `20261211112000_init_schema_and_rls.sql` and `20261213235000_claim_invitation_on_invite_insert.sql` (`schools`, `profiles`, `invitations`, `enquiries`, single-admin lock, fail-closed role guard, verified-email invitation claim, RLS).
- Supabase SSR/browser/admin clients and Next.js 16 `proxy.ts`.
- `/login` (Google OAuth + Email/Password + `"Portal opening soon"` fallback), `/signup` (6-digit email OTP), `/forgot-password` (OTP reset), `/auth/callback`, `/auth/signout`.
- Authenticated `PortalShell` left rail and server-authorized `/admin`, `/teacher`, `/student`, `/pending` pages.
- Admin management pages & APIs: `/admin/schools`, `/admin/users` (invitations + best-effort Resend emails), `/admin/enquiries`.
- Launch-safety verification and full DEV security audit (`docs/SECURITY_GUIDE.md`, `docs/ADMIN_SETUP.md`, `docs/DEPLOYMENT_GUIDE.md`).

### Changed
- `/api/enquiry` now persists enquiries to `public.enquiries` via `service_role` independently of Resend email delivery, with a hidden honeypot (`website`) and per-IP rate limiting.

## `chore/restructure`
### Changed
- Moved Next.js application into `frontend/` using `git mv` to preserve history.

### Added
- Created `backend/` scaffold and root/docs documentation with baseline screenshots.
