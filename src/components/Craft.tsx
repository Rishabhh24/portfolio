"use client";

import { useEffect, useRef, useState } from "react";
import { craft } from "@/data/site";
import { split } from "@/lib/split";

/** Runs a looping step counter only while the element is on screen. */
function useLoop(n: number, ms: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setI(n - 1);
      return;
    }
    let t: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !t) t = setInterval(() => setI((v) => (v + 1) % n), ms);
      if (!e.isIntersecting && t) {
        clearInterval(t);
        t = undefined;
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      if (t) clearInterval(t);
    };
  }, [n, ms]);
  return [ref, i] as const;
}

function AgentDemo() {
  const steps = [
    ["plan", "find PPE rules for scaffolds"],
    ["tool", "search_docs(“scaffold PPE”)"],
    ["observe", "3 passages · OSHA 1926.451"],
    ["tool", "query_events(cam=03, today)"],
    ["answer", "draft grounded reply"],
  ];
  const [ref, i] = useLoop(steps.length + 2, 1100);
  return (
    <div className="agent" ref={ref}>
      <div className="q">Were the scaffold crews compliant today?</div>
      {steps.map(([k, v], s) => (
        <div key={s} className={`stepline${s === i ? " on" : ""}${s < i ? " done" : ""}`}>
          <b>{k}</b>
          {v}
        </div>
      ))}
      <div className={`a${i >= steps.length ? " on" : ""}`}>2 of 3 events missed hard hats near cam-03. Sources attached.</div>
    </div>
  );
}

function RagDemo() {
  const chunks = [
    { t: "Hard hats are required within 10 ft of overhead work…", s: 0.89 },
    { t: "Cafeteria hours change on public holidays…", s: 0.21 },
    { t: "Hi-vis vests must be worn on all active zones…", s: 0.81 },
    { t: "Parking permits renew every quarter…", s: 0.14 },
  ];
  const [ref, i] = useLoop(3, 1600);
  return (
    <div className="rag" ref={ref}>
      <div className="qbar">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="7" cy="7" r="5" />
          <path d="M11 11l3.5 3.5" />
        </svg>
        What PPE is required on site?
      </div>
      <div className="chunks">
        {chunks.map((c, k) => (
          <div key={k} className={`ch${i > 0 && c.s > 0.5 ? " hit" : ""}`}>
            <span>{c.t}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="sim" style={{ ["--s" as string]: i > 0 ? c.s : 0 }}>
                <b style={{ transition: "width .8s var(--ease)" }} />
              </span>
              <em>{i > 0 ? c.s.toFixed(2) : "—"}</em>
            </span>
          </div>
        ))}
      </div>
      <span className={`kick sm${i === 2 ? "" : ""}`} style={{ alignSelf: "flex-start", opacity: i === 2 ? 1 : 0, transition: "opacity .5s", ["--kr" as string]: "-3deg" }}>
        top_k = 2 · cited ✓
      </span>
    </div>
  );
}

function SchemaDemo() {
  const lines = [
    <>{"{"}</>,
    <>&nbsp;&nbsp;<span className="k">&quot;shift&quot;</span>: <span className="s">&quot;day&quot;</span>,</>,
    <>&nbsp;&nbsp;<span className="k">&quot;violations&quot;</span>: <span className="n">3</span>,</>,
    <>&nbsp;&nbsp;<span className="k">&quot;top_class&quot;</span>: <span className="s">&quot;no_helmet&quot;</span>,</>,
    <>&nbsp;&nbsp;<span className="k">&quot;evidence&quot;</span>: [<span className="s">&quot;evt_10&quot;</span>, <span className="s">&quot;evt_12&quot;</span>],</>,
    <>&nbsp;&nbsp;<span className="k">&quot;summary&quot;</span>: <span className="s">&quot;3 events, down from 7…&quot;</span></>,
    <>{"}"}</>,
  ];
  const [ref, i] = useLoop(5, 1300);
  return (
    <div className="schema" ref={ref}>
      <div className={`json${i > 0 ? " on" : ""}`} style={{ paddingTop: 18 }}>
        {lines.map((l, k) => (
          <span key={k} className="ln" style={{ ["--k" as string]: k }}>
            {l}
          </span>
        ))}
      </div>
      <div style={{ display: "flex", gap: 10, alignItems: "center", opacity: i > 1 ? 1 : 0.25, transition: "opacity .5s" }}>
        <span className="stamp pla gr">ShiftReport ✓ valid</span>
        <span style={{ font: "500 12px var(--mono)", color: "var(--muted)" }}>every field traced to an event</span>
      </div>
    </div>
  );
}

