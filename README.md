# NavDisha Education

**Empowering Schools. Enriching Students.**

NavDisha Education is an **Integrated School Partnership Program** & digital learning platform bridging school curricula (Grades 6–12: Foundation, Olympiad, NEET, JEE, CET) with structured academic tools, analytics, and school-first execution.

## Repository Structure

```text
navdishaeducation/
├── frontend/                 # Next.js 16 + React 19 + TypeScript + Tailwind CSS (Vercel)
│   ├── src/
│   │   ├── app/              # App Router pages & API routes (/api/enquiry)
│   │   ├── components/       # UI components (cards, modals, enquiry form)
│   │   └── data/             # Static program catalog data
│   ├── public/               # Static images & assets
│   └── img/                  # Legacy prototype images (preserved)
├── backend/                  # Supabase backend (migrations & edge functions)
│   ├── supabase/
│   │   ├── migrations/
│   │   └── functions/
│   └── README.md
└── docs/                     # Project architecture, decisions, roadmap, and logs
```

## Running Locally

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

For enquiry email notifications, copy `frontend/.env.example` to `frontend/.env.local` and configure `RESEND_API_KEY`.

## Documentation

- [Project Overview](docs/PROJECT_OVERVIEW.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Decisions](docs/DECISIONS.md)
- [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md)
- [Work Log](docs/WORK_LOG.md)
- [Changelog](docs/CHANGELOG.md)
- [Antigravity Agent Guide](docs/ANTIGRAVITY_GUIDE.md)
