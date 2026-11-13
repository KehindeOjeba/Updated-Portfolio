"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { profile } from "@/config/profile";

gsap.registerPlugin(ScrollTrigger);

const BEFORE = "I build";
const AFTER =
  "the software people lean on at work — the teller screen at the counter, the queue that decides who is next, the booking that has to exist when the customer walks in. Calm under load, quick to answer, never surprising.";

/** Facts taken from the CV; nothing here is an estimate. */
const FACTS = [
  { value: "2020", label: "Shipping production frontends since December" },
  { value: "02", label: "Banks running interfaces I build — UBA & Nova Bank" },
  { value: "01", label: "International client live — Palms Beauty Store, Canada" },
  { value: "02", label: "Complete full-stack systems on this site — Ledgerly & CareFlow" },
];

function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i} data-w className="inline-block whitespace-pre">
          {w}{" "}
        </span>
      ))}
    </>
  );
}

/**
 * A statement that lights up word by word as it scrolls through the viewport.
 * Without JavaScript (or with reduced motion) it is simply fully lit.
 */
export function Manifesto() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(el);
      gsap.fromTo(
        q("[data-w]"),
        { opacity: 0.14 },
        { opacity: 1, ease: "none", stagger: 0.1, scrollTrigger: { trigger: q("[data-statement]")[0], start: "top 78%", end: "bottom 45%", scrub: true } },
      );
      gsap.from(q("[data-pill]"), { width: 0, duration: 1.4, ease: "expo.inOut", scrollTrigger: { trigger: el, start: "top 75%", once: true } });
      gsap.from(q("[data-fact]"), { opacity: 0, y: 40, duration: 1.2, ease: "expo.out", stagger: 0.1, scrollTrigger: { trigger: q("[data-facts]")[0], start: "top 85%", once: true } });
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} aria-labelledby="statement-title" className="relative px-5 py-28 md:px-14 md:py-44">
      <h2 id="statement-title" className="sr-only">
        What I build
      </h2>
      <div className="mx-auto max-w-[1600px]">
        <p className="label-mono mb-10 flex items-center gap-3">
          <span className="text-ember">✦</span> Statement
        </p>
        <p data-statement className="display max-w-[22ch] text-[clamp(2.4rem,6.2vw,6.4rem)] leading-[1.02] md:max-w-none">
          <Words text={BEFORE} />
          <span
            data-pill
            aria-hidden
            className="relative mx-[0.12em] inline-block h-[0.82em] w-[1.9em] overflow-hidden rounded-full bg-[#6f675c] align-[-0.08em]"
          >
            <Image src={profile.secondaryPhoto ?? "/images/kehinde-laugh.png"} alt="" fill sizes="240px" className="object-cover object-[50%_12%]" />
          </span>{" "}
          <Words text={AFTER} />
        </p>

        <dl data-facts className="mt-24 grid grid-cols-2 gap-px overflow-hidden rounded-[3px] border border-line bg-line md:mt-32 md:grid-cols-4">
          {FACTS.map((f) => (
            <div key={f.label} data-fact className="flex flex-col justify-between gap-10 bg-ink p-6 md:p-8">
              <dt className="order-2 max-w-[24ch] text-sm text-mute">{f.label}</dt>
              <dd className="display order-1 text-[clamp(3.5rem,7vw,7rem)] leading-none">
                <span className="text-paper">{f.value.slice(0, -1)}</span>
                <span className="italic text-ember">{f.value.slice(-1)}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
