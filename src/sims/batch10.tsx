import { useMemo, useState } from "react";
import { C, curve, dot, frame, hline, mapX, mapY, text, useCanvas, vline, type Box, type Range } from "../lib/canvas";
import { gauss, rng } from "./batch2";
import { Legend, Seg, Slider, Stat, num } from "./ui";
import { tc } from "../lib/theme";

const HB = 0.0381; // ħ²/(2m₀) in eV·nm²

// ---------------------------------------------------------------------------
// Tunneling through a rectangular barrier
// ---------------------------------------------------------------------------
export function TunnelingSim() {
  const [V0, setV0] = useState(1);
  const [d, setD] = useState(0.8);
  const [E, setE] = useState(0.5);
  const [mass, setMass] = useState<"free" | "gaas">("free");
  const ms = mass === "free" ? 1 : 0.067;
  const Tof = (e: number, dd: number) => {
    if (e <= 0) return 0;
    if (Math.abs(e - V0) < 1e-6) return 1 / (1 + (ms * V0 * dd * dd) / (4 * HB) * 1);
    if (e < V0) {
      const k = Math.sqrt(((V0 - e) * ms) / HB);
      const sh = Math.sinh(k * dd);
      return 1 / (1 + (V0 * V0 * sh * sh) / (4 * e * (V0 - e)));
    }
    const k2 = Math.sqrt(((e - V0) * ms) / HB);
    const sn = Math.sin(k2 * dd);
    return 1 / (1 + (V0 * V0 * sn * sn) / (4 * e * (e - V0)));
  };
  const T = Tof(E, d);
  const kappa = E < V0 ? Math.sqrt(((V0 - E) * ms) / HB) : 0;
  const per = Math.exp(-2 * kappa * 0.1);

  const ref = useCanvas(
    (ctx, w, h) => {
      const half = (w - 30) / 2;
      const b1: Box = { x: 56, y: 14, w: half - 56, h: h - 50 };
      const X1: Range = [0, 4];
      const Y1: Range = [-12, 0];
      frame(ctx, b1, X1, Y1, { xt: [0, 1, 2, 3, 4], fx: (v) => `${v}eV`, yt: [-12, -9, -6, -3, 0], fy: (v) => `10^${v}`, xl: "אנרגיית האלקטרון", yl: "העברה T" });
      vline(ctx, b1, X1, V0, C.e, "V₀");
      curve(ctx, b1, X1, Y1, (e) => Math.max(-12, Math.log10(Math.max(1e-13, Tof(e, d)))), C.a, { w: 2.4, n: 600 });
      dot(ctx, mapX(b1, X1, E), mapY(b1, Y1, Math.max(-12, Math.log10(Math.max(1e-13, T)))), C.c, 6);
      const b2: Box = { x: half + 56, y: 14, w: half - 46, h: h - 50 };
      const X2: Range = [0, 3];
      frame(ctx, b2, X2, Y1, { xt: [0, 1, 2, 3], fx: (v) => `${v}nm`, yt: [-12, -9, -6, -3, 0], fy: (v) => `10^${v}`, xl: "עובי המחסום d" });
      curve(ctx, b2, X2, Y1, (dd) => Math.max(-12, Math.log10(Math.max(1e-13, Tof(E, Math.max(0.01, dd))))), C.d, { w: 2.4 });
      dot(ctx, mapX(b2, X2, d), mapY(b2, Y1, Math.max(-12, Math.log10(Math.max(1e-13, T)))), C.c, 6);
    },
    [V0, d, E, ms, T],
  );

  return (
    <div className="sim">
      <Seg value={mass} onChange={setMass} options={[["free", "אלקטרון חופשי"], ["gaas", "אלקטרון ב-GaAs (m* = 0.067)"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, "T מול אנרגיה"], [C.d, "T מול עובי"], [C.c, "המצב הנוכחי"]]} />
      <Slider label="גובה המחסום V₀" value={V0} min={0.1} max={3} step={0.05} onChange={setV0} fmt={(x) => `${x.toFixed(2)} eV`} />
      <Slider label="עובי המחסום d" value={d} min={0.1} max={3} step={0.05} onChange={setD} fmt={(x) => `${x.toFixed(2)} nm`} />
      <Slider label="אנרגיית האלקטרון E" value={E} min={0.02} max={4} step={0.02} onChange={setE} fmt={(x) => `${x.toFixed(2)} eV`} />
      <div className="readouts">
        <Stat k="הסתברות מעבר" v={T > 1e-3 ? `${num(T * 100, 2)}%` : T.toExponential(1)} tone={T > 0.1 ? "good" : T > 1e-4 ? "warn" : "bad"} />
        <Stat k="κ" v={E < V0 ? `${num(kappa, 2)} /nm` : "— (מעל המחסום)"} />
        <Stat k="כל 0.1nm נוסף" v={E < V0 ? `×${num(per, 2)}` : "—"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Quantum dot: colour from size (approximate Brus model for CdSe)
// ---------------------------------------------------------------------------
function nmToRgb(nm: number) {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm >= 380 && nm < 440) [r, g, b] = [-(nm - 440) / 60, 0, 1];
  else if (nm < 490) [r, g, b] = [0, (nm - 440) / 50, 1];
  else if (nm < 510) [r, g, b] = [0, 1, -(nm - 510) / 20];
  else if (nm < 580) [r, g, b] = [(nm - 510) / 70, 1, 0];
  else if (nm < 645) [r, g, b] = [1, -(nm - 645) / 65, 0];
  else if (nm <= 780) [r, g, b] = [1, 0, 0];
  const f = nm < 380 || nm > 780 ? 0.15 : nm < 420 ? 0.3 + (0.7 * (nm - 380)) / 40 : nm > 700 ? 0.3 + (0.7 * (780 - nm)) / 80 : 1;
  return `rgb(${Math.round(255 * r * f)},${Math.round(255 * g * f)},${Math.round(255 * b * f)})`;
}

export function QuantumDotSim() {
  const [D, setD] = useState(4);
  const R = D / 2;
  const Eg = 1.74;
  const conf = 1.9 / (R * R);
  const coul = 0.24 / R;
  const E = Eg + conf - coul;
  const lam = 1240 / E;

  const ref = useCanvas(
    (ctx, w, h) => {
      // spectrum bar
      const bx = 40;
      const bw = w - 80;
      for (let i = 0; i < bw; i++) {
        const nm = 380 + (400 * i) / bw;
        ctx.fillStyle = nmToRgb(nm);
        ctx.fillRect(bx + i, 20, 1, 26);
      }
      const px = bx + ((Math.min(780, Math.max(380, lam)) - 380) / 400) * bw;
      ctx.fillStyle = C.text;
      ctx.beginPath();
      ctx.moveTo(px, 50);
      ctx.lineTo(px - 7, 62);
      ctx.lineTo(px + 7, 62);
      ctx.fill();
      text(ctx, `${Math.round(lam)} nm`, px, 78, C.text, "center", 12);
      [400, 500, 600, 700].forEach((nm) => text(ctx, `${nm}`, bx + ((nm - 380) / 400) * bw, 16, C.text, "center", 10));
      // dots of different size, current highlighted
      const cy = h * 0.68;
      [2, 3, 4, 5, 6, 8].forEach((dd, i) => {
        const rr = dd / 2;
        const ee = Eg + 1.9 / (rr * rr) - 0.24 / rr;
        const x = 60 + (i * (w - 120)) / 5;
        ctx.fillStyle = nmToRgb(1240 / ee);
        ctx.beginPath();
        ctx.arc(x, cy, 6 + dd * 3.2, 0, 2 * Math.PI);
        ctx.fill();
        text(ctx, `${dd}nm`, x, cy + 44, C.text, "center", 11);
      });
      ctx.strokeStyle = C.c;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w / 2, cy, 6 + D * 3.2 + 6, 0, 2 * Math.PI);
      ctx.fillStyle = nmToRgb(lam);
      ctx.fill();
      ctx.stroke();
      text(ctx, "הנקודה שלך", w / 2, cy - 6 - D * 3.2 - 14, C.c, "center", 12);
    },
    [D, lam],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="קוטר הנקודה (CdSe)" value={D} min={1.6} max={10} step={0.1} onChange={setD} fmt={(x) => `${x.toFixed(1)} nm`} />
      <div className="readouts">
        <Stat k="פער אנרגיה של החומר" v="1.74 eV" />
        <Stat k="תוספת כליאה" v={`+${num(conf - coul, 2)} eV`} />
        <Stat k="אנרגיית פליטה" v={`${num(E, 2)} eV`} />
        <Stat k="אורך גל" v={`${Math.round(lam)} nm`} tone={lam > 380 && lam < 780 ? "good" : "warn"} />
      </div>
      <p className="small muted">מודל מקורב (משוואת ברוס עם מקדמים אמפיריים) — מספיק כדי לראות את המגמה: נקודה קטנה ⇒ כחול, גדולה ⇒ אדום.</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Thomson e/m tube: velocity selector or circular orbit
// ---------------------------------------------------------------------------
export function ThomsonBeamSim() {
  const [mode, setMode] = useState<"sel" | "circ">("sel");
  const [V, setV] = useState(2000);
  const [Vp, setVp] = useState(300);
  const [Icoil, setIcoil] = useState(0.5);
  const [earth, setEarth] = useState<"off" | "on">("off");
  const em = 1.7588e11;
  const kB = 7.79e-4; // T/A for the Helmholtz pair
  const Bcoil = kB * Icoil;
  const B = Bcoil + (earth === "on" ? 5e-5 : 0);
  const v = Math.sqrt(2 * em * V);
  const Ef = mode === "sel" ? Vp / 0.05 : 0;
  const path = useMemo(() => {
    const pts: [number, number][] = [];
    let x = 0;
    let y = 0;
    let vx = v;
    let vy = 0;
    const R0 = 0.09;
    // small enough steps for tight circles too
    const dt = Math.min(0.002 / v, B > 0 ? 0.05 / (em * B) : Infinity);
    for (let i = 0; i < 20000; i++) {
      if (i % 5 === 0) pts.push([x, y]);
      const inPlates = x > 0.03 && x < 0.15;
      const ex = mode === "sel" && inPlates ? Ef : 0;
      // velocity selector: the coil field acts over the same stretch as the plates
      const bHere = mode === "sel" && !inPlates ? 0 : B;
      const ax = em * vy * bHere;
      const ay = em * (ex - vx * bHere);
      vx += ax * dt;
      vy += ay * dt;
      x += vx * dt;
      y += vy * dt;
      if (Math.hypot(x - R0, y) > R0) break;
    }
    return pts;
  }, [v, B, Ef, mode]);
  const exitY = (() => {
    const p = path.find((q) => q[0] >= 0.15);
    return p ? p[1] : path[path.length - 1][1];
  })();
  const rTrue = v / (em * B);
  const emCircle = (2 * V) / (Bcoil * Bcoil * rTrue * rTrue);
  const emSel = (Ef * Ef) / (2 * V * Bcoil * Bcoil);
  const balanced = Math.abs(exitY) < 0.001;

  const ref = useCanvas(
    (ctx, w, h) => {
      const s = Math.min((w - 40) / 0.2, (h - 30) / 0.2);
      const ox = w / 2 - 0.09 * s;
      const oy = h / 2;
      const P = (x: number, y: number) => [ox + x * s, oy - y * s] as const;
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ox + 0.09 * s, oy, 0.09 * s, 0, 2 * Math.PI);
      ctx.stroke();
      // grid (1cm)
      ctx.strokeStyle = C.grid;
      for (let g = -9; g <= 9; g++) {
        ctx.beginPath();
        ctx.moveTo(...P(0, g / 100));
        ctx.lineTo(...P(0.18, g / 100));
        ctx.stroke();
      }
      if (mode === "sel") {
        ctx.fillStyle = C.d;
        ctx.fillRect(P(0.03, 0.025)[0], P(0.03, 0.025)[1] - 4, 0.12 * s, 4);
        ctx.fillStyle = C.a;
        ctx.fillRect(P(0.03, -0.025)[0], P(0.03, -0.025)[1], 0.12 * s, 4);
      }
      ctx.strokeStyle = C.c;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      path.forEach(([x, y], i) => (i ? ctx.lineTo(...P(x, y)) : ctx.moveTo(...P(x, y))));
      ctx.stroke();
      dot(ctx, ...P(0, 0), C.d, 5);
      text(ctx, "תותח", P(0, 0)[0] + 4, P(0, 0)[1] + 22, C.text, "left", 11);
      if (mode === "sel") text(ctx, balanced ? "הקרן ישרה — מאוזן!" : exitY > 0 ? "הכוח החשמלי גובר" : "הכוח המגנטי גובר", w / 2, 18, balanced ? C.good : C.text, "center", 13);
    },
    [path, mode, balanced, exitY],
  );

  return (
    <div className="sim">
      <Seg value={mode} onChange={setMode} options={[["sel", "בורר מהירויות (E + B)"], ["circ", "מעגל (B בלבד)"]]} />
      <Seg value={earth} onChange={setEarth} options={[["off", "בלי שדה כדור הארץ"], ["on", "עם שדה כדור הארץ (50µT)"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="מתח מאיץ V" value={V} min={100} max={3000} step={50} onChange={setV} fmt={(x) => `${x} V`} />
      {mode === "sel" && <Slider label="מתח הלוחות (מרווח 5cm)" value={Vp} min={0} max={1500} step={10} onChange={setVp} fmt={(x) => `${x} V`} />}
      <Slider label="זרם בסלילים" value={Icoil} min={0} max={3} step={0.01} onChange={setIcoil} fmt={(x) => `${x.toFixed(2)} A`} />
      <div className="readouts">
        <Stat k="B מהסלילים" v={`${num(Bcoil * 1000, 3)} mT`} />
        <Stat k="מהירות" v={`${num(v / 1e7, 2)}·10⁷ m/s`} />
        {mode === "sel" ? (
          <>
            <Stat k="E / B" v={Bcoil > 0 ? `${num(Ef / Bcoil / 1e7, 2)}·10⁷ m/s` : "—"} tone={balanced ? "good" : undefined} />
            <Stat k="e/m (אם מאוזן)" v={balanced && Bcoil > 0 ? `${num(emSel / 1e11, 3)}·10¹¹` : "—"} tone={balanced ? "good" : undefined} />
          </>
        ) : (
          <>
            <Stat k="רדיוס" v={Number.isFinite(rTrue) && rTrue < 1 ? `${num(rTrue * 100, 2)} cm` : "—"} />
            <Stat k="e/m מחושב" v={Bcoil > 0 && rTrue < 0.2 ? `${num(emCircle / 1e11, 3)}·10¹¹` : "—"} tone={Math.abs(emCircle / em - 1) < 0.02 ? "good" : "warn"} />
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Cavendish torsion balance with a light lever
// ---------------------------------------------------------------------------
export function CavendishSim() {
  const [M, setM] = useState(1.5);
  const [r, setR] = useState(4.6);
  const [T, setT] = useState(600);
  const [damp, setDamp] = useState(2);
  const G = 6.674e-11;
  const Lrod = 0.1;
  const D = 3;
  const theta = (G * M * T * T) / (2 * Math.PI * Math.PI * Lrod * (r / 100) ** 2);
  const tau = damp * T;
  const total = 6 * T;
  const noise = useMemo(() => {
    const g = rng(4);
    return Array.from({ length: 401 }, () => gauss(g));
  }, []);
  const spot = (t: number) => {
    // masses at +θ before t=0, swapped to −θ at t = 0, back to +θ at t = 3T
    // two step responses: −2θ at t = 0 and +2θ at t = 3T
    const step = (tt: number) => 1 - Math.exp(-tt / tau) * Math.cos((2 * Math.PI * tt) / T);
    const th = theta - 2 * theta * step(t) + (t >= 3 * T ? 2 * theta * step(t - 3 * T) : 0);
    return 2 * th * D * 100; // cm
  };
  const deltaS = 4 * theta * D * 100;
  const Gmeas = (2 * Math.PI * Math.PI * Lrod * (r / 100) ** 2 * (deltaS / 100 / (4 * D))) / (M * T * T);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 56, y: 14, w: w - 76, h: h - 50 };
      const X: Range = [0, total / 60];
      const amp = Math.max(2, 2 * theta * D * 100 * 3.4);
      const Y: Range = [-amp, amp];
      frame(ctx, b, X, Y, { xt: [0, total / 240, total / 120, (3 * total) / 240, total / 60].map((v) => Math.round(v)), yt: [-amp, 0, amp].map((v) => Math.round(v)), xl: "זמן [דקות]", yl: "מיקום הנקודה [cm]" });
      hline(ctx, b, Y, 2 * theta * D * 100, tc("rgba(59,91,219,.5)"), "שיווי משקל א");
      hline(ctx, b, Y, -2 * theta * D * 100, tc("rgba(225,29,72,.5)"), "שיווי משקל ב");
      vline(ctx, b, X, (3 * T) / 60, tc("rgba(15,23,42,.3)"), "החלפה");
      curve(ctx, b, X, Y, (tm) => spot(tm * 60) + 0.008 * amp * noise[Math.min(400, Math.round((tm * 60 * 400) / total))], C.c, { w: 2, n: 400 });
    },
    [M, r, T, damp, theta],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="מסת הכדורים הגדולים M" value={M} min={0.5} max={5} step={0.1} onChange={setM} fmt={(x) => `${x.toFixed(1)} kg`} />
      <Slider label="מרחק בין המרכזים r" value={r} min={3} max={8} step={0.1} onChange={setR} fmt={(x) => `${x.toFixed(1)} cm`} />
      <Slider label="זמן המחזור (חוט רך ⇒ ארוך)" value={T} min={120} max={900} step={10} onChange={setT} fmt={(x) => `${x} s`} />
      <Slider label="ריסון (במחזורים)" value={damp} min={0.5} max={6} step={0.5} onChange={setDamp} />
      <div className="readouts">
        <Stat k="זווית הסטייה θ" v={`${num(theta * 1000, 2)} mrad`} />
        <Stat k="הפרש בין המצבים על הסרגל (D = 3m)" v={`${num(deltaS, 1)} cm`} tone="good" />
        <Stat k="G מחושב" v={`${num(Gmeas * 1e11, 3)}·10⁻¹¹`} />
      </div>
      <p className="small muted">{"G = 2π²·L·r²·θ / (M·T²), עם L = 10cm ו-θ = Δs / 4D."}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Rutherford scattering: trajectories and counts vs angle
// ---------------------------------------------------------------------------
const BIN = 10;

export function RutherfordSim() {
  const [model, setModel] = useState<"nuc" | "plum">("nuc");
  const [Ek, setEk] = useState(5);
  const [Z, setZ] = useState<"79" | "47" | "13">("79");
  const [fired, setFired] = useState(0);
  const [hist, setHist] = useState<number[]>(() => new Array(18).fill(0));
  const [recent, setRecent] = useState<{ b: number; th: number }[]>([]);
  const z = Number(Z);
  const dClose = (1.44 * 2 * z) / Ek; // fm
  const bmax = 40 * (1.44 * 2 * 79) / 5; // fixed beam area for every setting (fm)
  const reset = () => {
    setFired(0);
    setHist(new Array(18).fill(0));
    setRecent([]);
  };
  const fire = (n: number) => {
    const r = rng(1000 + fired * 7 + n);
    const h = hist.slice();
    const rec: { b: number; th: number }[] = [];
    for (let i = 0; i < n; i++) {
      const b = bmax * Math.sqrt(r());
      let th: number;
      if (model === "nuc") th = 2 * Math.atan(dClose / (2 * b));
      else th = Math.abs(gauss(r)) * 0.02 * (5 / Ek) * (z / 79);
      const deg = (th * 180) / Math.PI;
      h[Math.min(17, Math.floor(deg / BIN))] += 1;
      if (i < 40) rec.push({ b, th });
    }
    setHist(h);
    setRecent(rec);
    setFired(fired + n);
  };
  const back = hist.slice(9).reduce((a, b) => a + b, 0);

  const ref = useCanvas(
    (ctx, w, h) => {
      const half = w * 0.45;
      const cx = half * 0.62;
      const cy = h / 2;
      ctx.fillStyle = model === "nuc" ? C.text : tc("rgba(225,29,72,.15)");
      ctx.beginPath();
      ctx.arc(cx, cy, model === "nuc" ? 5 : 60, 0, 2 * Math.PI);
      ctx.fill();
      text(ctx, model === "nuc" ? "גרעין" : "אטום ״עוגת צימוקים״", cx, cy + (model === "nuc" ? 22 : 78), C.text, "center", 11);
      ctx.strokeStyle = tc("rgba(225,29,72,.55)");
      ctx.lineWidth = 1.4;
      recent.forEach((e, i) => {
        const side = i % 2 ? 1 : -1;
        const yb = side * Math.min(cy - 10, 4 + 90 * Math.sqrt(e.b / bmax));
        const R = Math.max(w, h);
        ctx.beginPath();
        ctx.moveTo(6, cy + yb);
        // deflected away from the nucleus: up if it passed above, down if below
        ctx.quadraticCurveTo(cx, cy + yb, cx + R * Math.cos(e.th), cy + yb + side * R * Math.sin(e.th));
        ctx.stroke();
      });
      // histogram
      const b: Box = { x: half + 40, y: 14, w: w - half - 56, h: h - 50 };
      const X: Range = [0, 180];
      const top = Math.max(1, Math.log10(Math.max(1, ...hist)) + 0.5);
      const Y: Range = [0, top];
      frame(ctx, b, X, Y, { xt: [0, 45, 90, 135, 180], fx: (v) => `${v}°`, yt: [0, 1, 2, 3, 4].filter((v) => v <= top), fy: (v) => `10^${v}`, xl: "זווית פיזור", yl: "ספירות" });
      const bw = b.w / 18;
      hist.forEach((c, i) => {
        if (!c) return;
        const hh = (Math.log10(c + 1) / top) * b.h;
        ctx.fillStyle = i >= 9 ? C.d : C.a;
        ctx.fillRect(b.x + i * bw + 1, b.y + b.h - hh, bw - 2, hh);
      });
      if (fired > 0 && model === "nuc") {
        // Rutherford expectation per bin: N·P(bin) with P from b-distribution
        const pb = (deg: number) => {
          const th = (deg * Math.PI) / 180;
          const bb = dClose / (2 * Math.tan(th / 2));
          return Math.min(1, (bb / bmax) ** 2);
        };
        curve(ctx, b, X, Y, (deg) => {
          const lo = Math.floor(deg / BIN) * BIN;
          const n = fired * (pb(lo) - pb(lo + BIN));
          return n > 0 ? Math.log10(n + 1) : 0;
        }, C.c, { w: 1.8, dash: [5, 4] });
      }
    },
    [hist, recent, model, fired, dClose],
  );

  return (
    <div className="sim">
      <Seg value={model} onChange={(m) => (setModel(m), reset())} options={[["nuc", "מודל הגרעין (רתרפורד)"], ["plum", "עוגת צימוקים (תומסון)"]]} />
      <Seg value={Z} onChange={(v) => (setZ(v), reset())} options={[["79", "זהב Z=79"], ["47", "כסף Z=47"], ["13", "אלומיניום Z=13"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, "ספירות < 90°"], [C.d, "ספירות ≥ 90° (חזרה לאחור)"], [C.c, "צפי רתרפורד"]]} />
      <Slider label="אנרגיית האלפא" value={Ek} min={1} max={10} step={0.5} onChange={(v) => (setEk(v), reset())} fmt={(x) => `${x} MeV`} />
      <div className="seg" role="group">
        <button type="button" onClick={() => fire(2000)}>ירה 2,000</button>
        <button type="button" onClick={() => fire(20000)}>ירה 20,000</button>
        <button type="button" onClick={reset}>אפס</button>
      </div>
      <div className="readouts">
        <Stat k="נורו" v={fired.toLocaleString("en-US")} />
        <Stat k="חזרו לאחור (≥ 90°)" v={`${back} (${fired ? num((back / fired) * 1e4, 2) : 0} לכל 10,000)`} tone={back > 0 ? "good" : undefined} />
        <Stat k="מרחק גישה חזיתי" v={`${num(dClose, 1)} fm`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Stern–Gerlach: classical smear vs two spots; two magnets in sequence
// ---------------------------------------------------------------------------
export function SternGerlachSim() {
  const [mode, setMode] = useState<"one" | "two">("one");
  const [kind, setKind] = useState<"q" | "cl">("q");
  const [grad, setGrad] = useState(1);
  const [ang, setAng] = useState(90);
  const [shots, setShots] = useState<number[]>([]);
  const [count, setCount] = useState({ up: 0, down: 0 });
  const fire = (n: number) => {
    const r = rng(shots.length * 13 + count.up * 7 + count.down + n);
    if (mode === "one") {
      const add: number[] = [];
      for (let i = 0; i < n; i++) {
        const mz = kind === "q" ? (r() < 0.5 ? 1 : -1) : 2 * r() - 1; // classical: cosθ uniform
        add.push(mz * grad + 0.06 * gauss(r));
      }
      setShots(shots.concat(add).slice(-3000));
    } else {
      const p = Math.cos(((ang * Math.PI) / 180) / 2) ** 2;
      let up = 0;
      for (let i = 0; i < n; i++) if (r() < p) up++;
      setCount({ up: count.up + up, down: count.down + n - up });
    }
  };
  const reset = () => {
    setShots([]);
    setCount({ up: 0, down: 0 });
  };
  const pUp = Math.cos(((ang * Math.PI) / 180) / 2) ** 2;
  const tot = count.up + count.down;

  const ref = useCanvas(
    (ctx, w, h) => {
      if (mode === "one") {
        const sx = w / 2;
        const r = rng(9);
        ctx.strokeStyle = C.axis;
        ctx.strokeRect(sx - 60, 10, 120, h - 20);
        shots.forEach((z) => {
          const y = h / 2 - z * (h / 2 - 30) * 0.8;
          ctx.fillStyle = C.c;
          ctx.fillRect(sx - 40 + r() * 80, y, 2, 2);
        });
        text(ctx, "לוח הגלאי", sx, h - 4, C.text, "center", 11);
        if (!shots.length) text(ctx, "לחץ ״שלח״ כדי לירות אטומים", sx, h / 2, C.text, "center", 12);
        text(ctx, "+z", sx + 70, 24, C.text, "left", 12);
        text(ctx, "−z", sx + 70, h - 20, C.text, "left", 12);
      } else {
        const b: Box = { x: 50, y: 20, w: w - 70, h: h - 56 };
        const X: Range = [0, 360];
        const Y: Range = [0, 1];
        frame(ctx, b, X, Y, { xt: [0, 90, 180, 270, 360], fx: (v) => `${v}°`, yt: [0, 0.5, 1], fy: (v) => `${Math.round(v * 100)}%`, xl: "זווית המגנט השני", yl: "חלק ״למעלה״" });
        curve(ctx, b, X, Y, (a) => Math.cos(((a * Math.PI) / 180) / 2) ** 2, C.a, { w: 2.4 });
        if (tot) dot(ctx, mapX(b, X, ang), mapY(b, Y, count.up / tot), C.c, 7);
        vline(ctx, b, X, ang, tc("rgba(217,119,6,.5)"));
      }
    },
    [mode, shots, ang, count, tot],
  );

  return (
    <div className="sim">
      <Seg value={mode} onChange={(m) => (setMode(m), reset())} options={[["one", "מגנט אחד"], ["two", "שני מגנטים (z ואז זווית θ)"]]} />
      {mode === "one" && <Seg value={kind} onChange={(k) => (setKind(k), reset())} options={[["q", "קוונטי (מה שקורה)"], ["cl", "קלאסי (מה שציפו)"]]} />}
      <canvas ref={ref} className="cv" dir="ltr" />
      {mode === "one" ? (
        <Slider label="גרדיאנט השדה" value={grad} min={0.2} max={1} step={0.05} onChange={(g) => (setGrad(g), reset())} fmt={(x) => `×${x.toFixed(2)}`} />
      ) : (
        <Slider label="זווית המגנט השני θ" value={ang} min={0} max={360} step={5} onChange={(a) => (setAng(a), setCount({ up: 0, down: 0 }))} fmt={(x) => `${x}°`} />
      )}
      <div className="seg" role="group">
        <button type="button" onClick={() => fire(100)}>שלח 100 אטומים</button>
        <button type="button" onClick={() => fire(1000)}>שלח 1,000</button>
        <button type="button" onClick={reset}>אפס</button>
      </div>
      <div className="readouts">
        {mode === "one" ? (
          <Stat k="אטומים על הלוח" v={shots.length} />
        ) : (
          <>
            <Stat k="למעלה / למטה" v={`${count.up} / ${count.down}`} />
            <Stat k="נמדד" v={tot ? `${num((count.up / tot) * 100, 1)}%` : "—"} />
            <Stat k="צפי cos²(θ/2)" v={`${num(pUp * 100, 1)}%`} tone="good" />
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Compton scattering: shifted line, energies, and a fit for h/mc
// ---------------------------------------------------------------------------
export function ComptonSim() {
  const [E, setE] = useState(17.5);
  const [th, setTh] = useState(90);
  const [pts, setPts] = useState<{ x: number; y: number }[]>([]);
  const lc = 2.426; // pm
  const lam = 1239.84 / E; // pm, E in keV
  const one = 1 - Math.cos((th * Math.PI) / 180);
  const dl = lc * one;
  const lam2 = lam + dl;
  const E2 = 1239.84 / lam2;
  const Ke = E - E2;
  const sxx = pts.reduce((a, p) => a + p.x * p.x, 0);
  const slope = sxx > 1e-9 ? pts.reduce((a, p) => a + p.x * p.y, 0) / sxx : NaN;
  const record = () => {
    const r = rng(pts.length * 31 + Math.round(th));
    setPts(pts.concat({ x: one, y: dl + 0.08 * gauss(r) }));
  };

  const ref = useCanvas(
    (ctx, w, h) => {
      const half = (w - 30) / 2;
      const b1: Box = { x: 40, y: 14, w: half - 40, h: h - 50 };
      const span = Math.max(8, dl * 2.2);
      const X1: Range = [lam - span * 0.4, lam + span * 1.1];
      const Y1: Range = [0, 1.1];
      frame(ctx, b1, X1, Y1, { xt: [lam, lam2].map((v) => +v.toFixed(1)), xl: "אורך גל [pm]" });
      const g = (x: number, c: number, wd: number) => Math.exp(-(((x - c) / wd) ** 2));
      curve(ctx, b1, X1, Y1, (x) => 0.45 * g(x, lam, span * 0.04) + 0.9 * g(x, lam2, span * 0.055), C.a, { w: 2.4, n: 600 });
      vline(ctx, b1, X1, lam, tc("rgba(15,23,42,.35)"), "λ");
      vline(ctx, b1, X1, lam2, C.c, "λ'");
      const b2: Box = { x: half + 50, y: 14, w: half - 40, h: h - 50 };
      const X2: Range = [0, 2];
      const Y2: Range = [0, 5.5];
      frame(ctx, b2, X2, Y2, { xt: [0, 0.5, 1, 1.5, 2], yt: [0, 1, 2, 3, 4, 5], xl: "1 − cos θ", yl: "Δλ [pm]" });
      curve(ctx, b2, X2, Y2, (x) => lc * x, tc("rgba(15,23,42,.25)"), { w: 1.4, dash: [4, 4] });
      if (pts.length >= 2 && Number.isFinite(slope)) curve(ctx, b2, X2, Y2, (x) => slope * x, C.good, { w: 2.2 });
      pts.forEach((p) => dot(ctx, mapX(b2, X2, p.x), mapY(b2, Y2, p.y), C.c, 5));
    },
    [E, th, pts, lam, lam2, dl, slope],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, "ספקטרום מפוזר"], [C.c, "קו מוזז / מדידות"], [C.good, "התאמת קו"]]} />
      <Slider label="אנרגיית הפוטון" value={E} min={10} max={1000} log onChange={setE} fmt={(x) => `${x < 100 ? x.toFixed(1) : Math.round(x)} keV`} />
      <Slider label="זווית פיזור θ" value={th} min={0} max={180} step={5} onChange={setTh} fmt={(x) => `${x}°`} />
      <div className="seg" role="group">
        <button type="button" onClick={record}>רשום מדידה</button>
        <button type="button" onClick={() => setPts([])}>נקה</button>
      </div>
      <div className="readouts">
        <Stat k="λ → λ'" v={`${num(lam, 2)} → ${num(lam2, 2)} pm`} />
        <Stat k="Δλ" v={`${num(dl, 3)} pm`} tone="good" />
        <Stat k="אנרגיה אחרי הפיזור" v={`${num(E2, 1)} keV`} />
        <Stat k="אנרגיית האלקטרון" v={`${num(Ke, 2)} keV`} />
        <Stat k="h/mc מההתאמה" v={pts.length >= 2 && Number.isFinite(slope) ? `${num(slope, 3)} pm` : "רשום לפחות 2, לא ב-0°"} />
      </div>
    </div>
  );
}
