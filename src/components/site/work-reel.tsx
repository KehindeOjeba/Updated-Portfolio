"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Project } from "@/config/projects";
import { ProjectGlyph } from "./project-glyph";

gsap.registerPlugin(ScrollTrigger);

/**
 * Selected work. On large screens with motion enabled the section pins and the
 * reel scrolls horizontally; otherwise it is a normal vertical list, so the
 * content is always reachable by keyboard, touch and assistive technology.
 */
export function WorkReel({ projects }: { projects: Project[] }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const el = track.current!;
      const distance = () => el.scrollWidth - window.innerWidth;
      const tween = gsap.to(el, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: { trigger: section.current, start: "top top", end: () => `+=${distance()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      const progress = section.current!.querySelector<HTMLElement>("[data-reel-progress]");
      if (progress) gsap.fromTo(progress, { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: section.current, start: "top top", end: () => `+=${distance()}`, scrub: true } });
      return () => tween.kill();
    });
    return () => mm.revert();
  }, []);

  // The wrapper div is required: ScrollTrigger's `pin` re-parents the section into a
  // generated .pin-spacer. React only ever removes this wrapper, which never moves, so
  // client-side navigation away from the page can't hit "removeChild … not a child".
  return (
    <div>
    <section id="work" ref={section} aria-labelledby="work-title" className="relative overflow-hidden border-t border-line lg:h-[100svh]">
      <div className="mx-auto flex max-w-[1600px] items-end justify-between gap-6 px-5 pt-20 md:px-10 lg:absolute lg:inset-x-0 lg:top-0 lg:pt-24">
        <div>
          <p className="label-mono mb-4">01 — Selected work</p>
          <h2 id="work-title" className="display text-[clamp(3rem,7vw,6.5rem)]">
            Two products, <em className="text-ember">built to work.</em>
          </h2>
        </div>
        <div className="hidden w-56 lg:block" aria-hidden>
          <div className="h-px w-full bg-line" />
          <div data-reel-progress className="-mt-px h-px w-full origin-left bg-ember" />
        </div>
      </div>

      <div
        ref={track}
        className="flex flex-col gap-6 px-5 py-12 md:px-10 lg:absolute lg:bottom-[6vh] lg:flex-row lg:gap-8 lg:py-0 lg:pl-10 lg:pr-[20vw]"
      >
        {projects.map((p) => (
          <article
            key={p.slug}
            className="group relative flex shrink-0 flex-col overflow-hidden rounded-[3px] border border-line bg-ink-2 transition-colors hover:border-line-strong lg:h-[62vh] lg:w-[min(46vw,720px)] lg:flex-row"
            style={{ ["--accent" as string]: p.accent }}
          >
            <div className="relative aspect-[4/3] border-b border-line bg-ink lg:aspect-auto lg:w-[52%] lg:border-b-0 lg:border-r">
              <div className="absolute inset-0 opacity-90 transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]">
                <ProjectGlyph slug={p.slug} accent={p.accent} />
              </div>
              <span className="label-mono absolute left-4 top-4">{p.index} / {String(projects.length).padStart(2, "0")}</span>
            </div>
            <div className="flex flex-1 flex-col p-6 lg:p-8">
              <p className="label-mono" style={{ color: p.accent }}>
                {p.category}
              </p>
              <h3 className="display mt-3 text-5xl lg:text-6xl">{p.name}</h3>
              <p className="mt-4 text-paper-2">{p.tagline}</p>
              <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Capabilities">
                {p.capabilities.slice(0, 4).map((c) => (
                  <li key={c} className="rounded-full border border-line px-2.5 py-1 text-xs text-mute">
                    {c}
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex flex-wrap gap-3 pt-6">
                <Link href={`/projects/${p.slug}`} className="inline-flex items-center gap-2 rounded-full bg-paper px-4 py-2 text-sm font-medium text-ink">
                  View project <span aria-hidden>→</span>
                </Link>
                <Link href={p.appPath} className="inline-flex items-center gap-2 rounded-full border border-line-strong px-4 py-2 text-sm transition-colors hover:border-[var(--accent)]">
                  Open app
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
    </div>
  );
}
