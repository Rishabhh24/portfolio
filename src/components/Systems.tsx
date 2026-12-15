import { principles } from "@/data/site";
import { split } from "@/lib/split";

const KR = [-3, 2, -2, 3];

function Ill({ i }: { i: number }) {
  if (i === 0)
    return (
      <div className="ill-chunks" aria-hidden="true">
        <i style={{ ["--w" as string]: "60%" }} />
        <i className="hit" style={{ ["--w" as string]: "74%" }} />
        <i style={{ ["--w" as string]: "48%" }} />
        <i className="hit" style={{ ["--w" as string]: "66%" }} />
        <span className="kick sm say" style={{ ["--kr" as string]: "6deg" }}>cited ✓</span>
      </div>
    );
  if (i === 1)
    return (
      <div className="ill-json" aria-hidden="true">
        {"{"} <span className="k">&quot;class&quot;</span>: &quot;vest&quot;,
        <br />
        &nbsp;&nbsp;<span className="k">&quot;conf&quot;</span>: 0.91 {"}"}
        <span className="kick sm say pla gr" style={{ ["--kr" as string]: "6deg", top: -18, right: -26, border: 0, boxShadow: undefined }}>valid ✓</span>
      </div>
    );
  if (i === 2)
    return (
      <div className="ill-abs" aria-hidden="true">
        <div>
          <i style={{ ["--h" as string]: "62px" }} />v1
        </div>
        <div>
          <i className="win" style={{ ["--h" as string]: "92px" }} />v2
        </div>
        <span className="kick sm say" style={{ ["--kr" as string]: "5deg" }}>+9 pts ✓</span>
      </div>
    );
  return (
    <div className="ill-route" aria-hidden="true">
      <span className="pill pla">router</span>
      <div className="row">
        <span className="pill pla b">small · 40 ms</span>
        <span className="pill btn light" style={{ height: 34, padding: "0 14px", fontSize: 13 }}>large · $$</span>
      </div>
    </div>
  );
}

export default function Systems() {
  return (
    <section data-bg="#ffffff" className="panel p-systems" id="systems" aria-labelledby="systems-h">
      <div className="wrap">
        <div className="sec-head">
          <h2 className="disp h2 split" id="systems-h">
            {split(
              <>
                {principles.titleA} <span className="g">{principles.titleB}</span>
              </>,
            )}
          </h2>
          <p className="rise">{principles.intro}</p>
        </div>

        <div className="jr" data-reveal>
          <div className="jr-chart" aria-hidden="true">
            <svg viewBox="0 0 1000 200" preserveAspectRatio="none">
              <defs>
                <linearGradient id="jrFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#1f3dff" stopOpacity=".16" />
                  <stop offset="1" stopColor="#1f3dff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M5 20 L190 30 L380 44 L570 54 L760 60 L995 64 L995 200 L5 200Z" fill="url(#jrFill)" />
              <path d="M5 20 C 120 22, 190 60, 260 92 S 420 120, 600 124 S 900 128, 995 130" fill="none" stroke="#b4b4ae" strokeWidth="2.5" strokeDasharray="6 7" />
              <path d="M5 20 L190 30 L380 44 L570 54 L760 60 L995 64" fill="none" stroke="#1f3dff" strokeWidth="3.5" pathLength={1} className="draw" />
              {[5, 190, 380, 570, 760, 995].map((x, k) => (
                <circle key={x} cx={x} cy={[20, 30, 44, 54, 60, 64][k]} r="7" fill="#fff" stroke="#1f3dff" strokeWidth="3" />
              ))}
              <text x="995" y="52" textAnchor="end" fontSize="14" fill="#1f3dff" fontFamily="var(--font-body)" fontWeight="600">with evals & grounding</text>
              <text x="995" y="150" textAnchor="end" fontSize="14" fill="#8c8c87" fontFamily="var(--font-body)">prompt-and-pray</text>
            </svg>
            <span className="jr-leak pla r">
              <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M3 13L13 3M6 3h7v7" />
              </svg>
              quality drifts here
            </span>
          </div>
          <ol className="jrny">
            {principles.journey.map((j, i) => (
              <li key={j.n} style={{ ["--i" as string]: i }}>
                <small>
                  {j.n} · {j.k}
                </small>
                <b>{j.q}</b>
              </li>
            ))}
          </ol>
        </div>

        <div className="loop">
          {principles.tiles.map((t, i) => (
            <article key={t.n} className="lp rise" style={{ ["--rd" as string]: `${i * 0.06}s` }}>
              <div className="ill">
                <Ill i={i} />
              </div>
              <span className="kick sm" style={{ ["--kr" as string]: `${KR[i]}deg` }}>
                {t.n}
              </span>
              <h3>{t.title}</h3>
              <p>{t.text}</p>
            </article>
          ))}
        </div>

        <div className="with rise">
          <span>Fluent in</span>
          {principles.fluent.map((f, i) => (
            <span key={f.label} className="kick sm" style={{ ["--kr" as string]: `${[-2, 1.5, -1, 2, -2.5, 1][i]}deg` }}>
              <i className="dot" style={{ ["--c" as string]: f.c }} />
              {f.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
