/**
 * Dot-matrix text that scatters away from the pointer and springs back.
 *
 * Built for smoothness rather than particle count:
 *  - one 2D canvas; positions and velocities live in typed arrays
 *  - the name at rest is cached once; while the pointer plays with it, each frame
 *    blits that cache and redraws only the dots that moved, in a few colour batches
 *  - frame-rate independent physics (works the same at 60 and 120 Hz)
 *  - the loop sleeps as soon as everything is at rest, and while the canvas
 *    is off screen, so an idle hero costs nothing
 */

export type Box = { x0: number; y0: number; x1: number; y1: number; fontSize: number; lines: number };

type Options = {
  text: string;
  /** CSS font-family list, e.g. the computed family of the display font */
  family: string;
  weight: number;
  /** dot colour at rest and when fully pushed */
  ink: [number, number, number];
  accent: [number, number, number];
  /** true → static dots, no entrance, no pointer or scroll motion */
  still: boolean;
  onLayout?: (box: Box) => void;
};

const BUCKETS = 6; // colour steps from ink → accent
const SPRING = 0.07; // pull back home, per 60 Hz frame
const FRICTION = 0.84; // velocity kept per 60 Hz frame
const PUSH = 6.5; // repulsion strength at the pointer

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export class ParticleText {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private o: Options;

  private dpr = 1;
  private w = 0;
  private h = 0;
  private dot = 2; // radius, css px
  private radius = 100; // pointer influence, css px
  private fontSize = 100;

  private n = 0;
  private hx = new Float32Array(0);
  private hy = new Float32Array(0);
  private x = new Float32Array(0);
  private y = new Float32Array(0);
  private vx = new Float32Array(0);
  private vy = new Float32Array(0);
  private dx = new Float32Array(0); // scatter direction (scroll)
  private dy = new Float32Array(0);
  private delay = new Float32Array(0); // entrance stagger, s
  private bucket = new Uint8Array(0);
  private moved = new Uint32Array(0); // indices of dots away from home this frame
  private nMoved = 0;
  private colors: string[] = [];
  private rest: HTMLCanvasElement | null = null; // the name at rest, device pixels

  // pointer (target and smoothed), css px in canvas space
  private px = -1e5;
  private py = -1e5;
  private tx = -1e5;
  private ty = -1e5;
  private rect: DOMRect | null = null;

  private scatter = 0;
  private scatterTarget = 0;

  private born = 0;
  private entering = false;
  private raf = 0;
  private last = 0;
  private visible = true;
  private disposed = false;
  private cleanup: (() => void)[] = [];

  constructor(canvas: HTMLCanvasElement, options: Options) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: true })!;
    this.o = options;
    this.layout(true);
    this.listen();
  }

  /** 0 = formed, 1 = fully drifted apart (driven by scroll) */
  setScatter(v: number) {
    if (this.o.still) return;
    this.scatterTarget = v;
    this.wake();
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.cleanup.forEach((f) => f());
  }

  // ---------------------------------------------------------------- layout

  private layout(first: boolean) {
    const { canvas, o } = this;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    this.w = w;
    this.h = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * this.dpr);
    canvas.height = Math.round(h * this.dpr);
    this.rect = null;

    // ---- fit the text: one line, or two when the box is tall and narrow
    const m = document.createElement("canvas").getContext("2d")!;
    const font = (px: number) => `${o.weight} ${px}px ${o.family}`;
    m.font = font(100);
    trySpacing(m, -3);
    const words = o.text.split(" ");
    const one = m.measureText(o.text);
    const asc = one.actualBoundingBoxAscent / 100;
    const desc = one.actualBoundingBoxDescent / 100;
    const lineH = asc + desc;
    const wOne = one.width / 100;
    const wTwo = Math.max(...words.map((t) => m.measureText(t).width)) / 100;
    const fs1 = Math.min((w * 0.94) / wOne, (h * 0.86) / lineH);
    const fs2 = Math.min((w * 0.9) / wTwo, (h * 0.86) / (lineH * 2 + 0.12));
    const twoLines = words.length > 1 && fs2 > fs1 * 1.3;
    const fs = Math.min(twoLines ? fs2 : fs1, 340);
    const lines = twoLines ? [words.slice(0, Math.ceil(words.length / 2)).join(" "), words.slice(Math.ceil(words.length / 2)).join(" ")] : [o.text];
    this.fontSize = fs;

    // ---- rasterise at css resolution and sample on a grid
    const off = document.createElement("canvas");
    off.width = Math.ceil(w);
    off.height = Math.ceil(h);
    const c = off.getContext("2d", { willReadFrequently: true })!;
    c.font = font(fs);
    trySpacing(c, -0.03 * fs);
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillStyle = "#000";
    const gapY = fs * 0.12;
    const blockH = lines.length * lineH * fs + (lines.length - 1) * gapY;
    let base = (h - blockH) / 2 + asc * fs;
    for (const line of lines) {
      c.fillText(line, w / 2, base);
      base += lineH * fs + gapY;
    }
    const data = c.getImageData(0, 0, off.width, off.height).data;

    const gap = Math.max(3, fs / 46);
    this.dot = gap * 0.4;
    this.radius = Math.max(70, Math.min(170, fs * 0.6));
    const hx: number[] = [];
    const hy: number[] = [];
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let y = gap / 2; y < off.height; y += gap) {
      const row = Math.floor(y) * off.width;
      for (let x = gap / 2; x < off.width; x += gap) {
        if (data[(row + Math.floor(x)) * 4 + 3] > 130) {
          hx.push(x);
          hy.push(y);
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }

    const n = hx.length;
    const keep = !first && n === this.n; // same grid → keep current motion
    this.n = n;
    this.hx = Float32Array.from(hx);
    this.hy = Float32Array.from(hy);
    if (!keep) {
      this.x = new Float32Array(n);
      this.y = new Float32Array(n);
      this.vx = new Float32Array(n);
      this.vy = new Float32Array(n);
      this.dx = new Float32Array(n);
      this.dy = new Float32Array(n);
      this.delay = new Float32Array(n);
      this.bucket = new Uint8Array(n);
      this.moved = new Uint32Array(n);
      const animateIn = first && !o.still;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 0.35 + Math.random() * 0.65;
        this.dx[i] = Math.cos(a) * r;
        this.dy[i] = Math.sin(a) * r - 0.6; // drift up and apart
        if (animateIn) {
          // start as a loose cloud, settle left → right
          this.x[i] = hx[i] + (Math.random() - 0.5) * w * 0.5;
          this.y[i] = hy[i] + (Math.random() - 0.5) * h * 0.9;
          this.delay[i] = ((hx[i] - x0) / Math.max(1, x1 - x0)) * 0.55 + Math.random() * 0.15;
        } else {
          this.x[i] = hx[i];
          this.y[i] = hy[i];
        }
      }
      if (animateIn) {
        this.entering = true;
        this.born = performance.now();
      }
    }

    this.makeRest();
    o.onLayout?.({ x0: x0 - this.dot, y0: y0 - this.dot, x1: x1 + this.dot, y1: y1 + this.dot, fontSize: fs, lines: lines.length });
    this.draw();
    this.wake();
  }

  private makeRest() {
    const { dpr, dot, o, n, hx, hy } = this;
    this.colors = [];
    for (let b = 0; b < BUCKETS; b++) {
      const t = b / (BUCKETS - 1);
      this.colors.push(`rgb(${o.ink.map((v, k) => Math.round(lerp(v, o.accent[k], t))).join(",")})`);
    }
    const c = this.rest ?? document.createElement("canvas");
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = this.colors[0];
    g.beginPath();
    const r = dot * dpr;
    for (let i = 0; i < n; i++) {
      const px = hx[i] * dpr;
      const py = hy[i] * dpr;
      g.moveTo(px + r, py);
      g.arc(px, py, r, 0, Math.PI * 2);
    }
    g.fill();
    this.rest = c;
  }

  // ---------------------------------------------------------------- input

  private listen() {
    const on = <K extends keyof WindowEventMap>(t: K, f: (e: WindowEventMap[K]) => void, opts: AddEventListenerOptions = { passive: true }) => {
      window.addEventListener(t, f, opts);
      this.cleanup.push(() => window.removeEventListener(t, f, opts));
    };
    const point = (cx: number, cy: number) => {
      if (this.o.still) return;
      if (!this.rect) this.rect = this.canvas.getBoundingClientRect();
      const r = this.rect;
      const x = cx - r.left;
      const y = cy - r.top;
      const pad = this.radius;
      if (x < -pad || y < -pad || x > r.width + pad || y > r.height + pad) return this.leave();
      if (this.tx < -1e4) {
        // entering: start the smoothed pointer where it is, no sweep across the text
        this.px = x;
        this.py = y;
      }
      this.tx = x;
      this.ty = y;
      this.wake();
    };
    on("pointermove", (e) => point(e.clientX, e.clientY));
    on("pointerdown", (e) => point(e.clientX, e.clientY));
    on("touchmove", (e) => e.touches[0] && point(e.touches[0].clientX, e.touches[0].clientY));
    on("touchend", () => this.leave());
    on("pointercancel", () => this.leave());
    on("blur", () => this.leave());
    on("mouseout", (e) => !e.relatedTarget && this.leave()); // pointer left the window
    on("scroll", () => (this.rect = null));

    let t: ReturnType<typeof setTimeout> | undefined;
    const ro = new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(() => this.layout(false), 120);
    });
    ro.observe(this.canvas);
    this.cleanup.push(() => {
      ro.disconnect();
      clearTimeout(t);
    });

    const io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.wake();
    });
    io.observe(this.canvas);
    this.cleanup.push(() => io.disconnect());
  }

  private leave = () => {
    if (this.tx < -1e4) return;
    this.tx = this.ty = this.px = this.py = -1e5;
    this.wake();
  };

  // ---------------------------------------------------------------- loop

  private wake() {
    if (this.raf || this.disposed || !this.visible || this.o.still) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    this.raf = 0;
    const f = Math.min((now - this.last) / 16.667, 3); // 1 at 60 Hz, 0.5 at 120 Hz
    this.last = now;
    const moving = this.step(f, now);
    this.draw();
    if (moving && this.visible) this.raf = requestAnimationFrame(this.frame);
  };

  private step(f: number, now: number) {
    const { n, hx, hy, x, y, vx, vy, dx, dy, delay, bucket } = this;
    const R = this.radius;
    const R2 = R * R;
    const fr = Math.pow(FRICTION, f);

    // smoothed pointer and scatter
    if (this.tx > -1e4) {
      const k = 1 - Math.pow(0.55, f);
      this.px += (this.tx - this.px) * k;
      this.py += (this.ty - this.py) * k;
    }
    this.scatter += (this.scatterTarget - this.scatter) * (1 - Math.pow(0.8, f));
    if (Math.abs(this.scatterTarget - this.scatter) < 0.0005) this.scatter = this.scatterTarget;
    const sc = this.scatter * this.scatter * (3 - 2 * this.scatter);
    const spread = this.fontSize * 1.6 * sc;

    const t = (now - this.born) / 1000;
    let entering = false;
    const mx = this.px;
    const my = this.py;
    const pointer = mx > -1e4;
    let energy = 0;
    let nMoved = 0;
    const moved = this.moved;
    const tint = (BUCKETS - 1) / (R * 0.45);

    for (let i = 0; i < n; i++) {
      let ramp = 1;
      if (this.entering) {
        ramp = smooth(delay[i], delay[i] + 0.5, t);
        if (ramp < 1) entering = true;
      }
      const gx = hx[i] + dx[i] * spread;
      const gy = hy[i] + dy[i] * spread;
      let ax = (gx - x[i]) * SPRING * (0.15 + 0.85 * ramp);
      let ay = (gy - y[i]) * SPRING * (0.15 + 0.85 * ramp);
      if (pointer) {
        const ex = x[i] - mx;
        const ey = y[i] - my;
        if (ex < R && ex > -R && ey < R && ey > -R) {
          const d2 = ex * ex + ey * ey;
          if (d2 < R2 && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const q = 1 - d / R;
            const s = (q * q * PUSH) / d;
            ax += ex * s;
            ay += ey * s;
          }
        }
      }
      vx[i] = (vx[i] + ax * f) * fr;
      vy[i] = (vy[i] + ay * f) * fr;
      x[i] += vx[i] * f;
      y[i] += vy[i] * f;

      const off = Math.abs(x[i] - gx) + Math.abs(y[i] - gy);
      const e = off + Math.abs(vx[i]) + Math.abs(vy[i]);
      if (e > energy) energy = e;
      const b = (off * tint) | 0;
      bucket[i] = b < BUCKETS ? b : BUCKETS - 1;
      if (x[i] - hx[i] > 0.3 || hx[i] - x[i] > 0.3 || y[i] - hy[i] > 0.3 || hy[i] - y[i] > 0.3) moved[nMoved++] = i;
    }
    this.nMoved = nMoved;
    this.entering = entering;

    const settling = energy > 0.06 || entering || this.scatter !== this.scatterTarget;
    if (!settling && !pointer) {
      // snap exactly home so the resting frame is crisp
      for (let i = 0; i < n; i++) {
        x[i] = hx[i] + dx[i] * spread;
        y[i] = hy[i] + dy[i] * spread;
        vx[i] = vy[i] = 0;
        bucket[i] = 0;
      }
      this.nMoved = spread ? n : 0;
    }
    // keep running while the pointer is over the text (it may move again any moment)
    return settling || (pointer && energy > 0.02);
  }

  private draw() {
    const { ctx, canvas, n, x, y, hx, hy, bucket, dpr, rest, colors } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!rest) return;
    const fade = 1 - smooth(0.55, 1, this.scatter);
    if (fade <= 0.001) return;
    const r = this.dot * dpr;

    // mostly at rest (pointer play): blit the cached name, punch out the home
    // spots of the dots that moved and redraw just those
    const partial = !this.entering && this.scatter === 0 && this.nMoved < n * 0.5;
    if (partial) {
      ctx.drawImage(rest, 0, 0);
      if (!this.nMoved) return;
      const m = this.moved;
      const c = r + 0.6;
      for (let k = 0; k < this.nMoved; k++) {
        const i = m[k];
        ctx.clearRect(hx[i] * dpr - c, hy[i] * dpr - c, c * 2, c * 2);
      }
      for (let b = 0; b < BUCKETS; b++) {
        ctx.fillStyle = colors[b];
        ctx.beginPath();
        const rr = r * (1 + (0.18 * b) / (BUCKETS - 1));
        let any = false;
        for (let k = 0; k < this.nMoved; k++) {
          const i = m[k];
          if (bucket[i] !== b) continue;
          const px = x[i] * dpr;
          const py = y[i] * dpr;
          ctx.moveTo(px + rr, py);
          ctx.arc(px, py, rr, 0, Math.PI * 2);
          any = true;
        }
        if (any) ctx.fill();
      }
      return;
    }

    // everything is moving (entrance, scroll drift): batch all dots by colour
    ctx.globalAlpha = fade;
    for (let b = 0; b < BUCKETS; b++) {
      ctx.fillStyle = colors[b];
      ctx.beginPath();
      const rr = r * (1 + (0.18 * b) / (BUCKETS - 1));
      let any = false;
      for (let i = 0; i < n; i++) {
        if (bucket[i] !== b) continue;
        const px = x[i] * dpr;
        const py = y[i] * dpr;
        ctx.moveTo(px + rr, py);
        ctx.arc(px, py, rr, 0, Math.PI * 2);
        any = true;
      }
      if (any) ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function trySpacing(c: CanvasRenderingContext2D, px: number) {
  // canvas letterSpacing is supported in Chromium and Safari 17+; elsewhere it's ignored
  try {
    (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
  } catch {
    /* noop */
  }
}
