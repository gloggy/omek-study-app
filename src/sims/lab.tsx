import { Rich } from "../components/Rich";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { C, curve, dot, frame, hline, mapX, mapY, text, useCanvas, useTime, vline, type Box, type Range } from "../lib/canvas";
import { Legend, Seg, Slider, Stat, num, si } from "./ui";
import { tc, tcRgb } from "../lib/theme";

// ---------------------------------------------------------------------------
// Shared lab bench: a measurement table, a scatter plot and a least-squares line.
// ---------------------------------------------------------------------------
export interface Pt {
  x: number;
  y: number;
}

export interface Fit {
  m: number;
  b: number;
  sm: number;
  sb: number;
  r2: number;
}

export function linfit(pts: Pt[]): Fit | null {
  const n = pts.length;
  if (n < 2) return null;
  const mx = pts.reduce((a, p) => a + p.x, 0) / n;
  const my = pts.reduce((a, p) => a + p.y, 0) / n;
  const sxx = pts.reduce((a, p) => a + (p.x - mx) ** 2, 0);
  if (sxx === 0) return null;
  const sxy = pts.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0);
  const m = sxy / sxx;
  const b = my - m * mx;
  const ssr = pts.reduce((a, p) => a + (p.y - m * p.x - b) ** 2, 0);
  const sst = pts.reduce((a, p) => a + (p.y - my) ** 2, 0);
  const s2 = n > 2 ? ssr / (n - 2) : 0;
  return { m, b, sm: Math.sqrt(s2 / sxx), sb: Math.sqrt(s2 * (1 / n + mx * mx / sxx)), r2: sst > 0 ? 1 - ssr / sst : 1 };
}

/** Gaussian noise (Box–Muller). */
export const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

const nice = (lo: number, hi: number): Range => {
  if (lo === hi) return [lo - 1, hi + 1];
  const pad = (hi - lo) * 0.12;
  return [lo - pad, hi + pad];
};

function ticks([lo, hi]: Range, n = 5): number[] {
  const raw = (hi - lo) / n;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-12; v += step) out.push(Number(v.toPrecision(6)));
  return out;
}

