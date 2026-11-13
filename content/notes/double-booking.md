---
title: Two locks on the same door — preventing double bookings
summary: Why CareFlow checks for overlapping appointments in a SERIALIZABLE transaction and still relies on partial unique indexes in Postgres.
date: 2026-11-12
tags: PostgreSQL, Transactions, CareFlow
---

A scheduling system has exactly one job it must never get wrong: two people must not be booked into the same slot. The naïve implementation reads first and writes second:

```ts
const clash = await db.careAppointment.findFirst({ where: overlapping });
if (!clash) await db.careAppointment.create({ data });
```

Under concurrency this is a race. Two requests can both run the `findFirst`, both see no clash, and both insert. Nothing in that code is "wrong" line by line — the bug lives in the gap between the read and the write.

## Layer one: a SERIALIZABLE transaction

CareFlow wraps the overlap check and the insert in a transaction at the `SERIALIZABLE` isolation level. Postgres then guarantees that the outcome is equivalent to running the transactions one after another. If two bookings interleave in a way that could not happen serially, one of them is aborted with a serialization failure, which Prisma surfaces as error `P2034`. The service maps that to a friendly *"That slot has just been taken"* message.

The overlap test itself uses half-open intervals — `[start, end)` — so a 09:00–09:30 appointment does not collide with one that begins at 09:30:

```ts
export function overlaps(a: Interval, b: Interval) {
  return a.start < b.end && b.start < a.end;
}
```

## Layer two: partial unique indexes

Application code can be bypassed — by a future refactor, a script, an admin tool. So the invariant is also written into the schema. Prisma cannot express partial indexes, so the migration adds them by hand:

```sql
CREATE UNIQUE INDEX "CareAppointment_provider_booked_slot_key"
  ON "CareAppointment"("providerId", "startsAt") WHERE "status" = 'BOOKED';
```

The `WHERE` clause matters: cancelled appointments stay in the table for history, and they must not block someone else from booking the freed slot. Because every slot is aligned to the provider's grid (the service rejects off-grid start times), "same start time" is equivalent to "overlapping" for bookings that pass validation — so this index is a complete backstop rather than a partial one.

## Why both?

The transaction gives good error messages and handles variable-length intervals. The index makes the invariant true even when the application is wrong. An exclusion constraint over a `tstzrange` (with `btree_gist`) would generalise the index to arbitrary durations; it is the natural next step if CareFlow ever supports variable appointment lengths.

## What I would say in an interview

> The check-then-insert pattern races under concurrency. I close the race at the right layer — the database — with a serializable transaction for correctness and clear errors, and a partial unique index so the invariant holds no matter which code path writes the row.
