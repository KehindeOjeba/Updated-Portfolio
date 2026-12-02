"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { profile } from "@/config/profile";

gsap.registerPlugin(ScrollTrigger);

function LocalClock({ timeZone }: { timeZone: string }) {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [timeZone]);
  return (
    <span className="tabular-nums" suppressHydrationWarning>
      {time ?? "--:--:--"}
    </span>
  );
}

// const RING_TEXT = `${profile.role} ✦ ${profile.location} ✦ Building since 2020 ✦ `.toUpperCase();

/**
 * The name, set twice in exactly the same place: once filled *behind* the
 * cut-out portrait and once as a hairline outline *in front of* it, so the
 * letters appear to pass behind the subject while their contour stays visible.
 */
function NameLayer({ front = false }: { front?: boolean }) {
  return (
    <div
      aria-hidden
      data-word
      className={`pointer-events-none absolute inset-x-0 top-[var(--word-top)] flex justify-center ${
        front ? "z-20 text-transparent [-webkit-text-stroke:1px_rgb(239_233_221_/_0.5)]" : "z-0 text-paper"
      }`}
    >
      <span className="display flex overflow-hidden pb-[0.04em] text-[length:var(--word-size)] leading-[0.82] tracking-[-0.05em]">
        {profile.name.split("").map((l, i) => (
          <span key={i} data-letter data-i={i} className="inline-block">
            {l}
          </span>
        ))}
      </span>
    </div>
  );
}

