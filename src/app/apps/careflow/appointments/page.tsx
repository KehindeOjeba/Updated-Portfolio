import { requireUser } from "@/lib/auth/session";
import { getActor, listAppointments } from "@/features/careflow/service";
import { AppointmentList } from "@/features/careflow/components/views";
import { Card, CardHeader, PageHeader } from "@/components/ui/primitives";

export default async function AppointmentsPage() {
  const user = await requireUser("/apps/careflow/appointments");
  const actor = await getActor(user);
  const [upcoming, past] = await Promise.all([listAppointments(actor, "upcoming"), listAppointments(actor, "past")]);
  return (
    <>
      <PageHeader eyebrow="Appointments" title={actor.role === "ADMIN" ? "All appointments" : "Your appointments"} description="Appointment history includes cancelled and rescheduled bookings." />
      <Card>
        <CardHeader title={`Upcoming (${upcoming.length})`} />
        <AppointmentList items={upcoming} perspective={actor.role} empty="No upcoming appointments." />
      </Card>
      <Card className="mt-6">
        <CardHeader title="History" description="Most recent first (up to 100)." />
        <AppointmentList items={past} perspective={actor.role} empty="No past appointments yet." />
      </Card>
    </>
  );
}
