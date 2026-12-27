ENGINEERING LESSONS
Purpose
This document records the engineering knowledge gained while building the portfolio and its five applications.
The objective is not simply to record what was implemented.
I want to understand why it was implemented, how it works, what alternatives existed and how to explain the decisions during technical interviews.
Claude must maintain this document throughout development.
Do not wait until the end of the project to write lessons.

---

LESSON CATEGORIES

1. Frontend Development
   Document lessons about:
   • React component architecture.
   • Next.js App Router.
   • Server Components.
   • Client Components.
   • State management.
   • Rendering strategies.
   • Data fetching.
   • Form handling.
   • UI performance.
   • Responsive design.
   • Animation performance.
   • Accessibility.
2. Backend Engineering
   Document lessons about:
   • API architecture.
   • Server Actions.
   • Route Handlers.
   • Business logic separation.
   • Request validation.
   • Error handling.
   • Authentication.
   • Authorization.
   • Background processing.
   • API security.
3. Database Engineering
   Document lessons about:
   • PostgreSQL.
   • Prisma.
   • Database modelling.
   • Relationships.
   • Indexes.
   • Transactions.
   • Constraints.
   • Query optimization.
   • Migrations.
   • Data integrity.
4. AI Engineering
   Document lessons about:
   • AI API integration.
   • Prompt design.
   • Structured outputs.
   • Response validation.
   • AI error handling.
   • Token usage.
   • Provider abstraction.
   • Background AI processing.
   • Reliable AI evaluation.
5. UI/UX and Product Thinking
   Document lessons about:
   • User experience.
   • Information architecture.
   • Dashboard design.
   • Data visualization.
   • User workflows.
   • Empty states.
   • Loading states.
   • Error states.
   • Accessibility.
   • Product decisions.
6. Security and Performance
   Document lessons about:
   • Secure authentication.
   • Authorization boundaries.
   • Input sanitization.
   • Rate limiting.
   • File upload security.
   • Secret management.
   • Performance optimization.
   • Caching.
   • Image optimization.

---

ENGINEERING LESSON TEMPLATE
For every significant lesson, use this structure:
Lesson: [Title]
Project: [Project name]
Category: [Engineering category]

1. The Challenge
   What problem or technical challenge occurred?
2. Why It Happened
   Explain the underlying cause.
3. Investigation
   How was the problem diagnosed?
   What tools, logs or debugging techniques were used?
4. Solution
   Explain the implemented solution.
5. Code Explanation
   Include relevant code snippets and explain them.
6. Why This Solution?
   Explain why this approach was selected.
7. Alternatives
   What other approaches were considered?
   What are their advantages and disadvantages?
8. Important Concepts
   Explain the concepts I should understand.
9. Interview Explanation
   Give me a clear explanation I can confidently use when discussing this engineering decision in an interview.
10. Further Improvements
    Explain how the implementation could be improved.

---

PROJECT-SPECIFIC LESSONS
Maintain separate lesson entries for:

1. Ascend AI.
2. Ledgerly.
3. CareFlow.
4. CivicPulse.
5. Eloquence AI.
6. Portfolio architecture and animation.

---

STRICT DOCUMENTATION RULES
• Document actual engineering experiences.
• Never invent errors or debugging experiences.
• Explain difficult concepts in understandable language.
• Include relevant code examples.
• Explain both what and why.
• Include mistakes and their corrections.
• Record important trade-offs.
• Explain how to reproduce relevant issues when useful.
• Connect lessons to practical interview questions.
The objective is to help me become better at engineering, not merely to produce documentation.


---

# RECORDED LESSONS

Every lesson below happened during this build and is reproducible from the code and tests.

---

## Lesson 1: Calling a client-module function from a Server Component
**Project:** All five apps · **Category:** Frontend Development (Next.js App Router)

1. **The challenge.** In the first full E2E run, nine app pages (e.g. the CivicPulse home, the Ascend dashboard) rendered the error boundary. Locators couldn't find headings that were plainly in the code.
2. **Why it happened.** `buttonClass()` — a plain helper returning class names — was exported from `components/ui/form.tsx`, which starts with `"use client"`. Every export of a client module becomes a *client reference* when imported by a Server Component. You may *render* a client component from the server, but you cannot *call* a client function there. React threw: *"Attempted to call buttonClass() from the server but buttonClass is on the client."*
3. **Investigation.** TypeScript and ESLint were clean. A Playwright script that captured browser `console` errors surfaced the message.
4. **Solution.** Moved the helper to `components/ui/button-class.ts` (no directive) and imported it from there in Server Components; the client module re-exports it.
5. **Code.** `import { buttonClass } from "@/components/ui/button-class";`
6. **Why this solution.** Pure helpers shared by both environments belong in directive-free modules.
7. **Alternatives.** Convert the pages to client components (loses server rendering) or duplicate the helper (drift).
8. **Concepts.** `"use client"` is a *module* boundary: it changes what an import *is*, not only where code runs.
9. **Interview explanation.** "Static types can't see the server/client boundary — an end-to-end test that actually rendered the page did. Pure helpers now live in neutral modules."
10. **Further improvement.** Lint for value imports from client modules in server files.

