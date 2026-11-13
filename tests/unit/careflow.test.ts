import { describe, expect, it } from "vitest";
import { canModify, canRecordOutcome, generateSlots, isOfferedSlot, overlaps, zonedDateParts, zonedTimeToUtc } from "@/features/careflow/domain";

describe("careflow time zones", () => {
  it("converts London wall time to UTC across the DST boundary", () => {
    // 2026-03-29: BST starts (UTC+1). Winter: UTC+0.
    expect(zonedTimeToUtc("2026-03-27", 9 * 60, "Europe/London").toISOString()).toBe("2026-03-27T09:00:00.000Z");
    expect(zonedTimeToUtc("2026-03-30", 9 * 60, "Europe/London").toISOString()).toBe("2026-03-30T08:00:00.000Z");
  });
  it("handles zones west of UTC", () => {
    expect(zonedTimeToUtc("2026-07-01", 9 * 60, "America/New_York").toISOString()).toBe("2026-07-01T13:00:00.000Z");
  });
  it("derives local date parts", () => {
    expect(zonedDateParts(new Date("2026-07-01T23:30:00Z"), "Europe/London")).toEqual({ isoDate: "2026-07-02", weekday: 4, minuteOfDay: 30 });
  });
});

describe("careflow slots", () => {
  const monday = "2026-06-01"; // a Monday
  const windows = [{ weekday: 1, startMinute: 9 * 60, endMinute: 12 * 60 }];
  const now = new Date("2026-05-01T00:00:00Z");

  it("generates fixed-length slots inside windows", () => {
    const slots = generateSlots({ isoDate: monday, windows, slotMinutes: 30, timeOff: [], booked: [], now, timeZone: "UTC" });
    expect(slots.map((s) => s.toISOString().slice(11, 16))).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"]);
  });

  it("removes booked, time-off and too-soon slots", () => {
    const at = (h: string) => new Date(`${monday}T${h}:00Z`);
    const slots = generateSlots({
      isoDate: monday,
      windows,
      slotMinutes: 30,
      timeOff: [{ start: at("11:00"), end: at("12:00") }],
      booked: [{ start: at("09:30"), end: at("10:00") }],
      now: new Date(`${monday}T08:45:00Z`), // 60-minute lead → earliest 09:45
      timeZone: "UTC",
    });
    expect(slots.map((s) => s.toISOString().slice(11, 16))).toEqual(["10:00", "10:30"]);
  });

  it("returns nothing on days without availability", () => {
    expect(generateSlots({ isoDate: "2026-06-02", windows, slotMinutes: 30, timeOff: [], booked: [], now, timeZone: "UTC" })).toEqual([]);
  });

  it("treats back-to-back intervals as non-overlapping", () => {
    const a = { start: new Date("2026-01-01T09:00Z"), end: new Date("2026-01-01T09:30Z") };
    const b = { start: new Date("2026-01-01T09:30Z"), end: new Date("2026-01-01T10:00Z") };
    expect(overlaps(a, b)).toBe(false);
    expect(overlaps(a, { start: new Date("2026-01-01T09:15Z"), end: b.end })).toBe(true);
  });

  it("validates that a requested start is an offered slot", () => {
    expect(isOfferedSlot(new Date(`${monday}T09:30:00Z`), windows, 30, "UTC")).toBe(true);
    expect(isOfferedSlot(new Date(`${monday}T09:15:00Z`), windows, 30, "UTC")).toBe(false);
    expect(isOfferedSlot(new Date(`${monday}T11:45:00Z`), windows, 30, "UTC")).toBe(false);
  });
});

describe("careflow policy", () => {
  const appt = { status: "BOOKED" as const, startsAt: new Date("2026-06-01T10:00Z"), patientMemberId: "p1", providerMemberId: "d1" };
  const before = new Date("2026-06-01T09:00Z");
  const after = new Date("2026-06-01T11:00Z");

  it("lets participants and admins modify future bookings only", () => {
    expect(canModify({ memberId: "p1", role: "PATIENT" }, appt, before).allowed).toBe(true);
    expect(canModify({ memberId: "p2", role: "PATIENT" }, appt, before).allowed).toBe(false);
    expect(canModify({ memberId: "x", role: "ADMIN" }, appt, before).allowed).toBe(true);
    expect(canModify({ memberId: "p1", role: "PATIENT" }, appt, after).allowed).toBe(false);
    expect(canModify({ memberId: "p1", role: "PATIENT" }, { ...appt, status: "CANCELLED" }, before).allowed).toBe(false);
  });

  it("restricts outcomes to the treating provider or admins after start", () => {
    expect(canRecordOutcome({ memberId: "d1", role: "PROVIDER" }, appt, after).allowed).toBe(true);
    expect(canRecordOutcome({ memberId: "d2", role: "PROVIDER" }, appt, after).allowed).toBe(false);
    expect(canRecordOutcome({ memberId: "p1", role: "PATIENT" }, appt, after).allowed).toBe(false);
    expect(canRecordOutcome({ memberId: "d1", role: "PROVIDER" }, appt, before).allowed).toBe(false);
  });
});
