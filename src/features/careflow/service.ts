import "server-only";
import { cache } from "react";
import { z } from "zod";
import { db, type Tx } from "@/lib/db";
import { getOrCreate } from "@/lib/db-utils";
import { AppError } from "@/lib/errors";
import { Prisma } from "@/generated/prisma/client";
import {
  BOOKING_HORIZON_DAYS,
  MIN_LEAD_MINUTES,
  canModify,
  canRecordOutcome,
  canView,
  formatClinicTime,
  generateSlots,
  isOfferedSlot,
  zonedDateParts,
  zonedTimeToUtc,
  addDaysIso,
  CLINIC_TIMEZONE,
  type Actor,
  type Role,
} from "./domain";

export type CareActor = Actor & { userId: string; patientId: string | null; providerId: string | null; name: string };

/**
 * Resolves (and on first visit creates) the user's CareFlow membership. Self-registration
 * is always PATIENT. Wrapped in React.cache so a layout and page rendering in parallel
 * share one lookup; getOrCreate handles races across requests.
 */
export const getActor = cache(async (user: { id: string; name: string }): Promise<CareActor> => {
  const include = { patient: true, provider: true } as const;
  const member = await getOrCreate(
    () => db.careMember.findUnique({ where: { userId: user.id }, include }),
    () => db.careMember.create({ data: { userId: user.id, role: "PATIENT", patient: { create: { displayName: user.name } } }, include }),
  );
  return {
    userId: user.id,
    memberId: member.id,
    role: member.role as Role,
    patientId: member.patient?.id ?? null,
    providerId: member.provider?.id ?? null,
    name: member.provider?.displayName ?? member.patient?.displayName ?? user.name,
  };
});

export function requireRole(actor: CareActor, ...roles: Role[]) {
  if (!roles.includes(actor.role)) throw new AppError("You do not have permission to do that.", "FORBIDDEN");
}

export async function listProviders() {
  return db.careProvider.findMany({ orderBy: { displayName: "asc" }, include: { availability: true } });
}

export async function getProvider(providerId: string) {
  return db.careProvider.findUnique({ where: { id: providerId }, include: { availability: true } });
}

/** Bookable slots for a provider on a clinic-local date. */
export async function getSlots(providerId: string, isoDate: string, now = new Date()) {
  const provider = await getProvider(providerId);
  if (!provider) throw new AppError("Provider not found", "NOT_FOUND");
  const dayStart = zonedTimeToUtc(isoDate, 0, CLINIC_TIMEZONE);
  const dayEnd = zonedTimeToUtc(addDaysIso(isoDate, 1), 0, CLINIC_TIMEZONE);
  const [booked, timeOff] = await Promise.all([
    db.careAppointment.findMany({ where: { providerId, status: "BOOKED", startsAt: { lt: dayEnd }, endsAt: { gt: dayStart } }, select: { startsAt: true, endsAt: true } }),
    db.careTimeOff.findMany({ where: { providerId, startsAt: { lt: dayEnd }, endsAt: { gt: dayStart } } }),
  ]);
  return generateSlots({
    isoDate,
    windows: provider.availability,
    slotMinutes: provider.slotMinutes,
    booked: booked.map((b) => ({ start: b.startsAt, end: b.endsAt })),
    timeOff: timeOff.map((t) => ({ start: t.startsAt, end: t.endsAt })),
    now,
  });
}

async function notify(tx: Tx, memberIds: string[], title: string, body: string, appointmentId: string) {
  await tx.careNotification.createMany({ data: [...new Set(memberIds)].map((memberId) => ({ memberId, title, body, appointmentId })) });
}

async function audit(tx: Tx, actor: CareActor, action: string, entityId: string, detail?: string) {
  await tx.careAuditLog.create({ data: { actorId: actor.memberId, action, entityId, detail } });
}