---

## Lesson 2: Get-or-create races when a layout and page render in parallel
**Projects:** CareFlow, CivicPulse, Ledgerly · **Category:** Backend / Database

1. **Challenge.** A newly registered user's first visit to CareFlow returned an error page.
2. **Why.** Next.js renders a route's layout and page concurrently. Both called `getActor()`, both found no membership, both inserted; the second insert violated the unique `userId` constraint.
3. **Investigation.** The server log showed `P2002 Unique constraint failed on CareMember_userId_key`.
4. **Solution.** (a) `React.cache()` dedupes within a request; (b) `getOrCreate()` in `lib/db-utils.ts`: read → try create → on `P2002`, re-read the winner — which also handles two tabs racing.
5. **Code.**
   ```ts
   const existing = await find();
   if (existing) return existing;
   try { return await create(); }
   catch (e) { if (!isUniqueViolation(e)) throw e; return (await find())!; }
   ```
6. **Why.** The unique constraint is the arbiter; the application reacts to its decision.
7. **Alternatives.** `upsert` (Prisma only issues a native `ON CONFLICT` in limited cases, not with nested creates); advisory locks (heavier).
8. **Concepts.** Check-then-act races, idempotent provisioning, constraints as concurrency control.
9. **Interview explanation.** "I didn't avoid concurrency, I made provisioning idempotent: the database decides who wins and everyone else reads the result."
10. **Improvement.** Provision memberships eagerly at sign-up.

Regression test: `tests/integration/races.test.ts` (five concurrent calls → exactly one row).

---

## Lesson 3: PGlite is a single Postgres session
**Project:** Infrastructure · **Category:** Database / Testing

1. **Challenge.** The race test failed with `08P01: bind message supplies 2 parameters, but prepared statement "" requires 3`.
2. **Why.** PGlite is an embedded single-connection Postgres. `pglite-socket` multiplexes TCP clients onto that one session, so concurrent extended-protocol messages from different pool connections interleave and corrupt unnamed prepared statements.
3. **Investigation.** The error class (protocol violation) pointed at the transport, not the SQL; it appeared only under `Promise.all`.
4. **Solution.** Exactly one pooled connection for PGlite (`DATABASE_POOL_MAX=1` locally, forced in the test harness). Queries queue in the `pg` pool instead of interleaving. Neon/Postgres keep the default pool.
5. **Interview explanation.** "I chose an embedded Postgres for zero-setup development and tests, found its one limitation under concurrency, configured around it, and made the suite runnable against real Postgres with `TEST_DATABASE_URL` for true concurrency testing."
6. **Improvement.** A CI job with a Postgres service container.

---

## Lesson 4: React 19 resets forms after actions
**Project:** All forms · **Category:** Frontend / UX

Sign-up with a too-short password showed the error, but the resubmission failed with "Name must be at least 2 characters" — name and email had been wiped. In React 19, `<form action={fn}>` resets uncontrolled fields after the action completes, success or failure. Fix: `withValues(result, formData)` echoes non-secret submitted values in failed results; forms use `defaultValue={fieldValue(state, name) ?? existingDefault}`. Because the reset happens after the re-render, fields reset *to* the echoed values. Password-like fields are never echoed. Applied everywhere with a small codemod; covered by the sign-up E2E test.

---

## Lesson 5: `visibility: hidden` animations hide content from assistive technology
**Project:** Portfolio · **Category:** Accessibility / Animation

Role-based E2E queries couldn't find below-the-fold section headings. The scroll reveal used GSAP `autoAlpha`, which sets `visibility: hidden` until an element animates in — removing it from the accessibility tree, so a screen-reader user listing headings wouldn't find unscrolled sections. Fix: animate `opacity` only (opacity-0 content stays in the tree). Reduced-motion users get no animation (`gsap.matchMedia`), and content is visible without JavaScript because initial hidden states are applied by script.

---

## Lesson 6: CSS custom properties resolve where they are declared
**Project:** App shell · **Category:** Frontend / CSS

Tailwind v4 declares `--color-accent: var(--accent, #ff5b2e)` at `:root`. Setting `--accent` on an app's wrapper changed nothing, because `--color-accent` had already been computed at `:root`. Fix: set `--color-accent` on the wrapper itself. Found by reviewing screenshots, not by tests — a reminder to look at the product.

---

## Lesson 7: Hydration mismatches from floating point
**Project:** Portfolio · **Category:** Frontend

The Eloquence waveform glyph computed bar heights with `Math.sin`; Node and Chromium serialised unrounded floats differently in the last digits, producing a hydration attribute mismatch. Fix: round values used in rendered attributes. Anything rendered on both sides must be deterministic and serialise identically.

---

## Lesson 8: Rate limiting works — make test environments explicit about it
**Project:** Authentication · **Category:** Security / Testing

