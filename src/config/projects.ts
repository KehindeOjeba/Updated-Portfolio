/**
 * Project registry. GitHub and live-demo URLs stay null until you publish them —
 * the UI hides any link that is null. Never put fabricated URLs here.
 */
export type ProjectSlug = "ledgerly" | "careflow";

export type Project = {
  slug: ProjectSlug;
  index: string;
  name: string;
  category: string;
  tagline: string;
  summary: string;
  accent: string;
  appPath: string;
  githubUrl: string | null;
  liveUrl: string | null;
  stack: string[];
  capabilities: string[];
  engineering: { title: string; body: string }[];
  personas: { persona: string; label: string }[];
};

export const projects: Project[] = [
  {
    slug: "ledgerly",
    index: "01",
    name: "Ledgerly",
    category: "Financial intelligence platform",
    tagline: "Personal finance with the rigour of a ledger and the clarity of a dashboard.",
    summary:
      "Accounts, transactions, budgets and reports with decimal-safe arithmetic, cash-flow analytics, spending insights, filtering and round-trip CSV import and export.",
    accent: "#7ccaa6",
    appPath: "/apps/ledgerly",
    githubUrl: null,
    liveUrl: null,
    stack: ["Next.js", "Prisma", "PostgreSQL NUMERIC", "Zod", "Recharts"],
    capabilities: ["Multi-account balances", "Income & expense tracking", "Monthly budgets", "Cash-flow reports", "Spending insights", "CSV import / export"],
    engineering: [
      { title: "Money is never a float", body: "Amounts are NUMERIC(14,2) in Postgres and integer minor units in TypeScript." },
      { title: "Atomic imports", body: "CSV rows are validated up front and inserted in one transaction — all or nothing." },
      { title: "Explainable insights", body: "Each insight is a reproducible comparison against the previous period, not a guess." },
    ],
    personas: [{ persona: "ledgerly", label: "Household finances" }],
  },
  {
    slug: "careflow",
    index: "02",
    name: "CareFlow",
    category: "Healthcare coordination platform",
    tagline: "Appointment coordination for patients, providers and clinic administrators.",
    summary:
      "Role-based scheduling with provider availability, booking, rescheduling and cancellation, notifications, an audit trail and an administrative dashboard. All data is fictional.",
    accent: "#8fb4ff",
    appPath: "/apps/careflow",
    githubUrl: null,
    liveUrl: null,
    stack: ["Next.js", "Prisma", "PostgreSQL", "Serializable transactions", "Zod"],
    capabilities: ["Patient, provider & admin roles", "Weekly availability & time off", "Conflict-free booking", "Rescheduling & cancellation", "Notifications", "Audit log & admin dashboard"],
    engineering: [
      { title: "Two layers against double-booking", body: "A SERIALIZABLE overlap check in the service, backed by partial unique indexes in Postgres." },
      { title: "Authorization in the service layer", body: "Every mutation re-derives the actor's role from the session — never from the request body." },
      { title: "Slots as a pure function", body: "Availability minus time off minus existing bookings, fully unit tested." },
    ],
    personas: [
      { persona: "careflow-patient", label: "Patient" },
      { persona: "careflow-provider", label: "Provider" },
      { persona: "careflow-admin", label: "Administrator" },
    ],
  },
];

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
