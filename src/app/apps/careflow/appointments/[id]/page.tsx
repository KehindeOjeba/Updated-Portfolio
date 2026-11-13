import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors";
import { getActor, getAppointment, getSlots, todayIso } from "@/features/careflow/service";
import { outcomeAction } from "@/features/careflow/actions";
import { CancelForm, RescheduleForm } from "@/features/careflow/components/forms";
import { SlotPicker, StatusBadge } from "@/features/careflow/components/views";
import { formatClinicTime } from "@/features/careflow/domain";
import { Card, CardHeader, PageHeader } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/form";

export default async function AppointmentPage({ params, searchParams }: PageProps<"/apps/careflow/appointments/[id]">) {
  const user = await requireUser("/apps/careflow/appointments");
  const actor = await getActor(user);
  const { id } = await params;
  const sp = await searchParams;
  const data = await getAppointment(actor, id).catch((e) => {
    if (e instanceof AppError) return null;
    throw e;
  });
  if (!data) notFound();
  const { appt } = data;
  const reschedule = sp.reschedule === "1" && data.canModify.allowed;
  const today = todayIso();
  const date = typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : today;
  const slots = reschedule ? await getSlots(appt.providerId, date) : [];
  const slot = typeof sp.slot === "string" ? slots.find((s) => s.toISOString() === sp.slot) : undefined;

  return (
    <>
      <Link href="/apps/careflow/appointments" className="label-mono hover:text-paper">
        ← Appointments
      </Link>
      <div className="mt-4">
        <PageHeader eyebrow="Appointment" title={formatClinicTime(appt.startsAt, { weekday: "long", day: "numeric", month: "long" })} description={`${formatClinicTime(appt.startsAt, { timeStyle: "short" })}–${formatClinicTime(appt.endsAt, { timeStyle: "short" })} · ${appt.provider.displayName}`} actions={<StatusBadge status={appt.status} />} />
      </div>
      {/* Banners reflect the current state, not just the query string (which survives a later cancel). */}
      {sp.booked && appt.status === "BOOKED" ? <p role="status" className="mb-6 rounded-md border border-ok/30 bg-ok/10 px-4 py-3 text-sm text-ok">Booked. A confirmation has been added to your notifications.</p> : null}
      {appt.status === "CANCELLED" && appt.cancelReason !== "Rescheduled" ? (
        <p role="status" className="mb-6 rounded-md border border-line-strong px-4 py-3 text-sm text-paper-2">This appointment was cancelled. Everyone involved has been notified.</p>
      ) : null}
      {sp.rescheduled && appt.status === "BOOKED" ?<p role="status" className="mb-6 rounded-md border border-ok/30 bg-ok/10 px-4 py-3 text-sm text-ok">Rescheduled. The previous booking was released and both parties were notified.</p> : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Details" />
          <dl className="grid gap-px bg-line sm:grid-cols-2">
            {[
              ["Patient", appt.patient.displayName],
              ["Provider", appt.provider.displayName],
              ["Reason", appt.reason],
              ["Status", appt.status.replace("_", "-").toLowerCase()],
              ...(appt.cancelReason ? [["Cancellation note", `${appt.cancelReason}${appt.cancelledByRole ? ` (by ${appt.cancelledByRole.toLowerCase()})` : ""}`]] : []),
              ...(appt.rescheduledFromId ? [["History", "Rescheduled from an earlier booking"]] : []),
            ].map(([k, v]) => (
              <div key={k} className="bg-ink-2 px-5 py-4">
                <dt className="label-mono">{k}</dt>
                <dd className="mt-1 text-sm">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card>
          <CardHeader title="Actions" />
          <div className="space-y-4 p-5">
            {data.canModify.allowed ? (
              <>
                {!reschedule ? (
                  <Link href={`?reschedule=1`} className="inline-flex rounded-full border border-line-strong px-5 py-2.5 text-sm hover:border-paper">
                    Reschedule
                  </Link>
                ) : null}
                <CancelForm appointmentId={appt.id} />
              </>
            ) : (
              <p className="text-sm text-mute">{data.canModify.reason}</p>
            )}
            {data.canRecordOutcome.allowed ? (
              <div className="flex gap-2 border-t border-line pt-4">
                <form action={outcomeAction}>
                  <input type="hidden" name="appointmentId" value={appt.id} />
                  <input type="hidden" name="outcome" value="COMPLETED" />
                  <SubmitButton variant="primary" pendingLabel="Saving…">Mark completed</SubmitButton>
                </form>
                <form action={outcomeAction}>
                  <input type="hidden" name="appointmentId" value={appt.id} />
                  <input type="hidden" name="outcome" value="NO_SHOW" />
                  <SubmitButton variant="ghost" pendingLabel="Saving…">No-show</SubmitButton>
                </form>
              </div>
            ) : null}
          </div>
        </Card>
      </div>

      {reschedule ? (
        <Card className="mt-6">
          <CardHeader title="Choose a new time" description={`Same provider · ${slots.length} free slots on this day`} action={<Link href="?" className="text-xs text-mute underline">Close</Link>} />
          <div className="p-5">
            <SlotPicker baseHref={`/apps/careflow/appointments/${appt.id}`} today={today} date={date} slots={slots} extraParams={{ reschedule: "1" }} />
          </div>
          {slot ? (
            <div className="border-t border-line p-5">
              <RescheduleForm appointmentId={appt.id} startsAt={slot.toISOString()} label={formatClinicTime(slot, { dateStyle: "full", timeStyle: "short" })} />
            </div>
          ) : null}
        </Card>
      ) : null}
    </>
  );
}
