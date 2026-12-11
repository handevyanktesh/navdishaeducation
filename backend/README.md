# NavDisha Education — Backend (Supabase)

This directory houses the **Supabase** backend for NavDisha Education.

## Structure

- `supabase/migrations/` — Version-controlled PostgreSQL schema migrations, RLS policies, and database functions.
- `supabase/functions/` — Supabase Edge Functions (Deno/TypeScript).

## Workflow Rules

1. **Always run Supabase CLI commands from `backend/`** (not the repository root or `frontend/`):
   ```bash
   cd backend
   npx supabase --help
   ```
2. Do **not** create `supabase/config.toml` by hand; initialize it with `supabase init` when setting up local Supabase development.
3. Never commit secrets, service-role keys, or `.env` files.
4. Never run destructive commands against production Supabase without explicit approval and a migration file.
