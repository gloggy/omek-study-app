import { useMemo, useRef, useState, type PointerEvent } from "react";
import { C, curve, dot, frame, hline, mapX, mapY, text, useCanvas, useTime, type Box, type Range } from "../lib/canvas";
import { gauss, rng } from "./batch2";
import { Legend, Seg, Slider, Stat, num } from "./ui";
import { tc, tcRgb } from "../lib/theme";

/** Apply a direct-form filter y[n] = Σ b_k x[n−k] − Σ a_k y[n−k] (a[0] = 1). */
function applyFilter(b: number[], a: number[], x: number[]) {
  const y = new Array<number>(x.length).fill(0);
  for (let n = 0; n < x.length; n++) {
    let s = 0;
    for (let k = 0; k < b.length; k++) if (n - k >= 0) s += b[k] * x[n - k];
    for (let k = 1; k < a.length; k++) if (n - k >= 0) s -= a[k] * y[n - k];
    y[n] = s;
  }
  return y;
}
/** |H(e^{jω})| of a rational filter. */
function magAt(b: number[], a: number[], w: number) {
  const ev = (c: number[]) => {
    let re = 0;
    let im = 0;
    c.forEach((v, k) => {
      re += v * Math.cos(-w * k);
      im += v * Math.sin(-w * k);
    });
    return Math.hypot(re, im);
  };
  return ev(b) / Math.max(1e-12, ev(a));
}
const dB = (m: number) => 20 * Math.log10(Math.max(1e-6, m));