/**
 * Validates a requested slot against provider rules, then — inside a SERIALIZABLE
 * transaction — checks for overlapping BOOKED appointments for both the provider
 * and the patient. The partial unique indexes are the final safety net: if two
 * requests race, Postgres rejects one of them (P2002 / serialization failure P2034).
 */
async function assertBookable(tx: Tx, input: { providerId: string; patientId: string; startsAt: Date; endsAt: Date; ignoreId?: string }) {
  const provider = await tx.careProvider.findUnique({ where: { id: input.providerId }, include: { availability: true } });
  if (!provider) throw new AppError("Provider not found", "NOT_FOUND");
  if (!isOfferedSlot(input.startsAt, provider.availability, provider.slotMinutes)) throw new AppError("That time is outside the provider's availability.");
  const now = Date.now();
  if (input.startsAt.getTime() < now + MIN_LEAD_MINUTES * 60_000) throw new AppError(`Appointments must be booked at least ${MIN_LEAD_MINUTES} minutes ahead.`);
  if (input.startsAt.getTime() > now + BOOKING_HORIZON_DAYS * 86_400_000) throw new AppError(`Appointments can be booked up to ${BOOKING_HORIZON_DAYS} days ahead.`);

  const overlap = { status: "BOOKED" as const, startsAt: { lt: input.endsAt }, endsAt: { gt: input.startsAt }, ...(input.ignoreId ? { id: { not: input.ignoreId } } : {}) };
  const [providerClash, patientClash, timeOff] = await Promise.all([
    tx.careAppointment.findFirst({ where: { ...overlap, providerId: input.providerId }, select: { id: true } }),
    tx.careAppointment.findFirst({ where: { ...overlap, patientId: input.patientId }, select: { id: true } }),
    tx.careTimeOff.findFirst({ where: { providerId: input.providerId, startsAt: { lt: input.endsAt }, endsAt: { gt: input.startsAt } } }),
  ]);
  if (timeOff) throw new AppError("The provider is unavailable at that time.", "CONFLICT");
  if (providerClash) throw new AppError("That slot has just been taken. Please choose another time.", "CONFLICT");
  if (patientClash) throw new AppError("You already have an appointment at that time.", "CONFLICT");
  return provider;
}

function mapConflict(e: unknown): never {
  if (e instanceof Prisma.PrismaClientKnownRequestError && (e.code === "P2002" || e.code === "P2034")) {
    throw new AppError("That slot has just been taken. Please choose another time.", "CONFLICT");
  }
  throw e;
}

const SERIALIZABLE = { isolationLevel: Prisma.TransactionIsolationLevel.Serializable } as const;

export const bookSchema = z.object({
  providerId: z.string().min(1),
  startsAt: z.iso.datetime({ offset: true }).transform((s) => new Date(s)),
  reason: z.string().trim().min(3, "Briefly describe the reason for the visit").max(300),
});

export async function bookAppointment(actor: CareActor, raw: unknown) {
  requireRole(actor, "PATIENT");
  if (!actor.patientId) throw new AppError("Patient profile missing", "FORBIDDEN");
  const input = bookSchema.parse(raw);
  const patientId = actor.patientId;
  try {
    return await db.$transaction(async (tx) => {
      const slot = await tx.careProvider.findUnique({ where: { id: input.providerId }, select: { slotMinutes: true } });
      if (!slot) throw new AppError("Provider not found", "NOT_FOUND");
      const endsAt = new Date(input.startsAt.getTime() + slot.slotMinutes * 60_000);
      const provider = await assertBookable(tx, { providerId: input.providerId, patientId, startsAt: input.startsAt, endsAt });
      const appt = await tx.careAppointment.create({ data: { patientId, providerId: provider.id, startsAt: input.startsAt, endsAt, reason: input.reason } });
      const when = formatClinicTime(input.startsAt, { dateStyle: "full", timeStyle: "short" });
      await notify(tx, [actor.memberId], "Appointment confirmed", `${provider.displayName} · ${when}`, appt.id);
      await notify(tx, [provider.memberId], "New appointment", `${actor.name} booked ${when}`, appt.id);
      await audit(tx, actor, "appointment.booked", appt.id, `${provider.displayName} @ ${input.startsAt.toISOString()}`);
      return appt;
    }, SERIALIZABLE);
  } catch (e) {
    mapConflict(e);
  }
}