export function LabBench(props: {
  points: Pt[];
  onClear: () => void;
  onUndo: () => void;
  xLabel: string;
  yLabel: string;
  fx?: (v: number) => string;
  fy?: (v: number) => string;
  includeZero?: boolean;
  results?: (fit: Fit) => ReactNode;
}) {
  const { points, xLabel, yLabel, fx = (v) => num(v), fy = (v) => num(v), includeZero = true } = props;
  const fit = linfit(points);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 52, y: 14, w: w - 68, h: h - 52 };
      if (!points.length) {
        text(ctx, "עוד אין מדידות — לחץ ״מדוד ורשום״", w / 2, h / 2, C.text, "center", 13);
        return;
      }
      const xs = points.map((p) => p.x).concat(includeZero ? [0] : []);
      const ys = points.map((p) => p.y).concat(includeZero ? [0] : []);
      const X = nice(Math.min(...xs), Math.max(...xs));
      const Y = nice(Math.min(...ys), Math.max(...ys));
      frame(ctx, b, X, Y, { xt: ticks(X), yt: ticks(Y), fx: (v) => num(v), fy: (v) => num(v), xl: xLabel, yl: yLabel });
      if (fit) curve(ctx, b, X, Y, (x) => fit.m * x + fit.b, C.c, { w: 2, dash: [6, 4] });
      for (const p of points) dot(ctx, mapX(b, X, p.x), mapY(b, Y, p.y), C.b, 5);
    },
    [points, fit?.m, fit?.b],
  );

  return (
    <div className="bench">
      <canvas ref={ref} className="cv" dir="ltr" />
      <div className="bench-row">
        <div className="bench-table" dir="ltr">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>
                  <Rich text={xLabel} />
                </th>
                <th>
                  <Rich text={yLabel} />
                </th>
              </tr>
            </thead>
            <tbody>
              {points.slice(-8).map((p, i) => (
                <tr key={i}>
                  <td>{points.length - Math.min(points.length, 8) + i + 1}</td>
                  <td>{fx(p.x)}</td>
                  <td>{fy(p.y)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {points.length > 8 && <div className="muted small">ועוד {points.length - 8} מדידות קודמות</div>}
        </div>
        <div className="bench-side">
          <div className="sim-row">
            <button type="button" className="btn" disabled={!points.length} onClick={props.onUndo}>
              בטל אחרונה
            </button>
            <button type="button" className="btn" disabled={!points.length} onClick={props.onClear}>
              נקה טבלה
            </button>
          </div>
          {fit ? (
            <div className="readouts">
              <Stat k="שיפוע הקו" v={`${num(fit.m, 3)} ± ${num(fit.sm, 2)}`} />
              <Stat k="חיתוך עם הציר" v={`${num(fit.b, 3)} ± ${num(fit.sb, 2)}`} />
              <Stat k="R²" v={num(fit.r2, 4)} tone={fit.r2 > 0.99 ? "good" : fit.r2 > 0.95 ? "warn" : "bad"} />
              {props.results?.(fit)}
            </div>
          ) : (
            <p className="muted small">צריך לפחות 2 מדידות בערכים שונים כדי להעביר קו. 5–6 מדידות על פני כל הטווח ייתנו תוצאה טובה.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function wavelengthColor(nm: number, a = 1): string {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm < 380) [r, g, b] = [0.55, 0.3, 1];
  else if (nm < 440) [r, g, b] = [-(nm - 440) / 60, 0, 1];
  else if (nm < 490) [r, g, b] = [0, (nm - 440) / 50, 1];
  else if (nm < 510) [r, g, b] = [0, 1, -(nm - 510) / 20];
  else if (nm < 580) [r, g, b] = [(nm - 510) / 70, 1, 0];
  else if (nm < 645) [r, g, b] = [1, -(nm - 645) / 65, 0];
  else [r, g, b] = [1, 0, 0];
  return `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;
}

// ---------------------------------------------------------------------------
// Young's double slit
// ---------------------------------------------------------------------------
export function YoungSim() {
  const [lam, setLam] = useState(633); // nm
  const [d, setD] = useState(0.25); // mm
  const [a, setA] = useState(0.04); // mm
  const [L, setL] = useState(1.5); // m
  const [mystery, setMystery] = useState<"known" | "hidden">("known");
  const secret = useRef(450 + Math.round(Math.random() * 230));
  const [pts, setPts] = useState<Pt[]>([]);
  const lamNow = mystery === "hidden" ? secret.current : lam;
  const spacing = (lamNow * 1e-9 * L) / (d * 1e-3) * 1e3; // mm
  // In the hidden-laser mode the colour would give λ away, so draw it neutral.
  const hue = (a = 1) => (mystery === "hidden" ? `rgba(${tcRgb("15,23,42")},${a})` : wavelengthColor(lamNow, a));
  const Ymax = 15;

  const ref = useCanvas(
    (ctx, w, h) => {
      const strip = 46;
      // the screen itself is dark, like a real lab screen, so dark fringes read as dark
      ctx.fillStyle = tc("#0f172a");
      ctx.fillRect(12, 10, w - 24, strip);
      for (let px = 0; px < w - 24; px++) {
        const y = -Ymax + ((2 * Ymax) * px) / (w - 24);
        const I = Math.min(1, intensity(y) * 1.05);
        ctx.fillStyle = mystery === "hidden" ? `rgba(255,255,255,${I})` : hue(I);
        ctx.fillRect(12 + px, 10, 1, strip);
      }
      ctx.strokeStyle = C.axis;
      ctx.strokeRect(12, 10, w - 24, strip);
      const b: Box = { x: 12, y: strip + 30, w: w - 24, h: h - strip - 58 };
      const X: Range = [-Ymax, Ymax];
      const Y: Range = [0, 1.1];
      frame(ctx, b, X, Y, { xt: [-15, -10, -5, 0, 5, 10, 15], xl: "מיקום על המסך [mm]" });
      curve(ctx, b, X, Y, (y) => envelope(y), tc("rgba(15,23,42,.3)"), { dash: [5, 4], w: 1.3, n: 600 });
      curve(ctx, b, X, Y, (y) => intensity(y), hue(), { w: 2.2, n: 1200 });
      if (spacing < 2 * Ymax) {
        const y0 = mapY(b, Y, 1.04);
        ctx.strokeStyle = C.c;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(mapX(b, X, 0), y0);
        ctx.lineTo(mapX(b, X, spacing), y0);
        ctx.stroke();
        text(ctx, "Δy", mapX(b, X, spacing / 2), y0 - 4, C.c, "center");
      }
    },
    [lamNow, d, a, L, mystery],
  );

  function envelope(y: number) {
    const beta = (Math.PI * a * 1e-3 * (y * 1e-3)) / (lamNow * 1e-9 * L);
    return beta === 0 ? 1 : (Math.sin(beta) / beta) ** 2;
  }
  function intensity(y: number) {
    const phi = (Math.PI * d * 1e-3 * (y * 1e-3)) / (lamNow * 1e-9 * L);
    return Math.cos(phi) ** 2 * envelope(y);
  }

  const measure = () => setPts((p) => [...p, { x: L, y: spacing * (1 + 0.015 * gauss()) }]);

  return (
    <div className="sim">
      <Seg
        value={mystery}
        onChange={(v) => {
          setMystery(v);
          setPts([]);
          if (v === "hidden") secret.current = 450 + Math.round(Math.random() * 230);
        }}
        options={[
          ["known", "לייזר ידוע"],
          ["hidden", "לייזר לא ידוע — מצא את λ"],
        ]}
      />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[hue(), "עוצמה על המסך"], [tc("rgba(15,23,42,.4)"), "מעטפת של סדק יחיד"]]} />
      {mystery === "known" && <Slider label="אורך גל `λ`" value={lam} min={400} max={700} step={1} onChange={setLam} fmt={(x) => `${x} nm`} />}
      <Slider label="מרחק בין הסדקים `d`" value={d} min={0.1} max={1} step={0.01} onChange={setD} fmt={(x) => `${x.toFixed(2)} mm`} />
      <Slider label="רוחב סדק `a`" value={a} min={0.01} max={0.1} step={0.005} onChange={setA} fmt={(x) => `${x.toFixed(3)} mm`} />
      <Slider label="מרחק למסך `L`" value={L} min={0.5} max={3} step={0.05} onChange={setL} fmt={(x) => `${x.toFixed(2)} m`} />
      <div className="sim-row">
        <button type="button" className="btn primary" onClick={measure}>
          📏 מדוד ורשום (L, Δy)
        </button>
        <span className="muted small">שנה את L בין מדידה למדידה, ושמור על d קבוע.</span>
      </div>
      <LabBench
        points={pts}
        onClear={() => setPts([])}
        onUndo={() => setPts((p) => p.slice(0, -1))}
        xLabel="L [m]"
        yLabel="Δy [mm]"
        fx={(v) => v.toFixed(2)}
        fy={(v) => v.toFixed(3)}
        results={(fit) => (
          <>
            <Stat k="`λ = שיפוע · d`" v={`${num(fit.m * d * 1e3, 0)} ± ${num(fit.sm * d * 1e3, 0)} nm`} tone="good" />
            {mystery === "hidden" && <Stat k="הערך האמיתי (לבדיקה)" v={pts.length >= 5 ? `${secret.current} nm` : "יוצג אחרי 5 מדידות"} />}
          </>
        )}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Photoelectric effect
// ---------------------------------------------------------------------------
const METALS: [string, string, number][] = [
  ["Cs", "צזיום", 2.1],
  ["Na", "נתרן", 2.28],
  ["Zn", "אבץ", 4.3],
];
const HC = 1239.84; // eV·nm

export function PhotoSim() {
  const [metal, setMetal] = useState("Na");
  const [lam, setLam] = useState(400);
  const [inten, setInten] = useState(0.6);
  const [pts, setPts] = useState<Pt[]>([]);
  const phi = METALS.find((m) => m[0] === metal)![2];
  const E = HC / lam;
  const Vs = Math.max(0, E - phi);
  const emits = E > phi;
  const t = useTime(emits && inten > 0);
  const f14 = 2.99792458e8 / (lam * 1e-9) / 1e14;

  const ref = useCanvas(
    (ctx, w, h) => {
      const left = Math.min(220, w * 0.42);
      // tube
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(left / 2 + 6, h / 2, left / 2 - 10, h / 2 - 20, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = tc("#64748b");
      ctx.fillRect(28, h / 2 - 50, 10, 100);
      ctx.fillStyle = C.c;
      ctx.fillRect(left - 30, h / 2 - 40, 6, 80);
      text(ctx, "מתכת", 33, h / 2 + 66, C.text, "center");
      text(ctx, "אנודה", left - 27, h / 2 + 56, C.c, "center");
      // light
      const col = wavelengthColor(Math.max(380, lam), 0.85);
      for (let i = 0; i < 4; i++) {
        const y = h / 2 - 40 + i * 26;
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k <= 30; k++) {
          const x = 4 + k * 1.1;
          const yy = y - 30 + k * 0.9 + Math.sin(k * 0.9) * 3;
          if (k) ctx.lineTo(x, yy);
          else ctx.moveTo(x, yy);
        }
        ctx.stroke();
      }
      if (lam < 380) text(ctx, "UV", 14, h / 2 - 66, C.e, "center");
      // electrons
      if (emits && inten > 0) {
        const n = Math.round(4 + inten * 10);
        for (let i = 0; i < n; i++) {
          const u = ((t * (0.35 + Vs * 0.25) + i / n) % 1);
          const x = 40 + u * (left - 74);
          const y = h / 2 - 40 + ((i * 37) % 80);
          ctx.fillStyle = C.b;
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // I–V
      const b: Box = { x: left + 40, y: 16, w: w - left - 56, h: h - 52 };
      const X: Range = [-4.5, 2];
      const Y: Range = [0, 1.15];
      frame(ctx, b, X, Y, { xt: [-4, -3, -2, -1, 0, 1, 2], yt: [0, 0.5, 1], xl: "מתח האנודה [V]", yl: "זרם" });
      const Isat = emits ? inten : 0;
      curve(ctx, b, X, Y, (V) => (V >= 0 ? Isat : V <= -Vs ? 0 : Isat * Math.pow((V + Vs) / Vs, 1.5)), C.b, { w: 2.4, n: 500 });
      if (emits) vline(ctx, b, X, -Vs, C.d, "−V_stop");
    },
    [t, lam, inten, metal],
  );

  return (
    <div className="sim">
      <Seg value={metal} onChange={(v) => { setMetal(v); setPts([]); }} options={METALS.map(([s, n, p]) => [s, `${n} (φ=${p}eV)`] as [string, string])} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="אורך גל האור `λ`" value={lam} min={200} max={700} step={5} onChange={setLam} fmt={(x) => `${x} nm`} />
      <Slider label="עוצמת האור" value={inten} min={0} max={1} step={0.05} onChange={setInten} fmt={(x) => `${Math.round(x * 100)}%`} />
      <div className="readouts">
        <Stat k="אנרגיית פוטון `hf`" v={`${num(E, 2)} eV`} />
        <Stat k="תדר" v={`${num(f14, 2)}×10¹⁴ Hz`} />
        <Stat k="מתח עצירה" v={emits ? `${num(Vs, 2)} V` : "אין פליטה"} tone={emits ? "good" : "bad"} />
      </div>
      <div className="sim-row">
        <button
          type="button"
          className="btn primary"
          disabled={!emits || inten === 0}
          onClick={() => setPts((p) => [...p, { x: f14, y: Vs + 0.03 * gauss() }])}
        >
          <Rich text="📏 מדוד ורשום (f, V_stop)" />
        </button>
        <span className="muted small">{emits ? "שנה את אורך הגל בין מדידות." : "מתחת לסף — אין אלקטרונים, ולא משנה כמה חזק האור."}</span>
      </div>
      <LabBench
        points={pts}
        onClear={() => setPts([])}
        onUndo={() => setPts((p) => p.slice(0, -1))}
        xLabel="f [10¹⁴ Hz]"
        yLabel="V_stop [V]"
        includeZero={false}
        fx={(v) => v.toFixed(2)}
        fy={(v) => v.toFixed(3)}
        results={(fit) => (
          <>
            <Stat k="`h = e · שיפוע`" v={`${num(fit.m * 1.602177e-19 * 1e-14 * 1e34, 3)} ± ${num(fit.sm * 1.602177e-19 * 1e-14 * 1e34, 2)} ×10⁻³⁴ J·s`} tone="good" />
            <Stat k="פונקציית עבודה (מהחיתוך)" v={`${num(-fit.b, 2)} eV`} />
            <Stat k="הערך המקובל של h" v="6.626×10⁻³⁴ J·s" />
          </>
        )}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Millikan oil drop
// ---------------------------------------------------------------------------
const E_CHARGE = 1.602177e-19;
const RHO = 875;
const G = 9.81;
const ETA = 1.82e-5;
const GAP = 5e-3;

function newDrop() {
  const r = (0.45 + Math.random() * 0.45) * 1e-6;
  const n = 1 + Math.floor(Math.random() * 6);
  return { r, n, id: Math.random() };
}

export function MillikanSim() {
  const [drop, setDrop] = useState(newDrop);
  const [V, setV] = useState(0);
  const [qs, setQs] = useState<number[]>([]);
  const [grid, setGrid] = useState(false);
  const pos = useRef({ y: 0, last: 0, id: 0 });
  const t = useTime(true);

  const m = (4 / 3) * Math.PI * drop.r ** 3 * RHO;
  const q = drop.n * E_CHARGE;
  const v = ((q * V) / GAP - m * G) / (6 * Math.PI * ETA * drop.r); // m/s, + = up
  const vb = (m * G * GAP) / q;

  if (pos.current.id !== drop.id) pos.current = { y: 0, last: t, id: drop.id };
  const dt = Math.min(0.1, t - pos.current.last);
  pos.current.last = t;
  pos.current.y = Math.max(-260, Math.min(260, pos.current.y + v * 1e6 * dt)); // µm
  const lost = Math.abs(pos.current.y) >= 260;
  const balanced = Math.abs(v * 1e6) < 0.6;

  const ref = useCanvas(
    (ctx, w, h) => {
      const cx = w * 0.32;
      ctx.fillStyle = C.c;
      ctx.fillRect(cx - 120, 14, 240, 6);
      ctx.fillRect(cx - 120, h - 20, 240, 6);
      text(ctx, "+", cx - 132, 22, C.c, "center", 14);
      text(ctx, "−", cx - 132, h - 12, C.c, "center", 14);
      // eyepiece scale
      ctx.strokeStyle = C.grid;
      for (let i = -5; i <= 5; i++) {
        const y = h / 2 - i * ((h - 60) / 10);
        ctx.beginPath();
        ctx.moveTo(cx - 40, y);
        ctx.lineTo(cx + 40, y);
        ctx.stroke();
      }
      const py = h / 2 - (pos.current.y / 260) * ((h - 60) / 2);
      ctx.fillStyle = lost ? tc("rgba(217,119,6,.25)") : tc("#f59e0b");
      ctx.beginPath();
      ctx.arc(cx, py, 6, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, lost ? "הטיפה ברחה מהשדה" : balanced ? "מאוזנת ✓" : v > 0 ? "עולה ↑" : "יורדת ↓", cx + 50, py + 4, balanced ? C.good : C.text, "left", 12);
      // charge number line
      const b: Box = { x: w * 0.62, y: 18, w: w * 0.34, h: h - 50 };
      const Y: Range = [0, 11];
      frame(ctx, b, [0, 1], Y, { yt: [0, 2, 4, 6, 8, 10], fy: (v) => `${v}`, yl: "q [10⁻¹⁹ C]" });
      if (grid) for (let k = 1; k <= 6; k++) hline(ctx, b, Y, (k * E_CHARGE) / 1e-19, tc("rgba(13,148,136,.45)"), `${k}e`);
      qs.forEach((qq, i) => dot(ctx, b.x + b.w * (0.15 + ((i * 0.37) % 0.7)), mapY(b, Y, qq / 1e-19), C.a, 4.5));
    },
    [t, qs, grid, drop],
  );

  const eEst = useMemo(() => {
    if (qs.length < 3) return null;
    // Every e/k also "fits"; take the LARGEST value whose fit is within 5% of the best one.
    const scan: { e: number; err: number }[] = [];
    for (let e = 1.2e-19; e <= 2.2e-19; e += 0.0005e-19) {
      const err = qs.reduce((a, qq) => {
        const k = Math.max(1, Math.round(qq / e));
        return a + (qq / k - e) ** 2;
      }, 0);
      scan.push({ e, err });
    }
    const minErr = Math.min(...scan.map((s) => s.err));
    return Math.max(...scan.filter((s) => s.err <= minErr * 1.05 + 1e-45).map((s) => s.e));
  }, [qs]);

  return (
    <div className="sim">
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Slider label="מתח בין הלוחות `V`" value={V} min={0} max={700} step={0.5} onChange={setV} fmt={(x) => `${x.toFixed(1)} V`} />
      <div className="readouts">
        <Stat k="רדיוס הטיפה (מנפילה חופשית)" v={`${num(drop.r * 1e6, 3)} µm`} />
        <Stat k="מהירות הטיפה" v={`${num(v * 1e6, 1)} µm/s`} tone={balanced ? "good" : undefined} />
        <Stat k="מסת הטיפה" v={`${num(m * 1e15, 3)}×10⁻¹⁵ kg`} />
      </div>
      <div className="sim-row">
        <button
          type="button"
          className="btn primary"
          disabled={!balanced || lost}
          onClick={() => {
            setQs((list) => [...list, (m * G * GAP) / V]);
            setDrop(newDrop());
            setV(0);
          }}
        >
          📏 רשום את המטען (q = mgd/V)
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setDrop(newDrop());
            setV(0);
          }}
        >
          טיפה חדשה
        </button>
        <button type="button" className={"btn" + (grid ? " primary" : "")} onClick={() => setGrid(!grid)}>
          {grid ? "הסתר" : "הצג"} כפולות של e
        </button>
      </div>
      <p className="sim-note">
        כוון את המתח עד שהטיפה עומדת במקום (|v| &lt; 0.6 µm/s), ואז רשום. {vb > 700 && "לטיפה הזו צריך יותר מ-700V — קח טיפה חדשה."}
      </p>
      <div className="readouts">
        <Stat k="טיפות שנמדדו" v={qs.length} />
        <Stat k="הערכת e מהנתונים" v={eEst ? `${num(eEst / 1e-19, 3)}×10⁻¹⁹ C` : "צריך לפחות 3 טיפות"} tone={eEst ? "good" : undefined} />
        <Stat k="הערך המקובל" v="1.602×10⁻¹⁹ C" />
      </div>
      {qs.length > 0 && (
        <button type="button" className="link-btn" onClick={() => setQs([])}>
          נקה מדידות
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Hall effect
// ---------------------------------------------------------------------------
const SAMPLES: [string, string, number, number][] = [
  ["nSi", "סיליקון n", 1e21, -1],
  ["pGe", "גרמניום p", 4e20, 1],
  ["Cu", "נחושת", 8.5e28, -1],
  ["unknown", "דגימה לא ידועה", 0, 0],
];

export function HallSim() {
  const [sample, setSample] = useState("nSi");
  const [B, setB] = useState(0.4);
  const [I, setI] = useState(10); // mA
  const [tmm, setT] = useState(0.5);
  const [pts, setPts] = useState<Pt[]>([]);
  const secret = useRef({ n: 10 ** (20 + Math.random() * 1.5), s: Math.random() < 0.5 ? -1 : 1 });
  const sDef = SAMPLES.find((x) => x[0] === sample)!;
  const n = sample === "unknown" ? secret.current.n : sDef[2];
  const sign = sample === "unknown" ? secret.current.s : sDef[3];
  // V_H = V(top) − V(bottom). With I to the right and B out of the page, the magnetic force pushes
  // BOTH carrier types down, so electrons leave the top positive and holes leave it negative.
  const VH = (-sign * (I * 1e-3) * B) / (n * E_CHARGE * tmm * 1e-3);
  const time = useTime(true);

  const ref = useCanvas(
    (ctx, w, h) => {
      const x0 = 40;
      const x1 = w - 40;
      const y0 = h / 2 - 50;
      const y1 = h / 2 + 50;
      ctx.fillStyle = tc("rgba(100,116,139,.18)");
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.strokeStyle = C.axis;
      ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      // B symbols
      const into = B < 0;
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 2; j++) {
          const x = x0 + 40 + i * ((x1 - x0 - 80) / 5);
          const y = y0 + 28 + j * 44;
          ctx.strokeStyle = tc("rgba(147,51,234,.5)");
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, Math.PI * 2);
          ctx.stroke();
          if (into) {
            ctx.beginPath();
            ctx.moveTo(x - 4, y - 4);
            ctx.lineTo(x + 4, y + 4);
            ctx.moveTo(x + 4, y - 4);
            ctx.lineTo(x - 4, y + 4);
            ctx.stroke();
          } else {
            ctx.fillStyle = tc("rgba(147,51,234,.7)");
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      text(ctx, `B ${B === 0 ? "" : into ? "(נכנס לדף)" : "(יוצא מהדף)"}`, x1, y0 - 10, C.e, "right");
      // current arrow
      ctx.strokeStyle = C.c;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(8, h / 2);
      ctx.lineTo(x0, h / 2);
      ctx.stroke();
      text(ctx, "I →", 10, h / 2 - 8, C.c);
      // carriers: drift along the current (holes) or against it (electrons); deflected by the magnetic force
      const nC = 18;
      const defl = Math.max(-1, Math.min(1, B * 2)); // + = towards the bottom edge, for both carrier types
      for (let i = 0; i < nC; i++) {
        const u = ((time * 0.15 * (I / 10) + i / nC) % 1);
        const x = sign > 0 ? x0 + u * (x1 - x0) : x1 - u * (x1 - x0);
        const lane = ((i * 7) % 9) / 8 - 0.5;
        const y = h / 2 + lane * 70 + defl * Math.min(1, u * 3) * 14;
        ctx.fillStyle = sign > 0 ? C.d : C.b;
        ctx.beginPath();
        ctx.arc(x, Math.max(y0 + 5, Math.min(y1 - 5, y)), 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // accumulated edge charge
      const topSign = VH > 0 ? "+" : "−";
      const botSign = VH > 0 ? "−" : "+";
      if (Math.abs(B) > 0.01 && I > 0) {
        for (let i = 0; i < 9; i++) {
          const x = x0 + 20 + i * ((x1 - x0 - 40) / 8);
          text(ctx, topSign, x, y0 + 12, topSign === "+" ? C.d : C.b, "center", 13);
          text(ctx, botSign, x, y1 - 3, botSign === "+" ? C.d : C.b, "center", 13);
        }
      }
      text(ctx, "V_H נמדד בין הדופן העליונה לתחתונה", w / 2, y1 + 26, C.text, "center");
    },
    [time, B, I, sample],
  );

  return (
    <div className="sim">
      <Seg value={sample} onChange={(v) => { setSample(v); setPts([]); }} options={SAMPLES.map(([id, name]) => [id, name] as [string, string])} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.b, "אלקטרונים"], [C.d, "חורים"]]} />
      <Slider label="שדה מגנטי `B`" value={B} min={-1} max={1} step={0.02} onChange={setB} fmt={(x) => `${x.toFixed(2)} T`} />
      <Slider label="זרם `I`" value={I} min={0} max={50} step={1} onChange={setI} fmt={(x) => `${x} mA`} />
      <Slider label="עובי הדגימה `t`" value={tmm} min={0.1} max={1} step={0.05} onChange={setT} fmt={(x) => `${x.toFixed(2)} mm`} />
      <div className="readouts">
        <Stat k="מתח הול `V_H`" v={si(VH, "V")} tone={Math.abs(VH) < 1e-6 ? "warn" : undefined} />
        <Stat k="מה מדיד במעבדה?" v={Math.abs(VH) < 1e-6 ? "קטן מדי — מתחת לרעש" : "כן"} tone={Math.abs(VH) < 1e-6 ? "bad" : "good"} />
      </div>
      <div className="sim-row">
        <button type="button" className="btn primary" onClick={() => setPts((p) => [...p, { x: B, y: (VH + 0.01 * Math.abs(VH) * gauss() + 2e-5 * gauss()) * 1e3 }])}>
          <Rich text="📏 מדוד ורשום (B, V_H)" />
        </button>
        <span className="muted small">החזק את I ו-t קבועים, ושנה את B בין מדידות.</span>
      </div>
      <LabBench
        points={pts}
        onClear={() => setPts([])}
        onUndo={() => setPts((p) => p.slice(0, -1))}
        xLabel="B [T]"
        yLabel="V_H [mV]"
        fx={(v) => v.toFixed(2)}
        fy={(v) => v.toFixed(3)}
        results={(fit) => {
          const nEst = Math.abs((I * 1e-3) / ((fit.m * 1e-3) * E_CHARGE * tmm * 1e-3));
          return (
            <>
              <Stat k="צפיפות נשאים `n = I/(e·t·שיפוע)`" v={`${nEst.toExponential(2)} m⁻³`} tone="good" />
              <Stat k="סוג הנשאים (לפי סימן השיפוע)" v={fit.m > 0 ? "אלקטרונים (n)" : "חורים (p)"} />
            </>
          );
        }}
      />
    </div>
  );
}

