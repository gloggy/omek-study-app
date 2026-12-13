import type { ReactNode } from "react";
import { tc } from "../lib/theme";
import { fixArrows, subPieces } from "../lib/bidi";

/** Shared palette for the lesson illustrations (matches the app theme). */
export const K = {
  a: tc("#3b5bdb"),
  b: tc("#0d9488"),
  c: tc("#d97706"),
  d: tc("#e11d48"),
  e: tc("#9333ea"),
  g: tc("#16a34a"),
  w: tc("#0284c7"),
  line: tc("#64748b"),
  text: tc("#1e293b"),
  dim: tc("#475569"),
  panel: tc("#f1f5f9"),
  dark: tc("#ffffff"),
};

const HE = /[֐-׿]/;

export function Svg({ w = 360, h = 230, children }: { w?: number; h?: number; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" style={{ direction: "ltr" }}>
      {children}
    </svg>
  );
}

/** Text label. `a` is the *physical* anchor, so it behaves the same for Hebrew and Latin strings. */
export function T(props: { x: number; y: number; children: string; c?: string; s?: number; a?: "left" | "middle" | "right"; b?: boolean }) {
  const { x, y, children, c = K.text, s = 13, a = "middle", b } = props;
  const rtl = HE.test(children);
  const anchor = a === "middle" ? "middle" : (a === "left") !== rtl ? "start" : "end";
  return (
    <text x={x} y={y} fill={c} fontSize={s} fontWeight={b ? 800 : 600} textAnchor={anchor} style={{ direction: rtl ? "rtl" : "ltr" }}>
      {subPieces(fixArrows(children, rtl)).map((q, i) =>
        q.sub ? (
          <tspan key={i} baselineShift="sub" fontSize="72%">
            {q.t}
          </tspan>
        ) : (
          q.t
        ),
      )}
    </text>
  );
}

export function Arrow(props: { x1: number; y1: number; x2: number; y2: number; c?: string; w?: number; dash?: string; head?: number; both?: boolean }) {
  const { x1, y1, x2, y2, c = K.line, w = 2, dash, head = 8, both } = props;
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const tip = (tx: number, ty: number, dir: number) => {
    const bx = tx - dir * head * Math.cos(ang);
    const by = ty - dir * head * Math.sin(ang);
    const px = head * 0.5 * Math.sin(ang);
    const py = -head * 0.5 * Math.cos(ang);
    return <polygon points={`${tx},${ty} ${bx + px},${by + py} ${bx - px},${by - py}`} fill={c} />;
  };
  const sx = both ? x1 + head * Math.cos(ang) : x1;
  const sy = both ? y1 + head * Math.sin(ang) : y1;
  return (
    <g>
      <line x1={sx} y1={sy} x2={x2 - head * Math.cos(ang)} y2={y2 - head * Math.sin(ang)} stroke={c} strokeWidth={w} strokeDasharray={dash} />
      {tip(x2, y2, 1)}
      {both && tip(x1, y1, -1)}
    </g>
  );
}

export function Box(props: { x: number; y: number; w: number; h: number; c?: string; fill?: string; r?: number; label?: string; sub?: string; s?: number }) {
  const { x, y, w, h, c = K.line, fill = K.panel, r = 8, label, sub, s = 13 } = props;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={c} strokeWidth={1.6} />
      {label && (
        <T x={x + w / 2} y={y + h / 2 + (sub ? -2 : 4.5)} s={s} b>
          {label}
        </T>
      )}
      {sub && (
        <T x={x + w / 2} y={y + h / 2 + 13} s={10.5} c={K.dim}>
          {sub}
        </T>
      )}
    </g>
  );
}

/** Path data for a sine wave starting at (x0, y0). */
export function sine(x0: number, y0: number, len: number, amp: number, cycles: number, phase = 0, n = 90): string {
  let d = "";
  for (let i = 0; i <= n; i++) {
    const x = x0 + (len * i) / n;
    const y = y0 - amp * Math.sin((2 * Math.PI * cycles * i) / n + phase);
    d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return d;
}

/** Path data for an arbitrary function y = f(u), u in 0..1. */
export function plot(x0: number, y0: number, len: number, f: (u: number) => number, n = 120): string {
  let d = "";
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    d += `${i ? "L" : "M"}${(x0 + len * u).toFixed(1)} ${(y0 - f(u)).toFixed(1)} `;
  }
  return d;
}

/** Horizontal resistor zig-zag from (x, y) with the given length. */
export function Resistor({ x, y, len = 48, c = K.c }: { x: number; y: number; len?: number; c?: string }) {
  const n = 6;
  const step = len / n;
  let d = `M${x} ${y} `;
  for (let i = 0; i < n; i++) d += `L${x + step * (i + 0.5)} ${y + (i % 2 ? 7 : -7)} `;
  d += `L${x + len} ${y}`;
  return <path d={d} fill="none" stroke={c} strokeWidth={2.2} strokeLinejoin="round" />;
}

export function Wire({ d, c = K.line, w = 2, dash }: { d: string; c?: string; w?: number; dash?: string }) {
  return <path d={d} fill="none" stroke={c} strokeWidth={w} strokeDasharray={dash} strokeLinejoin="round" strokeLinecap="round" />;
}
