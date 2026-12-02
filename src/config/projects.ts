/**
 * Selected public work. Only verified GitHub repositories and live URLs are used.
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

/**
 * Public portfolio work intentionally starts empty.
 * Add a fully owned project object here when it is ready to publish.
 */
export const projects: Project[] = [];

export function getProject(slug: string): Project | undefined {
  const selected = projects.find((project) => project.slug === slug);
  if (selected) return selected;

  if (slug === "ledgerly") {
    return {
      slug,
      index: "internal",
      name: "Ledgerly",
      category: "Financial intelligence platform",
      tagline: "Personal finance with decimal-safe accounting.",
      summary: "Accounts, transactions, budgets and reports.",
      accent: "#7ccaa6",
      appPath: "/apps/ledgerly",
      githubUrl: null,
      liveUrl: "/apps/ledgerly",
      stack: ["Next.js", "Prisma", "PostgreSQL"],
      capabilities: [],
      engineering: [],
      personas: [{ persona: "ledgerly", label: "Household finances" }],
    };
  }

  if (slug === "careflow") {
    return {
      slug,
      index: "internal",
      name: "CareFlow",
      category: "Healthcare coordination platform",
      tagline: "Appointment coordination for patients and providers.",
      summary: "Scheduling and appointment coordination.",
      accent: "#8fb4ff",
      appPath: "/apps/careflow",
      githubUrl: null,
      liveUrl: "/apps/careflow",
      stack: ["Next.js", "Prisma", "PostgreSQL"],
      capabilities: [],
      engineering: [],
      personas: [
        { persona: "careflow-patient", label: "Patient" },
        { persona: "careflow-provider", label: "Provider" },
        { persona: "careflow-admin", label: "Administrator" },
      ],
    };
  }

  return undefined;
}