async function loadForPolicy(tx: Pick<Tx, "careAppointment">, id: string) {
  const appt = await tx.careAppointment.findUnique({
    where: { id },
    include: { patient: { select: { memberId: true, displayName: true } }, provider: { select: { memberId: true, displayName: true, id: true } } },
  });
  if (!appt) throw new AppError("Appointment not found", "NOT_FOUND");
  return { appt, policy: { status: appt.status, startsAt: appt.startsAt, patientMemberId: appt.patient.memberId, providerMemberId: appt.provider.memberId } };
}

export const cancelSchema = z.object({ appointmentId: z.string().min(1), reason: z.string().trim().min(3, "Please give a reason").max(300) });

export async function cancelAppointment(actor: CareActor, raw: unknown) {
  const input = cancelSchema.parse(raw);
  return db.$transaction(async (tx) => {
    const { appt, policy } = await loadForPolicy(tx, input.appointmentId);
    const check = canModify(actor, policy, new Date());
    if (!check.allowed) throw new AppError(check.reason!, "FORBIDDEN");
    // Conditional update: if someone else changed the status meanwhile, count is 0.
    const r = await tx.careAppointment.updateMany({
      where: { id: appt.id, status: "BOOKED" },
      data: { status: "CANCELLED", cancelReason: input.reason, cancelledAt: new Date(), cancelledByRole: actor.role },
    });
    if (r.count === 0) throw new AppError("This appointment was already changed.", "CONFLICT");
    const when = formatClinicTime(appt.startsAt, { dateStyle: "medium", timeStyle: "short" });
    await notify(tx, [policy.patientMemberId, policy.providerMemberId].filter((m) => m !== actor.memberId), "Appointment cancelled", `${when} with ${appt.provider.displayName} was cancelled: ${input.reason}`, appt.id);
    await audit(tx, actor, "appointment.cancelled", appt.id, input.reason);
  });
}

export const rescheduleSchema = z.object({ appointmentId: z.string().min(1), startsAt: z.iso.datetime({ offset: true }).transform((s) => new Date(s)) });

export async function rescheduleAppointment(actor: CareActor, raw: unknown) {
  const input = rescheduleSchema.parse(raw);
  try {
    return await db.$transaction(async (tx) => {
      const { appt, policy } = await loadForPolicy(tx, input.appointmentId);
      const check = canModify(actor, policy, new Date());
      if (!check.allowed) throw new AppError(check.reason!, "FORBIDDEN");
      const endsAt = new Date(input.startsAt.getTime() + (appt.endsAt.getTime() - appt.startsAt.getTime()));
      await assertBookable(tx, { providerId: appt.providerId, patientId: appt.patientId, startsAt: input.startsAt, endsAt, ignoreId: appt.id });
      const r = await tx.careAppointment.updateMany({
        where: { id: appt.id, status: "BOOKED" },
        data: { status: "CANCELLED", cancelReason: "Rescheduled", cancelledAt: new Date(), cancelledByRole: actor.role },
      });
      if (r.count === 0) throw new AppError("This appointment was already changed.", "CONFLICT");
      const next = await tx.careAppointment.create({
        data: { patientId: appt.patientId, providerId: appt.providerId, startsAt: input.startsAt, endsAt, reason: appt.reason, rescheduledFromId: appt.id },
      });
      const from = formatClinicTime(appt.startsAt, { dateStyle: "medium", timeStyle: "short" });
      const to = formatClinicTime(input.startsAt, { dateStyle: "medium", timeStyle: "short" });
      await notify(tx, [policy.patientMemberId, policy.providerMemberId], "Appointment rescheduled", `${from} → ${to} with ${appt.provider.displayName}`, next.id);
      await audit(tx, actor, "appointment.rescheduled", next.id, `from ${appt.id}`);
      return next;
    }, SERIALIZABLE);
  } catch (e) {
    mapConflict(e);
  }
}

