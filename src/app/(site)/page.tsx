import { Hero } from "@/components/site/hero";
import { Manifesto } from "@/components/site/manifesto";
import { WorkReel } from "@/components/site/work-reel";
import { AboutSection, ExpertiseSection, ExperienceSection, NotesSection } from "@/components/site/sections";
import { ContactSection } from "@/components/site/contact";
import { projects } from "@/config/projects";
import { listNotes } from "@/lib/content";
import { profile } from "@/config/profile";

const STACK = ["Next.js", "React", "TypeScript", "PostgreSQL", "Prisma", "Neon", "Tailwind CSS", "GSAP", "Motion", "Zod", "Recharts", "Playwright", "Vitest"];

export default async function HomePage() {
  const notes = await listNotes();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.fullName,
    jobTitle: profile.role,
    description: profile.tagline,
    sameAs: [profile.contact.github, profile.contact.linkedin].filter(Boolean),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Hero />
      <Manifesto />
      <div className="overflow-hidden border-t border-line py-5" aria-hidden>
        <div className="flex w-max animate-[marquee_40s_linear_infinite] gap-10 whitespace-nowrap font-mono text-xs uppercase tracking-[0.2em] text-mute">
          {[...STACK, ...STACK].map((s, i) => (
            <span key={i} className="flex items-center gap-10">
              {s} <span className="text-ember">✦</span>
            </span>
          ))}
        </div>
      </div>
      <WorkReel projects={projects} />
      <AboutSection />
      <ExpertiseSection />
      <ExperienceSection />
      <NotesSection notes={notes} />
      <ContactSection />
    </>
  );
}
