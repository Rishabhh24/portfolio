"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { process } from "@/data/site";
import { split } from "@/lib/split";

const BOXES = [
  { l: "12%", t: "38%", w: "11%", h: "40%", c: "#22c55e", label: "hardhat 0.94", d: ".1s" },
  { l: "33%", t: "40%", w: "11%", h: "38%", c: "#ef4444", label: "no_helmet 0.82", d: ".25s" },
  { l: "56%", t: "37%", w: "11%", h: "41%", c: "#22c55e", label: "vest 0.91", d: ".4s" },
  { l: "76%", t: "41%", w: "11%", h: "37%", c: "#f59e0b", label: "no_vest 0.78", d: ".55s" },
];
const WORKERS = [
  { l: "13%", hat: "#facc15", vest: "#f97316" },
  { l: "34%", hat: "transparent", vest: "#f97316" },
  { l: "57%", hat: "#f8fafc", vest: "#84cc16" },
  { l: "77%", hat: "#facc15", vest: "#64748b" },
];
const CLASS_BARS = [92, 80, 74, 66, 58, 41, 30, 22, 16, 12];

function Cam({ live }: { live?: boolean }) {
  return (
    <div className="cam">
      <div className="scaff" />
      {WORKERS.map((w) => (
        <div key={w.l} className="worker" style={{ left: w.l, ["--hat" as string]: w.hat, ["--vest" as string]: w.vest }}>
          <span className="hat" />
        </div>
      ))}
      {BOXES.map((b) => (
        <div key={b.l} className="bbox" style={{ left: b.l, top: b.t, width: b.w, height: b.h, ["--c" as string]: b.c, ["--d" as string]: b.d }}>
          <span>{b.label}</span>
        </div>
      ))}
      <span className={`tag${live ? " rec" : ""}`}>{live ? "LIVE · CPU · cam-03" : "sample frame · hand-annotated"}</span>
    </div>
  );
}

function Curve({ d, color, dash, w = 2.5 }: { d: string; color: string; dash?: boolean; w?: number }) {
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      pathLength={1}
      className="draw"
      strokeDasharray={dash ? "0.012 0.012" : undefined}
      style={dash ? { strokeDashoffset: 0 } : undefined}
    />
  );
}