export async function recordOutcome(actor: CareActor, appointmentId: string, outcome: "COMPLETED" | "NO_SHOW") {
  return db.$transaction(async (tx) => {
    const { appt, policy } = await loadForPolicy(tx, appointmentId);
    const check = canRecordOutcome(actor, policy, new Date());
    if (!check.allowed) throw new AppError(check.reason!, "FORBIDDEN");
    await tx.careAppointment.updateMany({ where: { id: appt.id, status: "BOOKED" }, data: { status: outcome } });
    await audit(tx, actor, `appointment.${outcome.toLowerCase()}`, appt.id);
  });
}

export async function listAppointments(actor: CareActor, scope: "upcoming" | "past") {
  const now = new Date();
  const where: Prisma.CareAppointmentWhereInput =
    actor.role === "ADMIN" ? {} : actor.role === "PROVIDER" ? { providerId: actor.providerId ?? "-" } : { patientId: actor.patientId ?? "-" };
  return db.careAppointment.findMany({
    where: { ...where, ...(scope === "upcoming" ? { startsAt: { gte: now }, status: "BOOKED" } : { OR: [{ startsAt: { lt: now } }, { status: { not: "BOOKED" } }] }) },
    orderBy: { startsAt: scope === "upcoming" ? "asc" : "desc" },
    take: 100,
    include: { provider: { select: { displayName: true, specialty: true } }, patient: { select: { displayName: true } } },
  });
}

export async function getAppointment(actor: CareActor, id: string) {
  const { appt, policy } = await loadForPolicy(db, id);
  if (!canView(actor, policy)) throw new AppError("Appointment not found", "NOT_FOUND"); // don't reveal existence
  return { appt, canModify: canModify(actor, policy, new Date()), canRecordOutcome: canRecordOutcome(actor, policy, new Date()) };
}

// ── Provider schedule management ──

export const availabilitySchema = z.object({
  windows: z
    .array(z.object({ weekday: z.number().int().min(0).max(6), startMinute: z.number().int().min(0).max(1440), endMinute: z.number().int().min(0).max(1440) }))
    .max(21)
    .refine((ws) => ws.every((w) => w.endMinute > w.startMinute), "Each window must end after it starts")
    .refine((ws) => {
      for (const a of ws) for (const b of ws) if (a !== b && a.weekday === b.weekday && a.startMinute < b.endMinute && b.startMinute < a.endMinute) return false;
      return true;
    }, "Windows on the same day must not overlap"),
});

export async function setAvailability(actor: CareActor, raw: unknown) {
  requireRole(actor, "PROVIDER");
  const { windows } = availabilitySchema.parse(raw);
  const providerId = actor.providerId!;
  await db.$transaction(async (tx) => {
    await tx.careAvailability.deleteMany({ where: { providerId } });
    if (windows.length) await tx.careAvailability.createMany({ data: windows.map((w) => ({ ...w, providerId })) });
    await audit(tx, actor, "availability.updated", providerId, `${windows.length} windows`);
  });
}

export const timeOffSchema = z
  .object({
    start: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose a start time"),
    end: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose an end time"),
    reason: z.string().trim().max(120).optional(),
  })
  .transform((v) => {
    const toUtc = (s: string) => zonedTimeToUtc(s.slice(0, 10), Number(s.slice(11, 13)) * 60 + Number(s.slice(14, 16)), CLINIC_TIMEZONE);
    return { startsAt: toUtc(v.start), endsAt: toUtc(v.end), reason: v.reason || null };
  })
  .refine((v) => v.endsAt > v.startsAt, "End must be after start");

