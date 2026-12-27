"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import type { Project } from "@/config/projects";
import { ProjectGlyph } from "./project-glyph";

export function WorkReel({ projects }: { projects: Project[] }) {
  const cards = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !cards.current) return;

    const items = cards.current.querySelectorAll<HTMLElement>("[data-project-card]");
    const tween = gsap.fromTo(items, { y: 32, opacity: 0 }, {
      y: 0,
      opacity: 1,
      duration: 0.8,
      stagger: 0.12,
      ease: "power3.out",
      scrollTrigger: { trigger: cards.current, start: "top 82%", once: true },
    });

    return () => {
      tween.kill();
    };
  }, []);

  return (
    <section id="work" aria-labelledby="work-title" className="border-t border-line px-5 py-24 md:px-10 lg:py-32">
      <div className="mx-auto max-w-[1600px]">
        <div className="mb-12 flex items-end justify-between gap-6 md:mb-16">
          <div>
            <p className="label-mono mb-4">01 — Selected work</p>
            <h2 id="work-title" className="display max-w-4xl text-[clamp(3rem,7vw,6.5rem)]">
              Products and platforms, <em className="text-ember">made live.</em>
            </h2>
          </div>
          <span className="label-mono hidden md:block">{String(projects.length).padStart(2, "0")} projects</span>
        </div>

        <div ref={cards} className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {projects.length === 0 ? (
            <article
              data-project-card
              className="relative flex min-h-[420px] flex-col items-center justify-center overflow-hidden rounded-[3px] border border-dashed border-line-strong bg-ink-2 px-8 text-center"
            >
              <span className="label-mono mb-6 text-ember">Work in progress</span>
              <div className="relative grid size-28 place-items-center rounded-full border border-line-strong">
                <span className="display text-6xl text-paper-2">+</span>
                <span className="absolute inset-3 rounded-full border border-dashed border-line" aria-hidden />
              </div>
              <h3 className="display mt-8 text-5xl md:text-6xl">Next project</h3>
              <p className="mt-4 max-w-sm text-paper-2">
                A new live project and GitHub repository will appear here when it is ready.
              </p>
              <span className="label-mono mt-8">Live project · GitHub</span>
            </article>
          ) : null}
          {projects.map((project) => (
            <article
              key={project.slug}
              data-project-card
              className="group flex min-h-[420px] flex-col overflow-hidden rounded-[3px] border border-line bg-ink-2 transition-[border-color,transform] duration-500 hover:-translate-y-1 hover:border-line-strong"
              style={{ ["--accent" as string]: project.accent }}
            >
              <div className="relative aspect-[16/10] overflow-hidden border-b border-line bg-ink">
                <div className="absolute inset-0 transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.025]">
                  <ProjectGlyph slug={project.slug} accent={project.accent} />
                </div>
                <span className="label-mono absolute left-5 top-5">{project.index} / {String(projects.length).padStart(2, "0")}</span>
              </div>

              <div className="flex flex-1 flex-col p-6 md:p-8">
                <p className="label-mono" style={{ color: project.accent }}>{project.category}</p>
                <h3 className="display mt-3 text-4xl md:text-5xl">{project.name}</h3>
                <p className="mt-4 max-w-xl text-paper-2">{project.tagline}</p>
                <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Capabilities">
                  {project.capabilities.slice(0, 4).map((capability) => (
                    <li key={capability} className="rounded-full border border-line px-2.5 py-1 text-xs text-mute">{capability}</li>
                  ))}
                </ul>

                <div className="mt-auto flex flex-wrap gap-3 pt-8">
                  {project.slug === "tellerworld" || project.slug === "getconfident" ? (
                    <Link href={`/projects/${project.slug}/case-study`} className="inline-flex items-center gap-2 rounded-full bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-transform hover:-translate-y-0.5">
                      View case study <span aria-hidden>→</span>
                    </Link>
                  ) : null}
                  {project.liveUrl ? (
                    <a href={project.liveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-transform hover:-translate-y-0.5">
                      Live project <span aria-hidden>↗</span>
                    </a>
                  ) : null}
                  {project.githubUrl ? (
                    <a href={project.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-line-strong px-5 py-2.5 text-sm transition-colors hover:border-[var(--accent)]">
                      GitHub <span aria-hidden>↗</span>
                    </a>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
