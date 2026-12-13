import { useEffect, useRef, useState, type DependencyList } from "react";
import { tc } from "./theme";
import { fixArrows, subPieces } from "./bidi";

export const C = {
  grid: tc("rgba(15,23,42,.07)"),
  axis: tc("rgba(15,23,42,.26)"),
  text: tc("#475569"),
  a: tc("#3b5bdb"),
  b: tc("#0d9488"),
  c: tc("#d97706"),
  d: tc("#e11d48"),
  e: tc("#9333ea"),
  good: tc("#16a34a"),
  water: tc("#0284c7"),
  wall: tc("#94a3b8"),
};

export type Box = { x: number; y: number; w: number; h: number };
export type Range = [number, number];
type Ctx = CanvasRenderingContext2D;

/** Canvas that redraws on dependency change and on resize, sharp on HiDPI screens. */
export function useCanvas(draw: (ctx: Ctx, w: number, h: number) => void, deps: DependencyList) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    // Screen readers: the drawing itself is a picture; the numbers live in the readouts below it.
    if (!cv.hasAttribute("role")) cv.setAttribute("role", "img");
    if (!cv.hasAttribute("aria-label")) cv.setAttribute("aria-label", "גרף הסימולציה. הערכים המספריים מופיעים בקריאות שמתחת לגרף.");
    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const r = cv.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, r.width, r.height);
      drawRef.current(ctx, r.width, r.height);
    };
    render();
    const ro = new ResizeObserver(render);
    ro.observe(cv);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

/** Seconds elapsed while `running` — drives animated simulations. */
export function useTime(running = true): number {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setT((v) => v + dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);
  return t;
}

export const mapX = (b: Box, x: Range, v: number) => b.x + ((v - x[0]) / (x[1] - x[0])) * b.w;
export const mapY = (b: Box, y: Range, v: number) => b.y + b.h - ((v - y[0]) / (y[1] - y[0])) * b.h;

/** The part of box b that covers x-values lo..hi — use it to draw a curve over only part of the x range. */
export const subBox = (b: Box, x: Range, lo: number, hi: number): Box => ({
  ...b,
  x: mapX(b, x, lo),
  w: mapX(b, x, hi) - mapX(b, x, lo),
});

