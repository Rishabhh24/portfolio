"use client";

import { useEffect, useState } from "react";
import type HlsType from "hls.js";

/* Demo videos are hosted on Mux. A project stores only the playback id; these build the URLs. */
export const muxStream = (id: string) => `https://stream.mux.com/${id}.m3u8`;
export const muxStill = (id: string, width = 640) => `https://image.mux.com/${id}/thumbnail.webp?width=${width}`;
export const muxPlayer = (id: string, title: string) =>
  `https://player.mux.com/${id}?accent-color=%231f3dff&metadata-video-title=${encodeURIComponent(title)}`;

const GAP = 18; // between the card and its preview
const EDGE = 18; // between the preview and the edge of the window (it tilts 2°, so corners need room)
const MIN_W = 200; // a narrower gutter isn't worth showing a video in
const MAX_W = 480;

type Side = "l" | "r";
type Slot = { box: HTMLDivElement | null; video: HTMLVideoElement | null; hls: HlsType | null; id: string | null; timer: number; hiddenAt: number };
type Pointer = { pointerType: string; clientX: number; clientY: number };

const blank = (): Slot => ({ box: null, video: null, hls: null, id: null, timer: 0, hiddenAt: 0 });

// hls.js is only fetched once someone with a mouse reaches the project grid. It's preferred over native HLS
// wherever Media Source Extensions exist: Chrome 159 answers "maybe" to the HLS MIME type, then refuses these streams.
let hlsLib: Promise<typeof HlsType> | null = null;
const loadHls = () => (hlsLib ??= import("hls.js/light").then((m) => m.default));
const nativeHls = (v: HTMLVideoElement) => v.canPlayType("application/vnd.apple.mpegurl") !== "";

/**
 * Hover a project card and its demo plays in the page margin on that card's side:
 * left-column cards preview on the left, right-column cards on the right.
 * One preview slot per side, so moving between columns cross-fades instead of jumping.
 */
class Previewer {
  host: HTMLElement | null = null;
  slots: Record<Side, Slot> = { l: blank(), r: blank() };
  active: { side: Side; id: string; card: HTMLElement; clientY: number } | null = null;
  times = new Map<string, number>(); // resume each demo where the visitor left it
  hover = false; // device has a real hover pointer
  still = false; // reduced motion or data saver: show the poster frame, don't stream
  warmed = false;

  geometry(card: HTMLElement, clientX: number, clientY: number) {
    if (!this.host) return null;
    const host = this.host.getBoundingClientRect();
    const r = card.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const across = r.width > vw * 0.6; // a card spanning the row previews on whichever side the cursor is
    const side: Side = (across ? clientX : r.left + r.width / 2) < vw / 2 ? "l" : "r";
    const room = side === "l" ? r.left - GAP - EDGE : vw - EDGE - r.right - GAP;
    const w = Math.min(MAX_W, Math.floor(room));
    if (w < MIN_W) return null;
    const h = Math.round((w * 9) / 16);
    // follow the cursor vertically, but stay level with the card and inside the window
    const top = Math.max(r.top, EDGE);
    const bottom = Math.min(r.bottom, window.innerHeight - EDGE);
    const y = Math.min(Math.max(clientY - h / 2, top), Math.max(top, bottom - h));
    return { side, w, h, x: (side === "l" ? r.left - GAP - w : r.right + GAP) - host.left, y: y - host.top };
  }

  warm(ids: string[], e: Pointer) {
    if (this.warmed || !this.hover || this.still || e.pointerType !== "mouse") return;
    this.warmed = true;
    for (const id of ids) new Image().src = muxStill(id);
    void loadHls();
  }

  enter(card: HTMLElement, id: string, e: Pointer) {
    if (!this.hover || e.pointerType !== "mouse") return;
    const g = this.geometry(card, e.clientX, e.clientY);
    if (!g) return;
    this.off(g.side === "l" ? "r" : "l");
    const s = this.slots[g.side];
    if (!s.box || !s.video) return;
    clearTimeout(s.timer);
    // if this side was showing a moment ago (moving down a column), glide to the new card; otherwise appear in place
    const glide = s.box.classList.contains("on") || performance.now() - s.hiddenAt < 260;
    if (!glide) s.box.classList.add("snap");
    s.box.style.width = `${g.w}px`;
    s.box.style.height = `${g.h}px`;
    s.box.style.setProperty("--x", `${g.x}px`);
    s.box.style.setProperty("--y", `${g.y}px`);
    if (!glide) {
      void s.box.offsetWidth; // commit the position before transitions come back
      s.box.classList.remove("snap");
    }
    this.active = { side: g.side, id, card, clientY: e.clientY };
    void this.load(s, id);
    s.box.classList.add("on");
  }