/**
 * Studio-cover hero. Layers, back to front: spotlight → filled name → halo ring →
 * portrait cut-out → outlined name + italic surname → copy. Pointer movement
 * gives each layer a different depth; scrolling drifts them apart. Fully
 * readable without JavaScript and static for reduced-motion users.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(el);
      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      tl.from(q("[data-spot]"), { opacity: 0, scale: 0.7, duration: 2.6 }, 0)
        .from(q("[data-letter]"), { yPercent: 108, duration: 1.7, stagger: (_i: number, t: Element) => Number((t as HTMLElement).dataset.i) * 0.07 }, 0.1)
        .from(q("[data-portrait]"), { opacity: 0, yPercent: 7, filter: "blur(16px)", duration: 2.2 }, 0.35)
        .from(q("[data-ring]"), { opacity: 0, scale: 0.55, rotate: -60, duration: 2.4 }, 0.7)
        .from(q("[data-surname]"), { opacity: 0, x: 40, duration: 1.6 }, 0.9)
        .from(q("[data-meta]"), { opacity: 0, y: 14, duration: 1.1, stagger: 0.05 }, 0.9);

      // Scroll: the composition separates as the hero leaves the viewport.
      const st = { trigger: el, start: "top top", end: "bottom top", scrub: true } as const;
      gsap.to(q("[data-word]"), { yPercent: -45, ease: "none", scrollTrigger: st });
      gsap.to(q("[data-portrait]"), { yPercent: 10, scale: 0.94, ease: "none", scrollTrigger: st });
      gsap.to(q("[data-ring]"), { yPercent: -30, scale: 1.2, opacity: 0.2, ease: "none", scrollTrigger: st });
      gsap.to(q("[data-surname]"), { xPercent: 25, ease: "none", scrollTrigger: st });
      gsap.to(q("[data-copy]"), { opacity: 0, y: -40, ease: "none", scrollTrigger: { ...st, end: "45% top" } });

      // Pointer depth (fine pointers only).
      if (!window.matchMedia("(pointer: fine)").matches) return;
      const layer = (sel: string, dx: number, dy: number) => ({
        x: gsap.quickTo(q(sel), "x", { duration: 1.2, ease: "power3.out" }),
        y: gsap.quickTo(q(sel), "y", { duration: 1.2, ease: "power3.out" }),
        dx,
        dy,
      });
      const layers = [layer("[data-word]", -18, -10), layer("[data-portrait]", 10, 6), layer("[data-ring]", 6, 4), layer("[data-spot]", -40, -24), layer("[data-surname]", 30, 12)];
      const onMove = (e: PointerEvent) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        for (const l of layers) {
          l.x(nx * l.dx * 2);
          l.y(ny * l.dy * 2);
        }
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      return () => window.removeEventListener("pointermove", onMove);
    });
    return () => mm.revert();
  }, []);

  return (
    <section
      ref={root}
      aria-labelledby="hero-title"
      className="grain relative isolate overflow-hidden [--surname-y:0.62] [--word-size:31vw] [--word-top:41svh] md:[--surname-y:0.76] md:min-h-[100svh] md:[--word-size:min(26vw,44svh)] md:[--word-top:40svh]"
    >
      {/* Studio backdrop: a warm key light that echoes the photo's grey seamless. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-[42%] h-[150svh] w-[150svh] -translate-x-1/2 -translate-y-1/2">
          <div
            data-spot
            className="size-full rounded-full"
            style={{ background: "radial-gradient(closest-side, rgba(133,122,106,0.62), rgba(84,76,66,0.32) 42%, rgba(40,36,31,0.12) 64%, transparent 78%)" }}
          />
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[35%] bg-gradient-to-t from-ink via-ink/60 to-transparent" />
        <div className="absolute inset-0 opacity-[0.06] [mask-image:linear-gradient(to_bottom,black_40%,transparent)] [background-image:linear-gradient(to_right,#efe9dd_1px,transparent_1px)] [background-size:calc(100%/12)_100%]" />
      </div>

      {/* Stage */}
      <div className="relative h-[86svh] md:absolute md:inset-0 md:h-auto">
        <NameLayer />

        <div className="absolute bottom-0 left-1/2 z-10 h-[70svh] -translate-x-1/2 md:h-[90svh]" style={{ aspectRatio: "843 / 1488" }}>
          {/* Halo ring, centred horizontally on the page at head height */}
          {/* <div className="absolute left-1/2 top-[17%] z-0 aspect-square w-[78%] -translate-x-1/2 -translate-y-1/2">
            <div data-ring className="size-full">
              <svg viewBox="0 0 400 400" className="size-full animate-[spin_60s_linear_infinite]" aria-hidden>
                <defs>
                  <path id="hero-ring" d="M200,200 m-172,0 a172,172 0 1,1 344,0 a172,172 0 1,1 -344,0" />
                </defs>
                <circle cx="200" cy="200" r="197" fill="none" stroke="rgb(227 168 87 / 0.45)" strokeWidth="0.6" />
                <circle cx="200" cy="200" r="156" fill="none" stroke="rgb(239 233 221 / 0.22)" strokeWidth="6" strokeDasharray="0.6 7.6" />
                <text className="fill-ember font-mono" fontSize="10.5" letterSpacing="3">
                  <textPath href="#hero-ring" textLength="1080" lengthAdjust="spacing">
                    {RING_TEXT}
                  </textPath>
                </text>
              </svg>
            </div>
          </div> */}
          <div data-portrait className="relative z-10 size-full">
            <Image
              src={profile.photo ?? "/images/kehinde-portrait.png"}
              alt={profile.photoAlt}
              fill
              priority
              sizes="(min-width: 768px) 560px, 70vw"
              className="object-contain object-bottom [mask-image:linear-gradient(to_bottom,black_70%,transparent_99%)]"
            />
          </div>
        </div>

        <NameLayer front />

        <p
          aria-hidden
          data-surname
          className="display pointer-events-none absolute right-[7vw] top-[calc(var(--word-top)+var(--word-size)*var(--surname-y))] z-20 text-[length:calc(var(--word-size)*0.34)] italic leading-none text-ember"
        >
          Ojeba
        </p>
      </div>

      {/* Edge marks (desktop) */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-5 z-30 hidden items-center md:flex">
        <span data-meta className="label-mono [writing-mode:vertical-rl] rotate-180">
          Portfolio — MMXXVI
        </span>
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-5 z-30 hidden items-center md:flex">
        <span data-meta className="label-mono flex items-center gap-3 [writing-mode:vertical-rl]">
          Scroll <span className="inline-block h-12 w-px animate-pulse bg-ember" />
        </span>
      </div>

      {/* Top meta */}
      <div className="absolute inset-x-0 top-20 z-30 px-5 md:px-14">
        <div className="mx-auto flex max-w-[1600px] justify-between gap-6 font-mono text-[11px] uppercase tracking-[0.14em] text-mute">
          <span data-meta className="flex items-center gap-2">
            <span className="inline-block size-1.5 animate-pulse rounded-full bg-ember" aria-hidden />
            {profile.availability}
          </span>
          <span data-meta>
            <span className="hidden sm:inline">6.52° N 3.38° E · </span>Lagos <LocalClock timeZone={profile.timeZone} />
          </span>
        </div>
      </div>

      {/* Copy */}
      <div data-copy className="relative z-30 -mt-16 px-5 pb-10 md:absolute md:inset-x-0 md:bottom-0 md:mt-0 md:px-14 md:pb-10">
        <div className="mx-auto grid max-w-[1600px] gap-8 md:grid-cols-12 md:items-end">
          <div className="md:col-span-4" data-meta>
            <h1 id="hero-title" className="display text-4xl md:text-5xl">
              Kehinde <em className="text-ember">Ojeba</em>
            </h1>
            <p className="label-mono mt-3 text-paper-2">{profile.role}</p>
          </div>
          <p data-meta className="text-balance text-base leading-relaxed text-paper-2 md:col-span-4 md:col-start-5 md:text-center">
            {profile.tagline}
          </p>
          <div data-meta className="flex flex-wrap gap-3 md:col-span-4 md:justify-end">
            <Link href="/#work" className="group inline-flex items-center gap-3 rounded-full bg-paper px-6 py-3 text-sm font-medium text-ink transition-transform hover:-translate-y-0.5">
              See the work
              <span aria-hidden className="transition-transform group-hover:translate-x-1">
                →
              </span>
            </Link>
            {profile.cvPath ? (
              <a
                href={profile.cvPath}
                download
                className="inline-flex items-center gap-3 rounded-full border border-line-strong bg-ink/40 px-6 py-3 text-sm backdrop-blur transition-colors hover:border-paper"
              >
                Download CV
                <span aria-hidden>↓</span>
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
