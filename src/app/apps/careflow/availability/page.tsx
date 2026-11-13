import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getActor, getProvider, listTimeOff } from "@/features/careflow/service";
import { removeTimeOffAction } from "@/features/careflow/actions";
import { AvailabilityEditor, TimeOffForm } from "@/features/careflow/components/forms";
import { CLINIC_TIMEZONE, formatClinicTime } from "@/features/careflow/domain";
import { Card, CardHeader, PageHeader } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/form";

export default async function AvailabilityPage() {
  const user = await requireUser("/apps/careflow/availability");
  const actor = await getActor(user);
  if (actor.role !== "PROVIDER" || !actor.providerId) redirect("/apps/careflow");
  const [provider, timeOff] = await Promise.all([getProvider(actor.providerId), listTimeOff(actor.providerId)]);
  return (
    <>
      <PageHeader eyebrow="Provider availability" title="Weekly hours" description={`Recurring windows in clinic time (${CLINIC_TIMEZONE}), split into ${provider?.slotMinutes ?? 30}-minute slots. Existing bookings are not affected by changes.`} />
      <Card>
        <CardHeader title="Recurring windows" />
        <div className="p-5">
          <AvailabilityEditor initial={provider?.availability ?? []} />
        </div>
      </Card>
      <Card className="mt-6">
        <CardHeader title="Time off" description="Blocks booking. Rejected if it overlaps existing booked appointments." />
        <div className="border-b border-line p-5">
          <TimeOffForm />
        </div>
        <ul className="divide-y divide-line">
          {timeOff.length === 0 ? <li className="p-5 text-sm text-mute">No upcoming time off.</li> : null}
          {timeOff.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
              <span>
                {formatClinicTime(t.startsAt, { dateStyle: "medium", timeStyle: "short" })} → {formatClinicTime(t.endsAt, { dateStyle: "medium", timeStyle: "short" })}
                {t.reason ? <span className="block text-xs text-mute">{t.reason}</span> : null}
              </span>
              <form action={removeTimeOffAction}>
                <input type="hidden" name="id" value={t.id} />
                <SubmitButton variant="ghost" pendingLabel="…" className="!px-3 !py-1 text-xs">Remove</SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
