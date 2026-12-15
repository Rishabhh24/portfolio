"use client";

import { useEffect, useState } from "react";
import { contact, site } from "@/data/site";

const ZONES = [
  { label: "Los Angeles", tz: site.timezone, flag: "🇺🇸", home: true },
  { label: "New York", tz: "America/New_York", flag: "🇺🇸" },
  { label: "London", tz: "Europe/London", flag: "🇬🇧" },
  { label: "Your time", tz: "", flag: "📍" },
];

function timeIn(tz: string, d: Date) {
  const opts: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit", hour12: false };
  if (tz) opts.timeZone = tz;
  const s = d.toLocaleTimeString("en-GB", opts);
  return { s, h: parseInt(s.slice(0, 2), 10) };
}

export default function Footer() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

  const tags = [
    { label: "LinkedIn ↗", href: site.links.linkedin, kr: -4, ext: true },
    { label: "GitHub ↗", href: site.links.github, kr: 3, ext: true },
    { label: "Résumé ↓", href: site.resume, kr: 4, ext: false, dl: true },
    { label: "Email ↗", href: `mailto:${site.email}`, kr: -2, ext: false },
  ].filter((t) => !t.href.includes("TODO")); // placeholders stay hidden until filled in

  return (
    <section data-bg="#ffffff" className="panel p-contact" id="contact" aria-labelledby="contact-h">
      <footer className="ft">
        <div className="wrap ft-tz">
          <h2 className="ft-tz-h" id="contact-h">
            {contact.headA}
            <br />
            <span>{contact.headB}</span>
          </h2>
          <div className="tz" role="group" aria-label="Live clocks">
            <div className="tz-g">
              {ZONES.map((z, i) => {
                const t = now ? timeIn(z.tz, now) : null;
                const working = t ? t.h >= 9 && t.h < 18 : false;
                return (
                  <div key={z.label} className={`clk${z.home ? " home" : ""}`} style={{ ["--kr" as string]: `${[-3, 2, -1.5, 2.5][i]}deg` }}>
                    {z.home && <span className="hb">home base</span>}
                    <h4>
                      {z.label} <span aria-hidden="true" style={{ all: "unset" }}>{z.flag}</span>
                    </h4>
                    <strong suppressHydrationWarning>{t ? t.s : "--:--"}</strong>
                    <span className={working ? "on" : undefined}>
                      <i />
                      {z.home ? (working ? "online" : "offline") : working ? "work hours" : "after hours"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="wrap ft-row">
          <nav className="ft-tags" aria-label="Elsewhere">
            {tags.map((t) => (
              <a
                key={t.label}
                className="kick sm"
                style={{ ["--kr" as string]: `${t.kr}deg` }}
                href={t.href}
                {...(t.ext ? { target: "_blank", rel: "noopener me" } : {})}
                {...(t.dl ? { download: "Rishab_Lakhotra_Resume.pdf" } : {})}
              >
                {t.label}
              </a>
            ))}
          </nav>
          <a className="btn light" href="#top">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M8 14V3M4 7l4-4 4 4" />
            </svg>
            Back to top
          </a>
        </div>

        <div className="ft-word" role="img" aria-label={site.name}>
          <span className="nm" aria-hidden="true">
            <img className="lap" src="/laptop/assembled-600.webp" alt="" width={600} height={369} loading="lazy" decoding="async" />
            {site.name}
          </span>
        </div>
        <div className="wrap ft-bot">
          <span>© {new Date().getFullYear()} {site.name}</span>
          <span className="mono">{contact.madeIn}</span>
        </div>
      </footer>
    </section>
  );
}
