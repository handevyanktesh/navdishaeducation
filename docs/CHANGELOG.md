# Changelog

## [Unreleased] — `chore/restructure`
### Changed
- Moved Next.js application (`src/`, `public/`, `img/`, `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `.env.example`, `.env.local`, `next-env.d.ts`) into `frontend/` using `git mv` to preserve history.

### Added
- Created `backend/` scaffold (`backend/README.md`, `backend/supabase/migrations/.gitkeep`, `backend/supabase/functions/.gitkeep`).
- Added root `README.md` and `docs/` documentation (`PROJECT_OVERVIEW.md`, `ARCHITECTURE.md`, `DECISIONS.md`, `DEVELOPMENT_ROADMAP.md`, `WORK_LOG.md`, `CHANGELOG.md`, `ANTIGRAVITY_GUIDE.md`).
- Captured baseline screenshots in `docs/baseline/`.
