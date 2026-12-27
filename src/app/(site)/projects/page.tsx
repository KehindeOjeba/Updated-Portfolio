import type { Metadata } from "next";
import Link from "next/link";
import { projects } from "@/config/projects";
import { ProjectGlyph } from "@/components/site/project-glyph";

export const metadata: Metadata = { title: "Projects", description: "Selected enterprise work and engineering case studies.", alternates: { canonical: "/projects" } };

export default function ProjectsIndex() {
  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-28 pt-36 md:px-10">
      <p className="label-mono mb-6">Index</p>
      <h1 className="display text-[clamp(3.5rem,9vw,9rem)]" data-reveal>
        Projects<span className="text-ember">.</span>
      </h1>
      <ul className="mt-16 border-t border-line">
        {projects.map((p) => (
          <li key={p.slug} className="border-b border-line" data-reveal style={{ ["--accent" as string]: p.accent }}>
            <Link href={`/projects/${p.slug}`} className="group grid items-center gap-6 py-8 md:grid-cols-12">
              <span className="font-mono text-xs text-mute md:col-span-1">{p.index}</span>
              <h2 className="display text-5xl transition-colors group-hover:text-[var(--accent)] md:col-span-4 md:text-6xl">{p.name}</h2>
              <p className="text-paper-2 md:col-span-4">{p.tagline}</p>
              <div className="hidden h-24 overflow-hidden rounded-[2px] border border-line md:col-span-3 md:block">
                <ProjectGlyph slug={p.slug} accent={p.accent} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
