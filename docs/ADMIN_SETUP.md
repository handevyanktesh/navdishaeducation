# Production Admin Setup & Launch Checklist

> **Important:** Run these steps manually when launching production. Never apply these steps from an automated agent or commit production secrets.

## 1. Create Production Supabase Project
1. Open [supabase.com/dashboard](https://supabase.com/dashboard) → **New Project**.
2. Name it **`navdisha-prod`**.
3. Choose region **Mumbai (`ap-south-1`)**.
4. Save the database password in your password manager.

## 2. Push Migrations to Production via Supabase CLI
Run all Supabase CLI commands from **`backend/`**:
```bash
cd backend
npx supabase login
npx supabase link --project-ref <YOUR_PROD_PROJECT_REF>
npx supabase db push
npx supabase migration list --linked
```
Confirm **both** migrations are applied in order:
1. `20261211112000_init_schema_and_rls.sql`
2. `20261213235000_claim_invitation_on_invite_insert.sql`

## 3. Configure Authentication URLs on `navdisha-prod`
- **Canonical Domain Recommendation:** Use **`https://www.navdishaeducation.com`** as your primary Site URL (your Vercel project serves `www.navdishaeducation.com`, and Vercel automatically redirects the apex `navdishaeducation.com` → `www.navdishaeducation.com`). Keeping `www` as the canonical Site URL avoids cookie/PKCE origin mismatches during OAuth callbacks.
- In **Supabase Dashboard (`navdisha-prod`) → Authentication → URL Configuration**:
  - **Site URL:** `https://www.navdishaeducation.com`
  - **Redirect URLs:**
    - `https://www.navdishaeducation.com/auth/callback`
    - `https://navdishaeducation.com/auth/callback`
    - `https://*-handevyankteshs-projects.vercel.app/auth/callback`

## 4. Enable Email & Google Providers on `navdisha-prod`
1. **Authentication → Providers → Email:** Enable Email, keep **Confirm email** ON.
2. **Authentication → Providers → Google:** Enable Google and paste your Google OAuth **Client ID** and **Client Secret**.

## 5. Google Cloud Console Updates
1. Open **Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client IDs**.
2. Under **Authorized redirect URIs**, add the **production** Supabase callback URI as a second URI (keep DEV's URI as well):
   - `https://<YOUR_PROD_PROJECT_REF>.supabase.co/auth/v1/callback`
3. Go to **OAuth consent screen** and change Publishing Status from **Testing** to **In production** so any invited school teacher or student can sign in with Google.

## 6. Resend Custom SMTP & OTP Templates on `navdisha-prod`
1. Verify `navdishaeducation.com` DNS records in Resend if not already verified.
2. In **Supabase (`navdisha-prod`) → Project Settings → Authentication → SMTP Settings**:
   - Enable **Custom SMTP**
   - Host: `smtp.resend.com` | Port: `465` | Username: `resend` | Password: `<RESEND_API_KEY>`
   - Sender email: `enquiries@navdishaeducation.com` | Sender name: `NavDisha Education`
3. In **Authentication → Email Templates**: ensure **Confirm signup** and **Reset password** include `{{ .Token }}` (6-digit OTP code).

## 7. Set Vercel Production Environment Variables & Redeploy
In **Vercel → Project Settings → Environment Variables** (scope: **Production**):
- `NEXT_PUBLIC_SITE_URL` (`https://www.navdishaeducation.com`)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`
- `ENQUIRY_TO_EMAIL` (`navdishaeducation@gmail.com`)
- `ENQUIRY_FROM_EMAIL` (`NavDisha Enquiries <enquiries@navdishaeducation.com>`)

Ensure **Root Directory** is set to `frontend`, then trigger a **Redeploy** on Production.

## 8. One-Time Admin Promotion SQL (Run After First Google Sign-In)
1. Visit `https://www.navdishaeducation.com/login` and sign in **once** with Google as **`navdishaeducation@gmail.com`** (this creates your `auth.users` and `public.profiles` row).
2. Open **Supabase (`navdisha-prod`) → SQL Editor** and run:
```sql
UPDATE public.profiles
   SET role = 'admin',
       status = 'active'
 WHERE lower(email) = 'navdishaeducation@gmail.com';
```
*(Both `role = 'admin'` and `status = 'active'` are required because `public.is_admin()` checks both.)*

3. Verify with:
```sql
SELECT id, email, full_name, role, status, school_id
  FROM public.profiles
 WHERE lower(email) = 'navdishaeducation@gmail.com';
```

## 9. Post-Launch Verification
1. Visit `https://www.navdishaeducation.com/admin` — confirm you land on the Admin Portal and can view Schools, Users & Invitations, and Enquiries.
2. Sign in with a second test email — confirm it lands on `/pending` and cannot access `/admin` or promote itself.
3. Submit a test enquiry on `/` — confirm it appears in `/admin/enquiries` and arrives at `navdishaeducation@gmail.com`.

## Rollback Notes
- **Immediate App Rollback:** In Vercel → Deployments, click **Instant Rollback** on the previous production deployment, or remove the `NEXT_PUBLIC_SUPABASE_*` / `SUPABASE_SERVICE_ROLE_KEY` Production env vars and redeploy (the home page and `/api/enquiry` email notifications continue working, and `/login` safely displays `"Portal opening soon"`).
- **Database Rollback:** Avoid destructive `DROP` commands on production data; if needed, disable `/login` by removing Supabase env vars on Vercel while keeping `public.enquiries` intact.
