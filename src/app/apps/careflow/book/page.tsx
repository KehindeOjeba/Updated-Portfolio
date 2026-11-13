import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getActor, getSlots, listProviders, todayIso } from "@/features/careflow/service";
import { SlotPicker } from "@/features/careflow/components/views";
import { BookForm } from "@/features/careflow/components/forms";
import { formatClinicTime, minutesToLabel, WEEKDAYS, CLINIC_TIMEZONE } from "@/features/careflow/domain";
import { Card, CardHeader, PageHeader } from "@/components/ui/primitives";

export default async function BookPage({ searchParams }: PageProps<"/apps/careflow/book">) {
  const user = await requireUser("/apps/careflow/book");
  const actor = await getActor(user);
  if (actor.role !== "PATIENT") redirect("/apps/careflow");
  const sp = await searchParams;
  const providers = await listProviders();
  const providerId = typeof sp.provider === "string" ? sp.provider : undefined;
  const provider = providers.find((p) => p.id === providerId);
  const today = todayIso();
  const date = typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : today;
  const slots = provider ? await getSlots(provider.id, date) : [];
  const slot = typeof sp.slot === "string" ? slots.find((s) => s.toISOString() === sp.slot) : undefined;

  return (
    <>
      <PageHeader eyebrow="Book an appointment" title={provider ? provider.displayName : "Choose a provider"} description={`Times shown in clinic time (${CLINIC_TIMEZONE}). Bookings need at least 60 minutes' notice.`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title="1. Provider" />
          <ul className="divide-y divide-line">
            {providers.map((p) => (
              <li key={p.id}>
                <Link href={`?provider=${p.id}`} aria-current={p.id === providerId ? "true" : undefined} className={`block px-5 py-4 transition-colors hover:bg-ink-3 ${p.id === providerId ? "bg-ink-4" : ""}`}>
                  <span className="flex items-center gap-2 font-medium">
                    {p.id === providerId ? <span aria-hidden className="size-2 rounded-full bg-[var(--color-accent)]" /> : null}
                    {p.displayName}
                  </span>
                  <span className="text-xs text-mute">{p.specialty}</span>
                  <span className="mt-1 block text-xs text-mute">
                    {[...new Set(p.availability.map((w) => w.weekday))].sort().map((d) => WEEKDAYS[d]!.slice(0, 3)).join(" · ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="2. Date & time" description={provider ? `${slots.length} free ${slots.length === 1 ? "slot" : "slots"} on ${formatClinicTime(new Date(`${date}T12:00:00Z`), { dateStyle: "full" })}` : "Pick a provider first."} />
          <div className="p-5">
            {provider ? (
              <>
                <p className="mb-4 text-xs text-mute">
                  Weekly hours: {provider.availability.map((w) => `${WEEKDAYS[w.weekday]!.slice(0, 3)} ${minutesToLabel(w.startMinute)}–${minutesToLabel(w.endMinute)}`).join(", ") || "none"}
                </p>
                <SlotPicker baseHref="/apps/careflow/book" today={today} date={date} slots={slots} extraParams={{ provider: provider.id }} />
              </>
            ) : (
              <p className="text-sm text-mute">Select a provider to see their availability.</p>
            )}
          </div>
          {provider && slot ? (
            <div className="border-t border-line p-5">
              <h2 className="mb-3 text-sm font-semibold">3. Confirm</h2>
              <BookForm providerId={provider.id} startsAt={slot.toISOString()} label={formatClinicTime(slot, { dateStyle: "full", timeStyle: "short" })} />
            </div>
          ) : null}
        </Card>
      </div>
    </>
  );
}
