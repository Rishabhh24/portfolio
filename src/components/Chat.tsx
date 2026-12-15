"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { site } from "@/data/site";

type Source = { n: number; title: string; href: string };
type Msg = {
  id: number;
  role: "user" | "assistant";
  text: string; // everything received so far
  shown: number; // how much of it is revealed (smooths out bursty chunks)
  sources?: Source[]; // set once the answer is complete
  error?: boolean;
  live?: boolean; // still streaming
};

const STORE = "ask-v1";
const STARTERS = ["Walk me through your thesis", "What's your experience with RAG?", "What roles are you looking for?", "How can I reach you?"];
const CITE_RUN = /((?:\[\d+(?:\s*,\s*\d+)*\])+)/;
const CITE_ONE = /\[(\d+(?:\s*,\s*\d+)*)\]/g;

const idsIn = (s: string) => [...s.matchAll(CITE_ONE)].flatMap((m) => m[1].split(",").map(Number));

/* ── tiny, safe renderer: paragraphs, "- " bullets, **bold**, [n] citations ─ */
function Answer({ m }: { m: Msg }) {
  let text = m.text.slice(0, m.shown);
  if (m.shown < m.text.length || m.live) {
    text = text.replace(/\[[\d,\s]*$/, ""); // half-streamed citation
    if ((text.match(/\*\*/g) ?? []).length % 2) text = text.replace(/\*\*(?!.*\*\*)/, ""); // unclosed bold
  }
  // number citations 1, 2, 3… in order of first appearance across the full answer
  const order = [...new Set(idsIn(m.text))].filter((id) => !m.sources || m.sources.some((s) => s.n === id));
  const label = (id: number) => order.indexOf(id) + 1;
  const src = (id: number) => m.sources?.find((s) => s.n === id);

  const inline = (line: string, key: string): ReactNode[] =>
    line.split(CITE_RUN).flatMap((part, i): ReactNode[] => {
      if (i % 2) {
        const ids = [...new Set(idsIn(part))].filter((id) => label(id) > 0);
        if (!ids.length) return [];
        const chips = ids.map((id) => {
          const s = src(id);
          return s ? (
            <a key={id} className="cite" href={s.href} title={s.title} {...(s.href.startsWith("/") ? { target: "_blank", rel: "noopener" } : {})}>
              {label(id)}
            </a>
          ) : (
            <span key={id} className="cite">
              {label(id)}
            </span>
          );
        });
        // a run of citations stays together on one line
        return [
          <span key={`${key}c${i}`} className="cites">
            {chips}
          </span>,
        ];
      }
      return part.split(/(\*\*[^*]+\*\*)/).map((t, j) =>
        t.startsWith("**") && t.endsWith("**") && t.length > 4 ? <strong key={`${key}b${i}-${j}`}>{t.slice(2, -2)}</strong> : <Fragment key={`${key}t${i}-${j}`}>{t}</Fragment>,
      );
    });

  const blocks: ReactNode[] = [];
  let bullets: ReactNode[] = [];
  const flush = () => {
    if (bullets.length) blocks.push(<ul key={`u${blocks.length}`}>{bullets}</ul>);
    bullets = [];
  };
  text.split("\n").forEach((raw, i) => {
    const line = raw.trim();
    const b = line.match(/^[-*•]\s+(.*)/);
    if (b) bullets.push(<li key={i}>{inline(b[1], `l${i}`)}</li>);
    else {
      flush();
      if (line) blocks.push(<p key={i}>{inline(line, `p${i}`)}</p>);
    }
  });
  flush();
  return <>{blocks}</>;
}

export default function Chat() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const busy = msgs.some((m) => m.live);
  const nextId = useRef(1);
  const abort = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const stick = useRef(true); // keep the newest message in view unless the reader scrolled up
  const reduce = useRef(false);
  const [restored, setRestored] = useState(false);

  // restore this tab's conversation
  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) ?? "[]") as Msg[];
      const done = saved.filter((m) => !m.live && !m.error && m.text);
      nextId.current = Math.max(0, ...done.map((m) => m.id)) + 1;
      setMsgs(done.map((m) => ({ ...m, shown: m.text.length })));
    } catch {}
    setRestored(true);
  }, []);
  // reveal received text at an even pace: catches up quickly on a backlog,
  // so a big chunk glides in instead of popping
  const revealing = msgs.some((m) => m.shown < m.text.length);
  useEffect(() => {
    if (restored && !busy && !revealing) sessionStorage.setItem(STORE, JSON.stringify(msgs.filter((m) => !m.error)));
  }, [msgs, busy, revealing, restored]);
  useEffect(() => {
    if (!revealing) return;
    let raf = 0;
    const tick = () => {
      setMsgs((ms) =>
        ms.map((m) => {
          const left = m.text.length - m.shown;
          if (left <= 0) return m;
          return { ...m, shown: reduce.current ? m.text.length : m.shown + Math.max(2, Math.ceil(left / 14)) };
        }),
      );
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [revealing]);

  // follow the conversation as it grows
  useEffect(() => {
    const el = listRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [msgs, open]);
  const onScroll = () => {
    const el = listRef.current;
    if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  };

  const close = useCallback(() => {
    setOpen(false);
    launcherRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 60);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const patch = (id: number, f: (m: Msg) => Msg) => setMsgs((ms) => ms.map((m) => (m.id === id ? f(m) : m)));

  const send = async (question: string, base: Msg[] = msgs) => {
    const q = question.trim().slice(0, 500);
    if (!q || busy) return;
    const history = base.filter((m) => !m.error && m.text);
    const user: Msg = { id: nextId.current++, role: "user", text: q, shown: q.length };
    const bot: Msg = { id: nextId.current++, role: "assistant", text: "", shown: 0, live: true };
    setMsgs([...history, user, bot]);
    setDraft("");
    if (inputRef.current) inputRef.current.style.height = "";
    stick.current = true;
    if (!window.matchMedia("(pointer: coarse)").matches) inputRef.current?.focus({ preventScroll: true });

    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: [...history, user].map(({ role, text }) => ({ role, text })) }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const { error } = await res.json().catch(() => ({ error: "" }));
        throw new Error(error || "Something went wrong. Please try again.");
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const ev = JSON.parse(buf.slice(0, nl));
          buf = buf.slice(nl + 1);
          if (ev.t === "d") patch(bot.id, (m) => ({ ...m, text: m.text + ev.v }));
          else if (ev.t === "end") patch(bot.id, (m) => ({ ...m, sources: ev.sources, live: false }));
          else if (ev.t === "err") throw new Error(ev.v);
        }
      }
      patch(bot.id, (m) => ({ ...m, live: false, sources: m.sources ?? [] }));
    } catch (err) {
      if (ctrl.signal.aborted) {
        // stopped by the visitor: keep what arrived
        patch(bot.id, (m) => (m.text ? { ...m, live: false, shown: m.text.length, sources: m.sources ?? [] } : { ...m, live: false, error: true, text: "Stopped.", shown: 8 }));
      } else {
        const msg = (err as Error).message || "Something went wrong.";
        patch(bot.id, (m) => ({ ...m, live: false, error: true, text: msg, shown: msg.length }));
      }
    } finally {
      abort.current = null;
    }
  };

  const retry = () => {
    const lastUser = [...msgs].reverse().find((m) => m.role === "user");
    if (lastUser) send(lastUser.text, msgs.filter((m) => m.id !== lastUser.id));
  };

  const reset = () => {
    abort.current?.abort();
    setMsgs([]);
    sessionStorage.removeItem(STORE);
    inputRef.current?.focus();
  };

  const onSourceClick = () => {
    if (window.matchMedia("(max-width: 560px)").matches) setOpen(false);
  };

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        className={`ask-btn${open ? " is-open" : ""}`}
        aria-expanded={open}
        aria-controls="ask-panel"
        onClick={() => (open ? close() : setOpen(true))}
      >
        <span className="ask-ico" aria-hidden="true">
          {open ? (
            <svg viewBox="0 0 20 20" width="16" height="16"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2z" fill="currentColor" /><circle cx="19" cy="19" r="2" fill="currentColor" /></svg>
          )}
        </span>
        <span className="ask-lbl">{open ? "Close" : "Ask my AI"}</span>
      </button>

      <section id="ask-panel" className={`ask${open ? " open" : ""}`} role="dialog" aria-label={`Chat with an AI version of ${site.firstName}`} aria-hidden={!open} inert={!open}>
        <header className="ask-hd">
          <span className="ask-av" aria-hidden="true">{site.initials}</span>
          <div className="ask-ttl">
            <b>Ask me anything</b>
            <span>
              <i className="live" aria-hidden="true" />
              AI version of {site.firstName}
            </span>
          </div>
          {msgs.length > 0 && (
            <button type="button" className="ask-ic" onClick={reset} aria-label="Start a new chat" title="New chat">
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 10a6 6 0 1 0 1.8-4.3" /><path d="M4 3.5V7h3.5" /></svg>
            </button>
          )}
          <button type="button" className="ask-ic" onClick={close} aria-label="Close chat">
            <svg viewBox="0 0 20 20" width="16" height="16"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
          </button>
        </header>

        <div className="ask-log" ref={listRef} onScroll={onScroll} data-lenis-prevent aria-live="polite" aria-busy={busy}>
          <div className="ask-msg bot">
            <div className="ask-bub">
              <p>Hi! I&apos;m an AI version of {site.firstName}, built on my résumé and this site. Ask about my projects, skills or experience and I&apos;ll point you to the source.</p>
            </div>
          </div>
          {msgs.length === 0 && (
            <div className="ask-starters">
              {STARTERS.map((s) => (
                <button key={s} type="button" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}
          {msgs.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="ask-msg me">
                <div className="ask-bub">{m.text}</div>
              </div>
            ) : (
              <div key={m.id} className={`ask-msg bot${m.error ? " err" : ""}`}>
                <div className="ask-bub">
                  {m.error ? (
                    <>
                      <p>{m.text}</p>
                      <button type="button" className="ask-retry" onClick={retry}>
                        Try again
                      </button>
                    </>
                  ) : m.text ? (
                    <Answer m={m} />
                  ) : (
                    <span className="ask-dots" aria-label="Thinking">
                      <i />
                      <i />
                      <i />
                    </span>
                  )}
                </div>
                {!m.live && m.shown >= m.text.length && m.sources && m.sources.length > 0 && (
                  <div className="ask-src">
                    {m.sources.map((s, i) => (
                      <a key={s.n} href={s.href} onClick={onSourceClick} {...(s.href.startsWith("/") ? { target: "_blank", rel: "noopener" } : {})}>
                        <b>{i + 1}</b>
                        {s.title.replace(/^Project: /, "")}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ),
          )}
        </div>

        <form
          className="ask-in"
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
        >
          <textarea
            ref={inputRef}
            value={draft}
            rows={1}
            maxLength={500}
            placeholder="Ask about my work…"
            aria-label="Your question"
            onChange={(e) => {
              setDraft(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send(draft);
              }
            }}
          />
          {busy ? (
            <button type="button" className="ask-send stop" onClick={() => abort.current?.abort()} aria-label="Stop answering">
              <svg viewBox="0 0 20 20" width="14" height="14"><rect x="5" y="5" width="10" height="10" rx="2" fill="currentColor" /></svg>
            </button>
          ) : (
            <button type="submit" className="ask-send" disabled={!draft.trim()} aria-label="Send">
              <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 16V4M5 9l5-5 5 5" /></svg>
            </button>
          )}
        </form>
        <p className="ask-note">AI answers can be wrong · questions are logged anonymously</p>
      </section>
    </>
  );
}
