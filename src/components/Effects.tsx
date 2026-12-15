"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";

declare global {
  interface Window {
    __lenis?: Lenis;
  }
}

/**
 * Page-wide behaviour:
 *  - Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger stays in sync
 *  - `.split`, `.rise`, `[data-reveal]` get `.in` once they enter the viewport
 *  - sections with `data-bg` tint the page background while they're centred
 *  - a stable `--vh` unit that ignores mobile URL-bar resizes
 */
export default function Effects() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const docEl = document.documentElement;

    // stable viewport unit
    let lastW = window.innerWidth;
    const setVh = (force = false) => {
      if (!force && window.innerWidth === lastW && "ontouchstart" in window) return;
      lastW = window.innerWidth;
      docEl.style.setProperty("--vh", `${window.innerHeight / 100}px`);
    };
    setVh(true);
    const onResize = () => setVh();
    window.addEventListener("resize", onResize);

    // smooth scroll
    let lenis: Lenis | undefined;
    const tick = (t: number) => lenis?.raf(t * 1000);
    if (!reduce) {
      lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
      window.__lenis = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    // in-page anchors through Lenis
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href")!;
      const target = id === "#top" ? document.body : document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target as HTMLElement, { offset: id === "#top" ? 0 : -10, duration: 1.6 });
      else (target as HTMLElement).scrollIntoView();
      history.replaceState(null, "", id);
    };
    document.addEventListener("click", onClick);

    // reveal on enter
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.01 },
    );
    document.querySelectorAll(".split, .rise:not(.in), [data-reveal]").forEach((n) => io.observe(n));

    // section background tint
    const bgEls = Array.from(document.querySelectorAll<HTMLElement>("[data-bg]"));
    const bgTriggers = bgEls.map((s) =>
      ScrollTrigger.create({
        trigger: s,
        start: "top 55%",
        end: "bottom 55%",
        onToggle: (self) => {
          if (self.isActive) docEl.style.setProperty("--page-bg", s.dataset.bg!);
        },
      }),
    );

    // fonts and images change layout: refresh triggers once they settle
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener("load", onLoad);

    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", onLoad);
      document.removeEventListener("click", onClick);
      io.disconnect();
      bgTriggers.forEach((t) => t.kill());
      gsap.ticker.remove(tick);
      lenis?.destroy();
      delete window.__lenis;
    };
  }, []);

  return null;
}
