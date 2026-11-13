/**
 * CareFlow scheduling rules — pure functions, no I/O.
 *
 * Availability is stored as weekly windows in the clinic's local time
 * (minutes from local midnight). Appointments are stored as UTC instants.
 * Converting between them must respect DST, so we use Intl rather than fixed offsets.
 */

export const CLINIC_TIMEZONE = process.env.NEXT_PUBLIC_CLINIC_TIMEZONE ?? "Europe/London";
export const MIN_LEAD_MINUTES = 60; // cannot book an appointment starting within the next hour
export const BOOKING_HORIZON_DAYS = 28;

export type Role = "PATIENT" | "PROVIDER" | "ADMIN";
export type Interval = { start: Date; end: Date };
export type AvailabilityWindow = { weekday: number; startMinute: number; endMinute: number };

/** Offset (ms) of `timeZone` from UTC at the given instant. Positive east of Greenwich. */
export function timeZoneOffsetMs(instant: Date, timeZone: string): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = Object.fromEntries(dtf.formatToParts(instant).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return asUtc - (instant.getTime() - instant.getMilliseconds());
}

/** Local wall-clock time in `timeZone` → UTC instant. Handles DST by re-checking the offset. */
export function zonedTimeToUtc(isoDate: string, minuteOfDay: number, timeZone: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  const wallAsUtc = Date.UTC(y, m - 1, d, 0, minuteOfDay);
  let guess = wallAsUtc - timeZoneOffsetMs(new Date(wallAsUtc), timeZone);
  const corrected = wallAsUtc - timeZoneOffsetMs(new Date(guess), timeZone);
  if (corrected !== guess) guess = corrected;
  return new Date(guess);
}

/** The clinic-local calendar date (YYYY-MM-DD) and weekday of an instant. */
export function zonedDateParts(instant: Date, timeZone: string): { isoDate: string; weekday: number; minuteOfDay: number } {
  const local = new Date(instant.getTime() + timeZoneOffsetMs(instant, timeZone));
  const isoDate = local.toISOString().slice(0, 10);
  return { isoDate, weekday: local.getUTCDay(), minuteOfDay: local.getUTCHours() * 60 + local.getUTCMinutes() };
}

export function weekdayOfIsoDate(isoDate: string): number {
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Half-open interval overlap: [a.start, a.end) ∩ [b.start, b.end) ≠ ∅. Back-to-back is not overlap. */
export function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}

/**
 * Bookable slot starts for one provider on one clinic-local date:
 * weekly windows → fixed-length slots → minus time off → minus booked → minus too-soon.
 */
export function generateSlots(input: {
  isoDate: string;
  windows: AvailabilityWindow[];
  slotMinutes: number;
  timeOff: Interval[];
  booked: Interval[];
  now: Date;
  timeZone?: string;
  leadMinutes?: number;
}): Date[] {
  const tz = input.timeZone ?? CLINIC_TIMEZONE;
  const weekday = weekdayOfIsoDate(input.isoDate);
  const earliest = input.now.getTime() + (input.leadMinutes ?? MIN_LEAD_MINUTES) * 60_000;
  const slots: Date[] = [];
  const seen = new Set<number>();

  for (const w of input.windows.filter((w) => w.weekday === weekday).sort((a, b) => a.startMinute - b.startMinute)) {
    for (let minute = w.startMinute; minute + input.slotMinutes <= w.endMinute; minute += input.slotMinutes) {
      const start = zonedTimeToUtc(input.isoDate, minute, tz);
      const end = new Date(start.getTime() + input.slotMinutes * 60_000);
      const slot = { start, end };
      if (start.getTime() < earliest) continue;
      if (seen.has(start.getTime())) continue;
      if (input.timeOff.some((t) => overlaps(slot, t))) continue;
      if (input.booked.some((b) => overlaps(slot, b))) continue;
      seen.add(start.getTime());
      slots.push(start);
    }
  }
  return slots.sort((a, b) => a.getTime() - b.getTime());
}

/** Is `start` a slot the provider actually offers (aligned to a window and the slot grid)? */
export function isOfferedSlot(start: Date, windows: AvailabilityWindow[], slotMinutes: number, timeZone = CLINIC_TIMEZONE): boolean {
  const { weekday, minuteOfDay } = zonedDateParts(start, timeZone);
  return windows.some(
    (w) =>
      w.weekday === weekday &&
      minuteOfDay >= w.startMinute &&
      minuteOfDay + slotMinutes <= w.endMinute &&
      (minuteOfDay - w.startMinute) % slotMinutes === 0,
  );
}

export type AppointmentForPolicy = {
  status: "BOOKED" | "CANCELLED" | "COMPLETED" | "NO_SHOW";
  startsAt: Date;
  patientMemberId: string;
  providerMemberId: string;
};

export type Actor = { memberId: string; role: Role };

/** Can this actor see the appointment at all? */
export function canView(actor: Actor, appt: AppointmentForPolicy): boolean {
  if (actor.role === "ADMIN") return true;
  return actor.memberId === appt.patientMemberId || actor.memberId === appt.providerMemberId;
}

/** Cancel / reschedule: only BOOKED, only before the start time, only participants or admins. */
export function canModify(actor: Actor, appt: AppointmentForPolicy, now: Date): { allowed: boolean; reason?: string } {
  if (!canView(actor, appt)) return { allowed: false, reason: "You do not have access to this appointment." };
  if (appt.status !== "BOOKED") return { allowed: false, reason: "Only booked appointments can be changed." };
  if (appt.startsAt <= now) return { allowed: false, reason: "This appointment has already started." };
  return { allowed: true };
}

/** Marking an outcome is for the treating provider or an admin, and only after the start time. */
export function canRecordOutcome(actor: Actor, appt: AppointmentForPolicy, now: Date): { allowed: boolean; reason?: string } {
  if (actor.role === "PATIENT") return { allowed: false, reason: "Patients cannot record appointment outcomes." };
  if (actor.role === "PROVIDER" && actor.memberId !== appt.providerMemberId) return { allowed: false, reason: "Not your appointment." };
  if (appt.status !== "BOOKED") return { allowed: false, reason: "Outcome already recorded." };
  if (appt.startsAt > now) return { allowed: false, reason: "The appointment has not started yet." };
  return { allowed: true };
}

export function formatClinicTime(d: Date, opts: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: CLINIC_TIMEZONE, ...opts }).format(d);
}

export function minutesToLabel(minute: number): string {
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