Repeated E2E runs began failing at sign-in: the Postgres-backed limiter (8 attempts per email + IP per 15 minutes) was correctly blocking them. Instead of a bypass flag in production code, the Playwright global setup re-seeds and clears the `RateLimit` table, and a dedicated test asserts the limiter triggers.

---

## Lesson 9: Streaming and test timing
**Project:** CareFlow · **Category:** Testing

`loading.tsx` makes pages stream: navigation completes while content is still arriving. `locator.count()` doesn't wait, so it read zero slots. Fix: wait on a web-first assertion (`await expect(...).toBeVisible()`) before counting.

---

## Lesson 10: Representations per boundary, invariants in the schema
**Projects:** Ledgerly, CareFlow · **Category:** Database Engineering

- Choose one representation per boundary and never convert implicitly: string input → integer cents → `NUMERIC`; local wall-clock minutes for availability → UTC instants for appointments.
- Put invariants in the schema — CHECK constraints, partial unique indexes, composite primary keys — so they hold regardless of which code path writes. (See the notes *Money is not a float* and *Two locks on the same door*.)

---

## Lesson 11: GSAP `pin` and React's DOM ownership
**Project:** Portfolio · **Category:** Frontend / Animation

1. **Challenge.** Reported from a real browser: clicking from the home page to another page crashed into the error boundary with `NotFoundError: Failed to execute 'removeChild' on 'Node'`. A separate hydration warning appeared on `<html>`.
2. **Why.** ScrollTrigger's `pin: true` wraps the pinned element in a generated `.pin-spacer` div, i.e. it moves a node React created. On client-side navigation React removes the `<section>` from the parent it remembers, but the section's real parent is now the pin-spacer. (The effect cleanup that would undo the pin runs only after React has already tried to remove the DOM.) The hydration warning was different: the diff showed `data-qb-installed` and `suppresshydrationwarning` on `<html>`, which are injected by a browser extension (QuillBot), not by the app.
3. **Investigation.** Reproduced in a clean, extension-free Playwright browser: home → Notes produced the exact error. That separated the real bug from the extension noise.
4. **Solution.** Wrap the pinned section in a plain `<div>` that React owns. GSAP restructures *inside* the wrapper; React only ever removes the wrapper, which never moves. Added `suppressHydrationWarning` to `<html>`, which ignores attribute mismatches on that element only.
5. **Why the earlier E2E suite missed it.** Every test began each page with a full `page.goto`; no test navigated client-side away from the home page. A regression test now does exactly that and asserts no `removeChild` errors.
6. **Interview explanation.** "Animation libraries that restructure the DOM break React's assumption that it owns those nodes. The fix is a stable, React-owned boundary around anything a library will re-parent — and a test that exercises client-side navigation, not just fresh page loads."
7. **Further improvement.** Use `@gsap/react`'s `useGSAP` (layout-effect timing plus scoped cleanup) for all GSAP code.

---

## Lesson 12: Type that passes behind a cut-out
**Project:** Portfolio · **Category:** Frontend / Visual design

1. **Challenge.** The owner wanted a hero that felt unlike a template, using their own photo.
2. **Technique.** Background removal (rembg, `birefnet-portrait` model) gives a transparent PNG. The name is rendered twice in the *same* box: a filled copy behind the image and a 1 px outlined copy (`-webkit-text-stroke`, transparent fill) in front. Where the body covers the filled letters, the outline remains, so the word reads as passing behind the subject.
3. **What went wrong first.** With the word at head height the outline drew an "i" dot on the forehead. Moving the word to shoulder height (face clear above, like a masthead) fixed it — and the outline is far more legible over a black turtleneck.
4. **Engineering details.** Both name layers share CSS variables (`--word-size`, `--word-top`) and receive identical GSAP transforms, so they can never drift apart. Positioning transforms (`-translate-x-1/2`) live on wrapper elements; GSAP animates inner elements, so the two never fight over `transform`. A rotating SVG can overflow its container because its bounding box grows while it spins — `overflow-x: clip` on the section contains it.
5. **Interview explanation.** "Depth comes from layering, not 3D: one asset, two copies of the type, and a strict rule that the layers share every positioning value."

---

## Lesson 13: Separate verified project facts from unverified assumptions
**Project:** KensMadeIt portfolio integration · **Category:** Portfolio / Research

1. **Challenge.** The portfolio needed to present an external ecommerce project without inventing implementation details.
2. **Why.** A live storefront may reveal the brand experience and visible workflows, but framework and payment details should only be stated when supported by the site or owner context.
3. **Investigation.** Inspected the live homepage, cart state and responsive layout with Playwright; captured desktop, mobile and empty-cart screenshots.
4. **Solution.** Added KensMadeIt to the project registry, linked it to the live site and authored a dedicated case study that describes the verified storefront experience and Paystack checkout integration.
5. **Interview explanation.** “I treated the external project as a portfolio case study, but kept claims bounded to evidence visible on the live site and the implementation context supplied to me.”
6. **Further improvement.** Add source-repository and deeper checkout screenshots if the owner later supplies repository access or test-payment credentials.
