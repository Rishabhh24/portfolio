"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { bio } from "@/data/site";

type Seg = { t?: string; chip?: string; pill?: string; tone?: string };

const ROT = [-3, 2, -2, 2.5, -1.5];

function Segs({ segs, line }: { segs: readonly Seg[]; line: number }) {
  return (
    <>
      {segs.map((s, k) => {
        if (s.chip) return <span key={k} className="chip" style={{ ["--cr" as string]: `${ROT[k % 5]}deg` }}>{s.chip}</span>;
        if (s.pill)
          return (
            <span
              key={k}
              className={`vt ${s.tone === "outline" ? "outline" : `on ${s.tone}`}`}
              style={{ ["--vr" as string]: `${ROT[(line + k) % 5]}deg` }}
            >
              {s.pill}
            </span>
          );
        return <span key={k}>{s.t}</span>;
      })}
    </>
  );
}

export default function Bio() {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const lines = Array.from(el.querySelectorAll<HTMLElement>(".ln"));
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top 78%",
      end: "bottom 45%",
      onUpdate: (self) => {
        const n = Math.round(self.progress * lines.length + 0.35);
        lines.forEach((l, i) => l.classList.toggle("lit", i < n));
      },
    });
    return () => st.kill();
  }, []);

  return (
    <section data-bg="#ffffff" className="panel p-intro center" id="intro" aria-label="About in one sentence">
      <div className="wrap">
        <h2 className="disp bio split" ref={ref} data-reveal>
          <span className="ln lead" style={{ ["--l" as string]: 0 }}>
            <Segs segs={bio.lead} line={0} />
          </span>
          {bio.lines.map((segs, i) => (
            <span key={i} className="ln" style={{ ["--l" as string]: i + 1 }}>
              <Segs segs={segs} line={i + 1} />
            </span>
          ))}
        </h2>
      </div>
    </section>
  );
}
