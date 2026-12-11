# Work Log

## 2026-12-11 — Phase 1: Repository Restructure (`chore/restructure`)
- Created branch `chore/restructure` from `main`.
- Captured viewport baseline screenshots at 1440, 1024, 768, and 390px into `docs/baseline/`.
- Moved Next.js app into `frontend/` via `git mv` (100% renames preserved) and moved `.env.local` + `next-env.d.ts` without exposing secrets.
- Regenerated `frontend/node_modules` via `npm install` using existing `package-lock.json`.
- Created `backend/` Supabase scaffold (`README.md`, `supabase/migrations/.gitkeep`, `supabase/functions/.gitkeep`).
- Created root `README.md` and `docs/` markdown documentation.
- **Verification (`frontend/`):**
  - `npm run lint` failed with exit code `2` (pre-existing issue: ESLint v9.39.5 could not find an `eslint.config.(js|mjs|cjs)` file; left unfixed per Phase 1 scope).
  - `npm run build` passed with exit code `0` (`/` Static, `/api/enquiry` Dynamic).
  - `npm run dev` verified at `1440x900` (`356858` bytes), `1024x900` (`454300` bytes), `768x900` (`633266` bytes), and `390x844` — all viewport screenshots byte-for-byte identical to `docs/baseline/`.
  - `POST /api/enquiry` verified responding cleanly (`400` validation JSON on empty payload; route moved intact).
  - Removed old generated root `node_modules/`, `.next/`, and `tsconfig.tsbuildinfo` after `frontend/` build succeeded.
