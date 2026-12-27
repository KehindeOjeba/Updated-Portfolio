# DEVELOPER NOTES

**Project:** Professional developer portfolio and two applications (Ledgerly, CareFlow) · **Status:** implemented, tested locally, ready for deployment configuration.

All commands below were run successfully on Windows 10 with Node 26.8.1 / npm 11.19.0 unless marked otherwise.

## 1. Prerequisites

| Tool | Verified version | Notes |
| --- | --- | --- |
| Node.js | 26.8.1 | Minimum 20.9 (Next.js 16) |
| npm | 11.19.0 | |
| Git | 2.55 | |
| PostgreSQL | not required locally | PGlite is bundled; Neon in production |
| Playwright Chromium | 1254 | `npx playwright install chromium` |

## 2. Installation

```bash
npm install
```

npm 11 blocks dependency install scripts by default. The required approvals (`prisma`, `@prisma/engines`, `esbuild`) are recorded under `allowScripts` in package.json. On a fresh machine, if prompted: `npm install-scripts approve prisma @prisma/engines esbuild`.

`postinstall` runs `prisma generate`, writing the client to `src/generated/prisma/` (git-ignored).

## 3. Environment variables

| Variable | Required | Example / default | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | yes | `postgresql://postgres:postgres@127.0.0.1:54329/postgres?sslmode=disable` | Postgres connection (Neon pooled URL in production) |
| `DATABASE_POOL_MAX` | no | `1` locally, default `5` | Pool size. **Must be 1 for PGlite** (single session) |
| `NEXT_PUBLIC_SITE_URL` | yes in prod | `https://your-domain.com` | Canonical URLs, sitemap, Open Graph |
| `NEXT_PUBLIC_CLINIC_TIMEZONE` | no | `Europe/London` | CareFlow clinic time zone |
| `TEST_DATABASE_URL` | no | real Postgres URL | Run integration tests against real Postgres (migrate it first) |
| `E2E_BASE_URL` | no | `http://localhost:3000` | Run Playwright against an existing server |

Secrets are read only through `serverEnv()` (`src/lib/env.ts`, Zod-validated) and never exposed to the client.

## 4. Development commands

```bash
npm run db:local     # PGlite server on 127.0.0.1:54329, data in .data/pglite (keep running)
npm run db:setup     # prisma migrate deploy && prisma db seed
npm run dev          # http://localhost:3000
npm run typecheck    # next typegen && tsc --noEmit
npm run lint
npm test
npm run build && npm start
```

## 5. Database commands

| Command | When |
| --- | --- |
| `npx prisma migrate deploy` | Apply committed migrations (local, CI, production) |
| `npx prisma db seed` | (Re)create demo users and data — safe to repeat; never touches real users |
| `npx prisma generate` | After editing `schema.prisma` |
| `npx prisma studio` | Browse data |
| **New migration** | `prisma migrate dev` needs a shadow DB (unsupported by PGlite). Instead: `mkdir prisma/migrations/<timestamp>_<name>` then `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script > prisma/migrations/<…>/migration.sql`, review, `npx prisma migrate deploy`. Against real Postgres, `prisma migrate dev` works normally. |

Reset local data: stop `db:local`, delete `.data/pglite`, restart, `npm run db:setup`.

## 6. Testing

| Suite | Command | Notes |
| --- | --- | --- |
| Unit | `npx vitest run --project unit` | Pure logic, no DB |
| Integration | `npx vitest run --project integration` | Boots an in-memory PGlite, applies migrations, runs services. Set `TEST_DATABASE_URL` for real Postgres |
| All Vitest | `npm test` | 50 tests |
| E2E | `npm run test:e2e` | Requires `db:local`. Global setup re-seeds and clears rate limits. Uses `npm run dev` unless `E2E_BASE_URL` is set |
| E2E vs production build | `npm run build && npm start` then `E2E_BASE_URL=http://localhost:3000 npm run test:e2e` | Faster and closer to production (verified: 18/18) |

Microphone recording and live speech recognition cannot run headlessly; the typed-practice path is covered by E2E and recording was designed for manual testing in Chrome/Edge.

## 7. Troubleshooting

| Problem | Cause | Solution |
| --- | --- | --- |
| `bind message supplies N parameters, but prepared statement "" requires M` | Multiple pool connections to PGlite | Set `DATABASE_POOL_MAX=1` |
| `Invalid server environment — DATABASE_URL` | `.env` missing | `cp .env.example .env` |
| Sign-in shows "Too many attempts" | Rate limiter (8 / 15 min) | Wait, or locally `DELETE FROM "RateLimit"` (E2E setup does this) |
| `Cannot find name 'PageProps'` | Route types not generated | `npm run typecheck` (runs `next typegen`) |
| `EADDRINUSE :3000` | A previous Next process still running | Stop it (`Get-NetTCPConnection -LocalPort 3000` → `Stop-Process`) |
| Demo buttons say data isn't seeded | Seed not run | `npx prisma db seed` |
| Map tiles missing | Offline / CSP | Tiles load from `*.tile.openstreetmap.org` (allowed by CSP) |
| Prisma CLI suggests upgrading to 8.x | `latest` tag is an RC | Stay on 7.10.1 until 8.0 is stable |

## 8. Git and GitHub

The repository is initialised (`git init`) with a `.gitignore` excluding `.env`, `.data/`, `.next/`, `src/generated/` and test artefacts. Nothing has been committed or pushed. Suggested first push:

```bash
git add .
git commit -m "Portfolio with Ledgerly and CareFlow"
git remote add origin <your-repo-url>
git push -u origin main
```

CI: `.github/workflows/ci.yml` runs typecheck, lint, unit + integration tests and a production build on every push/PR.

## 9. Deployment (Vercel + Neon)

1. Create a Neon project; copy the **pooled** connection string.
2. Import the GitHub repo in Vercel. Environment variables: `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`. Do **not** set `DATABASE_POOL_MAX=1` in production (default 5; lower to 1–3 on serverless if Neon connection limits are hit).
3. Build command: `npm run build` (install runs `prisma generate`).
4. Run migrations once per release from your machine or CI: `DATABASE_URL=<neon-direct-url> npx prisma migrate deploy`, then `npx prisma db seed` for demo data.
5. Verify: `/`, `/apps`, each demo persona, `/sitemap.xml`, `/robots.txt`, `/opengraph-image`.
6. Update `src/config/projects.ts` `liveUrl`/`githubUrl` and redeploy.

Server Actions accept bodies up to 10 MB (`next.config.ts`) for photo and audio uploads; Vercel's request limit for functions is 4.5 MB on some plans — recordings over that size would need direct-to-storage uploads (documented limitation).

## 10. Important file locations

| What | Where |
| --- | --- |
| Name, bio, contact, experience, education, certifications | `src/config/profile.ts` |
| Profile photograph | put the file in `public/images/`, set `profile.photo = "/images/<file>"` |
| CV | put `cv.pdf` in `public/`, set `profile.cvPath = "/cv.pdf"` |
| Skills / expertise list | `src/config/profile.ts` → `expertise` |
| Project metadata and links | `src/config/projects.ts` |
| Case studies | `docs/case-studies/<slug>.md` |
| Engineering notes | `content/notes/*.md` (front matter: title, summary, date, tags) |
| Theme tokens | `src/app/globals.css` (`@theme`) |
| Demo personas | `src/lib/auth/demo.ts`, data in `prisma/seed.ts` |
| KensMadeIt screenshots | `public/images/kensmadeit-{home,mobile,cart}.png` |

## 11. Maintenance

Update this file whenever commands, dependencies, setup or configuration change.
