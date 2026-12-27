# SYSTEM ARCHITECTURE

> Status: **implemented and verified** unless a section says *planned*. Last updated 2026-11-12.

## 1. Overview

One Next.js 16 (App Router) application serves the portfolio and two working applications, Ledgerly and CareFlow. (Ascend AI, CivicPulse and Eloquence AI were built originally and removed on 2026-11-13 at the owner's request — see ADR-010.) They share one identity layer (users and sessions), one PostgreSQL database and one design system. Each application owns its own tables, domain logic and roles.

```
                ┌──────────────────────── Next.js 16 app ────────────────────────┐
 Browser ──────▶│  (site)  portfolio · projects · case studies · notes · contact │
                │  (auth)  /login /signup                                         │
                │  /apps   launcher + 2 apps (Server Components + Server Actions) │
                │  /apps/ledgerly/transactions/export — CSV route handler         │
                │                                                                  │
                │  features/<app>/  domain.ts (pure) → service.ts (DB) → actions   │
                │  lib/  auth · db · money · csv · rate-limit · errors             │
                └──────────────┬──────────────────────────────────┬────────────────┘
                               │ Prisma 7 + @prisma/adapter-pg
                        PostgreSQL (Neon in prod, PGlite locally)
```

## 2. Technology stack (as installed)

| Concern | Choice | Version |
| --- | --- | --- |
| Framework | Next.js App Router, React | 16.4.6, 19.3 |
| Language | TypeScript (strict, `noUncheckedIndexedAccess`) | 6.0 |
| Styling | Tailwind CSS v4 (CSS-first `@theme`) | 4.3 |
| Motion | GSAP + ScrollTrigger, Motion, Lenis | 3.15, 14.12, latest |
| Charts | Recharts | 3.10 |
| Validation | Zod | 4.6 |
| ORM / DB | Prisma (`prisma-client` generator, driver adapter), PostgreSQL | 7.10.1 |
| Tests | Vitest (unit + integration), Playwright (E2E) | 5.1, 1.65 |
| Local DB | PGlite + pglite-socket (embedded Postgres, no Docker) | 0.5 |

Prisma was pinned to the latest **stable** 7.x; npm's `latest` tag pointed at an 8.0 release candidate.

## 3. Repository layout

```
src/app/(site)/            portfolio routes (static where possible)
src/app/(auth)/            sign in / sign up
src/app/apps/<app>/        application routes, one layout per app
src/app/api/               binary delivery routes
src/features/<app>/        domain.ts · service.ts · actions.ts · components/
src/lib/                   auth/, ai/, db.ts, money.ts, csv.ts, rate-limit.ts, errors.ts, content.ts
src/components/            site/ (portfolio), apps/ (shell), ui/ (primitives), charts/, motion/
src/config/                profile.ts (personal details, from the owner's CV), projects.ts (registry, links)
content/notes/             engineering notes (Markdown)
docs/case-studies/         two case studies (rendered at /projects/<slug>/case-study)
docs/interview-prep/       two interview guides (repository only)
prisma/                    schema.prisma, migrations/, seed.ts, seed-data.ts
tests/unit, tests/integration, e2e/
```

## 4. Frontend architecture

- **Server Components by default.** Pages fetch through services directly; no client data-fetching layer is needed.
- **Client Components only for interactivity:** forms (`useActionState`), quiz, practice studio, map, charts, navigation, motion.
- **Forms** post to Server Actions; errors come back as `ActionResult` with field errors and echoed values (`withValues`) so React 19's automatic form reset doesn't lose input.
- **URL as state** for filters, months, booking steps and slot selection — shareable, refresh-safe, JS-optional.
- **Animation architecture.** `MotionDirector` (client) progressively enhances server markup via `data-reveal`, `data-reveal-lines`, `data-parallax`, `data-image-reveal`; the hero and work reel own their GSAP timelines; Lenis smooth scrolling shares GSAP's ticker. All motion is inside `gsap.matchMedia("(prefers-reduced-motion: no-preference)")`; Lenis is disabled on touch devices and for reduced motion. Reveals animate `opacity` (not `visibility`) so content stays in the accessibility tree.
- **Error boundaries:** `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`; `loading.tsx` skeletons per app.
- **Design tokens** live in `globals.css` `@theme`. Each app shell sets `--accent` and `--color-accent` (see LESSON 6).

## 5. Backend architecture

Three layers per app:

1. **Domain** (`domain.ts`) — pure functions: no I/O, fully unit tested.
2. **Service** (`service.ts`, `import "server-only"`) — the only layer that touches Prisma. Validates input with Zod, enforces authorization, runs transactions, writes notifications/audit rows.
3. **Actions** (`actions.ts`, `"use server"`) — authenticate, rate limit, delegate, revalidate/redirect. No business logic.

Route handlers are used only where a non-HTML response is required (CSV download, image and audio bytes).

**Errors:** services throw `AppError(message, code)`; `runAction`/`toActionError` convert `AppError` and Zod errors into user-safe results and log anything unexpected with a generic message to the user. Next.js redirect/notFound control flow is re-thrown.

**Rate limiting:** `lib/rate-limit.ts` — a fixed-window counter in Postgres updated with one atomic `INSERT … ON CONFLICT DO UPDATE`, so it works on serverless hosts without Redis. Applied to sign-in (8/15 min per email+IP), sign-up, demo login, contact, bookings and imports.

**Background jobs:** none are required by the implemented features. Notifications are written transactionally (ADR-006). Inngest is the planned option for email/SMS delivery and server-side transcription.

## 6. Database architecture

- **Provider:** PostgreSQL. Production: Neon (pooled URL). Local/dev/test: PGlite over the Postgres wire protocol.
- **Prisma 7:** `prisma-client` generator → `src/generated/prisma` (git-ignored, generated on `postinstall`); `prisma.config.ts` loads `.env` with Node's `process.loadEnvFile()`; runtime uses `@prisma/adapter-pg` with a pool size from `DATABASE_POOL_MAX` (1 for PGlite).
- **Migrations:** `prisma/migrations/20261112000000_init/migration.sql`, generated with `prisma migrate diff` and extended by hand with constraints Prisma can't express. Applied with `prisma migrate deploy` (no shadow database needed).
- **Seed:** idempotent; catalogues upserted by slug; demo users (`isDemo = true`) deleted and recreated with deterministic (seeded PRNG) fictional data.

### Hand-written constraints

| Constraint | Purpose |
| --- | --- |
| `CareAppointment_provider_booked_slot_key` (partial unique `providerId, startsAt WHERE status='BOOKED'`) | No provider double booking |
| `CareAppointment_patient_booked_slot_key` | No patient double booking |
| `CHECK (endsAt > startsAt)`, availability window checks | Valid time ranges |
| `CHECK (amount > 0)` on transactions and budgets | Sign lives in `flow` |
| Rating / weight / coordinate / vote-count checks | Bounded domains |

### ER diagram (implemented)

```mermaid
erDiagram
  User ||--o{ Session : has
  User ||--o| LedgerProfile : has
  User ||--o{ LedgerAccount : owns
  User ||--o{ LedgerCategory : defines
  LedgerAccount ||--o{ LedgerTransaction : records
  LedgerCategory ||--o{ LedgerTransaction : classifies
  LedgerCategory ||--o{ LedgerBudget : limits
  User ||--o| CareMember : "is"
  CareMember ||--o| CareProvider : "may be"
  CareMember ||--o| CarePatient : "may be"
  CareProvider ||--o{ CareAvailability : offers
  CareProvider ||--o{ CareTimeOff : blocks
  CareProvider ||--o{ CareAppointment : attends
  CarePatient ||--o{ CareAppointment : books
  CareMember ||--o{ CareNotification : receives
  CareMember ||--o{ CareAuditLog : performs
```

Standalone: `RateLimit`, `ContactMessage`.

### Transactions

| Operation | Isolation | Why |
| --- | --- | --- |
| Book / reschedule appointment | SERIALIZABLE | Overlap check + insert must be atomic |
| Cancel, outcome, status transition | default + conditional `updateMany` | Optimistic concurrency |
| Analysis + roadmap swap, CSV import, issue + images, vote toggle | default | All-or-nothing multi-row writes |
| Workspace / membership provisioning | `getOrCreate` on unique constraint | Idempotent under races |

## 7. Authentication and authorization

- **Implementation:** custom (no Clerk), in `src/lib/auth/`.
- **Passwords:** Node `crypto.scrypt` (N=2¹⁵, r=8, p=1, 16-byte salt), format `scrypt$N$r$p$salt$hash` so parameters can evolve; `timingSafeEqual`; a dummy hash equalises timing for unknown emails.
- **Sessions:** 256-bit random token in an `httpOnly`, `SameSite=Lax`, `Secure` (production) cookie; only its SHA-256 hash is stored. 30-day lifetime, sliding extension in the database. Logout deletes the row.
- **Request resolution:** `getCurrentUser()` wrapped in `React.cache` (one lookup per request); `requireUser(next)` redirects to `/login?next=…`; `safeNextPath` blocks open redirects.
- **CSRF:** Server Actions enforce same-origin; cookies are `SameSite=Lax`; GET handlers are read-only.
- **Authorization:** always server-side in services. Per-app roles: CareFlow (PATIENT/PROVIDER/ADMIN); Ledgerly data is owner-only. New users always get the least-privileged role. Object access returns *not found* to avoid enumeration.
- **Demo personas:** seeded accounts with a public password and a one-click login restricted to a whitelist of persona keys and `isDemo` users.

## 8. Application-specific architecture

| App | Main modules | Core workflows | Key decisions |
| --- | --- | --- | --- |
| Ledgerly | money, CSV, balances, insights | accounts, transactions, budgets, reports, import/export | NUMERIC + integer cents, atomic imports, formula-injection escaping |
| CareFlow | time zones, slots, policies | availability → book → reschedule/cancel → outcome | serializable + partial unique indexes, transactional notifications/audit |

Details: `docs/case-studies/*.md`.

## 9. Deployment architecture (prepared, not yet deployed)

- **Hosting:** Vercel (recommended) or any Node 20.9+ host running `next start`.
- **Database:** Neon PostgreSQL (pooled connection string).
- **Build:** `npm ci` (runs `prisma generate`) → `npm run build`.
- **Migrations:** `npx prisma migrate deploy` as a release step.
- **Seed:** `npx prisma db seed` for demo data (re-run to reset demos).
- **File storage:** none required.
- **Email:** none (contact messages stored in `ContactMessage`).
- **Env vars:** see `.env.example` and NOTES.md.

## 10. Architectural decision records

**ADR-001 — One Next.js application for portfolio and apps** (2026-11-12)
Context: several products, one developer, one deployment. Alternatives: monorepo with six apps; separate repos. Decision: single app with route segments and feature folders. Consequences: one build, shared auth/design system, simple deploys; apps are coupled to one release cadence (acceptable for a portfolio).

**ADR-002 — Custom session authentication** (2026-11-12)
Context: secure auth without Clerk; must work across every app. Alternatives: Auth.js, Lucia (deprecated), JWT. Decision: opaque random tokens, hashed in the DB, scrypt passwords. Consequences: immediate revocation, no secret-signing key to manage, ~200 lines of auditable code; no OAuth providers yet.

**ADR-003 — PostgreSQL everywhere; PGlite for local and tests** (2026-11-12)
Context: no Docker or Postgres on the dev machine; tests must hit a real engine. Alternatives: SQLite (different semantics), Docker. Decision: PGlite over the wire protocol, same migrations as production. Consequences: zero-install; single session ⇒ `DATABASE_POOL_MAX=1` locally; true-concurrency tests via `TEST_DATABASE_URL`.

**ADR-004 — Money as NUMERIC + integer cents** (2026-11-12) — see Ledgerly case study.

**ADR-005 — Double-booking prevention in the database** (2026-11-12) — serializable transaction + partial unique indexes; exclusion constraint deferred until variable durations exist.

**ADR-006 — Transactional in-app notifications instead of a job queue** (2026-11-12)
Alternatives: Inngest, an outbox worker. Decision: write notifications in the same transaction. Consequences: strictly consistent, no infrastructure; external delivery (email/SMS) will need an outbox + worker.

**ADR-007 — AI with a deterministic floor** (2026-11-12) — *Superseded by ADR-010:* the only AI-backed apps were removed, along with `lib/ai` and the Anthropic SDK.

**ADR-008 — Binary uploads in Postgres** (2026-11-12) — *Superseded by ADR-010 (CivicPulse/Eloquence removed).*
Alternatives: S3/R2, Vercel Blob. Decision: `BYTEA` with strict validation and size limits. Consequences: works anywhere without credentials; not suitable for large media at scale.

**ADR-009 — Browser speech recognition for transcription** (2026-11-12) — *Superseded by ADR-010 (Eloquence removed).*
Alternatives: Whisper/Deepgram (credentials, cost). Decision: Web Speech API + editable transcript, source recorded. Consequences: real transcription with zero setup in Chromium browsers; server STT documented as the upgrade.

**ADR-010 — Narrow the portfolio to Ledgerly and CareFlow** (2026-11-13)
Context: owner decision to feature two applications. Decision: delete Ascend AI, CivicPulse and Eloquence AI completely — routes, features, API handlers, schema models, seed data, tests, case studies, interview guides, the AI layer and the Leaflet/Anthropic dependencies — rather than hide them, so no unused code ships. The initial migration was regenerated (nothing had been deployed) and the hand-written CareFlow/Ledgerly constraints were kept. A source backup was taken beforehand outside the repository.

## 11. Planned (not implemented)

Email/SMS delivery via outbox + Inngest; server-side speech-to-text; object storage; OAuth sign-in; admin role management UI for CareFlow; Ledgerly transfers and multi-currency.

## KensMadeIt project entry

The portfolio project registry also includes externally hosted public work. KensMadeIt is a live Next.js storefront represented as project metadata, screenshots and a Markdown case study; its ecommerce and payment implementation remains hosted independently at `https://kensmadeit.com`.
