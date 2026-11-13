import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { adminDashboard, getActor, listAppointments } from "@/features/careflow/service";
import { AppointmentList, StatusBadge } from "@/features/careflow/components/views";
import { CLINIC_TIMEZONE, formatClinicTime } from "@/features/careflow/domain";
import { Card, CardHeader, PageHeader, ProgressBar, Stat } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button-class";
import { BarsChart } from "@/components/charts/charts";
import { getProject } from "@/config/projects";

export default async function CareFlowHome() {
  const user = await requireUser("/apps/careflow");
  const actor = await getActor(user);

  if (actor.role === "ADMIN") {
    const d = await adminDashboard(actor);
    const accent = getProject("careflow")!.accent;
    return (
      <>
        <PageHeader eyebrow="Administration" title="Clinic overview" description={`Last 30 days and next 7 days · clinic time zone ${CLINIC_TIMEZONE}`} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Booked next 7 days" value={d.upcoming} tone="accent" />
          <Stat label="Completed (30d)" value={d.statusCounts.COMPLETED ?? 0} tone="good" />
          <Stat label="Cancelled (30d)" value={d.statusCounts.CANCELLED ?? 0} />
          <Stat label="No-show rate" value={`${d.noShowRate}%`} tone={d.noShowRate > 10 ? "bad" : "neutral"} hint="of finished appointments" />
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Provider utilisation" description="Booked slots vs weekly capacity, next 7 days" />
            <ul className="space-y-4 p-5">
              {d.utilisation.map((u) => (
                <li key={u.name}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>
                      {u.name} <span className="text-xs text-mute">· {u.specialty}</span>
                    </span>
                    <span className="tabular-nums text-mute">
                      {u.booked}/{u.capacity} · {u.percent}%
                    </span>
                  </div>
                  <ProgressBar value={u.percent} label={`${u.name} utilisation`} tone={u.percent > 85 ? "warn" : "accent"} />
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Outcomes (30 days)" />
            <div className="p-4">
              <BarsChart
                ariaLabel={`Appointment outcomes: ${Object.entries(d.statusCounts).map(([k, v]) => `${k} ${v}`).join(", ")}`}
                data={["BOOKED", "COMPLETED", "CANCELLED", "NO_SHOW"].map((s) => ({ status: s.replace("_", "-").toLowerCase(), count: d.statusCounts[s] ?? 0 }))}
                xKey="status"
                series={[{ key: "count", label: "Appointments", color: accent }]}
                height={220}
              />
            </div>
          </Card>
          <Card>
            <CardHeader title="Recent bookings" />
            <ul className="divide-y divide-line">
              {d.recent.map((r) => (
                <li key={r.id}>
                  <Link href={`/apps/careflow/appointments/${r.id}`} className="flex items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-ink-3">
                    <span>
                      {r.patient.displayName} → {r.provider.displayName}
                      <span className="block text-xs text-mute">{formatClinicTime(r.startsAt, { dateStyle: "medium", timeStyle: "short" })}</span>
                    </span>
                    <StatusBadge status={r.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Audit log" description={`Members: ${d.members.PATIENT ?? 0} patients · ${d.members.PROVIDER ?? 0} providers · ${d.members.ADMIN ?? 0} admins`} />
            <ul className="divide-y divide-line">
              {d.audit.length === 0 ? <li className="p-5 text-sm text-mute">No activity recorded yet. Actions taken in the app appear here.</li> : null}
              {d.audit.map((l) => (
                <li key={l.id} className="px-5 py-3 text-sm">
                  <span className="font-mono text-xs text-[var(--color-accent)]">{l.action}</span> by {l.actor.user.name}
                  <span className="block text-xs text-mute">
                    {l.createdAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                    {l.detail ? ` · ${l.detail}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </>
    );
  }

  const upcoming = await listAppointments(actor, "upcoming");
  const next = upcoming[0];
  if (actor.role === "PROVIDER") {
    const today = upcoming.filter((a) => formatClinicTime(a.startsAt, { dateStyle: "short" }) === formatClinicTime(new Date(), { dateStyle: "short" }));
    return (
      <>
        <PageHeader eyebrow="Provider" title={actor.name} description="Your upcoming schedule. Manage weekly hours and time off under Availability." actions={<Link href="/apps/careflow/availability" className={buttonClass("ghost")}>Edit availability</Link>} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Today" value={today.length} hint="appointments" tone="accent" />
          <Stat label="Upcoming" value={upcoming.length} hint="booked appointments" />
          <Stat label="Next patient" value={next ? formatClinicTime(next.startsAt, { timeStyle: "short" }) : "—"} hint={next ? `${next.patient.displayName} · ${formatClinicTime(next.startsAt, { dateStyle: "medium" })}` : "No bookings"} />
        </div>
        <Card className="mt-6">
          <CardHeader title="Upcoming appointments" />
          <AppointmentList items={upcoming.slice(0, 15)} perspective="PROVIDER" empty="No upcoming appointments." />
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader eyebrow="Patient" title={`Hello, ${actor.name.split(" ")[0]}`} description="Book, reschedule or cancel appointments with our (fictional) providers." actions={<Link href="/apps/careflow/book" className={buttonClass("accent")}>Book an appointment</Link>} />
      {next ? (
        <Card className="p-6">
          <p className="label-mono">Next appointment</p>
          <p className="display mt-3 text-4xl">{formatClinicTime(next.startsAt, { weekday: "long", day: "numeric", month: "long" })}</p>
          <p className="mt-1 text-paper-2">
            {formatClinicTime(next.startsAt, { timeStyle: "short" })} with {next.provider.displayName} · {next.provider.specialty}
          </p>
          <Link href={`/apps/careflow/appointments/${next.id}`} className={`${buttonClass("ghost")} mt-5`}>
            View, reschedule or cancel
          </Link>
        </Card>
      ) : null}
      <Card className="mt-6">
        <CardHeader title="Upcoming" />
        <AppointmentList items={upcoming} perspective="PATIENT" empty="You have no upcoming appointments." />
      </Card>
    </>
  );
}
