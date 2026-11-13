"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { runAction, toActionError, type ActionResult, withValues } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";
import { addTimeOff, bookAppointment, cancelAppointment, getActor, markAllRead, recordOutcome, removeTimeOff, rescheduleAppointment, setAvailability } from "./service";

async function actor() {
  const user = await requireUser("/apps/careflow");
  return getActor(user);
}
const refresh = () => revalidatePath("/apps/careflow", "layout");

export async function bookAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const a = await actor();
  let id: string;
  try {
    await rateLimit(`care-book:${a.userId}`, 30, 3600);
    const appt = await bookAppointment(a, Object.fromEntries(formData));
    id = appt!.id;
  } catch (e) {
    return withValues(toActionError(e), formData);
  }
  refresh();
  redirect(`/apps/careflow/appointments/${id}?booked=1`);
}

export async function cancelAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const a = await actor();
  return withValues(
    await runAction(async () => {
      await cancelAppointment(a, Object.fromEntries(formData));
      refresh();
    }, "Appointment cancelled. Everyone involved has been notified."),
    formData,
  );
}

export async function rescheduleAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const a = await actor();
  let id: string;
  try {
    const next = await rescheduleAppointment(a, Object.fromEntries(formData));
    id = next!.id;
  } catch (e) {
    return withValues(toActionError(e), formData);
  }
  refresh();
  redirect(`/apps/careflow/appointments/${id}?rescheduled=1`);
}

export async function outcomeAction(formData: FormData): Promise<void> {
  const a = await actor();
  const outcome = formData.get("outcome") === "NO_SHOW" ? "NO_SHOW" : "COMPLETED";
  await recordOutcome(a, String(formData.get("appointmentId")), outcome);
  refresh();
}

export async function saveAvailabilityAction(windows: { weekday: number; startMinute: number; endMinute: number }[]): Promise<ActionResult> {
  const a = await actor();
  return runAction(async () => {
    await setAvailability(a, { windows });
    refresh();
  }, "Weekly availability saved.");
}

export async function addTimeOffAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const a = await actor();
  return withValues(
    await runAction(async () => {
      await addTimeOff(a, Object.fromEntries(formData));
      refresh();
    }, "Time off added."),
    formData,
  );
}

export async function removeTimeOffAction(formData: FormData): Promise<void> {
  const a = await actor();
  await removeTimeOff(a, String(formData.get("id")));
  refresh();
}

export async function markAllReadAction(): Promise<void> {
  const a = await actor();
  await markAllRead(a);
  refresh();
}
