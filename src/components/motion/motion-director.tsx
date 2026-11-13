"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Progressive enhancement for server-rendered markup:
 *   [data-reveal]            fade + rise when entering the viewport (batched)
 *   [data-reveal-lines]      children with [data-line] rise from a mask, staggered
 *   [data-parallax="0.2"]    scroll-linked vertical drift
 *   [data-image-reveal]      clip-path wipe
 * Content is fully visible without JavaScript; styles are only applied once JS runs,
 * and nothing animates for reduced-motion users.
 */
export function MotionDirector() {
  const pathname = usePathname();

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const reveals = gsap.utils.toArray<HTMLElement>("[data-reveal]");
      // Opacity (not autoAlpha/visibility) keeps unrevealed content in the accessibility tree.
      gsap.set(reveals, { opacity: 0, y: 28 });
      ScrollTrigger.batch(reveals, {
        start: "top 88%",
        once: true,
        onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, overwrite: true }),
      });

      for (const group of gsap.utils.toArray<HTMLElement>("[data-reveal-lines]")) {
        const lines = group.querySelectorAll<HTMLElement>("[data-line]");
        gsap.set(lines, { yPercent: 110 });
        ScrollTrigger.create({
          trigger: group,
          start: "top 85%",
          once: true,
          onEnter: () => gsap.to(lines, { yPercent: 0, duration: 1.2, ease: "expo.out", stagger: 0.09 }),
        });
      }

      for (const el of gsap.utils.toArray<HTMLElement>("[data-parallax]")) {
        const speed = Number(el.dataset.parallax ?? 0.15);
        gsap.to(el, { yPercent: -100 * speed, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
      }

      for (const el of gsap.utils.toArray<HTMLElement>("[data-image-reveal]")) {
        gsap.fromTo(
          el,
          { clipPath: "inset(100% 0% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "expo.inOut", scrollTrigger: { trigger: el, start: "top 85%", once: true } },
        );
      }
      ScrollTrigger.refresh();
    });
    return () => mm.revert();
  }, [pathname]);

  return null;
}
