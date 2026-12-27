/**
 * Selected public work. Only verified GitHub repositories and live URLs are used.
 */

export type ProjectSlug = "tellerworld" | "kensmadeit" | "getconfident" | "ledgerly" | "careflow";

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
  screenshots?: string[];
  confidential?: boolean;
  institutions?: string[];
  stack: string[];
  capabilities: string[];
  engineering: { title: string; body: string }[];
  personas: { persona: string; label: string }[];
};

/** Public work and internal app registry. */
export const projects: Project[] = [
  {
    slug: "tellerworld",
    index: "01",
    name: "TellerWorld",
    category: "Enterprise Fintech",
    tagline: "Enterprise banking operations for teller, customer service and management teams.",
    summary:
      "A unified React application supporting Teller, Customer Service Officer, and Customer Service Management workflows across UBA, NOVA Bank, and Greenwich.",
    accent: "#8fb4ff",
    appPath: "/projects/tellerworld/case-study",
    githubUrl: null,
    liveUrl: null,
    confidential: true,
    institutions: ["UBA", "NOVA Bank", "Greenwich"],
    stack: ["React.js", "JavaScript", "Redux", "Material UI", "REST APIs"],
    capabilities: [
      "Teller operations",
      "Customer service workflows",
      "Management and supervisory workflows",
      "Reusable React interfaces",
      "Secured multi-institution delivery",
    ],
    engineering: [
      { title: "Three modules, one application", body: "Worked across Teller, CSO and CSM within a single unified React application." },
      { title: "Centralized frontend state", body: "Used Redux to manage application state across operational workflows." },
      { title: "Secure backend integration", body: "Integrated frontend functionality with REST APIs using Axios, Fetch and existing application request patterns." },
    ],
    personas: [],
  },
  {
    slug: "kensmadeit",
    index: "02",
    name: "KensMadeIt",
    category: "E-commerce · Leather Footwear",
    tagline: "A premium footwear storefront with a Paystack-powered checkout experience.",
    summary:
      "A responsive Next.js e-commerce experience for discovering premium leather footwear, managing a shopping cart and completing purchases through Paystack.",
    accent: "#f59e0b",
    appPath: "https://kensmadeit.com",
    githubUrl: null,
    liveUrl: "https://kensmadeit.com",
    screenshots: [
      "/images/kensmadeit-home.png",
      "/images/kensmadeit-mobile.png",
      "/images/kensmadeit-cart.png",
    ],
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Paystack"],
    capabilities: [
      "Premium product storefront",
      "Responsive desktop and mobile layouts",
      "Shopping cart experience",
      "Paystack payment integration",
      "Cinematic footwear presentation",
      "Fast, accessible navigation",
    ],
    engineering: [
      { title: "Conversion-focused storefront", body: "Built a clear product discovery journey around a premium leather-footwear brand, with strong visual hierarchy and a friction-light path to shopping." },
      { title: "Paystack payment flow", body: "Integrated Paystack so shoppers can move from product selection and cart review to secure Nigerian payment processing." },
      { title: "Responsive commerce UI", body: "Designed the storefront for polished desktop and mobile presentation, including the interactive introduction, cart state and commerce controls." },
    ],
    personas: [],
  },
  {
    slug: "getconfident",
    index: "03",
    name: "GetConfident",
    category: "AI · Communication Coaching",
    tagline: "An AI impromptu-speaking coach for interviews, presentations and real-world conversations.",
    summary:
      "A full-stack speaking practice platform that turns random prompts into timed speaking sessions and instant, evidence-based AI coaching across clarity, structure, confidence and filler words.",
    accent: "#a78bfa",
    appPath: "https://getconfident.com.ng",
    githubUrl: null,
    liveUrl: "https://getconfident.com.ng",
    screenshots: [
      "/images/getconfident-home.png",
      "/images/getconfident-mobile.png",
      "/images/getconfident-full.png",
    ],
    stack: ["Next.js", "React", "TypeScript", "AI", "Speech Coaching", "PostgreSQL"],
    capabilities: [
      "Timed speaking sessions",
      "Multiple practice modes",
      "AI feedback reports",
      "Pace and filler analysis",
      "Progress and streak tracking",
      "Responsive interview coaching",
    ],
    engineering: [
      { title: "Practice before feedback", body: "Built the core workflow around a prompt, a timed speech session and a detailed coaching report, keeping the practice loop focused and repeatable." },
      { title: "Measured AI coaching", body: "Uses transcript-derived measurements for pace, pauses and filler words alongside AI evaluation of clarity, structure and delivery." },
      { title: "Reusable practice modes", body: "Supports interview, presentation, storytelling, debate, sales, networking and daily-challenge workflows with mode-specific prompts and evaluation criteria." },
    ],
    personas: [],
  },
];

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
