"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { hero, site } from "@/data/site";
import { split } from "@/lib/split";
import { ParticleText, type Box } from "@/lib/particles";

// hand-placed slots for the floating glyphs (% of the viewport), kept clear of
// the headline; the radial mask fades anything that drifts behind the name
const SLOTS: [number, number][] = [
  [9, 22], [88, 20], [14, 40], [84, 38], [36, 83], [64, 83], [17, 68], [80, 66],
  [8, 82], [90, 80], [24, 90], [72, 92], [20, 12], [78, 11], [4, 34], [96, 36], [12, 94], [86, 94],
];
const GLYPH_POS = hero.glyphs.map((g, i) => ({
  g,
  left: SLOTS[i % SLOTS.length][0],
  top: SLOTS[i % SLOTS.length][1],
  rot: ((i * 5) % 9) - 4,
  d: -((i * 0.7) % 9),
}));

const INK: [number, number, number] = [20, 20, 20]; // --ink #141414
const BRAND: [number, number, number] = [31, 61, 255]; // --brand #1f3dff

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current;
    const wrap = nameRef.current;
    const canvas = canvasRef.current;
    if (!el || !wrap || !canvas) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let engine: ParticleText | undefined;
    let cancelled = false;

    // place the greeting pill and the handwritten note around the rendered name
    const onLayout = (b: Box) => {
      wrap.style.setProperty("--x0", `${b.x0}px`);
      wrap.style.setProperty("--y0", `${b.y0}px`);
      wrap.style.setProperty("--x1", `${b.x1}px`);
      wrap.style.setProperty("--y1", `${b.y1}px`);
      wrap.dataset.lines = String(b.lines);
      wrap.classList.add("ready");
    };

    // sample the name in the real display face, so wait until it has loaded
    const probe = el.querySelector("h1") as HTMLElement;
    const family = getComputedStyle(probe).fontFamily;
    const weight = 720;
    document.fonts
      .load(`${weight} 100px ${family}`)
      .catch(() => undefined)
      .then(() => {
        if (cancelled) return;
        engine = new ParticleText(canvas, { text: site.name, family, weight, ink: INK, accent: BRAND, still: reduce, onLayout });
      });

    const ctx = gsap.context(() => {
      if (reduce) return;
      // the sheet slides up over the pinned hero: the copy lifts away and the
      // name drifts apart into loose dots; scrolling back reforms it
      const tl = gsap.timeline({ defaults: { ease: "none" } });
      tl.to(".copy-a", { y: -70, opacity: 0, filter: "blur(8px)", ease: "power1.in", duration: 0.6 }, 0);
      tl.to(".hero-hi, .hero-hand, .hint", { y: -30, opacity: 0, ease: "power1.in", duration: 0.35 }, 0);
      tl.to(".glyphs", { opacity: 0.3, duration: 1 }, 0);
      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.6,
        animation: tl,
        onUpdate: (self) => engine?.setScatter(self.progress),
      });
    }, el);

    return () => {
      cancelled = true;
      engine?.dispose();
      ctx.revert();
    };
  }, []);

  return (
    <section className="hero" id="top" ref={root} aria-label="Introduction">
      <div className="pin">
        <div className="glyphs" aria-hidden="true">
          {GLYPH_POS.map((p) => (
            <span key={p.g} style={{ left: `${p.left}%`, top: `${p.top}%`, ["--r" as string]: `${p.rot}deg`, ["--d" as string]: `${p.d}s` }}>
              {p.g}
            </span>
          ))}
        </div>

        <div className="copy copy-a">
          <h1 className="disp split">
            {split(
              <>
                {hero.titleA}
                <br />
                <span className="g">{hero.titleB}</span>
              </>,
            )}
          </h1>
          <p className="rise in" style={{ ["--rd" as string]: ".5s" }}>{hero.sub}</p>
        </div>

        <div className="hero-name" ref={nameRef}>
          <p className="sr-only">{site.name}</p>
          <canvas ref={canvasRef} aria-hidden="true" />
          <div className="hero-hand" aria-hidden="true">
            {hero.hand[0]}
            <br />
            {hero.hand[1]}
            <svg viewBox="0 0 108 44" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6c10 22 40 32 92 26" />
              <path d="M88 24l10 8-12 6" />
            </svg>
          </div>
          <span className="hero-hi">
            {hero.hi}
            <i className="live" aria-hidden="true" />
          </span>
        </div>

        <div className="hint" aria-hidden="true">
          {hero.hint}
          <i />
        </div>
      </div>
    </section>
  );
}
