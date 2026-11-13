import Link from "next/link";
import { Badge } from "@/components/ui/primitives";
import { BOOKING_HORIZON_DAYS, addDaysIso, formatClinicTime } from "@/features/careflow/domain";

const STATUS_TONE = { BOOKED: "accent", COMPLETED: "good", CANCELLED: "neutral", NO_SHOW: "bad" } as const;
const STATUS_LABEL = { BOOKED: "Booked", COMPLETED: "Completed", CANCELLED: "Cancelled", NO_SHOW: "No-show" } as const;

export function StatusBadge({ status }: { status: keyof typeof STATUS_TONE }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}

type Appt = {
  id: string;
  startsAt: Date;
  status: keyof typeof STATUS_TONE;
  reason: string;
  provider: { displayName: string; specialty: string };
  patient: { displayName: string };
};

export function AppointmentList({ items, perspective, empty }: { items: Appt[]; perspective: "PATIENT" | "PROVIDER" | "ADMIN"; empty: string }) {
  if (items.length === 0) return <p className="p-6 text-sm text-mute">{empty}</p>;
  return (
    <ul className="divide-y divide-line">
      {items.map((a) => (
        <li key={a.id}>
          <Link href={`/apps/careflow/appointments/${a.id}`} className="grid gap-2 px-5 py-4 transition-colors hover:bg-ink-3 md:grid-cols-12 md:items-center">
            <span className="tabular-nums md:col-span-3">
              <span className="block text-sm">{formatClinicTime(a.startsAt, { weekday: "short", day: "numeric", month: "short" })}</span>
              <span className="text-xs text-mute">{formatClinicTime(a.startsAt, { timeStyle: "short" })}</span>
            </span>
            <span className="md:col-span-4">
              <span className="block text-sm">{perspective === "PATIENT" ? a.provider.displayName : perspective === "PROVIDER" ? a.patient.displayName : `${a.patient.displayName} → ${a.provider.displayName}`}</span>
              <span className="text-xs text-mute">{perspective === "PATIENT" ? a.provider.specialty : a.reason}</span>
            </span>
            <span className="truncate text-xs text-mute md:col-span-3">{perspective === "PATIENT" ? a.reason : a.provider.specialty}</span>
            <span className="md:col-span-2 md:text-right">
              <StatusBadge status={a.status} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Server-rendered date strip + slot grid driven entirely by URL search params (no client JS needed). */
export function SlotPicker({ baseHref, today, date, slots, extraParams = {} }: { baseHref: string; today: string; date: string; slots: Date[]; extraParams?: Record<string, string> }) {
  const days = Array.from({ length: 14 }, (_, i) => addDaysIso(today, i)).filter((d) => d <= addDaysIso(today, BOOKING_HORIZON_DAYS));
  const href = (p: Record<string, string>) => `${baseHref}?${new URLSearchParams({ ...extraParams, ...p }).toString()}`;
  return (
    <div className="space-y-5">
      <nav aria-label="Choose a date" className="flex gap-2 overflow-x-auto pb-1">
        {days.map((d) => {
          const dt = new Date(`${d}T12:00:00Z`);
          const active = d === date;
          return (
            <Link key={d} href={href({ date: d })} aria-current={active ? "date" : undefined} className={`flex min-w-16 flex-col items-center rounded-lg border px-3 py-2 text-xs transition-colors ${active ? "border-[var(--color-accent)] bg-ink-4" : "border-line hover:border-line-strong"}`}>
              <span className="text-mute">{dt.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })}</span>
              <span className="text-lg font-semibold tabular-nums">{dt.getUTCDate()}</span>
              <span className="text-mute">{dt.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" })}</span>
            </Link>
          );
        })}
      </nav>
      {slots.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line-strong p-6 text-center text-sm text-mute">No free slots on this day. Try another date.</p>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7" aria-label="Available times">
          {slots.map((s) => (
            <li key={s.toISOString()}>
              <Link href={href({ date, slot: s.toISOString() })} className="block rounded-md border border-line py-2 text-center text-sm tabular-nums transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]">
                {formatClinicTime(s, { timeStyle: "short" })}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