export default function Process() {
  const track = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [epoch, setEpoch] = useState(0);
  const N = process.steps.length;

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const bars = Array.from(el.querySelectorAll<HTMLElement>(".bar b"));
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        const p = self.progress * N;
        const i = Math.min(N - 1, Math.floor(p));
        setStep((s) => (s === i ? s : i));
        bars.forEach((b, k) => b.style.setProperty("--p", String(Math.min(1, Math.max(0, p - k)))));
        if (i === 1) setEpoch(Math.round(Math.min(1, (p - 1) * 1.4) * 50));
        else if (i > 1) setEpoch(50);
      },
    });
    return () => st.kill();
  }, [N]);

  const goTo = (i: number) => {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const range = el.offsetHeight - window.innerHeight;
    const y = top + (range * (i + 0.15)) / N;
    if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  const badge = ["37k labels", `epoch ${epoch}/50`, "conf ≥ 0.75", "~75 ms / frame", "schema ✓"][step];

  return (
    <section data-bg="#eef0ff" className="panel p-process" id="process" aria-label="How I build: the thesis pipeline">
      <div className="craft-track" ref={track}>
        <div className="craft-pin">
          <h2 className="disp h2 craft-h split">
            <svg className="ico" viewBox="0 0 64 48" aria-hidden="true">
              <rect x="10" y="3" width="44" height="30" rx="4" fill="#fff" stroke="#141414" strokeWidth="3" />
              <rect x="15" y="8" width="34" height="20" rx="2" fill="#1f3dff" />
              <path d="M19 22l7-6 5 4 7-8 7 6" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M3 39h58l-5 6H8z" fill="#141414" />
            </svg>
            <span>
              {split(
                <>
                  {process.titleA}
                  <br />
                  <span className="g">{process.titleB}</span> {process.titleC}
                </>,
              )}
            </span>
          </h2>

          <div className="steps" role="tablist" aria-label="Pipeline steps">
            {process.steps.map((s, i) => (
              <span key={s.key} style={{ display: "contents" }}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={i === step}
                  className={`si${i === step ? " on" : ""}${i < step ? " done" : ""}`}
                  onClick={() => goTo(i)}
                >
                  <span className="n">0{i + 1}</span>
                  {s.label}
                </button>
                {i < N - 1 && (
                  <span className="bar" aria-hidden="true">
                    <b />
                  </span>
                )}
              </span>
            ))}
          </div>

          <div className="cframe">
            <div className="fchrome">
              <b />
              <b />
              <b />
              <span>{process.frameTitle}</span>
              <em className="fbadge" style={{ fontStyle: "normal" }}>{badge}</em>
            </div>
            <div className="fbody">
              {/* 01 data */}
              <div className={`scr${step === 0 ? " on" : ""}`} aria-hidden={step !== 0}>
                <div className="sc-grid">
                  <Cam />
                  <div className="side">
                    <div className="stat">
                      <small>annotations</small>
                      <strong>37,000</strong>
                    </div>
                    <div className="stat">
                      <small>10 classes · balance check</small>
                      <div className="bars">
                        {CLASS_BARS.map((h, k) => (
                          <i key={k} className={h < 25 ? "lo" : undefined} style={{ ["--h" as string]: `${h}%` }} />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 02 train */}
              <div className={`scr${step === 1 ? " on" : ""}`} aria-hidden={step !== 1}>
                <div className="sc-grid">
                  <div className="chart">
                    <h4>
                      Training · YOLOv8n ← COCO <small>epoch {epoch} / 50</small>
                    </h4>
                    <svg viewBox="0 0 400 200" preserveAspectRatio="none">
                      {[40, 80, 120, 160].map((y) => (
                        <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="#eceff8" />
                      ))}
                      <Curve d="M0 30 C 40 110, 90 140, 160 158 S 300 176, 400 181" color="#1f3dff" />
                      <Curve d="M0 40 C 50 112, 100 140, 170 152 S 300 166, 400 170" color="#a5b0ff" />
                      <Curve d="M0 190 C 60 150, 110 92, 190 72 S 320 52, 400 46" color="#16a34a" />
                      <text x="398" y="40" textAnchor="end" fontSize="11" fill="#16a34a" fontFamily="var(--mono)">mAP@50</text>
                      <text x="398" y="196" textAnchor="end" fontSize="11" fill="#1f3dff" fontFamily="var(--mono)">train / val loss</text>
                    </svg>
                  </div>
                  <div className="side">
                    <div className="stat">
                      <small>epochs</small>
                      <strong>{epoch}</strong>
                    </div>
                    <div className="stat">
                      <small>recipe</small>
                      <p style={{ margin: "8px 0 0", fontSize: 14, lineHeight: 1.5 }}>
                        Transfer learning from COCO · mosaic + HSV augmentation · beat the from-scratch baseline
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 03 evaluate */}
              <div className={`scr${step === 2 ? " on" : ""}`} aria-hidden={step !== 2}>
                <div className="sc-grid">
                  <div className="chart">
                    <h4>
                      F1 vs confidence <small>threshold = 0.75</small>
                    </h4>
                    <svg viewBox="0 0 400 200" preserveAspectRatio="none">
                      {[40, 80, 120, 160].map((y) => (
                        <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="#eceff8" />
                      ))}
                      <Curve d="M0 170 C 60 70, 120 46, 200 40 S 300 56, 340 96 S 390 180, 400 190" color="#1f3dff" w={3} />
                      <line x1="300" x2="300" y1="10" y2="196" stroke="#141414" strokeDasharray="4 4" />
                      <circle cx="300" cy="58" r="6" fill="#fff" stroke="#141414" strokeWidth="2.5" />
                      <text x="306" y="22" fontSize="11" fontFamily="var(--mono)" fill="#141414">0.75 · fewer false alarms</text>
                    </svg>
                  </div>
                  <div className="side" style={{ justifyContent: "center", gap: 18 }}>
                    {process.metrics.map((m, k) => (
                      <div key={m.k} className="meter" style={{ ["--v" as string]: m.v, ["--d" as string]: `${k * 0.15}s` }}>
                        <span>{m.k}</span>
                        <span className="tr">
                          <b />
                        </span>
                        <em>{m.v}%</em>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* 04 deploy */}
              <div className={`scr${step === 3 ? " on" : ""}`} aria-hidden={step !== 3}>
                <div className="sc-grid">
                  <div style={{ display: "grid", gridTemplateRows: "1fr auto", gap: 10, minHeight: 0 }}>
                    <Cam live />
                    <div className="ticks" aria-hidden="true">
                      {Array.from({ length: 48 }, (_, k) => (
                        <i key={k} className={k > 18 && k < 27 ? "hit" : undefined} />
                      ))}
                    </div>
                  </div>
                  <div className="side">
                    <h4>
                      Per-frame → events <small>dedup</small>
                    </h4>
                    <div className="feed">
                      {[1203, 1204, 1205, 1206, 1207].map((f, k) => (
                        <div key={f} className={`row${k > 0 ? " dup" : ""}`} style={{ ["--d" as string]: `${k * 0.12}s` }}>
                          <span>f{f} no_helmet</span>
                          <span>0.8{k}</span>
                        </div>
                      ))}
                      <div className="row ev" style={{ ["--d" as string]: ".75s" }}>
                        <span>EVENT #12 · evidence_1203.jpg</span>
                      </div>
                    </div>
                    <div className="stat" style={{ marginTop: "auto" }}>
                      <small>CPU only, no GPU</small>
                      <strong>~75 ms</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* 05 report */}
              <div className={`scr${step === 4 ? " on" : ""}`} aria-hidden={step !== 4}>
                <div className="sc-grid">
                  <div className="report">
                    <h5>
                      Shift summary · Site B, day shift
                      <span className="stamp pla gr">schema ✓ valid</span>
                    </h5>
                    <p className="typed" style={{ ["--d" as string]: ".1s" }}>
                      3 violation events this shift, down from 7 yesterday. <span className="cite">evt #10–12</span>
                    </p>
                    <p className="typed" style={{ ["--d" as string]: ".5s" }}>
                      Missing hard hats near the scaffold on cam-03 account for 2 of 3. <span className="cite">evidence_1203.jpg</span>
                    </p>
                    <p className="typed" style={{ ["--d" as string]: ".9s" }}>
                      Suggested: a quick toolbox talk at the north scaffold before 9:00. <span className="cite">trend · 3 days</span>
                    </p>
                    <small style={{ color: "var(--muted)", fontSize: 12 }}>Illustrative report. Format matches the real system, events are sample data.</small>
                  </div>
                  <div className="json">
                    {[
                      <>{"{"}</>,
                      <>&nbsp;&nbsp;<span className="k">&quot;event_id&quot;</span>: <span className="n">12</span>,</>,
                      <>&nbsp;&nbsp;<span className="k">&quot;class&quot;</span>: <span className="s">&quot;no_helmet&quot;</span>,</>,
                      <>&nbsp;&nbsp;<span className="k">&quot;confidence&quot;</span>: <span className="n">0.82</span>,</>,
                      <>&nbsp;&nbsp;<span className="k">&quot;camera&quot;</span>: <span className="s">&quot;cam-03&quot;</span>,</>,
                      <>&nbsp;&nbsp;<span className="k">&quot;ts&quot;</span>: <span className="s">&quot;08:41:07&quot;</span>,</>,
                      <>&nbsp;&nbsp;<span className="k">&quot;evidence&quot;</span>: <span className="s">&quot;evidence_1203.jpg&quot;</span></>,
                      <>{"}"}</>,
                    ].map((ln, k) => (
                      <span key={k} className="ln" style={{ ["--k" as string]: k }}>
                        {ln}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className="craft-cap" aria-live="polite" dangerouslySetInnerHTML={{ __html: process.steps[step].caption }} />
        </div>
      </div>
    </section>
  );
}
