# Kenny — Software Engineering Portfolio

A cinematic, editorial portfolio **and two working full-stack applications** in one Next.js codebase, sharing a secure identity layer and a PostgreSQL database.

| App | What it does | Engineering highlight |
| --- | --- | --- |
| **Ledgerly** · `/apps/ledgerly` | Personal finance: accounts, transactions, budgets, reports, CSV import/export | Decimal-safe money end to end; all-or-nothing imports |
| **CareFlow** · `/apps/careflow` | Appointment coordination for patients, providers and admins (fictional data) | SERIALIZABLE booking + partial unique indexes against double booking |

Each project has a page (`/projects/<slug>`), a case study (`/projects/<slug>/case-study`, source in `docs/case-studies/`) and an interview guide (`docs/interview-prep/`).

## Quick start

Requirements: **Node.js ≥ 20.9** (verified on 26.8), npm ≥ 10. No Docker or local PostgreSQL needed.

```bash
npm install                 # also runs `prisma generate`
cp .env.example .env        # defaults work for local development
npm run db:local            # terminal 1: embedded Postgres (PGlite) on :54329
npm run db:setup            # terminal 2: apply migrations + seed demo data
npm run dev                 # http://localhost:3000
```

Open **/apps** and continue as any demo persona (password for all demo accounts: `demo-account-2026`).

> If npm reports blocked install scripts, approve them once: `npm install-scripts approve prisma @prisma/engines esbuild` (already recorded in `package.json` → `allowScripts`).

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` / `build` / `start` | Develop, build, serve production |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm run lint` | ESLint (Next core-web-vitals + TypeScript) |
| `npm test` | Unit + integration tests (Vitest; integration uses an in-memory Postgres) |
| `npm run test:e2e` | Playwright (needs `db:local` running; re-seeds automatically) |
| `npm run db:local` | Local PGlite Postgres server |
| `npm run db:setup` / `db:deploy` / `db:seed` | Migrate + seed / migrate only / seed only |

## Configuration

- **Personal details:** `src/config/profile.ts` — name, biography, photos, CV, contact links, experience, education — filled from the owner's CV and photos in `assets/`. The hero and About cut-outs (`public/images/kehinde-*.png`) were produced by background removal from those photos.
- **Project links:** `src/config/projects.ts` — `githubUrl` / `liveUrl` are `null` until you publish (null links are hidden).
- **Environment:** `.env.example`.

## Testing (verified 2026-11-12)

- 50 Vitest tests: 29 unit (domain logic, money, CSV, auth primitives) + 21 integration (services against a real Postgres engine: authorization, concurrency, constraints, workflows).
- 18 Playwright tests on desktop and mobile against a production build: both apps' core workflows, auth, rate limiting, contact form, client-side navigation, SEO endpoints, 404, responsive overflow, reduced motion.

## Documentation

[ARCHITECTURE.md](ARCHITECTURE.md) · [NOTES.md](NOTES.md) (setup, env, deploy, troubleshooting) · [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md) · [LESSON.md](LESSON.md) · [SCRATCHPAD.md](SCRATCHPAD.md) · [docs/case-studies](docs/case-studies) · [docs/interview-prep](docs/interview-prep)

## Tech stack

Next.js 16 · React 19 · TypeScript (strict) · Tailwind CSS v4 · GSAP + ScrollTrigger · Motion · Lenis · Recharts · Zod · Prisma 7 · PostgreSQL (Neon) · Vitest · Playwright
