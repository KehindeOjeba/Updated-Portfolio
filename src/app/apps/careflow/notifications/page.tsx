import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { getActor, listNotifications } from "@/features/careflow/service";
import { markAllReadAction } from "@/features/careflow/actions";
import { Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/form";

export default async function NotificationsPage() {
  const user = await requireUser("/apps/careflow/notifications");
  const actor = await getActor(user);
  const items = await listNotifications(actor);
  const unread = items.filter((n) => !n.readAt).length;
  return (
    <>
      <PageHeader
        eyebrow="Notifications"
        title="Inbox"
        description={`${unread} unread. Notifications are written in the same database transaction as the change they describe.`}
        actions={
          unread ? (
            <form action={markAllReadAction}>
              <SubmitButton variant="ghost" pendingLabel="Marking…">Mark all read</SubmitButton>
            </form>
          ) : null
        }
      />
      {items.length === 0 ? (
        <EmptyState title="No notifications" body="Booking confirmations, cancellations and reschedules will appear here." />
      ) : (
        <Card>
          <ul className="divide-y divide-line">
            {items.map((n) => (
              <li key={n.id} className={`flex gap-3 px-5 py-4 ${n.readAt ? "opacity-60" : ""}`}>
                <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${n.readAt ? "bg-transparent" : "bg-[var(--color-accent)]"}`} />
                <div className="flex-1">
                  <p className="text-sm font-medium">
                    {n.title} {!n.readAt ? <span className="sr-only">(unread)</span> : null}
                  </p>
                  <p className="text-sm text-paper-2">{n.body}</p>
                  <p className="mt-1 text-xs text-mute">{n.createdAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
                </div>
                {n.appointmentId ? (
                  <Link href={`/apps/careflow/appointments/${n.appointmentId}`} className="self-center text-xs underline underline-offset-4">
                    View
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
