# Deployment Guide

## Environment Mapping

| Environment | Hosting | Root Directory | Supabase Project |
|---|---|---|---|
| **Production** (`main`) | Vercel Production (`www.navdishaeducation.com`) | `frontend` | `navdisha-prod` (Mumbai `ap-south-1`) |
| **Preview** (PRs / feature branches) | Vercel Preview (`*.vercel.app`) | `frontend` | `navdisha-dev` |
| **Local Development** | `cd frontend && npm run dev` (`localhost:3000`) | `frontend` | `navdisha-dev` (via `frontend/.env.local`) |

## Vercel Settings
- **Framework Preset:** `Next.js`
- **Root Directory:** `frontend`
- **Install / Build Commands:** Default (`npm install`, `npm run build`)

## Pushing Database Migrations with Supabase CLI
All schema changes are stored in `backend/supabase/migrations/` and pushed from `backend/`:

```bash
cd backend
npx supabase link --project-ref <DEV_OR_PROD_PROJECT_REF>
npx supabase db push
npx supabase migration list --linked
```

- Always test migrations on **DEV** first before linking and pushing to **Production**.
- Never edit an already-applied migration file; create a new timestamped migration file instead.

## Live Database Sync Note (`feat/admin-management`)
- Migrations `20261221101500_fix_invitation_claim_order.sql` and `20261221103500_admin_management_and_private_details.sql` are **already applied** to the live Supabase project (`xjvwkvoayallnmjqdvpw`).
- Matching application code is on branch `feat/admin-management` (commit `1bd5300` and subsequent docs commit).
