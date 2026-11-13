# CareFlow — Interview Preparation

## 1. The 60-second explanation

> CareFlow is a healthcare scheduling app with three roles — patients, providers and administrators. Providers define weekly availability in clinic local time; the server generates bookable slots by subtracting time off, existing bookings and a minimum lead time. The interesting part is preventing double bookings: the booking runs in a SERIALIZABLE transaction that checks for overlaps, and Postgres has partial unique indexes on provider-and-start-time for booked appointments, so even a race or a buggy code path can't create a conflict. Authorization is enforced in the service layer using the role from the database, and every change writes notifications and an audit entry in the same transaction.

## 2. How it works (request flow)

Booking, end to end:

1. `/apps/careflow/book?provider=…&date=…` — a Server Component calls `getSlots()`, which loads the provider's availability, that day's bookings and time off, and calls the pure `generateSlots()`.
2. The patient picks a slot (a link that adds `&slot=<ISO>`), enters a reason and submits `BookForm`.
3. `bookAction` (server action): `requireUser` → `getActor` → rate limit → `bookAppointment(actor, formData)`.
4. `bookAppointment`: `requireRole(PATIENT)`, Zod-parses input, then inside `db.$transaction(…, { isolationLevel: Serializable })`:
   - computes `endsAt` from the provider's slot length,
   - `assertBookable` (offered slot? lead time? horizon? overlap with provider/patient bookings? time off?),
   - inserts the appointment, notifications and audit entry.
5. Prisma errors `P2002` (unique) / `P2034` (serialization) become `AppError("That slot has just been taken")`.
6. The action revalidates `/apps/careflow` and redirects to the appointment page.

## 3. Architecture

| Layer | File | Responsibility |
| --- | --- | --- |
| Domain | `features/careflow/domain.ts` | Time zones, slots, overlap, policies — pure, unit tested |
| Service | `features/careflow/service.ts` | DB access, transactions, authorization, notifications, audit |
| Actions | `features/careflow/actions.ts` | Auth, rate limit, delegate, revalidate/redirect |
| UI | `app/apps/careflow/*`, `features/careflow/components/*` | Server-rendered pages, small client forms |

**Why this split?** Business rules can be tested without a database; the service is the single choke point for authorization; actions stay trivial so they can't hide logic.

## 4. Why these technologies

- **PostgreSQL**: real transactions, isolation levels, partial indexes, CHECK constraints — the features this problem needs.
- **Prisma**: typed queries and migrations; `$transaction` with isolation levels. Raw SQL was used where Prisma can't express things (partial indexes in the migration).
- **Server Actions**: forms post directly to typed server functions, with built-in origin checks against CSRF, and work without client JS.
- **Intl API** for time zones: no date library needed; DST-correct.

## 5. Database

Key tables: `CareMember(userId unique, role)`, `CareProvider`, `CarePatient`, `CareAvailability(weekday, startMinute, endMinute)`, `CareTimeOff`, `CareAppointment(startsAt, endsAt, status, rescheduledFromId)`, `CareNotification`, `CareAuditLog`.

Hand-written migration SQL:

```sql
CREATE UNIQUE INDEX "CareAppointment_provider_booked_slot_key"
  ON "CareAppointment"("providerId", "startsAt") WHERE "status" = 'BOOKED';
ALTER TABLE "CareAppointment" ADD CONSTRAINT "CareAppointment_time_order_check" CHECK ("endsAt" > "startsAt");
```

## 6. Authentication & authorization

- Authentication is the shared session system (see Ledgerly/portfolio notes): an httpOnly cookie holding a random token whose SHA-256 hash is stored in `Session`.
- `getActor(user)` looks up (or creates, as PATIENT) the membership. It's wrapped in `React.cache` and a race-safe `getOrCreate` (see §9).
- Role checks: `requireRole(actor, "PROVIDER")`.
- Object checks: `canView`, `canModify`, `canRecordOutcome` (pure functions).
- Inaccessible appointments return *not found*, not *forbidden*, to avoid leaking existence.

## 7. Error handling

Services throw `AppError(message, code)` for expected failures. `runAction`/`toActionError` convert those (and Zod errors) into a serialisable `{ ok: false, error, fieldErrors }`; anything unexpected is logged and replaced by a generic message. `withValues` echoes submitted values so forms keep the user's input.

