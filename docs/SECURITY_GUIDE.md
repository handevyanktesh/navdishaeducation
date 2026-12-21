# Security Guide & Verification Results

## Security Architecture Summary
1. **Single-Admin Lock:**
   - Partial unique index `profiles_single_admin_idx` enforces at most one `role = 'admin'` row in `public.profiles`.
   - `CHECK` constraint `profiles_only_owner_admin` restricts `role = 'admin'` strictly to `navdishaeducation@gmail.com`.
2. **Fail-Closed Role Guard & Column Privileges:**
   - `REVOKE UPDATE ON public.profiles FROM anon, authenticated;` + `GRANT UPDATE (full_name) ON public.profiles TO authenticated;` blocks `role`, `status`, `school_id`, and `email` updates at the PostgreSQL privilege layer.
   - Trigger `guard_profile_privileged_columns()` fails closed unless `current_user IN ('postgres', 'service_role', 'supabase_admin')`.
3. **Verified-Email Invitation Claim:**
   - Invitations are claimed only when `auth.users.email_confirmed_at IS NOT NULL` (on insert for OAuth, on email verification update for OTP signup, or when an admin invites an already-verified pending user).
   - Admin profiles (`role = 'admin'`) are never modified by invitation claims, and `POST /api/admin/invitations` rejects `navdishaeducation@gmail.com` (`400`).
4. **Server-Side Authorization:**
   - `frontend/src/proxy.ts` refreshes session cookies and redirects unauthenticated requests on `/admin*`, `/teacher*`, `/student*`, `/pending*`.
   - Every protected page and `/api/admin/*` route enforces `supabase.auth.getUser()` + `public.profiles` role/status verification on the server.
5. **Public Enquiry Protection (`/api/enquiry`):**
   - Inserts into `public.enquiries` using the server-only `SUPABASE_SERVICE_ROLE_KEY` client.
   - `enquiries` has RLS enabled with `anon` revoked; only active `admin` can read or update `status`.
   - Includes a hidden non-focusable honeypot (`website`) and best-effort per-IP in-memory rate limiting.

---

## Launch-Safety Test Results (All Supabase Env Vars Absent)
Tested against `next dev -p 3005` with `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` removed (with `RESEND_API_KEY` active):
- `GET /` → **200** (home page loads normally)
- `GET /login` → **200** (`"Portal opening soon"` rendered; no crash)
- `GET /admin` → **307** redirect to `/login`
- `GET /teacher` → **307** redirect to `/login`
- `GET /student` → **307** redirect to `/login`
- `POST /api/enquiry` → **200** `{"success":true,"id":"01a27820-f9c0-7ca3-a672-555598a2c076"}` (DB insert skipped cleanly, Resend email sent)

---

## DEV Security Test Results (All Test Rows Rolled Back / Cleaned Up)

| Test Case | Expected | Observed Result |
|---|---|---|
| Uninvited signup | Remains `role = 'pending'`, `status = 'pending'` | **Passed** |
| Invited user (`invite-then-signup`, verified) | Activates `teacher` / `student` + `school_id` | **Passed** |
| Invited user (`signup-then-invite`, verified) | Activates immediately via `on_invitation_inserted` | **Passed** |
| Authenticated user updates own `full_name` | Allowed | **Passed** |
| Authenticated user updates `role` / `status` / `school_id` / `email` | Rejected (`42501`) | **Passed (all 4 rejected)** |
| Authenticated user updates another user's profile | 0 rows updated (RLS) | **Passed** |
| Second admin creation | Rejected by constraint / unique index | **Passed** |
| Invitation for `navdishaeducation@gmail.com` | Rejected by `POST /api/admin/invitations` (`400`) & ignored by DB trigger | **Passed** |
| `anon` REST `GET` on `enquiries`, `profiles`, `schools`, `invitations` | Blocked (`404`) | **Passed** |
| `anon` REST `POST` on `enquiries` | Blocked (`401`) | **Passed** |
| Teacher reading another school's profiles | 0 rows returned (RLS) | **Passed** |
| Student reading other students' profiles | 0 rows returned (RLS) | **Passed** |
| `pending` user accessing `/admin*` pages | Redirected `307 /pending` | **Passed** |
| `pending` user calling `/api/admin/*` (`GET`/`POST`/`PATCH`) | Rejected `403` | **Passed** |
| Unauthenticated / non-admin request to `/admin*` & `/api/admin/*` | Redirected `307 /login` / Rejected `401` | **Passed** |
| Enquiry with honeypot `website` filled | Silently dropped (`{success:true,id:null}`, 0 DB rows) | **Passed** |

---

## Stage 5 Admin Management & Privacy Verification (`feat/admin-management`)

All checks ran against the live Supabase database using temporary `TEST-` accounts that were deleted immediately after verification (admin row `e52d9abc-bd1f-4a27-9053-9a464a017be1` and all existing data verified unchanged before and after):

| Test Case | Expected | Observed Result |
|---|---|---|
| Non-admin calling all 13 `/api/admin/*` endpoints (`users`, `invitations`, `schools`, `enquiries`) | `403` | **Passed (13/13 returned 403)** |
| `rejected` user accessing `/admin`, `/admin/users`, `/teacher`, `/student` | Redirect `307 /pending` | **Passed** |
| `rejected` user viewing `/pending` | `"Access Not Approved"` displayed | **Passed** |
| Signup metadata `gender = 'male'` | Inserts `user_private_details` row | **Passed** |
| Signup metadata `gender = 'invalid_xyz'` | Signup succeeds; 0 `user_private_details` rows | **Passed** |
| Teacher reading `user_private_details` via RLS | Sees only own row; cannot read student's gender | **Passed** |
| Teacher reading `audit_logs` via RLS | 0 rows returned | **Passed** |
| Deleting school referenced by `profiles` / `invitations` | Blocked by `schools_prevent_delete_if_referenced` trigger & `DELETE /api/admin/schools` (`409`) | **Passed** |
| Deleting `auth.users` row | Cascades to `profiles` and `user_private_details` | **Passed** |
| Admin profile delete protection | `profiles_prevent_admin_delete` trigger confirmed via `pg_get_triggerdef` + `403` in API | **Passed** |
| `audit_logs` insert via service role | Row written cleanly | **Passed** |