// ---------------------------------------------------------------------------
// FIR vs IIR on a noisy, humming signal
// ---------------------------------------------------------------------------
export function FirIirSim() {
  const [kind, setKind] = useState<"ma" | "ema" | "notch">("ma");
  const [N, setN] = useState(15);
  const [alpha, setAlpha] = useState(0.1);
  const [r, setR] = useState(0.95);
  const fs = 1000;
  const n = 1000;
  const clean = useMemo(() => Array.from({ length: n }, (_, i) => (i > 300 && i < 650 ? 1 : 0) + 0.5 * Math.sin((2 * Math.PI * 2 * i) / fs)), []);
  const input = useMemo(() => {
    const rr = rng(5);
    return clean.map((v, i) => v + 0.25 * gauss(rr) + 0.4 * Math.sin((2 * Math.PI * 50 * i) / fs));
  }, [clean]);
  const { b, a } = useMemo(() => {
    if (kind === "ma") return { b: Array(N).fill(1 / N), a: [1] };
    if (kind === "ema") return { b: [alpha], a: [1, -(1 - alpha)] };
    const w0 = (2 * Math.PI * 50) / fs;
    const bb = [1, -2 * Math.cos(w0), 1];
    const aa = [1, -2 * r * Math.cos(w0), r * r];
    // normalise to unity gain at DC
    const g = magAt(bb, aa, 0);
    return { b: bb.map((v) => v / g), a: aa };
  }, [kind, N, alpha, r]);
  const out = useMemo(() => applyFilter(b, a, input), [b, a, input]);
  const resid = useMemo(() => {
    const d = kind === "ma" ? Math.round((N - 1) / 2) : kind === "ema" ? Math.round((1 - alpha) / alpha) : 0;
    let s = 0;
    let c = 0;
    for (let i = 100; i < n - d; i++) {
      s += (out[i + d] - clean[i]) ** 2;
      c++;
    }
    return { rms: Math.sqrt(s / c), delay: d };
  }, [out, clean, kind, N, alpha]);
  const hum = dB(magAt(b, a, (2 * Math.PI * 50) / fs));

  const ref = useCanvas(
    (ctx, w, h) => {
      const top: Box = { x: 50, y: 12, w: w - 64, h: (h - 70) * 0.4 };
      const XF: Range = [0, 500];
      const YF: Range = [-60, 5];
      frame(ctx, top, XF, YF, { xt: [0, 50, 100, 200, 300, 400, 500], yt: [-60, -40, -20, 0], fy: (v) => `${v}dB`, yl: "|H| לפי תדר [Hz]" });
      curve(ctx, top, XF, YF, (f) => dB(magAt(b, a, (2 * Math.PI * f) / fs)), C.c, { w: 2.2, n: 500 });
      ctx.save();
      ctx.strokeStyle = tc("rgba(225,29,72,.5)");
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(mapX(top, XF, 50), top.y);
      ctx.lineTo(mapX(top, XF, 50), top.y + top.h);
      ctx.stroke();
      ctx.restore();
      text(ctx, "זמזום 50Hz", mapX(top, XF, 50) + 4, top.y + 14, C.d, "left", 11);
      const bot: Box = { x: 50, y: top.y + top.h + 34, w: top.w, h: h - top.h - 80 };
      const X: Range = [0, n - 1];
      const Y: Range = [-1.6, 2.3];
      frame(ctx, bot, X, Y, { xt: [0, 250, 500, 750, 1000], fx: (v) => `${v}ms`, yt: [-1, 0, 1, 2] });
      curve(ctx, bot, X, Y, (i) => input[Math.round(i)], tc("rgba(225,29,72,.35)"), { w: 1, n: n - 1 });
      curve(ctx, bot, X, Y, (i) => clean[Math.round(i)], tc("rgba(15,23,42,.55)"), { w: 1.4, dash: [5, 4], n: n - 1 });
      curve(ctx, bot, X, Y, (i) => out[Math.round(i)], C.good, { w: 2, n: n - 1 });
    },
    [b, a, out, input, clean],
  );

  return (
    <div className="sim">
      <Seg value={kind} onChange={setKind} options={[["ma", "ממוצע נע (FIR)"], ["ema", "ממוצע מעריכי (IIR)"], ["notch", "Notch ל-50Hz (IIR)"]]} />
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend items={[[C.c, "תגובה בתדר"], [tc("rgba(225,29,72,.6)"), "כניסה רועשת"], [tc("rgba(15,23,42,.6)"), "האות הנקי"], [C.good, "אחרי המסנן"]]} />
      {kind === "ma" && <Slider label="אורך החלון `N`" value={N} min={1} max={101} step={2} onChange={setN} fmt={(x) => `${x} דגימות`} />}
      {kind === "ema" && <Slider label="`α`" value={alpha} min={0.005} max={1} log onChange={setAlpha} fmt={(x) => num(x, 3)} />}
      {kind === "notch" && <Slider label="רדיוס הקטבים `r`" value={r} min={0.5} max={0.995} step={0.005} onChange={setR} fmt={(x) => x.toFixed(3)} />}
      <div className="readouts">
        <Stat k="שגיאה מול האות הנקי (RMS)" v={num(resid.rms, 3)} tone={resid.rms < 0.15 ? "good" : resid.rms < 0.3 ? "warn" : "bad"} />
        <Stat k="השהיה" v={`${resid.delay} ms`} tone={resid.delay > 30 ? "warn" : undefined} />
        <Stat k="הנחתה ב-50Hz" v={`${num(hum, 1)} dB`} />
        <Stat k="מקדמים" v={`${b.length + a.length - 1}`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Poles and zeros on the z-plane
// ---------------------------------------------------------------------------
export function ZPlaneSim() {
  const [pr, setPr] = useState(0.9);
  const [pa, setPa] = useState(40);
  const [zr, setZr] = useState(1);
  const [za, setZa] = useState(120);
  const P = (pa * Math.PI) / 180;
  const Z = (za * Math.PI) / 180;
  const b = [1, -2 * zr * Math.cos(Z), zr * zr];
  const a = [1, -2 * pr * Math.cos(P), pr * pr];
  const imp = useMemo(() => applyFilter(b, a, Array.from({ length: 50 }, (_, i) => (i ? 0 : 1))), [pr, pa, zr, za]);
  const peak = Math.max(...Array.from({ length: 200 }, (_, i) => magAt(b, a, (i / 199) * Math.PI)));

  const ref = useCanvas(
    (ctx, w, h) => {
      const side = Math.min(h - 20, w * 0.42);
      const cx = 10 + side / 2;
      const cy = h / 2;
      const R = side / 2 - 16;
      ctx.save();
      ctx.strokeStyle = tc("rgba(15,23,42,.2)");
      ctx.beginPath();
      ctx.moveTo(cx - R - 10, cy);
      ctx.lineTo(cx + R + 10, cy);
      ctx.moveTo(cx, cy - R - 10);
      ctx.lineTo(cx, cy + R + 10);
      ctx.stroke();
      ctx.strokeStyle = C.a;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.stroke();
      for (const s of [1, -1]) {
        const px = cx + pr * R * Math.cos(P);
        const py = cy - s * pr * R * Math.sin(P);
        ctx.strokeStyle = pr >= 1 ? tc("#be123c") : C.d;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px - 7, py - 7);
        ctx.lineTo(px + 7, py + 7);
        ctx.moveTo(px + 7, py - 7);
        ctx.lineTo(px - 7, py + 7);
        ctx.stroke();
        ctx.strokeStyle = C.b;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(cx + zr * R * Math.cos(Z), cy - s * zr * R * Math.sin(Z), 7, 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.restore();
      text(ctx, "ω=0", cx + R + 4, cy - 6, C.text, "left", 11);
      text(ctx, "π", cx - R - 6, cy - 6, C.text, "right", 11);

      const x0 = side + 50;
      const top: Box = { x: x0, y: 12, w: w - x0 - 12, h: (h - 64) * 0.55 };
      const X: Range = [0, Math.PI];
      const Y: Range = [-40, Math.max(10, Math.ceil(dB(peak) / 10) * 10)];
      frame(ctx, top, X, Y, { xt: [0, Math.PI / 2, Math.PI], fx: (v) => (v === 0 ? "0" : v < 2 ? "π/2" : "π"), yt: [-40, -20, 0, Y[1]], fy: (v) => `${v}dB` });
      curve(ctx, top, X, Y, (wv) => dB(magAt(b, a, wv)), C.c, { w: 2.2 });
      const bot: Box = { x: x0, y: top.y + top.h + 30, w: top.w, h: h - top.h - 74 };
      const XI: Range = [0, 49];
      const m = Math.max(1, ...imp.map((v) => Math.abs(v)).filter(Number.isFinite));
      const YI: Range = [-Math.min(m, 50), Math.min(m, 50)];
      frame(ctx, bot, XI, YI, { xt: [0, 10, 20, 30, 40], xl: "תגובה לדחף", yt: [YI[0], 0, YI[1]], fy: (v) => num(v, 1) });
      imp.forEach((v, i) => {
        const px = mapX(bot, XI, i);
        const vv = Math.max(YI[0], Math.min(YI[1], v));
        ctx.strokeStyle = C.e;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, mapY(bot, YI, 0));
        ctx.lineTo(px, mapY(bot, YI, vv));
        ctx.stroke();
      });
    },
    [pr, pa, zr, za, imp, peak],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend items={[[C.d, "קטבים (זוג צמוד)"], [C.b, "אפסים"], [C.c, "|H(ω)|"], [C.e, "תגובה לדחף"]]} />
      <Slider label="רדיוס הקוטב" value={pr} min={0} max={1.05} step={0.005} onChange={setPr} fmt={(x) => x.toFixed(3)} />
      <Slider label="זווית הקוטב (תדר)" value={pa} min={0} max={180} step={1} onChange={setPa} fmt={(x) => `${x}°`} />
      <Slider label="רדיוס האפס" value={zr} min={0} max={1.2} step={0.01} onChange={setZr} fmt={(x) => x.toFixed(2)} />
      <Slider label="זווית האפס (תדר)" value={za} min={0} max={180} step={1} onChange={setZa} fmt={(x) => `${x}°`} />
      <div className="readouts">
        <Stat k="יציבות" v={pr < 1 ? "יציב — הקטבים בתוך המעגל" : pr === 1 ? "על הגבול — מתנודד לנצח" : "לא יציב!"} tone={pr < 1 ? "good" : "bad"} />
        <Stat k="שיא ההגבר" v={`${num(dB(peak), 1)} dB`} />
        <Stat k="תדר השיא (מתוך נייקוויסט)" v={`${Math.round((pa / 180) * 100)}%`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Path finding on a grid: BFS, DFS, Dijkstra, A*
// ---------------------------------------------------------------------------
const GW = 24;
const GH = 14;
const START = 2 + 7 * GW;
const GOAL = 21 + 7 * GW;
type Algo = "bfs" | "dfs" | "dijkstra" | "astar";

function defaultGrid() {
  const g = new Array<number>(GW * GH).fill(0);
  for (let y = 2; y < 12; y++) g[11 + y * GW] = 1;
  for (let x = 5; x < 11; x++) g[x + 4 * GW] = 1;
  for (let y = 7; y < 11; y++) for (let x = 14; x < 18; x++) g[x + y * GW] = 2;
  return g;
}

function search(grid: number[], algo: Algo) {
  const cost = (i: number) => (grid[i] === 2 ? 5 : 1);
  const nb = (i: number) => {
    const x = i % GW;
    const y = Math.floor(i / GW);
    const out: number[] = [];
    if (x < GW - 1) out.push(i + 1);
    if (y < GH - 1) out.push(i + GW);
    if (x > 0) out.push(i - 1);
    if (y > 0) out.push(i - GW);
    return out.filter((j) => grid[j] !== 1);
  };
  const prev = new Int32Array(GW * GH).fill(-1);
  const order: number[] = [];
  const seen = new Uint8Array(GW * GH);
  if (algo === "bfs" || algo === "dfs") {
    const list = [START];
    seen[START] = 1;
    while (list.length) {
      const u = algo === "bfs" ? list.shift()! : list.pop()!;
      order.push(u);
      if (u === GOAL) break;
      const ns = nb(u);
      if (algo === "dfs") ns.reverse();
      for (const v of ns)
        if (!seen[v]) {
          seen[v] = 1;
          prev[v] = u;
          list.push(v);
        }
    }
  } else {
    const d = new Float64Array(GW * GH).fill(Infinity);
    const hh = (i: number) => (algo === "astar" ? Math.abs((i % GW) - (GOAL % GW)) + Math.abs(Math.floor(i / GW) - Math.floor(GOAL / GW)) : 0);
    d[START] = 0;
    const open = new Set([START]);
    while (open.size) {
      let u = -1;
      let best = Infinity;
      for (const i of open) {
        const f = d[i] + hh(i);
        if (f < best - 1e-9 || (Math.abs(f - best) < 1e-9 && hh(i) < hh(u))) {
          best = f;
          u = i;
        }
      }
      open.delete(u);
      if (seen[u]) continue;
      seen[u] = 1;
      order.push(u);
      if (u === GOAL) break;
      for (const v of nb(u)) {
        const nd = d[u] + cost(v);
        if (nd < d[v]) {
          d[v] = nd;
          prev[v] = u;
          open.add(v);
        }
      }
    }
  }
  const path: number[] = [];
  if (order.includes(GOAL)) for (let c = GOAL; c !== -1; c = prev[c]) path.unshift(c);
  const pathCost = path.slice(1).reduce((s, i) => s + cost(i), 0);
  return { order, path, pathCost };
}

export function PathfindSim() {
  const [grid, setGrid] = useState(defaultGrid);
  const [algo, setAlgo] = useState<Algo>("bfs");
  const [brush, setBrush] = useState<"wall" | "mud" | "erase">("wall");
  const [startAt, setStartAt] = useState(0);
  const clock = useTime(true);
  const res = useMemo(() => search(grid, algo), [grid, algo]);
  const shown = Math.min(res.order.length, Math.floor((clock - startAt) * 60));
  const done = shown >= res.order.length;
  const painting = useRef(false);

  const restart = () => setStartAt(clock);
  const layout = (w: number, h: number) => {
    const cell = Math.min((w - 8) / GW, (h - 8) / GH);
    return { x0: (w - cell * GW) / 2, y0: 4, cell };
  };

  const ref = useCanvas(
    (ctx, w, h) => {
      const { x0, y0, cell } = layout(w, h);
      const visitedAt = new Map<number, number>();
      for (let k = 0; k < shown; k++) visitedAt.set(res.order[k], k);
      const onPath = new Set(done ? res.path : []);
      for (let i = 0; i < GW * GH; i++) {
        const x = x0 + (i % GW) * cell;
        const y = y0 + Math.floor(i / GW) * cell;
        let fill = tc("rgba(15,23,42,.035)");
        if (grid[i] === 1) fill = tc("#94a3b8");
        else if (grid[i] === 2) fill = tc("rgba(180,120,60,.55)");
        if (visitedAt.has(i) && grid[i] !== 1) {
          const age = (shown - visitedAt.get(i)!) / 60;
          fill = grid[i] === 2 ? tc("rgba(200,140,70,.75)") : `rgba(${tcRgb("59,91,219")},${Math.max(0.22, 0.6 - age * 0.25).toFixed(2)})`;
        }
        if (onPath.has(i)) fill = tc("rgba(217,119,6,.85)");
        ctx.fillStyle = fill;
        ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      }
      for (const [i, c, l] of [
        [START, C.good, "S"],
        [GOAL, C.d, "G"],
      ] as [number, string, string][]) {
        const x = x0 + (i % GW) * cell + cell / 2;
        const y = y0 + Math.floor(i / GW) * cell + cell / 2;
        dot(ctx, x, y, c, cell * 0.38);
        text(ctx, l, x, y + 4, tc("#ffffff"), "center", 11);
      }
    },
    [grid, res, shown, done],
  );

  const paint = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const { x0, y0, cell } = layout(r.width, r.height);
    const gx = Math.floor((e.clientX - r.left - x0) / cell);
    const gy = Math.floor((e.clientY - r.top - y0) / cell);
    if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) return;
    const i = gx + gy * GW;
    if (i === START || i === GOAL) return;
    const v = brush === "wall" ? 1 : brush === "mud" ? 2 : 0;
    if (grid[i] === v) return;
    setGrid((g) => {
      const n = g.slice();
      n[i] = v;
      return n;
    });
    restart();
  };

  return (
    <div className="sim">
      <Seg value={algo} onChange={(a) => (setAlgo(a), restart())} options={[["bfs", "BFS"], ["dfs", "DFS"], ["dijkstra", "דייקסטרה"], ["astar", "A*"]]} />
      <canvas
        ref={ref}
        className="cv clickable"
        dir="ltr"
        style={{ touchAction: "none" }}
        onPointerDown={(e) => {
          painting.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          paint(e);
        }}
        onPointerMove={(e) => painting.current && paint(e)}
        onPointerUp={() => (painting.current = false)}
      />
      <Legend items={[[tc("rgba(59,91,219,.6)"), "משבצות שנבדקו"], [tc("rgba(217,119,6,.85)"), "המסלול שנמצא"], [tc("#94a3b8"), "קיר"], [tc("rgba(180,120,60,.7)"), "בוץ (עלות 5)"]]} />
      <div className="sim-row" style={{ flexWrap: "wrap", gap: 8 }}>
        <Seg value={brush} onChange={setBrush} options={[["wall", "צייר קיר"], ["mud", "צייר בוץ"], ["erase", "מחק"]]} />
        <button type="button" className="btn primary" onClick={restart}>
          ▶ הרץ שוב
        </button>
        <button type="button" className="btn" onClick={() => (setGrid(defaultGrid()), restart())}>
          מפה התחלתית
        </button>
        <button type="button" className="btn" onClick={() => (setGrid(new Array(GW * GH).fill(0)), restart())}>
          נקה הכול
        </button>
      </div>
      <div className="readouts">
        <Stat k="משבצות שנבדקו" v={`${shown}${done ? "" : "…"}`} />
        <Stat k="אורך המסלול (צעדים)" v={done ? (res.path.length ? String(res.path.length - 1) : "אין מסלול") : "…"} />
        <Stat k="עלות המסלול (בוץ = 5)" v={done && res.path.length ? String(res.pathCost) : "…"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Edit distance table, step by step
// ---------------------------------------------------------------------------
export function EditDistanceSim() {
  const [a, setA] = useState("kitten");
  const [b, setB] = useState("sitting");
  const A = a.slice(0, 12);
  const B = b.slice(0, 12);
  const m = A.length;
  const n = B.length;
  const D = useMemo(() => {
    const t = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
    for (let i = 1; i <= m; i++)
      for (let j = 1; j <= n; j++) t[i][j] = Math.min(t[i - 1][j] + 1, t[i][j - 1] + 1, t[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
    return t;
  }, [A, B, m, n]);
  const total = m * n;
  const [k, setK] = useState(0);
  const filled = Math.min(k, total);
  const cur = filled > 0 && filled <= total ? { i: Math.floor((filled - 1) / n) + 1, j: ((filled - 1) % n) + 1 } : null;
  const isFilled = (i: number, j: number) => i === 0 || j === 0 || (i - 1) * n + j <= filled;

  const trace = useMemo(() => {
    if (filled < total) return { cells: new Set<string>(), ops: [] as string[] };
    const cells = new Set<string>();
    const ops: string[] = [];
    let i = m;
    let j = n;
    cells.add(`${i},${j}`);
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1)) {
        ops.unshift(A[i - 1] === B[j - 1] ? `השאר ${A[i - 1]}` : `החלף ${A[i - 1]}→${B[j - 1]}`);
        i--;
        j--;
      } else if (i > 0 && D[i][j] === D[i - 1][j] + 1) {
        ops.unshift(`מחק ${A[i - 1]}`);
        i--;
      } else {
        ops.unshift(`הוסף ${B[j - 1]}`);
        j--;
      }
      cells.add(`${i},${j}`);
    }
    return { cells, ops };
  }, [filled, total, D, A, B, m, n]);

  const cellStyle = (i: number, j: number) => {
    const isCur = cur && cur.i === i && cur.j === j;
    const isSrc = cur && ((i === cur.i - 1 && j === cur.j) || (i === cur.i && j === cur.j - 1) || (i === cur.i - 1 && j === cur.j - 1));
    const onPath = trace.cells.has(`${i},${j}`);
    return {
      width: 30,
      height: 30,
      textAlign: "center" as const,
      fontWeight: 700,
      fontVariantNumeric: "tabular-nums" as const,
      borderRadius: 6,
      background: isCur ? tc("rgba(217,119,6,.35)") : onPath ? tc("rgba(22,163,74,.28)") : isSrc ? tc("rgba(59,91,219,.3)") : tc("rgba(15,23,42,.04)"),
      color: isFilled(i, j) ? tc("#1e293b") : "transparent",
      outline: isCur ? `2px solid ${C.c}` : undefined,
    };
  };

  return (
    <div className="sim">
      <div className="sim-row" style={{ flexWrap: "wrap", gap: 10 }}>
        <label className="ctl-inline">
          מילה א׳{" "}
          <input className="num-in" dir="ltr" value={a} maxLength={12} onChange={(e) => (setA(e.target.value), setK(0))} style={{ width: 130 }} />
        </label>
        <label className="ctl-inline">
          מילה ב׳{" "}
          <input className="num-in" dir="ltr" value={b} maxLength={12} onChange={(e) => (setB(e.target.value), setK(0))} style={{ width: 130 }} />
        </label>
      </div>
      <div style={{ overflowX: "auto", direction: "ltr", margin: "10px 0" }}>
        <table style={{ borderCollapse: "separate", borderSpacing: 3, margin: "0 auto" }} aria-label="טבלת מרחק עריכה">
          <thead>
            <tr>
              <th />
              <th style={{ color: tc("#475569") }}>ε</th>
              {B.split("").map((c, j) => (
                <th key={j} style={{ color: C.b, width: 30 }}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {D.map((row, i) => (
              <tr key={i}>
                <th style={{ color: i ? C.a : tc("#475569"), width: 24 }}>{i ? A[i - 1] : "ε"}</th>
                {row.map((v, j) => (
                  <td key={j} style={cellStyle(i, j)}>
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sim-row" style={{ flexWrap: "wrap", gap: 8 }}>
        <button type="button" className="btn primary" onClick={() => setK((x) => Math.min(total, x + 1))} disabled={filled >= total}>
          צעד ←
        </button>
        <button type="button" className="btn" onClick={() => setK((x) => Math.min(total, x + n))} disabled={filled >= total}>
          שורה שלמה
        </button>
        <button type="button" className="btn" onClick={() => setK(total)}>
          מלא הכול
        </button>
        <button type="button" className="btn" onClick={() => setK(0)}>
          אפס
        </button>
      </div>
      {cur && filled < total && (
        <p className="muted" style={{ fontSize: 14 }}>
          {`תא (${A[cur.i - 1]}, ${B[cur.j - 1]}): ${A[cur.i - 1] === B[cur.j - 1] ? "האותיות שוות — האלכסון בלי תוספת" : "האותיות שונות — המינימום מבין שלושת השכנים + 1"} ⇒ ${D[cur.i][cur.j]}`}
        </p>
      )}
      {trace.ops.length > 0 && (
        <p style={{ fontSize: 14, direction: "rtl" }}>
          <b>הפעולות:</b> {trace.ops.filter((o) => !o.startsWith("השאר")).join(" · ") || "המילים זהות"}
        </p>
      )}
      <div className="readouts">
        <Stat k="מרחק עריכה" v={filled >= total ? String(D[m][n]) : "…"} tone={filled >= total ? "good" : undefined} />
        <Stat k="תאים בטבלה" v={`${filled} / ${total}`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Fibonacci: naive recursion vs memo — number of calls
// ---------------------------------------------------------------------------
export function FibCallsSim() {
  const [n, setN] = useState(20);
  const calls = (k: number) => {
    let a = 1;
    let b = 1; // F(1), F(2)
    for (let i = 2; i <= k + 1; i++) [a, b] = [b, a + b];
    return 2 * a - 1; // 2·F(k+1) − 1
  };
  const naive = calls(n);
  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 50, y: 12, w: w - 64, h: h - 46 };
      const X: Range = [1, 45];
      const Y: Range = [0, 10];
      frame(ctx, b, X, Y, { xt: [1, 10, 20, 30, 40], yt: [0, 2, 4, 6, 8, 10], fy: (v) => `10^${v}`, xl: "n", yl: "קריאות" });
      curve(ctx, b, X, Y, (x) => Math.log10(calls(Math.round(x))), C.d, { w: 2.4 });
      curve(ctx, b, X, Y, (x) => Math.log10(2 * Math.round(x) - 1), C.good, { w: 2.4 });
      hline(ctx, b, Y, 6, tc("rgba(15,23,42,.25)"), "מיליון");
      dot(ctx, mapX(b, X, n), mapY(b, Y, Math.log10(naive)), C.d, 6);
    },
    [n],
  );
  const t = naive * 1e-9;
  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.d, "רקורסיה נאיבית"], [C.good, "עם זיכרון (memo)"]]} />
      <Slider label="n" value={n} min={1} max={45} step={1} onChange={setN} />
      <div className="readouts">
        <Stat k="קריאות — נאיבי" v={naive.toLocaleString("en-US")} tone={naive > 1e8 ? "bad" : naive > 1e5 ? "warn" : "good"} />
        <Stat k="קריאות — memo" v={String(2 * n - 1)} tone="good" />
        <Stat k="זמן נאיבי (1ns לקריאה)" v={t < 1e-3 ? `${num(t * 1e6, 1)} µs` : t < 1 ? `${num(t * 1e3, 1)} ms` : `${num(t, 1)} s`} />
        <Stat k="יחס `calls(n)/calls(n−1)`" v={n > 2 ? num(naive / calls(n - 1), 3) : "—"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5-stage pipeline with hazards
// ---------------------------------------------------------------------------
type Ins = { t: string; op: "load" | "alu" | "store" | "br"; d: string | null; s: string[] };
const PROG: Ins[] = [
  { t: "LOAD  r1, 0(r2)", op: "load", d: "r1", s: ["r2"] },
  { t: "ADD   r3, r1, r4", op: "alu", d: "r3", s: ["r1", "r4"] },
  { t: "SUB   r5, r3, r6", op: "alu", d: "r5", s: ["r3", "r6"] },
  { t: "STORE r5, 4(r2)", op: "store", d: null, s: ["r5", "r2"] },
  { t: "LOAD  r7, 8(r2)", op: "load", d: "r7", s: ["r2"] },
  { t: "BEQ   r7, r0, loop", op: "br", d: null, s: ["r7", "r0"] },
];
const PROG2: Ins[] = [PROG[0], PROG[4], PROG[1], PROG[2], PROG[3], PROG[5]];

export function PipelineSim() {
  const [fwd, setFwd] = useState<"on" | "off">("off");
  const [sched, setSched] = useState<"orig" | "re">("orig");
  const [acc, setAcc] = useState(0.9);
  const prog = sched === "orig" ? PROG : PROG2;
  const ifAt = useMemo(() => {
    const out: number[] = [];
    prog.forEach((ins, i) => {
      let c = i ? out[i - 1] + 1 : 0;
      for (let j = 0; j < i; j++) {
        const p = prog[j];
        if (!p.d || !ins.s.includes(p.d)) continue;
        if (fwd === "off") c = Math.max(c, out[j] + 3); // ID ≥ producer's WB
        else if (p.op === "load") c = Math.max(c, out[j] + 2); // load-use: one bubble
      }
      out.push(c);
    });
    return out;
  }, [prog, fwd]);
  const stalls = ifAt[ifAt.length - 1] - (prog.length - 1);
  const flush = (1 - acc) * 2;
  const cpi = (prog.length + stalls + flush) / prog.length;

  const ST = ["IF", "ID", "EX", "MEM", "WB"];
  const SC = [C.c, C.e, C.good, C.b, C.a];
  const ref = useCanvas(
    (ctx, w, h) => {
      const cols = ifAt[ifAt.length - 1] + 5 + 2;
      const lx = 150;
      const cw = Math.min(40, (w - lx - 10) / cols);
      const rh = Math.min(38, (h - 30) / (prog.length + 1));
      for (let c = 0; c < cols; c++) text(ctx, String(c + 1), lx + c * cw + cw / 2, 14, C.text, "center", 11);
      prog.forEach((ins, i) => {
        const y = 22 + i * rh;
        text(ctx, ins.t, 8, y + rh / 2 + 4, tc("#1e293b"), "left", 12);
        const prevIf = i ? ifAt[i - 1] : -1;
        // bubbles: held in IF/ID while waiting
        for (let c = prevIf + 1; c < ifAt[i]; c++) {
          ctx.fillStyle = tc("rgba(15,23,42,.08)");
          ctx.fillRect(lx + c * cw + 1, y + 2, cw - 2, rh - 6);
          text(ctx, "○", lx + c * cw + cw / 2, y + rh / 2 + 4, C.text, "center", 12);
        }
        ST.forEach((s, k) => {
          const c = ifAt[i] + k;
          ctx.fillStyle = SC[k];
          ctx.globalAlpha = 0.32;
          ctx.fillRect(lx + c * cw + 1, y + 2, cw - 2, rh - 6);
          ctx.globalAlpha = 1;
          text(ctx, s, lx + c * cw + cw / 2, y + rh / 2 + 4, tc("#1e293b"), "center", 10);
        });
      });
      // possible flush after the branch
      const y = 22 + prog.length * rh;
      const bc = ifAt[ifAt.length - 1];
      text(ctx, "(אם החיזוי שגוי)", 8, y + rh / 2 + 4, C.d, "left", 11);
      ctx.globalAlpha = Math.max(0.15, 1 - acc);
      for (let k = 1; k <= 2; k++) {
        ctx.fillStyle = C.d;
        ctx.fillRect(lx + (bc + k) * cw + 1, y + 2, cw - 2, rh - 6);
      }
      ctx.globalAlpha = 1;
      text(ctx, "flush", lx + (bc + 2) * cw, y + rh / 2 + 4, "#fff", "center", 10);
    },
    [ifAt, prog, acc],
  );

  return (
    <div className="sim">
      <div className="sim-row" style={{ flexWrap: "wrap", gap: 8 }}>
        <Seg value={fwd} onChange={setFwd} options={[["off", "בלי forwarding"], ["on", "עם forwarding"]]} />
        <Seg value={sched} onChange={setSched} options={[["orig", "סדר מקורי"], ["re", "תזמון מחדש"]]} />
      </div>
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend items={[[C.c, "IF"], [C.e, "ID"], [C.good, "EX"], [C.b, "MEM"], [C.a, "WB"], [tc("rgba(15,23,42,.3)"), "בועה (עצירה)"], [C.d, "זריקה אחרי חיזוי שגוי"]]} />
      <Slider label="דיוק חיזוי הקפיצה" value={acc} min={0.5} max={1} step={0.01} onChange={setAcc} fmt={(x) => `${Math.round(x * 100)}%`} />
      <div className="readouts">
        <Stat k="בועות מתלויות נתונים" v={String(stalls)} tone={stalls === 0 ? "good" : stalls > 3 ? "bad" : "warn"} />
        <Stat k="עונש קפיצה צפוי" v={`${num(flush, 2)} מחזורים`} />
        <Stat k="CPI" v={num(cpi, 2)} tone={cpi < 1.15 ? "good" : cpi < 1.6 ? "warn" : "bad"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Cache: hit rate by access pattern (direct-mapped)
// ---------------------------------------------------------------------------
export function CacheSim() {
  const [pattern, setPattern] = useState<"seq" | "stride" | "col" | "rand">("seq");
  const [cacheKB, setCache] = useState(2);
  const [line, setLine] = useState(64);
  const [arrKB, setArr] = useState(4);
  const res = useMemo(() => {
    const nLines = (cacheKB * 1024) / line;
    const tags = new Int32Array(nLines).fill(-1);
    const bytes = arrKB * 1024;
    const nInts = bytes / 4;
    const addrs: number[] = [];
    const r = rng(9);
    for (let pass = 0; pass < 2; pass++) {
      if (pattern === "seq") for (let i = 0; i < nInts; i++) addrs.push(i * 4);
      else if (pattern === "stride") for (let s = 0; s < 16; s++) for (let i = s; i < nInts; i += 16) addrs.push(i * 4);
      else if (pattern === "col") {
        const side = Math.round(Math.sqrt(nInts));
        for (let c = 0; c < side; c++) for (let rr = 0; rr < side; rr++) addrs.push((rr * side + c) * 4);
      } else for (let i = 0; i < nInts; i++) addrs.push(Math.floor(r() * nInts) * 4);
    }
    const hits: boolean[] = [];
    const lastTouch = new Float64Array(nLines);
    addrs.forEach((a, k) => {
      const blk = Math.floor(a / line);
      const idx = blk % nLines;
      const hit = tags[idx] === blk;
      if (!hit) tags[idx] = blk;
      lastTouch[idx] = k;
      hits.push(hit);
    });
    const rate = hits.filter(Boolean).length / hits.length;
    return { hits, rate, nLines, tags, lastTouch, total: addrs.length };
  }, [pattern, cacheKB, line, arrKB]);

  const ref = useCanvas(
    (ctx, w, h) => {
      // access strip: first 512 accesses
      const strip = Math.min(512, res.hits.length);
      const sw = (w - 20) / 64;
      const rows = Math.ceil(strip / 64);
      for (let k = 0; k < strip; k++) {
        ctx.fillStyle = res.hits[k] ? tc("rgba(22,163,74,.8)") : tc("rgba(225,29,72,.85)");
        ctx.fillRect(10 + (k % 64) * sw, 22 + Math.floor(k / 64) * 10, sw - 1, 8);
      }
      text(ctx, "512 הגישות הראשונות (ירוק = פגיעה)", w - 10, 14, C.text, "right", 11);
      // cache lines
      const y0 = 22 + rows * 10 + 30;
      text(ctx, `המטמון: ${res.nLines} שורות של ${line}B`, w - 10, y0 - 10, C.text, "right", 11);
      const per = Math.min(64, res.nLines);
      const cw = (w - 20) / per;
      const ch = Math.min(18, (h - y0 - 10) / Math.ceil(res.nLines / per));
      for (let i = 0; i < res.nLines; i++) {
        const recent = res.lastTouch[i] / res.total;
        ctx.fillStyle = res.tags[i] < 0 ? tc("rgba(15,23,42,.05)") : `rgba(${tcRgb("59,91,219")},${(0.2 + 0.7 * recent).toFixed(2)})`;
        ctx.fillRect(10 + (i % per) * cw, y0 + Math.floor(i / per) * ch, cw - 1, ch - 2);
      }
    },
    [res, line],
  );

  return (
    <div className="sim">
      <Seg
        value={pattern}
        onChange={setPattern}
        options={[
          ["seq", "רציף"],
          ["stride", "קפיצות של 64B"],
          ["col", "מטריצה לפי עמודות"],
          ["rand", "אקראי"],
        ]}
      />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="גודל המטמון" value={cacheKB} min={0.5} max={16} log onChange={(v) => setCache(2 ** Math.round(Math.log2(v)))} fmt={(x) => `${x >= 1 ? x : x * 1024} ${x >= 1 ? "KB" : "B"}`} />
      <Slider label="גודל שורה" value={line} min={16} max={128} log onChange={(v) => setLine(2 ** Math.round(Math.log2(v)))} fmt={(x) => `${x} B`} />
      <Slider label="גודל המערך" value={arrKB} min={1} max={64} log onChange={(v) => setArr(2 ** Math.round(Math.log2(v)))} fmt={(x) => `${x} KB`} />
      <div className="readouts">
        <Stat k="שיעור פגיעה" v={`${num(100 * res.rate, 1)}%`} tone={res.rate > 0.9 ? "good" : res.rate > 0.6 ? "warn" : "bad"} />
        <Stat k="זמן ממוצע (1ns / 100ns)" v={`${num(1 + (1 - res.rate) * 100, 1)} ns`} />
        <Stat k="המערך נכנס במטמון?" v={arrKB <= cacheKB ? "כן" : "לא"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// DRAM retention and refresh
// ---------------------------------------------------------------------------
export function DramRefreshSim() {
  const [temp, setTemp] = useState(45);
  const [refresh, setRefresh] = useState(64);
  const SIDE = 16;
  const cells = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: SIDE * SIDE }, () => ({ bit: r() < 0.5 ? 1 : 0, ret25: 60 * Math.exp(1.0 * gauss(r)) }));
  }, []);
  const factor = 2 ** ((temp - 25) / 10);
  const clock = useTime(true);
  const phase = ((clock * 1000 * 0.25) % refresh) / 1000; // slowed to quarter speed for viewing
  const failed = cells.filter((c) => c.bit && c.ret25 / factor < refresh / 1000).length;
  const overhead = (8192 * 350e-9) / (refresh / 1000);

  const ref = useCanvas(
    (ctx, w, h) => {
      const cell = Math.min((w - 20) / SIDE, (h - 40) / SIDE);
      const x0 = (w - cell * SIDE) / 2;
      cells.forEach((c, i) => {
        const x = x0 + (i % SIDE) * cell;
        const y = 8 + Math.floor(i / SIDE) * cell;
        const ret = c.ret25 / factor;
        const fails = c.bit && ret < refresh / 1000;
        let fill = tc("rgba(15,23,42,.05)");
        if (c.bit) {
          const q = Math.exp(-phase / ret);
          fill = fails && q < 0.5 ? tc("rgba(225,29,72,.95)") : `rgba(${tcRgb("13,148,136")},${(0.15 + 0.8 * q).toFixed(2)})`;
        }
        ctx.fillStyle = fill;
        ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      });
      const by = 8 + SIDE * cell + 10;
      ctx.fillStyle = tc("rgba(15,23,42,.08)");
      ctx.fillRect(x0, by, cell * SIDE, 8);
      ctx.fillStyle = C.c;
      ctx.fillRect(x0, by, (cell * SIDE * phase * 1000) / refresh, 8);
      text(ctx, "זמן מאז הרענון האחרון", x0 + cell * SIDE, by + 22, C.text, "right", 11);
    },
    [cells, factor, phase, refresh],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend items={[[tc("rgba(13,148,136,.9)"), "ביט 1 — מטען מלא"], [tc("rgba(13,148,136,.25)"), "מטען שדלף"], [tc("rgba(225,29,72,.95)"), "ביט שהתהפך לפני הרענון"]]} />
      <Slider label="טמפרטורה" value={temp} min={0} max={105} step={1} onChange={setTemp} fmt={(x) => `${x}°C`} />
      <Slider label="מרווח רענון" value={refresh} min={8} max={4000} log onChange={(v) => setRefresh(Math.round(v))} fmt={(x) => (x >= 1000 ? `${num(x / 1000, 2)} s` : `${Math.round(x)} ms`)} />
      <div className="readouts">
        <Stat k="ביטים שאבדו (מתוך 256)" v={String(failed)} tone={failed ? "bad" : "good"} />
        <Stat k="זמן שהזיכרון תפוס ברענון" v={`${num(100 * overhead, 2)}%`} tone={overhead > 0.1 ? "bad" : overhead > 0.03 ? "warn" : "good"} />
        <Stat k="זליגה ביחס ל-25°C" v={`×${num(factor, 1)}`} />
      </div>
    </div>
  );
}