## 8. Security summary

Server-side authorization on every mutation; conditional updates (`where: { id, status: "BOOKED" }`) against concurrent changes; rate limiting on booking; Zod validation; no PHI — demo data is fictional and the form warns users.

## 9. Challenges and how they were solved

**Double booking under concurrency.** Solved with serializable transactions + partial unique indexes (tested with concurrent `Promise.allSettled`).

**DST.** "09:00 London" is 09:00Z in winter and 08:00Z in summer. `zonedTimeToUtc` computes the zone offset with `Intl.DateTimeFormat` and re-checks it at the candidate instant.

**A race found by the E2E suite.** On a user's first visit, the CareFlow *layout* and *page* both called `getActor()` in parallel; both found no member, both inserted, and one failed on the unique `userId`. Fix: `React.cache` dedupes within a request, and `getOrCreate` catches `P2002` and re-reads, which also covers two tabs racing. A regression test runs five concurrent calls.

## 10. Alternatives considered

| Option | Why not (here) |
| --- | --- |
| Check-then-insert without a transaction | Races |
| `SELECT … FOR UPDATE` on the provider row | Works, but serializes all bookings for a provider; serializable + index is simpler and precise |
| Exclusion constraint on `tstzrange` | Best for variable durations; overkill for fixed slots; requires `btree_gist` |
| Background job queue for notifications | No external delivery yet; transactional writes are simpler and consistent |
| A date library (Luxon/date-fns-tz) | `Intl` covers it; fewer dependencies |

## 11. Scaling

Indexes support the hot queries. Slot generation is per provider-day (bounded). For scale: cache slot lists per provider-day and invalidate on booking; partition appointments by time; move notifications to an outbox + worker for email/SMS; per-provider time zones for multi-site clinics.

## 12. Code walkthrough — the overlap test

```ts
export function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}
```

Half-open intervals `[start, end)`: two intervals overlap iff each starts before the other ends. Back-to-back (09:00–09:30 and 09:30–10:00) is *not* an overlap. The same predicate is used in SQL: `startsAt < :end AND endsAt > :start`.

## 13. Interview questions

### Beginner
1. **What roles exist and how is a role assigned?** Patient, provider, admin. New accounts become patients automatically; provider/admin are seeded. Roles live in `CareMember`, read from the DB on every request.
2. **Why store appointments in UTC?** An appointment is an instant; UTC is unambiguous. Display converts to the clinic zone.
3. **What happens if two people click the same slot?** One booking succeeds; the other sees "That slot has just been taken".
4. **Where is authorization enforced?** In the service layer; the UI hiding buttons is only convenience.

### Intermediate
5. **Explain the SERIALIZABLE isolation level.** Postgres guarantees the result equals some serial order of transactions; if it can't, it aborts one with a serialization failure, which the app maps to a conflict message.
6. **Why a *partial* unique index?** Cancelled rows stay for history and must not block rebooking the freed slot; the `WHERE status = 'BOOKED'` clause applies uniqueness only to active bookings.
7. **How does rescheduling stay consistent?** In one transaction: validate the new slot (ignoring the current booking), conditionally cancel the old one, create the new one with `rescheduledFromId`, notify, audit.
8. **Why return 404 for appointments the user can't see?** To prevent enumeration of valid ids.
9. **How are notifications guaranteed?** They're written in the same transaction as the change.

### Advanced
10. **Is the unique index sufficient on its own?** Only because start times are validated against the slot grid and durations are fixed; with variable durations, two overlapping bookings could have different starts, so you'd need an exclusion constraint.
11. **How would you test true concurrency?** The suite runs against PGlite by default (a single session, so statements are serialised); setting `TEST_DATABASE_URL` points it at a real Postgres where the two transactions genuinely interleave.
12. **How would you add email reminders reliably?** A transactional outbox table written with the booking; a worker (e.g. Inngest/cron) delivers and marks sent, with retries and idempotency keys.
13. **What breaks at multi-region scale?** Serializable transactions across regions are expensive; you'd shard by clinic so each booking is a single-region transaction.