export function text(ctx: Ctx, s: string, x: number, y: number, color = C.text, align: CanvasTextAlign = "left", size = 12) {
  ctx.save();
  ctx.font = `${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  // Hebrew labels need an RTL base direction or trailing Latin/number tokens land on the wrong side.
  const rtl = /[֐-׿]/.test(s);
  s = fixArrows(s, rtl);
  ctx.direction = rtl ? "rtl" : "ltr";
  if (!s.includes("_")) {
    ctx.textAlign = align;
    ctx.fillText(s, x, y);
    ctx.restore();
    return;
  }
  // "V_DS": draw the subscript smaller and lower. Notation tokens are laid out left to right;
  // in a Hebrew label the surrounding pieces are placed from the right.
  const subFont = `${Math.round(size * 0.74)}px system-ui, sans-serif`;
  const font = ctx.font;
  const pieces = rtl ? splitTokens(s) : [{ t: s, ltr: true }];
  const widthOf = (t: string) => {
    let w = 0;
    for (const q of subPieces(t)) {
      ctx.font = q.sub ? subFont : font;
      w += ctx.measureText(q.t).width;
    }
    ctx.font = font;
    return w;
  };
  const widths = pieces.map((p) => (p.ltr ? widthOf(p.t) : ctx.measureText(p.t).width));
  const total = widths.reduce((a, b) => a + b, 0);
  const left = align === "right" || align === "end" ? x - total : align === "center" ? x - total / 2 : x;
  ctx.textAlign = "left";
  // visual order: LTR string as is, RTL string from the right edge
  let cx = rtl ? left + total : left;
  pieces.forEach((p, i) => {
    const w = widths[i];
    if (rtl) cx -= w;
    if (p.ltr) {
      ctx.direction = "ltr";
      let px = cx;
      for (const q of subPieces(p.t)) {
        ctx.font = q.sub ? subFont : font;
        ctx.fillText(q.t, px, q.sub ? y + size * 0.28 : y);
        px += ctx.measureText(q.t).width;
      }
      ctx.font = font;
    } else {
      ctx.direction = "rtl";
      ctx.textAlign = "right";
      ctx.fillText(p.t, cx + w, y);
      ctx.textAlign = "left";
    }
    if (!rtl) cx += w;
  });
  ctx.restore();
}

/** Split a Hebrew label into prose pieces and Latin notation tokens that hold a subscript. */
function splitTokens(s: string): { t: string; ltr: boolean }[] {
  const out: { t: string; ltr: boolean }[] = [];
  const re = /[A-Za-zͰ-Ͽµ]_[A-Za-z0-9Ͱ-Ͽ]+/g;
  const HE = /[֐-׿]/;
  const L = /[A-Za-zͰ-ϿµΩ]/;
  let last = 0;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    // The bidi algorithm keeps a whole Latin run together ("Q_c: 1.00 kW"): from the first Latin
    // letter after the last Hebrew letter to the last Latin letter or digit before the next one.
    let a = m.index;
    while (a > last && !HE.test(s[a - 1])) a--;
    while (a < m.index && !L.test(s[a])) a++;
    let b = m.index + m[0].length;
    let k = b;
    while (k < s.length && !HE.test(s[k])) {
      k++;
      if (/[A-Za-z0-9Ͱ-ϿµΩ\])]/.test(s[k - 1])) b = k;
    }
    if (a > last) out.push({ t: s.slice(last, a), ltr: false });
    out.push({ t: s.slice(a, b), ltr: true });
    last = b;
    re.lastIndex = b;
  }
  if (last < s.length) out.push({ t: s.slice(last), ltr: false });
  return out;
}

export interface FrameOpts {
  xt?: number[];
  yt?: number[];
  fx?: (v: number) => string;
  fy?: (v: number) => string;
  xl?: string;
  yl?: string;
}

/** Axes box with grid lines and tick labels. */
export function frame(ctx: Ctx, b: Box, x: Range, y: Range, o: FrameOpts = {}) {
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = C.grid;
  (o.xt ?? []).forEach((v) => {
    const px = mapX(b, x, v);
    ctx.beginPath();
    ctx.moveTo(px, b.y);
    ctx.lineTo(px, b.y + b.h);
    ctx.stroke();
    text(ctx, o.fx ? o.fx(v) : String(v), px, b.y + b.h + 14, C.text, "center");
  });
  (o.yt ?? []).forEach((v) => {
    const py = mapY(b, y, v);
    ctx.beginPath();
    ctx.moveTo(b.x, py);
    ctx.lineTo(b.x + b.w, py);
    ctx.stroke();
    text(ctx, o.fy ? o.fy(v) : String(v), b.x - 6, py + 4, C.text, "right");
  });
  ctx.strokeStyle = C.axis;
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  if (o.xl) text(ctx, o.xl, b.x + b.w, b.y + b.h + 28, C.text, "right");
  if (o.yl) text(ctx, o.yl, b.x + 6, b.y + 14, C.text, "left");
  ctx.restore();
}

export function curve(ctx: Ctx, b: Box, x: Range, y: Range, f: (x: number) => number, color: string, o: { dash?: number[]; w?: number; n?: number } = {}) {
  const n = o.n ?? Math.max(80, Math.floor(b.w));
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.w, b.h);
  ctx.clip();
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const xv = x[0] + ((x[1] - x[0]) * i) / n;
    const px = b.x + (b.w * i) / n;
    const py = mapY(b, y, f(xv));
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = o.w ?? 2;
  ctx.lineJoin = "round";
  ctx.setLineDash(o.dash ?? []);
  ctx.stroke();
  ctx.restore();
}

export function dot(ctx: Ctx, px: number, py: number, color: string, r = 5) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(px, py, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = tc("rgba(255,255,255,.9)");
  ctx.stroke();
  ctx.restore();
}

export function vline(ctx: Ctx, b: Box, x: Range, xv: number, color: string, label?: string) {
  if (xv < x[0] || xv > x[1]) return;
  const px = mapX(b, x, xv);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(px, b.y);
  ctx.lineTo(px, b.y + b.h);
  ctx.stroke();
  ctx.restore();
  if (label) text(ctx, label, px + 4, b.y + 12, color);
}

export function hline(ctx: Ctx, b: Box, y: Range, yv: number, color: string, label?: string) {
  if (yv < y[0] || yv > y[1]) return;
  const py = mapY(b, y, yv);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(b.x, py);
  ctx.lineTo(b.x + b.w, py);
  ctx.stroke();
  ctx.restore();
  if (label) text(ctx, label, b.x + b.w - 4, py - 4, color, "right");
}
