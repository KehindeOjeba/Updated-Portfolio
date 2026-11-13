import { beforeAll, describe, expect, it } from "vitest";
import { db, isoInDays, makeUser } from "./helpers";
import { addTimeOff, bookAppointment, cancelAppointment, getActor, getAppointment, getSlots, listNotifications, rescheduleAppointment, setAvailability, adminDashboard, type CareActor } from "@/features/careflow/service";
import { CLINIC_TIMEZONE, weekdayOfIsoDate, zonedTimeToUtc } from "@/features/careflow/domain";

let patient: CareActor;
let otherPatient: CareActor;
let provider: CareActor;
let admin: CareActor;
let date: string;

/** A clinic-local 10:00 start on `date`, as the ISO string the client would send. */
const at = (hour: number, minute = 0) => zonedTimeToUtc(date, hour * 60 + minute, CLINIC_TIMEZONE).toISOString();

beforeAll(async () => {
  patient = await getActor(await makeUser("Patient One")); // self-registration → PATIENT
  otherPatient = await getActor(await makeUser("Patient Two"));

  const providerUser = await makeUser("Dr Test");
  const pm = await db.careMember.create({ data: { userId: providerUser.id, role: "PROVIDER" } });
  await db.careProvider.create({ data: { memberId: pm.id, displayName: "Dr Test", specialty: "GP", bio: "", slotMinutes: 30 } });
  provider = await getActor(providerUser);

  const adminUser = await makeUser("Admin");
  await db.careMember.create({ data: { userId: adminUser.id, role: "ADMIN" } });
  admin = await getActor(adminUser);

  date = isoInDays(3);
  // Availability on that weekday only, 09:00–12:00 clinic time.
  await setAvailability(provider, { windows: [{ weekday: weekdayOfIsoDate(date), startMinute: 540, endMinute: 720 }] });
});

describe("careflow booking", () => {
  it("self-registered users are patients and cannot set availability", async () => {
    expect(patient.role).toBe("PATIENT");
    await expect(setAvailability(patient, { windows: [] })).rejects.toThrow(/permission/);
  });

  it("offers the expected slots and books one", async () => {
    const slots = await getSlots(provider.providerId!, date);
    expect(slots).toHaveLength(6);
    const appt = await bookAppointment(patient, { providerId: provider.providerId!, startsAt: at(9), reason: "Check-up" });
    expect(appt?.status).toBe("BOOKED");
    expect(await getSlots(provider.providerId!, date)).toHaveLength(5);
    const notes = await listNotifications(provider);
    expect(notes[0]?.title).toBe("New appointment");
  });

  it("rejects off-grid and out-of-hours times", async () => {
    await expect(bookAppointment(patient, { providerId: provider.providerId!, startsAt: at(9, 15), reason: "Off grid" })).rejects.toThrow(/outside/);
    await expect(bookAppointment(patient, { providerId: provider.providerId!, startsAt: at(15), reason: "Too late" })).rejects.toThrow(/outside/);
  });

  it("prevents double-booking even under concurrent requests", async () => {
    const attempt = (who: CareActor) => bookAppointment(who, { providerId: provider.providerId!, startsAt: at(10), reason: "Race" });
    const results = await Promise.allSettled([attempt(patient), attempt(otherPatient)]);
    const ok = results.filter((r) => r.status === "fulfilled");
    const failed = results.filter((r) => r.status === "rejected") as PromiseRejectedResult[];
    expect(ok).toHaveLength(1);
    expect(failed).toHaveLength(1);
    expect(String(failed[0]!.reason.message)).toMatch(/taken|already/);
    expect(await db.careAppointment.count({ where: { providerId: provider.providerId!, startsAt: new Date(at(10)), status: "BOOKED" } })).toBe(1);
  });

  it("the database itself rejects a duplicate booked slot (partial unique index)", async () => {
    const existing = await db.careAppointment.findFirstOrThrow({ where: { startsAt: new Date(at(10)), status: "BOOKED" } });
    await expect(
      db.careAppointment.create({ data: { patientId: otherPatient.patientId!, providerId: existing.providerId, startsAt: existing.startsAt, endsAt: existing.endsAt, reason: "Bypass" } }),
    ).rejects.toThrow();
  });

  it("enforces object-level authorization", async () => {
    const mine = await db.careAppointment.findFirstOrThrow({ where: { patientId: patient.patientId!, startsAt: new Date(at(9)) } });
    await expect(getAppointment(otherPatient, mine.id)).rejects.toThrow(/not found/i);
    await expect(cancelAppointment(otherPatient, { appointmentId: mine.id, reason: "Not mine" })).rejects.toThrow(/access/);
    const view = await getAppointment(admin, mine.id);
    expect(view.canModify.allowed).toBe(true);
  });

  it("reschedules atomically and frees the old slot", async () => {
    const mine = await db.careAppointment.findFirstOrThrow({ where: { patientId: patient.patientId!, startsAt: new Date(at(9)), status: "BOOKED" } });
    const next = await rescheduleAppointment(patient, { appointmentId: mine.id, startsAt: at(11) });
    expect(next?.rescheduledFromId).toBe(mine.id);
    const old = await db.careAppointment.findUniqueOrThrow({ where: { id: mine.id } });
    expect(old.status).toBe("CANCELLED");
    expect((await getSlots(provider.providerId!, date)).map((s) => s.toISOString())).toContain(at(9));
  });

  it("cancels once and rejects a second cancellation", async () => {
    const appt = await db.careAppointment.findFirstOrThrow({ where: { patientId: patient.patientId!, status: "BOOKED" } });
    await cancelAppointment(patient, { appointmentId: appt.id, reason: "Feeling better" });
    await expect(cancelAppointment(patient, { appointmentId: appt.id, reason: "Again" })).rejects.toThrow(/Only booked/);
  });

  it("blocks time off that overlaps a booking", async () => {
    const booked = await db.careAppointment.findFirstOrThrow({ where: { providerId: provider.providerId!, status: "BOOKED" } });
    const local = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: CLINIC_TIMEZONE, dateStyle: "short", timeStyle: "short" }).format(d).replace(" ", "T");
    await expect(addTimeOff(provider, { start: local(booked.startsAt), end: local(booked.endsAt) })).rejects.toThrow(/booked appointment/);
  });

  it("restricts the admin dashboard to admins", async () => {
    await expect(adminDashboard(patient)).rejects.toThrow(/permission/);
    const d = await adminDashboard(admin);
    expect(d.utilisation[0]?.capacity).toBe(6);
  });
});
