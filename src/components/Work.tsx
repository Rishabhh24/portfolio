"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { work, site, type Project } from "@/data/site";
import { split } from "@/lib/split";
import { useDemoPreview, muxPlayer, muxStill } from "./DemoPreview";

type Preview = ReturnType<typeof useDemoPreview>["pv"];

const FLOAT_POS = [
  { left: "3%", top: "6%", kr: -5 },
  { right: "4%", top: "5%", kr: 4 },
  { left: "1.5%", top: "44%", kr: 4 },
  { right: "2%", top: "40%", kr: -4 },
  { left: "4%", bottom: "6%", kr: -3 },
  { right: "5%", bottom: "5%", kr: 5 },
  { left: "40%", top: "1.6%", kr: 3 },
  { left: "46%", bottom: "1.4%", kr: -3 },
];

const Arrow = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" className="arr" aria-hidden="true">
    <path d="M2 8h11M9 4l4 4-4 4" />
  </svg>
);

function Card({ p, big, onOpen, pv }: { p: Project; big?: boolean; onOpen: (p: Project) => void; pv: Preview }) {
  const demo = p.video
    ? {
        onPointerEnter: (e: PointerEvent<HTMLElement>) => pv.enter(e.currentTarget, p.video!, e),
        onPointerMove: (e: PointerEvent<HTMLElement>) => pv.move(e.currentTarget, e),
        onPointerLeave: (e: PointerEvent<HTMLElement>) => pv.leave(e.currentTarget),
      }
    : {};
  const body = (
    <>
      <div className="top">
        <span className="kick sm" style={{ ["--kr" as string]: "-2deg" }}>
          {p.kicker}
        </span>
        <span className="per">{p.period}</span>
      </div>
      <h3>{p.title}</h3>
      <p>{p.summary}</p>
      {p.stats && (
        <div className="stats">
          {p.stats.map((s) => (
            <div key={s.k}>
              <strong>{s.v}</strong>
              <small>{s.k}</small>
            </div>
          ))}
        </div>
      )}
      <div className="chips">
        {p.stack.map((s) => (
          <span key={s}>{s}</span>
        ))}
      </div>
      <span className="more">
        Read the case study <Arrow />
      </span>
    </>
  );
  return (
    <button type="button" className={`pc rise${big ? " big" : ""}`} onClick={() => onOpen(p)} aria-haspopup="dialog" {...demo}>
      {big && p.pipeline ? (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>{body}</div>
          <div className="pipe" aria-label="Pipeline">
            <div className="hd">
              <span>pipeline</span>
              <span>{p.badge}</span>
            </div>
            {p.pipeline.map((s, i) => (
              <span key={s} style={{ display: "contents" }}>
                <span>{s}</span>
                {i < p.pipeline!.length - 1 && <i>→</i>}
              </span>
            ))}
          </div>
        </>
      ) : (
        body
      )}
    </button>
  );
}

export default function Work() {
  const [open, setOpen] = useState<Project | null>(null);
  const [visible, setVisible] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const { pv, layer } = useDemoPreview();
  const videoIds = work.projects.flatMap((p) => (p.video ? [p.video] : []));

  const show = useCallback((p: Project) => {
    pv.hide();
    lastFocus.current = document.activeElement as HTMLElement;
    setOpen(p);
    requestAnimationFrame(() => setVisible(true));
    document.body.classList.add("lock");
    window.__lenis?.stop();
  }, [pv]);
  const hide = useCallback(() => {
    setVisible(false);
    document.body.classList.remove("lock");
    window.__lenis?.start();
    lastFocus.current?.focus();
  }, []);

  useEffect(() => {
    if (!visible) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && hide();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, hide]);

  const [first, ...rest] = work.projects;

  return (
    <section data-bg="#ffffff" className="panel p-work" id="work" aria-labelledby="work-h">
      <div className="work-head">
        <h2 className="disp h2 split" id="work-h">
          {split(
            <>
              {work.titleA} <span className="g">{work.titleB}</span>
            </>,
          )}
        </h2>
        <p className="rise">{work.intro}</p>
      </div>

      <div
        className="wl"
        ref={(el) => {
          pv.host = el;
        }}
      >
        <div className="wl-stage">
          {work.floating.map((f, i) => {
            const { kr, ...pos } = FLOAT_POS[i % FLOAT_POS.length];
            return (
              <span key={f} className="wl-b" aria-hidden="true" style={{ ...pos, ["--kr" as string]: `${kr}deg`, ["--d" as string]: `${i * 0.7}s` }}>
                {f}
              </span>
            );
          })}
          <div className="pj" onPointerEnter={(e) => pv.warm(videoIds, e)}>
            <Card p={first} big onOpen={show} pv={pv} />
            {rest.map((p) => (
              <Card key={p.id} p={p} onOpen={show} pv={pv} />
            ))}
          </div>
        </div>
        {layer}
      </div>

      <div className={`scrim${visible ? " on" : ""}`} onClick={hide} aria-hidden="true" />
      <aside
        className={`drawer${visible ? " on" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={open ? `Case study: ${open.title}` : "Case study"}
        aria-hidden={!visible}
        data-lenis-prevent
      >
        <div className="dbar">
          <span className="kick sm" style={{ ["--kr" as string]: "0deg" }}>
            case study
          </span>
          <button className="x" type="button" onClick={hide} ref={closeRef} aria-label="Close case study">
            ✕
          </button>
        </div>
        {open && (
          <div className="cs">
            <small style={{ font: "500 12px var(--mono)", color: "var(--muted)" }}>
              {open.kicker} · {open.period}
            </small>
            <h2 className="disp">{open.title}</h2>
            <p className="lede">{open.summary}</p>
            {open.video && (
              <div className="cs-vid" style={{ backgroundImage: `url(${muxStill(open.video, 1280)})` }}>
                {/* mounted only while the drawer is open, so closing it stops playback */}
                {visible && (
                  <iframe
                    src={muxPlayer(open.video, open.title)}
                    title={`${open.title}: demo video`}
                    allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                    allowFullScreen
                  />
                )}
              </div>
            )}
            {open.pipeline && (
              <div className="pipe">
                {open.pipeline.map((s, i) => (
                  <span key={s} style={{ display: "contents" }}>
                    <span>{s}</span>
                    {i < open.pipeline!.length - 1 && <i>→</i>}
                  </span>
                ))}
              </div>
            )}
            {open.stats && (
              <div className="stats">
                {open.stats.map((s) => (
                  <div key={s.k}>
                    <strong>{s.v}</strong>
                    <small>{s.k}</small>
                  </div>
                ))}
              </div>
            )}
            <dl>
              {open.bullets.map((b) => (
                <div key={b.k}>
                  <dt>{b.k}</dt>
                  <dd>{b.v}</dd>
                </div>
              ))}
            </dl>
            <div className="chips" style={{ marginTop: 26 }}>
              {open.stack.map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
            <div className="links">
              {open.links?.map((l) => (
                <a key={l.href} className="btn" href={l.href} target="_blank" rel="noopener">
                  {l.label} ↗
                </a>
              ))}
              <a className="btn light" href={`mailto:${site.email}?subject=${encodeURIComponent(open.title)}`}>
                Ask me about it <Arrow />
              </a>
            </div>
          </div>
        )}
      </aside>
    </section>
  );
}
