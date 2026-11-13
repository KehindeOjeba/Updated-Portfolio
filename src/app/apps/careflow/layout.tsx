import type { Metadata } from "next";
import { AppShell } from "@/components/apps/app-shell";
import { requireUser } from "@/lib/auth/session";
import { getProject } from "@/config/projects";
import { getActor, unreadCount } from "@/features/careflow/service";

export const metadata: Metadata = { title: "CareFlow", robots: { index: false } };

const ROLE_LABEL = { PATIENT: "Patient", PROVIDER: "Provider", ADMIN: "Clinic administrator" } as const;

export default async function CareFlowLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/apps/careflow");
  const actor = await getActor(user);
  const unread = await unreadCount(actor);
  const project = getProject("careflow")!;
  const base = "/apps/careflow";
  const nav = [
    { href: base, label: actor.role === "ADMIN" ? "Admin dashboard" : actor.role === "PROVIDER" ? "My schedule" : "Dashboard", exact: true },
    ...(actor.role === "PATIENT" ? [{ href: `${base}/book`, label: "Book appointment" }] : []),
    { href: `${base}/appointments`, label: actor.role === "ADMIN" ? "All appointments" : "Appointments" },
    ...(actor.role === "PROVIDER" ? [{ href: `${base}/availability`, label: "Availability" }] : []),
    { href: `${base}/notifications`, label: "Notifications", badge: unread },
  ];
  return (
    <AppShell app={{ name: project.name, slug: "careflow", tagline: "Healthcare coordination · fictional data" }} accent={project.accent} user={user} roleLabel={ROLE_LABEL[actor.role]} nav={nav}>
      {children}
    </AppShell>
  );
}