  move(card: HTMLElement, e: Pointer) {
    const a = this.active;
    if (!a || a.card !== card) return;
    a.clientY = e.clientY;
    this.follow(e.clientX);
  }

  /** re-place the active preview, after the cursor moved or the page scrolled */
  follow(clientX?: number) {
    const a = this.active;
    if (!a) return;
    const r = a.card.getBoundingClientRect();
    const g = this.geometry(a.card, clientX ?? (a.side === "l" ? r.left : r.right), a.clientY);
    if (!g || g.side !== a.side) return;
    this.slots[a.side].box?.style.setProperty("--y", `${g.y}px`);
  }

  leave(card: HTMLElement) {
    if (this.active?.card !== card) return;
    this.off(this.active.side);
    this.active = null;
  }

  hide() {
    this.off("l");
    this.off("r");
    this.active = null;
  }

  off(side: Side) {
    const s = this.slots[side];
    if (!s.box?.classList.contains("on")) return;
    s.box.classList.remove("on");
    s.hiddenAt = performance.now();
    clearTimeout(s.timer);
    s.timer = window.setTimeout(() => {
      if (!s.video || s.box?.classList.contains("on")) return;
      s.video.pause();
      if (s.id) this.times.set(s.id, s.video.currentTime);
    }, 320);
  }

  async load(s: Slot, id: string) {
    const v = s.video!;
    v.muted = true;
    if (s.id === id) {
      if (!this.still) v.play().catch(() => {});
      return;
    }
    if (s.id) this.times.set(s.id, v.currentTime);
    s.hls?.destroy();
    s.hls = null;
    s.id = id;
    v.poster = muxStill(id);
    v.removeAttribute("src");
    v.load();
    if (this.still) return;

    const start = this.times.get(id) ?? 0;
    const src = muxStream(id);
    const Hls = await loadHls().catch(() => null);
    if (s.id !== id) return; // another card took this slot while hls.js loaded
    if (Hls?.isSupported()) {
      const hls = new Hls({ startPosition: start || -1, capLevelToPlayerSize: true, maxBufferLength: 12, maxMaxBufferLength: 24 });
      hls.on(Hls.Events.ERROR, (_, d) => {
        if (!d.fatal) return;
        hls.destroy(); // the poster frame stays up
        if (s.hls === hls) s.hls = null;
      });
      hls.loadSource(src);
      hls.attachMedia(v);
      s.hls = hls;
    } else if (nativeHls(v)) {
      v.src = src;
      if (start) v.addEventListener("loadedmetadata", () => (v.currentTime = start), { once: true });
    } else return;
    if (this.active?.id === id) v.play().catch(() => {});
  }

  destroy() {
    for (const s of Object.values(this.slots)) {
      clearTimeout(s.timer);
      s.hls?.destroy();
      s.hls = null;
      s.id = null;
    }
    this.active = null;
  }
}

export function useDemoPreview() {
  const [pv] = useState(() => new Previewer());

  useEffect(() => {
    const hover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      pv.hover = hover.matches;
      pv.still = motion.matches || !!saveData;
      if (!pv.hover) pv.hide();
    };
    sync();
    const onScroll = () => pv.follow();
    const onResize = () => pv.hide();
    hover.addEventListener("change", sync);
    motion.addEventListener("change", sync);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      hover.removeEventListener("change", sync);
      motion.removeEventListener("change", sync);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      pv.destroy();
    };
  }, [pv]);

  const layer = (["l", "r"] as const).map((side) => (
    <div
      key={side}
      className="dv"
      data-side={side}
      aria-hidden="true"
      ref={(el) => {
        pv.slots[side].box = el;
      }}
    >
      <video
        muted
        loop
        playsInline
        preload="none"
        disablePictureInPicture
        tabIndex={-1}
        ref={(el) => {
          pv.slots[side].video = el;
        }}
      />
      <span className="dv-tag">▶ demo</span>
    </div>
  ));

  return { pv, layer };
}
