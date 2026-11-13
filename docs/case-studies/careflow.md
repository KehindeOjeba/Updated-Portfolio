# CareFlow — Case Study

## The problem

Booking a healthcare appointment is a coordination problem between three parties with different needs. Patients want to see real availability and change plans without phoning anyone. Providers want control over their hours and time off. Clinic administrators need to see utilisation, no-shows and who changed what. Underneath all of it sits one rule that must never be broken: **a provider cannot be in two appointments at once.**

CareFlow is a scheduling platform built around that rule. All people, providers and appointments in the demo are fictional.

## Target users and requirements

| Role | Can do | Cannot do |
| --- | --- | --- |
| Patient (default for every new account) | Browse providers, book a free slot, reschedule or cancel their own future appointments, read their notifications | See other patients' appointments, set availability, record outcomes |
| Provider | Manage weekly availability and time off, see their schedule, cancel/reschedule their appointments, mark completed / no-show after the start time | Act on other providers' appointments |
| Administrator | See every appointment, utilisation, outcome rates and the audit log; cancel/reschedule any future appointment | — |

Functional requirements: weekly availability windows, time off, slot generation, booking with conflict prevention, rescheduling, cancellation with a reason, appointment history, in-app notifications, an admin dashboard and an audit trail.

## UX decisions

- **The URL is the state.** The booking flow (provider → date → slot → confirm) is driven entirely by search parameters (`?provider=…&date=…&slot=…`). Each step is a server-rendered page, so it works without client JavaScript, the back button behaves, and a half-finished booking can be shared or refreshed.
- **Show only bookable time.** Slots are computed on the server from availability minus time off minus existing bookings minus anything inside the 60-minute lead time. Patients never pick a time that will be rejected for a predictable reason.
- **Make destructive actions deliberate.** Cancelling requires a reason and a second click; the reason is shown to the other party in their notification.
- **Be explicit about time zones.** Every time is labelled with the clinic time zone (`Europe/London` by default, configurable with `NEXT_PUBLIC_CLINIC_TIMEZONE`).

## Architecture

CareFlow is a route segment (`/apps/careflow`) of the shared Next.js application. It follows the same three-layer structure as every app in the portfolio:

```
src/features/careflow/
  domain.ts    pure rules: time-zone conversion, slot generation, overlap, permissions
  service.ts   server-only: Prisma queries, transactions, authorization, notifications, audit
  actions.ts   "use server" entry points: authenticate → delegate → revalidate
  components/  forms (client) and views (server)
src/app/apps/careflow/   pages, one per screen
```

The **domain layer has no I/O** and is unit tested exhaustively. The **service layer** is the only place that touches the database and is covered by integration tests against a real Postgres engine. **Actions** are deliberately thin.

## Database design

```
CareMember (userId unique, role) ─┬─ CareProvider (slotMinutes) ─┬─ CareAvailability (weekday, startMinute, endMinute)
                                   │                               ├─ CareTimeOff (startsAt, endsAt)
                                   │                               └─ CareAppointment
                                   ├─ CarePatient ─────────────────── CareAppointment (startsAt, endsAt, status, rescheduledFromId)
                                   ├─ CareNotification
                                   └─ CareAuditLog
```

- Availability is stored as **minutes from local midnight** per weekday in the clinic's time zone, because that is how people think about working hours ("Monday 09:00–12:00"). Appointments are stored as **UTC instants**, because that is what they are.
- Cancelled and rescheduled appointments are never deleted. A reschedule cancels the original and creates a new row with `rescheduledFromId`, so history is complete.
- Constraints written by hand in the migration:
  - `CHECK ("endsAt" > "startsAt")`
  - `CHECK` that availability windows are within a day and ordered
  - **Partial unique indexes** on `(providerId, startsAt)` and `(patientId, startsAt)` `WHERE status = 'BOOKED'`

## Preventing double bookings

This is the core engineering challenge. A check-then-insert is a race: two requests can both see a free slot and both insert. CareFlow closes the race in two layers.

**1. A SERIALIZABLE transaction.** `assertBookable` validates the slot against the provider's windows, the lead time and the booking horizon, then looks for overlapping BOOKED appointments for both the provider and the patient, and for overlapping time off — all inside a transaction at `Serializable` isolation:

