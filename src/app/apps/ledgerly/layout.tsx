import type { Metadata } from "next";
import { AppShell } from "@/components/apps/app-shell";
import { requireUser } from "@/lib/auth/session";
import { getProject } from "@/config/projects";
import { ensureWorkspace } from "@/features/ledgerly/service";

export const metadata: Metadata = { title: "Ledgerly", robots: { index: false } };

export default async function LedgerlyLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/apps/ledgerly");
  await ensureWorkspace(user.id);
  const project = getProject("ledgerly")!;
  const base = "/apps/ledgerly";
  return (
    <AppShell
      app={{ name: project.name, slug: "ledgerly", tagline: "Financial intelligence" }}
      accent={project.accent}
      user={user}
      nav={[
        { href: base, label: "Overview", exact: true },
        { href: `${base}/transactions`, label: "Transactions" },
        { href: `${base}/accounts`, label: "Accounts" },
        { href: `${base}/budgets`, label: "Budgets" },
        { href: `${base}/reports`, label: "Reports" },
      ]}
    >
      {children}
    </AppShell>
  );
}
