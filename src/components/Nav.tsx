"use client";

import { useEffect, useRef, useState } from "react";
import { nav, site } from "@/data/site";

export function LaptopGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 34 26" fill="none" aria-hidden="true">
      <rect x="6" y="2" width="22" height="15" rx="2.2" fill="#fff" stroke="currentColor" strokeWidth="2" />
      <rect x="9" y="5" width="16" height="9" rx="1" fill="#1f3dff" />
      <path d="M2.5 20.5h29l-2.4 3H4.9z" fill="currentColor" />
    </svg>
  );
}

export default function Nav() {
  const linksRef = useRef<HTMLElement>(null);
  const hlRef = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const [copied, setCopied] = useState(false);

  // highlight the section in view
  useEffect(() => {
    const ids = nav.map((n) => n.href.slice(1));
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (vis) setActive(vis.target.id);
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: [0, 0.01] },
    );
    els.forEach((e) => io.observe(e));
    const onScroll = () => {
      if (window.scrollY < window.innerHeight * 0.8) setActive(null);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // slide the dark pill under the active link
  useEffect(() => {
    const hl = hlRef.current;
    const links = linksRef.current;
    if (!hl || !links) return;
    const a = active ? links.querySelector<HTMLAnchorElement>(`a[href="#${active}"]`) : null;
    if (!a) {
      hl.style.opacity = "0";
      return;
    }
    hl.style.left = `${a.offsetLeft}px`;
    hl.style.width = `${a.offsetWidth}px`;
    hl.style.opacity = "1";
  }, [active]);

  // hide on scroll down, show on scroll up
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const drawerOpen = document.body.classList.contains("lock");
      if (!drawerOpen) setHidden(y > last && y > window.innerHeight * 1.2);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const copy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(site.email);
      ok = true;
    } catch {
      // older browsers / insecure contexts
      const ta = document.createElement("textarea");
      ta.value = site.email;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      ok = document.execCommand("copy");
      ta.remove();
    }
    if (!ok) {
      window.location.href = `mailto:${site.email}`;
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <header className={`nav${hidden ? " hide" : ""}`}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <a className="jdm" href="#top" aria-label={`${site.name}, back to top`}>
        <LaptopGlyph />
        {site.initials}
      </a>
      <nav className="links" ref={linksRef} aria-label="Main">
        <span className="hl" ref={hlRef} />
        {nav.map((n) => (
          <a key={n.href} href={n.href} className={active === n.href.slice(1) ? "lit" : undefined}>
            {n.label}
          </a>
        ))}
      </nav>
      <button className={`mail${copied ? " ok" : ""}`} type="button" onClick={copy} aria-label={`Copy email address ${site.email}`}>
        <span className="addr">{site.email}</span>
        <b aria-live="polite">{copied ? "Copied ✓" : "Copy"}</b>
      </button>
    </header>
  );
}