const DETS = [
  { l: "9%", t: "36%", w: "13%", h: "44%", c: 0.94, ok: true, label: "hardhat" },
  { l: "28%", t: "39%", w: "12%", h: "41%", c: 0.82, ok: true, label: "no_helmet" },
  { l: "47%", t: "33%", w: "12%", h: "44%", c: 0.61, ok: false, label: "no_vest" },
  { l: "63%", t: "40%", w: "12%", h: "40%", c: 0.91, ok: true, label: "vest" },
  { l: "80%", t: "38%", w: "12%", h: "42%", c: 0.47, ok: false, label: "person" },
  { l: "40%", t: "10%", w: "16%", h: "20%", c: 0.71, ok: true, label: "crane_load" },
];

function VisionDemo() {
  const [th, setTh] = useState(0.75);
  const kept = DETS.filter((d) => d.c >= th);
  const tp = kept.filter((d) => d.ok).length;
  const totalTrue = DETS.filter((d) => d.ok).length;
  const precision = kept.length ? tp / kept.length : 1;
  const recall = tp / totalTrue;
  return (
    <div className="vis">
      <div className="cam">
        <div className="scaff" />
        {[["10%", "#facc15", "#f97316"], ["29%", "transparent", "#f97316"], ["48%", "#f8fafc", "#94a3b8"], ["64%", "#facc15", "#84cc16"], ["81%", "#facc15", "#64748b"]].map(([l, hat, vest]) => (
          <div key={l} className="worker" style={{ left: l, ["--hat" as string]: hat, ["--vest" as string]: vest }}>
            <span className="hat" />
          </div>
        ))}
        {DETS.map((d) => (
          <div
            key={d.label}
            className={`bbox${d.c < th ? " off" : ""}${!d.ok ? " fp" : ""}`}
            style={{ left: d.l, top: d.t, width: d.w, height: d.h, ["--c" as string]: d.ok ? "#22c55e" : "#ef4444" }}
          >
            <span>
              {d.label} {d.c.toFixed(2)}
            </span>
          </div>
        ))}
      </div>
      <label className="ctrl">
        <span>conf ≥ {th.toFixed(2)}</span>
        <input
          type="range"
          min={0.3}
          max={0.98}
          step={0.01}
          value={th}
          onChange={(e) => setTh(parseFloat(e.target.value))}
          aria-label="Confidence threshold"
        />
        <span className="pr">
          <span>P {Math.round(precision * 100)}%</span>
          <span>R {Math.round(recall * 100)}%</span>
        </span>
      </label>
    </div>
  );
}

const DEMOS: Record<string, () => React.ReactElement> = { agent: AgentDemo, rag: RagDemo, schema: SchemaDemo, vision: VisionDemo };

export default function Craft() {
  return (
    <section data-bg="#ffffff" className="panel p-ai" id="ai" aria-labelledby="ai-h">
      <div className="wrap">
        <div className="sec-head">
          <h2 className="disp h2 split" id="ai-h">
            {split(
              <>
                {craft.titleA}
                <br />
                <span className="g">{craft.titleB}</span>
              </>,
            )}
          </h2>
          <p className="rise">{craft.intro}</p>
        </div>

        <div className="aig">
          {craft.cards.map((c, i) => {
            const Demo = DEMOS[c.id];
            return (
              <article key={c.id} className="aic rise" style={{ ["--rd" as string]: `${(i % 2) * 0.06}s` }}>
                <div className="ai-st">
                  <span className="kick sm" style={{ ["--kr" as string]: `${[-2, 3, -3, 2][i]}deg` }}>
                    {c.tag}
                  </span>
                  <Demo />
                </div>
                <div className="cap">
                  <div>
                    <h3>{c.title}</h3>
                    <p>{c.text}</p>
                  </div>
                  <small>0{i + 1}</small>
                </div>
              </article>
            );
          })}
        </div>

        <div className="ai-rules">
          {craft.rules.map((r, i) => (
            <article key={r.title} className="lp rise" style={{ ["--rd" as string]: `${i * 0.06}s` }}>
              <span className="kick sm" style={{ ["--kr" as string]: `${[-3, 2, -2][i]}deg` }}>
                {r.tag}
              </span>
              <h3>{r.title}</h3>
              <p>{r.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