export async function addTimeOff(actor: CareActor, raw: unknown) {
  requireRole(actor, "PROVIDER");
  const input = timeOffSchema.parse(raw);
  const providerId = actor.providerId!;
  return db.$transaction(async (tx) => {
    const clashes = await tx.careAppointment.count({ where: { providerId, status: "BOOKED", startsAt: { lt: input.endsAt }, endsAt: { gt: input.startsAt } } });
    if (clashes) throw new AppError(`${clashes} booked appointment(s) fall in this period. Reschedule or cancel them first.`, "CONFLICT");
    const t = await tx.careTimeOff.create({ data: { providerId, ...input } });
    await audit(tx, actor, "timeoff.added", t.id);
    return t;
  });
}

export async function removeTimeOff(actor: CareActor, id: string) {
  requireRole(actor, "PROVIDER");
  const r = await db.careTimeOff.deleteMany({ where: { id, providerId: actor.providerId! } });
  if (r.count === 0) throw new AppError("Time off not found", "NOT_FOUND");
}

export async function listTimeOff(providerId: string) {
  return db.careTimeOff.findMany({ where: { providerId, endsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" } });
}

// ── Notifications ──

export async function listNotifications(actor: CareActor) {
  return db.careNotification.findMany({ where: { memberId: actor.memberId }, orderBy: { createdAt: "desc" }, take: 50 });
}

export async function unreadCount(actor: CareActor) {
  return db.careNotification.count({ where: { memberId: actor.memberId, readAt: null } });
}

export async function markAllRead(actor: CareActor) {
  await db.careNotification.updateMany({ where: { memberId: actor.memberId, readAt: null }, data: { readAt: new Date() } });
}

// ── Admin ──

export async function adminDashboard(actor: CareActor) {
  requireRole(actor, "ADMIN");
  const now = new Date();
  const weekAhead = new Date(now.getTime() + 7 * 86_400_000);
  const monthAgo = new Date(now.getTime() - 30 * 86_400_000);
  const [byStatus, upcoming, providers, recent, members, audit] = await Promise.all([
    db.careAppointment.groupBy({ by: ["status"], where: { startsAt: { gte: monthAgo } }, _count: true }),
    db.careAppointment.count({ where: { status: "BOOKED", startsAt: { gte: now, lt: weekAhead } } }),
    db.careProvider.findMany({ include: { availability: true, appointments: { where: { status: "BOOKED", startsAt: { gte: now, lt: weekAhead } }, select: { id: true } } } }),
    db.careAppointment.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { provider: { select: { displayName: true } }, patient: { select: { displayName: true } } } }),
    db.careMember.groupBy({ by: ["role"], _count: true }),
    db.careAuditLog.findMany({ orderBy: { createdAt: "desc" }, take: 15, include: { actor: { include: { user: { select: { name: true } } } } } }),
  ]);
  const utilisation = providers.map((p) => {
    const weeklySlots = p.availability.reduce((a, w) => a + Math.floor((w.endMinute - w.startMinute) / p.slotMinutes), 0);
    return { name: p.displayName, specialty: p.specialty, booked: p.appointments.length, capacity: weeklySlots, percent: weeklySlots ? Math.round((p.appointments.length / weeklySlots) * 100) : 0 };
  });
  const statusCounts = Object.fromEntries(byStatus.map((s) => [s.status, s._count])) as Record<string, number>;
  const finished = (statusCounts.COMPLETED ?? 0) + (statusCounts.NO_SHOW ?? 0);
  return {
    statusCounts,
    upcoming,
    noShowRate: finished ? Math.round(((statusCounts.NO_SHOW ?? 0) / finished) * 100) : 0,
    utilisation,
    recent,
    members: Object.fromEntries(members.map((m) => [m.role, m._count])) as Record<string, number>,
    audit,
  };
}

export function todayIso(): string {
  return zonedDateParts(new Date(), CLINIC_TIMEZONE).isoDate;
}
