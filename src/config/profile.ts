/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  PERSONAL PROFILE — the single place to edit personal details.
 *  Filled from the owner's CV and photos in /assets. Nothing here was invented.
 *  Entries with `placeholder: true` render with a visible "placeholder" tag.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export type ExperienceEntry = {
  role: string;
  organisation: string;
  period: string;
  location?: string;
  url?: string;
  summary: string;
  highlights: string[];
  placeholder?: boolean;
};

export type EducationEntry = { qualification: string; institution: string; period: string; placeholder?: boolean };
export type CertificationEntry = { name: string; issuer: string; year: string; url?: string; placeholder?: boolean };

type Profile = {
  name: string;
  fullName: string;
  initials: string;
  role: string;
  location: string;
  /** IANA zone for the live clock in the hero. */
  timeZone: string;
  availability: string;
  tagline: string;
  biography: string[];
  photo: string | null;
  photoAlt: string;
  secondaryPhoto: string | null;
  secondaryPhotoAlt: string;
  cvPath: string | null;
  contact: { email: string | null; linkedin: string | null; github: string | null; x: string | null };
  experience: ExperienceEntry[];
  education: EducationEntry[];
  certifications: CertificationEntry[];
};

// Source of every fact below: the owner's CV (assets/KEHINDE OJEBA - FRONTEND DEVELOPER 2.pdf).
export const profile: Profile = {
  name: "Kehinde",
  fullName: "Kehinde Ojeba",
  initials: "KO",
  role: "Frontend Developer",
  location: "Lagos, Nigeria",
  timeZone: "Africa/Lagos",
  availability: "Open to remote roles",
  tagline:
    "I build the interfaces people rely on at work: teller platforms inside banks, queue and appointment systems, and products that take real bookings.",
  biography: [
    "Since December 2020 I have built and supported frontend applications for enterprise banking. At Instiq Professional Services I work on TellerWorld for United Bank for Africa and Nova Bank, where I am Frontend Lead Support for Nova Bank, along with UBA’s queue management and appointment booking platforms.",
    "Outside the bank I led the frontend for the Uhuru Drive and Delivery web apps. As a freelancer I built and deployed a full-stack beauty commerce and booking platform for a Canadian business. The two applications on this site, Ledgerly and CareFlow, are complete systems I designed end to end, and each has a case study explaining the decisions behind it.",
  ],
  /** Background-removed cutouts generated from the owner's photos in /assets. */
  photo: "/images/kehinde-portrait.png",
  photoAlt: "Kehinde Ojeba, arms folded, wearing a black turtleneck",
  secondaryPhoto: "/images/kehinde-laugh.png",
  secondaryPhotoAlt: "Kehinde Ojeba laughing, chin resting on her hands",
  cvPath: "/kehinde-ojeba-cv.pdf",
  contact: {
    email: "kehindeojeba.r@gmail.com",
    linkedin: "https://www.linkedin.com/in/kehinde-ojeba-3020b621a/",
    /** Public GitHub profile for repositories and selected work. */
    github: "https://github.com/KehindeOjeba",
    x: null,
  },
  experience: [
    {
      role: "Frontend Developer",
      organisation: "Instiq Professional Services",
      period: "Dec 2020 — Present",
      location: "Lagos, Nigeria",
      summary:
        "Frontend for enterprise banking: TellerWorld at United Bank for Africa and Nova Bank, and UBA’s queue management and appointment booking platforms.",
      highlights: [
        "Frontend Lead Support for Nova Bank TellerWorld: enhancements, issue resolution, system stability and UX improvements.",
        "Designed, built and supported TellerWorld interfaces at UBA and Nova Bank with React.js, JavaScript and REST APIs.",
        "Built and optimised features for UBA Queue Management and Appointment Booking, responsive across devices and browsers.",
        "Resolved production issues and shipped performance optimisations inside live banking environments.",
        "Led the frontend for the Uhuru Drive and Delivery web applications.",
      ],
    },
    {
      role: "Freelance Full-Stack Engineer",
      organisation: "Palms Beauty Store (client in Canada)",
      period: "Dec 2025 — Jun 2026",
      url: "https://palmsbeautystore.com/",
      summary: "Built and deployed a full-stack beauty commerce and appointment booking platform used by a Canadian beauty business.",
      highlights: [
        "E-commerce for beauty products, hair extensions and premium digital content.",
        "Appointment scheduling with deposit payments, booking management and cancellation workflows.",
        "Admin dashboard for revenue, appointments, transactions and operational reporting.",
      ],
    },
  ],
  education: [{ qualification: "BSc Sociology", institution: "University of Lagos", period: "2019" }],
  certifications: [
    { name: "Computer Network and Technology (coursework)", issuer: "British Computer Society", year: "2026" },
    { name: "Software Development (coursework)", issuer: "British Computer Society", year: "2026" },
    { name: "Information Systems (coursework)", issuer: "British Computer Society", year: "2026" },
  ],
};

/** Technical capability map — reflects technologies actually used in this repository. */
export const expertise = [
  {
    group: "Frontend",
    summary: "Server-first React with deliberate client boundaries.",
    items: ["React.js", "Next.js App Router", "TypeScript (strict)", "JavaScript (ES6+)", "React Native", "Redux Toolkit · RTK Query", "Zustand · React Query", "Tailwind · SASS · MUI · Styled Components", "GSAP + Motion"],
  },
  {
    group: "Backend",
    summary: "Typed server actions, route handlers and service layers.",
    items: ["Server Actions", "Route Handlers", "Zod validation", "Session authentication", "Role-based authorization", "Rate limiting"],
  },
  {
    group: "Data",
    summary: "Relational modelling with integrity enforced by the database.",
    items: ["PostgreSQL", "Prisma ORM", "Neon", "Transaction isolation", "Partial unique indexes", "Decimal-safe money"],
  },
  {
    group: "Quality",
    summary: "Tests that exercise real behaviour, not implementation details.",
    items: ["Jest", "React Testing Library", "Vitest", "Playwright E2E", "Cross-browser testing", "GitHub Actions CI/CD"],
  },
] as const;
