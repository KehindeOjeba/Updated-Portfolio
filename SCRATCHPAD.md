# SCRATCHPAD

Temporary working space between sessions. Permanent decisions → ARCHITECTURE.md; reusable lessons → LESSON.md.

---

## Current focus
- **Phase:** implementation complete; awaiting owner inputs and deployment.
- **State of the build:** typecheck, lint, 50 Vitest and 18 Playwright tests pass against a production build (2026-11-13). Two apps: Ledgerly, CareFlow.

## Open items
| Item | Impact | Status |
| --- | --- | --- |
| GitHub URL not on the CV (`profile.contact.github` is null) | GitHub link hidden | Waiting on owner |
| Photographer watermark ("DJ") was on the studio backdrop and is gone from the cut-outs | Consider crediting the photographer | Owner decision |
| No Lighthouse / axe audit yet | Unknown scores | To do |
| CI workflow never executed | Might need tweaks on first run | Runs after first push |
| Ledgerly transaction table formats amounts as USD regardless of workspace currency | Only matters once multi-currency exists | Known limitation |

## Technical discoveries (see LESSON.md for full write-ups)
- npm 11 `allowScripts` blocks Prisma/esbuild install scripts until approved.
- Prisma 7: no automatic `.env` loading; driver adapters mandatory; `migrate dev` needs a shadow DB (use `migrate diff`).
- PGlite is a single session → `DATABASE_POOL_MAX=1`.
- Next 16 renders layout and page in parallel → idempotent provisioning.
- `PageProps` route types require `next typegen`.
- Stopping a background `npx next dev` shell can leave the Node child listening on :3000 — check the port.

## Ideas (not started)
- Lighthouse CI budget; axe checks in Playwright.
- Admin role management for CareFlow; Ledgerly transfers.

## Next actions
1. Owner: add GitHub URL and project repo / live links in `src/config/`.
2. Run Lighthouse + axe.
3. Create Neon + Vercel projects, set env vars, `prisma migrate deploy` + `db seed`, deploy, update `liveUrl`s.

---

## Session history
| Date | Work completed | Next action |
| --- | --- | --- |
| 2026-11-13 | Removed Ascend AI, CivicPulse, Eloquence AI completely (ADR-010; backup zip beside the repo folder); regenerated init migration; dropped Anthropic SDK + Leaflet; centred hero ring. 50 Vitest + 18 E2E pass. | Owner: GitHub link |
| 2026-11-12 (later) | Owner details from CV; portrait cut-outs; home page redesigned ("studio cover" hero, statement, facts, arch About); palette ember → gilt `#e3a857`. 78 Vitest + 21 E2E pass on a production build. | Owner: GitHub link |
| 2026-11-12 | From docs-only repo to: foundation, schema + migration, five apps (domain/service/actions/UI), portfolio, seed, 78 Vitest + 20 E2E tests, 5 case studies, 5 interview guides, full docs. Fixed 8 bugs found by testing. | Owner inputs, manual voice test, audits, deploy |
| 2026-12-25 | Added GetConfident and changed selected-work cards to a compact three-column desktop layout. | Verify the 1440px and mobile reels visually. |
