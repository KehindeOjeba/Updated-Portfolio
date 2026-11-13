"use client";

import { useActionState, useState, useTransition } from "react";
import { addTimeOffAction, bookAction, cancelAction, rescheduleAction, saveAvailabilityAction } from "@/features/careflow/actions";
import { Field, FormMessage, Input, SubmitButton, Textarea, buttonClass, fieldError, fieldValue } from "@/components/ui/form";

export function BookForm({ providerId, startsAt, label }: { providerId: string; startsAt: string; label: string }) {
  const [state, action] = useActionState(bookAction, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="providerId" value={providerId} />
      <input type="hidden" name="startsAt" value={startsAt} />
      <p className="text-sm">
        Selected: <strong className="text-[var(--color-accent)]">{label}</strong>
      </p>
      <Field label="Reason for visit" name="reason" hint="Fictional demo data only — do not enter real health information." error={fieldError(state, "reason")}>
        <Textarea name="reason" required minLength={3} maxLength={300} rows={3} error={fieldError(state, "reason")}  defaultValue={fieldValue(state, "reason")}/>
      </Field>
      <FormMessage state={state} />
      <SubmitButton variant="accent" pendingLabel="Booking…">
        Confirm booking
      </SubmitButton>
    </form>
  );
}

export function CancelForm({ appointmentId }: { appointmentId: string }) {
  const [state, action] = useActionState(cancelAction, null);
  const [open, setOpen] = useState(false);
  if (state?.ok) return <FormMessage state={state} />;
  if (!open)
    return (
      <button type="button" className={buttonClass("danger")} onClick={() => setOpen(true)}>
        Cancel appointment
      </button>
    );
  return (
    <form action={action} className="space-y-3 rounded-lg border border-bad/30 p-4">
      <input type="hidden" name="appointmentId" value={appointmentId} />
      <Field label="Reason for cancelling" name="reason" error={fieldError(state, "reason")}>
        <Input name="reason" required minLength={3} maxLength={300} autoFocus error={fieldError(state, "reason")}  defaultValue={fieldValue(state, "reason")}/>
      </Field>
      <FormMessage state={state} />
      <div className="flex gap-2">
        <SubmitButton variant="danger" pendingLabel="Cancelling…">
          Confirm cancellation
        </SubmitButton>
        <button type="button" className={buttonClass("ghost")} onClick={() => setOpen(false)}>
          Keep appointment
        </button>
      </div>
    </form>
  );
}

export function RescheduleForm({ appointmentId, startsAt, label }: { appointmentId: string; startsAt: string; label: string }) {
  const [state, action] = useActionState(rescheduleAction, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="appointmentId" value={appointmentId} />
      <input type="hidden" name="startsAt" value={startsAt} />
      <p className="text-sm">
        Move to <strong className="text-[var(--color-accent)]">{label}</strong>
      </p>
      <FormMessage state={state} />
      <SubmitButton variant="accent" pendingLabel="Rescheduling…">
        Confirm new time
      </SubmitButton>
    </form>
  );
}

type Window = { weekday: number; startMinute: number; endMinute: number };
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const fromTime = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export function AvailabilityEditor({ initial }: { initial: Window[] }) {
  const [windows, setWindows] = useState<Window[]>(initial.map(({ weekday, startMinute, endMinute }) => ({ weekday, startMinute, endMinute })));
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const update = (i: number, patch: Partial<Window>) => setWindows((ws) => ws.map((w, j) => (j === i ? { ...w, ...patch } : w)));

  return (
    <div className="space-y-4">
      {[1, 2, 3, 4, 5, 6, 0].map((day) => (
        <div key={day} className="grid items-start gap-3 border-b border-line pb-4 md:grid-cols-6">
          <p className="pt-2 text-sm font-medium">{DAYS[day]}</p>
          <div className="space-y-2 md:col-span-5">
            {windows.map((w, i) =>
              w.weekday === day ? (
                <div key={i} className="flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={`s-${i}`}>{`${DAYS[day]} window start`}</label>
                  <input id={`s-${i}`} type="time" step={1800} value={toTime(w.startMinute)} onChange={(e) => update(i, { startMinute: fromTime(e.target.value) })} className="rounded-md border border-line-strong bg-ink-2 px-2 py-1.5 text-sm" />
                  <span className="text-mute">to</span>
                  <label className="sr-only" htmlFor={`e-${i}`}>{`${DAYS[day]} window end`}</label>
                  <input id={`e-${i}`} type="time" step={1800} value={toTime(w.endMinute)} onChange={(e) => update(i, { endMinute: fromTime(e.target.value) })} className="rounded-md border border-line-strong bg-ink-2 px-2 py-1.5 text-sm" />
                  <button type="button" onClick={() => setWindows((ws) => ws.filter((_, j) => j !== i))} className="text-xs text-mute underline hover:text-bad" aria-label={`Remove ${DAYS[day]} window`}>
                    Remove
                  </button>
                </div>
              ) : null,
            )}
            <button type="button" onClick={() => setWindows((ws) => [...ws, { weekday: day, startMinute: 9 * 60, endMinute: 12 * 60 }])} className="text-xs text-[var(--color-accent)] underline underline-offset-4">
              + Add window
            </button>
          </div>
        </div>
      ))}
      <div className="flex items-center gap-4">
        <button
          type="button"
          disabled={pending}
          className={buttonClass("accent")}
          onClick={() =>
            start(async () => {
              const r = await saveAvailabilityAction(windows);
              setMsg(r.ok ? { ok: true, text: r.message ?? "Saved" } : { ok: false, text: r.error });
            })
          }
        >
          {pending ? "Saving…" : "Save availability"}
        </button>
        <p aria-live="polite" className={`text-sm ${msg?.ok ? "text-ok" : "text-bad"}`}>
          {msg?.text}
        </p>
      </div>
    </div>
  );
}

export function TimeOffForm() {
  const [state, action] = useActionState(addTimeOffAction, null);
  return (
    <form action={action} className="grid gap-4 md:grid-cols-4" noValidate>
      <Field label="From" name="start" error={fieldError(state, "start")}>
        <Input name="start" type="datetime-local" required error={fieldError(state, "start")}  defaultValue={fieldValue(state, "start")}/>
      </Field>
      <Field label="Until" name="end" error={fieldError(state, "end")}>
        <Input name="end" type="datetime-local" required error={fieldError(state, "end")}  defaultValue={fieldValue(state, "end")}/>
      </Field>
      <Field label="Reason (optional)" name="reason">
        <Input name="reason" maxLength={120}  defaultValue={fieldValue(state, "reason")}/>
      </Field>
      <div className="flex items-end">
        <SubmitButton variant="ghost" pendingLabel="Adding…">
          Add time off
        </SubmitButton>
      </div>
      <div className="md:col-span-4">
        <FormMessage state={state} />
      </div>
    </form>
  );
}