```ts
return db.$transaction(async (tx) => {
  const endsAt = new Date(start.getTime() + slot.slotMinutes * 60_000);
  const provider = await assertBookable(tx, { providerId, patientId, startsAt: start, endsAt });
  const appt = await tx.careAppointment.create({ data: { patientId, providerId, startsAt: start, endsAt, reason } });
  await notify(tx, [...], "Appointment confirmed", …, appt.id);
  await audit(tx, actor, "appointment.booked", appt.id);
  return appt;
}, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
```

**2. The database as the final authority.** If two transactions still collide, Postgres rejects one — either with a serialization failure (`P2034`) or a unique violation on the partial index (`P2002`). Both are mapped to the same user-facing message: *"That slot has just been taken."*

The integration suite fires two concurrent bookings for the same slot and asserts that exactly one succeeds, and separately proves that inserting a duplicate row *directly* through Prisma — bypassing the service — is rejected by the index.

## Time zones and DST

Converting "Monday 09:00 in London" to UTC is not a fixed offset: it is 09:00Z in winter and 08:00Z in summer. `zonedTimeToUtc` uses `Intl.DateTimeFormat` to compute the zone's offset at the candidate instant and re-checks it once to handle DST transitions. Unit tests pin the behaviour on both sides of the 2026 spring-forward date and for a zone west of UTC.

## Authorization

Authorization lives in the service layer, never in the UI:

- `getActor(user)` derives the member's role from the database on every request. Self-registration always creates a `PATIENT`; provider and admin roles exist only through seeding (an admin role-management screen is a listed future improvement).
- Pure policy functions (`canView`, `canModify`, `canRecordOutcome`) decide object-level access. For example, a patient may modify an appointment only if they are its patient, it is still `BOOKED`, and it hasn't started.
- When a user asks for an appointment they cannot view, the service returns **not found** rather than forbidden, so ids cannot be probed.
- Status changes use **conditional updates** (`updateMany({ where: { id, status: "BOOKED" } })`) so two people cancelling at once cannot both "succeed".

## Notifications and audit

Notifications and audit-log rows are written **inside the same transaction** as the change they describe. A booking can never exist without its confirmation, and an audit entry can never describe a change that rolled back. This is a deliberate alternative to a background job queue: the app needs in-app notifications only, so a transactional write is simpler and strictly consistent. Email/SMS delivery would be added with an outbox table and a worker (see future improvements).

## Testing

- **Unit (domain):** DST conversion, slot generation with time off, bookings and lead time, half-open interval overlap, off-grid slot rejection, every permission rule.
- **Integration (service, real Postgres via PGlite):** role defaults, booking and notification, off-grid rejection, concurrent double-booking, index-level protection, IDOR attempts, atomic reschedule, double cancellation, time off overlapping bookings, admin-only dashboard.
- **End-to-end (Playwright):** a patient books the first free slot and cancels it; an admin sees the dashboard; a newly registered user cannot reach provider pages.

## Performance considerations

- Composite indexes on `(providerId, startsAt)` and `(patientId, startsAt)` serve every overlap query and the schedule lists.
- Slot generation loads one day of bookings and time off per request — bounded and small.
- Pages are Server Components; the only client JavaScript is the availability editor and the form state hooks.

## Trade-offs

- **Fixed slot length per provider.** It keeps the partial unique index a complete safeguard. Variable-length appointments would call for a Postgres exclusion constraint over `tstzrange` with `btree_gist`.
- **In-app notifications only.** No credentials are required to run the demo; real delivery needs a provider and an outbox.
- **Clinic-wide time zone.** Multi-site clinics would store a zone per provider.

## Future improvements

1. Exclusion constraint for arbitrary durations.
2. Admin UI for role management and provider onboarding.
3. Transactional outbox + worker for email/SMS reminders.
4. Waitlists that auto-offer released slots.
5. Recurring appointments.

## Lessons learned

The most valuable decision was putting the invariant in the database. Application checks give good error messages; constraints make the rule true regardless of which code path writes the row. The second was storing availability as local wall-clock minutes and appointments as UTC instants — each representation matches how the data is actually used.
