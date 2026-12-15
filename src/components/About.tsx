import { about } from "@/data/site";
import { split } from "@/lib/split";

const TONE: Record<string, string> = { blue: "b", pink: "pk", green: "lm" };

export default function About() {
  return (
    <section data-bg="#ffffff" className="panel p-about" id="about" aria-labelledby="about-h">
      <div className="wrap">
        <div className="sec-head">
          <h2 className="disp h2 split" id="about-h">
            {split(
              <>
                {about.titleA}
                <br />
                <span className="g">{about.titleB}</span>
              </>,
            )}
          </h2>
          <p className="rise">{about.intro}</p>
        </div>

        <div className="xp">
          {about.experience.map((x, i) => (
            <article key={x.role} className="xr rise" style={{ ["--rd" as string]: `${i * 0.06}s` }}>
              <span className="per">{x.period}</span>
              <div>
                <h3>{x.role}</h3>
                <div className="org">{x.org}</div>
                <p>{x.text}</p>
              </div>
              <span className={`pla ${TONE[x.tone]}`} aria-hidden="true">
                0{i + 1}
              </span>
            </article>
          ))}
        </div>

        <h3 className="sub-h">Education</h3>
        <div className="edu">
          {about.education.map((e, i) => (
            <article key={e.school} className="card rise" style={{ ["--rd" as string]: `${i * 0.06}s` }}>
              <small>{e.period}</small>
              <h3>{e.degree}</h3>
              <p>{e.school}</p>
              {e.note && (
                <span className="kick sm note" style={{ ["--kr" as string]: "-2deg" }}>
                  {e.note}
                </span>
              )}
            </article>
          ))}
        </div>

        <h3 className="sub-h">Toolbox</h3>
        <div className="skills">
          {about.skills.map((s, i) => (
            <div key={s.group} className="card rise" style={{ ["--rd" as string]: `${i * 0.05}s` }}>
              <h4>{s.group}</h4>
              <div className="chips">
                {s.items.map((it) => (
                  <span key={it} style={{ background: "#fff" }}>
                    {it}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        <h3 className="sub-h">Published & recognized</h3>
        <div className="edu">
          {about.publications.map((p, i) => (
            <article key={p.title} className="card rise" style={{ ["--rd" as string]: `${i * 0.06}s` }}>
              <small>publication</small>
              <h3>“{p.title}”</h3>
              <p>{p.venue}</p>
            </article>
          ))}
        </div>
        <div className="awards">
          {about.awards.map((a, i) => (
            <div key={a.title} className="award rise" style={{ ["--kr" as string]: `${i ? 2 : -2}deg`, ["--rd" as string]: `${i * 0.08}s` }}>
              <span className={`badge pla ${i ? "pk" : "b"}`}>award</span>
              <b>
                {a.title} <em>{a.year}</em>
              </b>
              <p>{a.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
