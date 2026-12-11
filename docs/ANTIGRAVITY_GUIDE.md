# Antigravity Agent Guide

Mandatory rules for any AI coding agent working on this repository:

1. **Read `docs/` first** before making any code or schema changes (`PROJECT_OVERVIEW.md`, `ARCHITECTURE.md`, `DECISIONS.md`, `DEVELOPMENT_ROADMAP.md`, `WORK_LOG.md`).
2. **Do NOT change the marketing home page (`/`)** unless the user explicitly asks to modify it. The authenticated EdTech app lives in a separate shell/route group.
3. **No pricing, fees, or revenue-sharing content** anywhere on public pages.
4. **Never touch production Supabase directly** without explicit user approval and versioned migration files in `backend/supabase/migrations/`.
5. **Run Supabase CLI commands from `backend/`** and Next.js commands from `frontend/`.
6. **Never commit or print secrets** (`.env.local`, `RESEND_API_KEY`, Supabase service-role keys).
7. **Update `docs/WORK_LOG.md`** after completing every task.
