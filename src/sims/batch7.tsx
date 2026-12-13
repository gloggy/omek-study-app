import { useMemo, useState } from "react";
import { C, curve, dot, frame, hline, mapX, mapY, subBox, text, useCanvas, vline, type Box, type Range } from "../lib/canvas";
import { gauss, rng } from "./batch2";
import { Legend, Seg, Slider, Stat, num } from "./ui";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------------------
// Elevator trip: jerk-limited S-curve, trip time and motor power
// ---------------------------------------------------------------------------
type Prof = { t: number[]; x: number[]; v: number[]; a: number[] };

function sCurve(D: number, vmax: number, amax: number, j: number): Prof {
  const dAcc = (vp: number) => (vp >= (amax * amax) / j ? (vp * (vp / amax + amax / j)) / 2 : vp * Math.sqrt(vp / j));
  let vp = vmax;
  if (2 * dAcc(vmax) > D) {
    let lo = 0;
    let hi = vmax;
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (2 * dAcc(mid) > D) hi = mid;
      else lo = mid;
    }
    vp = lo;
  }
  let t1: number;
  let t2: number;
  if (vp >= (amax * amax) / j) {
    t1 = amax / j;
    t2 = vp / amax - amax / j;
  } else {
    t1 = Math.sqrt(vp / j);
    t2 = 0;
  }
  const cruise = Math.max(0, (D - 2 * dAcc(vp)) / Math.max(vp, 1e-6));
  const phases: [number, number][] = [
    [j, t1],
    [0, t2],
    [-j, t1],
    [0, cruise],
    [-j, t1],
    [0, t2],
    [j, t1],
  ];
  const T = phases.reduce((s, p) => s + p[1], 0);
  // exact state at the start of every phase (constant jerk inside a phase)
  const start: { t: number; a: number; v: number; x: number }[] = [];
  {
    let t = 0;
    let a = 0;
    let v = 0;
    let x = 0;
    for (const [jk, dk] of phases) {
      start.push({ t, a, v, x });
      x += v * dk + (a * dk * dk) / 2 + (jk * dk * dk * dk) / 6;
      v += a * dk + (jk * dk * dk) / 2;
      a += jk * dk;
      t += dk;
    }
  }
  const n = 600;
  const out: Prof = { t: [], x: [], v: [], a: [] };
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * T;
    while (k < 6 && t > start[k + 1].t) k++;
    const s = start[k];
    const jk = phases[k][0];
    const tau = t - s.t;
    out.t.push(t);
    out.a.push(s.a + jk * tau);
    out.v.push(Math.max(0, s.v + s.a * tau + (jk * tau * tau) / 2));
    out.x.push(s.x + s.v * tau + (s.a * tau * tau) / 2 + (jk * tau * tau * tau) / 6);
  }
  return out;
}

export function ElevatorTripSim() {
  const [floors, setFloors] = useState(10);
  const [vmax, setVmax] = useState(2);
  const [amax, setAmax] = useState(1);
  const [jerk, setJerk] = useState(1.2);
  const [load, setLoad] = useState(50);
  const [cw, setCw] = useState<"on" | "off">("on");
  const D = floors * 3;
  const mCar = 1000;
  const mLoadMax = 800;
  const mLoad = (load / 100) * mLoadMax;
  const mCw = cw === "on" ? mCar + 0.5 * mLoadMax : 0;
  const prof = useMemo(() => sCurve(D, vmax, amax, jerk), [D, vmax, amax, jerk]);
  const g = 9.81;
  const power = prof.v.map((v, i) => (((mCar + mLoad - mCw) * g + (mCar + mLoad + mCw) * prof.a[i]) * v) / 1000);
  const T = prof.t[prof.t.length - 1];
  const pMax = Math.max(...power);
  const pMin = Math.min(...power);
  const vPeak = Math.max(...prof.v);

  const ref = useCanvas(
    (ctx, w, h) => {
      const X: Range = [0, T];
      const bV: Box = { x: 50, y: 12, w: w - 70, h: (h - 70) / 2 };
      const bP: Box = { x: 50, y: bV.y + bV.h + 30, w: w - 70, h: (h - 70) / 2 };
      const xt = Array.from({ length: 6 }, (_, i) => Math.round((T * i) / 5));
      frame(ctx, bV, X, [0, 3.2], { xt, yt: [0, 1, 2, 3], yl: "v [m/s], a [m/s²]" });
      const at = (arr: number[], t: number) => arr[Math.min(arr.length - 1, Math.round((t / T) * (arr.length - 1)))];
      curve(ctx, bV, X, [0, 3.2], (t) => at(prof.v, t), C.a, { w: 2.4 });
      curve(ctx, bV, X, [0, 3.2], (t) => at(prof.a, t) + 1.6, C.c, { w: 2 });
      hline(ctx, bV, [0, 3.2], 1.6, tc("rgba(217,119,6,.35)"), "a = 0");
      const pr = Math.max(5, Math.abs(pMax), Math.abs(pMin)) * 1.15;
      const YP: Range = [-pr, pr];
      frame(ctx, bP, X, YP, { xt, yt: [-Math.round(pr), 0, Math.round(pr)], xl: "זמן [s]", yl: "הספק מנוע [kW]" });
      hline(ctx, bP, YP, 0, tc("rgba(15,23,42,.35)"));
      curve(ctx, bP, X, YP, (t) => at(power, t), C.d, { w: 2.4 });
      if (pMin < -0.5) text(ctx, "הספק שלילי = המנוע בולם (גנרטור)", bP.x + bP.w - 4, bP.y + bP.h - 6, C.good, "right", 11);
    },
    [prof, power, T, pMax, pMin],
  );

  return (
    <div className="sim">
      <Seg value={cw} onChange={setCw} options={[["on", "עם משקל נגד"], ["off", "בלי משקל נגד"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, "מהירות"], [C.c, "תאוצה (מוזזת למעלה)"], [C.d, "הספק"]]} />
      <Slider label="מספר קומות (3m לקומה)" value={floors} min={1} max={40} step={1} onChange={setFloors} />
      <Slider label="מהירות מרבית" value={vmax} min={0.5} max={3} step={0.1} onChange={setVmax} fmt={(x) => `${x.toFixed(1)} m/s`} />
      <Slider label="תאוצה מרבית" value={amax} min={0.3} max={1.5} step={0.1} onChange={setAmax} fmt={(x) => `${x.toFixed(1)} m/s²`} />
      <Slider label="ג׳רק מרבי" value={jerk} min={0.3} max={5} step={0.1} onChange={setJerk} fmt={(x) => `${x.toFixed(1)} m/s³`} />
      <Slider label="עומס (מתוך 800kg)" value={load} min={0} max={100} step={5} onChange={setLoad} fmt={(x) => `${x}%`} />
      <div className="readouts">
        <Stat k="זמן נסיעה" v={`${num(T, 1)} s`} />
        <Stat k="מהירות שיא" v={`${num(vPeak, 2)} m/s`} tone={vPeak < vmax - 0.05 ? "warn" : undefined} />
        <Stat k="הספק מרבי" v={`${num(pMax, 1)} kW`} tone={pMax > 25 ? "bad" : "good"} />
        <Stat k="הספק מזערי" v={`${num(pMin, 1)} kW`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Otto cycle on a P-V diagram, efficiency and knock
// ---------------------------------------------------------------------------
export function OttoCycleSim() {
  const [r, setR] = useState(10);
  const [q, setQ] = useState(1800);
  const [oct, setOct] = useState<"91" | "95" | "98">("95");
  const g = 1.4;
  const cv = 0.718;
  const T1 = 330;
  const P1 = 1;
  const T2 = T1 * Math.pow(r, g - 1);
  const P2 = P1 * Math.pow(r, g);
  const T3 = T2 + q / cv;
  const P3 = (P2 * T3) / T2;
  const P4 = P3 / Math.pow(r, g);
  const T4 = T3 / Math.pow(r, g - 1);
  const eta = 1 - Math.pow(r, 1 - g);
  const work = q * eta;
  const T2max = { "91": 812, "95": 845, "98": 876 }[oct];
  const knock = T2 > T2max;

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 56, y: 14, w: w - 80, h: h - 50 };
      const X: Range = [0, 17];
      const Pmax = Math.max(60, P3 * 1.1);
      const Y: Range = [0, Pmax];
      frame(ctx, b, X, Y, { xt: [1, 4, 8, 12, 16], yt: [0, Pmax / 4, Pmax / 2, (3 * Pmax) / 4].map((v) => Math.round(v)), xl: "נפח V / V_min", yl: "לחץ [bar]" });
      const px = (V: number) => mapX(b, X, V);
      const py = (P: number) => mapY(b, Y, Math.min(P, Pmax));
      // fill the loop
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const V = 1 + ((r - 1) * i) / 80;
        const P = P3 / Math.pow(V, g);
        if (i === 0) ctx.moveTo(px(V), py(P));
        else ctx.lineTo(px(V), py(P));
      }
      for (let i = 80; i >= 0; i--) {
        const V = 1 + ((r - 1) * i) / 80;
        ctx.lineTo(px(V), py(P2 / Math.pow(V, g)));
      }
      ctx.closePath();
      ctx.fillStyle = tc("rgba(59,91,219,.18)");
      ctx.fill();
      curve(ctx, subBox(b, X, 1, r), [1, r], Y, (V) => P2 / Math.pow(V, g), C.b, { w: 2.4 });
      curve(ctx, subBox(b, X, 1, r), [1, r], Y, (V) => P3 / Math.pow(V, g), C.d, { w: 2.4 });
      ctx.strokeStyle = C.c;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px(1), py(P2));
      ctx.lineTo(px(1), py(P3));
      ctx.stroke();
      ctx.strokeStyle = C.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px(r), py(P4));
      ctx.lineTo(px(r), py(P1));
      ctx.stroke();
      dot(ctx, px(1), py(P3), C.c, 5);
      text(ctx, "הצתה", px(1) + 8, py(P3) + 4, C.c, "left", 12);
      text(ctx, "דחיסה", px(r * 0.55), py(P2 / Math.pow(r * 0.55, g)) + 16, C.b, "center", 12);
      text(ctx, "התפשטות", px(r * 0.55), py(P3 / Math.pow(r * 0.55, g)) - 8, C.d, "center", 12);
      if (knock) {
        ctx.fillStyle = tc("rgba(225,29,72,.12)");
        ctx.fillRect(b.x, b.y, b.w, 28);
        text(ctx, `נקישה! הטמפרטורה בסוף הדחיסה ${Math.round(T2)}K מעל הסף של אוקטן ${oct}`, b.x + b.w - 8, b.y + 19, C.d, "right", 12);
      }
    },
    [r, q, oct, P2, P3, P4, knock, T2],
  );

  return (
    <div className="sim">
      <Seg value={oct} onChange={setOct} options={[["91", "אוקטן 91"], ["95", "אוקטן 95"], ["98", "אוקטן 98"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="יחס דחיסה r" value={r} min={4} max={16} step={0.5} onChange={setR} fmt={(x) => x.toFixed(1)} />
      <Slider label="חום מהדלק לכל ק״ג אוויר" value={q} min={500} max={2800} step={50} onChange={setQ} fmt={(x) => `${x} kJ/kg`} />
      <div className="readouts">
        <Stat k="נצילות אידיאלית" v={`${num(eta * 100, 1)}%`} tone="good" />
        <Stat k="עבודה למחזור (לק״ג)" v={`${num(work, 0)} kJ`} />
        <Stat k="T בסוף הדחיסה" v={`${Math.round(T2)} K`} tone={knock ? "bad" : undefined} />
        <Stat k="לחץ מרבי" v={`${num(P3, 0)} bar`} />
        <Stat k="T בפליטה" v={`${Math.round(T4)} K`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pump curve vs system curve, series / parallel
// ---------------------------------------------------------------------------
export function PumpCurvesSim() {
  const [mode, setMode] = useState<"one" | "series" | "parallel">("one");
  const [hs, setHs] = useState(10);
  const [valve, setValve] = useState(1);
  const H0 = 40;
  const a = 40 / 3600; // Qmax = 60 L/min for one pump
  const k = 0.006 / (valve * valve);
  const pumpH = (Q: number) => {
    if (mode === "series") return 2 * (H0 - a * Q * Q);
    if (mode === "parallel") return H0 - a * (Q / 2) * (Q / 2);
    return H0 - a * Q * Q;
  };
  const Qmax = mode === "parallel" ? 120 : 60;
  const sysH = (Q: number) => hs + k * Q * Q;
  let Qop = 0;
  if (pumpH(0) > hs) {
    let lo = 0;
    let hi = Qmax;
    for (let i = 0; i < 60; i++) {
      const m = (lo + hi) / 2;
      if (pumpH(m) > sysH(m)) lo = m;
      else hi = m;
    }
    Qop = lo;
  }
  const Hop = Qop > 0 ? sysH(Qop) : hs;
  const etaBase = 0.55 * Math.max(0.15, 4 * (Qop / Qmax) * (1 - Qop / Qmax));
  const Phyd = (1000 * 9.81 * (Qop / 60000) * Hop) / 1000; // kW
  const Pel = Qop > 0 ? Phyd / etaBase : 0;

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 50, y: 14, w: w - 70, h: h - 50 };
      const X: Range = [0, 120];
      const Y: Range = [0, 90];
      frame(ctx, b, X, Y, { xt: [0, 20, 40, 60, 80, 100, 120], yt: [0, 20, 40, 60, 80], xl: "ספיקה Q [L/min]", yl: "עומד H [m]" });
      curve(ctx, subBox(b, X, 0, 60), [0, 60], Y, (Q) => H0 - a * Q * Q, tc("rgba(59,91,219,.35)"), { w: 1.4, dash: [4, 4] });
      curve(ctx, subBox(b, X, 0, Qmax), [0, Qmax], Y, (Q) => Math.max(0, pumpH(Q)), C.a, { w: 2.6 });
      curve(ctx, b, X, Y, (Q) => Math.min(95, sysH(Q)), C.c, { w: 2.6 });
      if (Qop > 0) {
        dot(ctx, mapX(b, X, Qop), mapY(b, Y, Hop), C.good, 7);
        text(ctx, `Q = ${num(Qop, 1)}, H = ${num(Hop, 1)}m`, mapX(b, X, Qop) + 10, mapY(b, Y, Hop) - 10, C.good, "left", 12);
      } else {
        text(ctx, "אין זרימה: המשאבה לא מגיעה לגובה", b.x + b.w / 2, b.y + 24, C.d, "center", 13);
      }
      text(ctx, "משאבה אחת (להשוואה)", mapX(b, X, 8), mapY(b, Y, H0) - 6, C.text, "left", 11);
    },
    [mode, hs, valve, Qop, Hop],
  );

  return (
    <div className="sim">
      <Seg value={mode} onChange={setMode} options={[["one", "משאבה אחת"], ["series", "שתיים בטור"], ["parallel", "שתיים במקביל"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, "עקומת המשאבות"], [C.c, "עקומת המערכת"], [C.good, "נקודת העבודה"]]} />
      <Slider label="גובה היעד (סטטי)" value={hs} min={0} max={70} step={1} onChange={setHs} fmt={(x) => `${x} m`} />
      <Slider label="פתיחת הברז" value={valve} min={0.15} max={1} step={0.05} onChange={setValve} fmt={(x) => `${Math.round(x * 100)}%`} />
      <div className="readouts">
        <Stat k="ספיקה" v={`${num(Qop, 1)} L/min`} tone={Qop > 0 ? "good" : "bad"} />
        <Stat k="עומד" v={`${num(Hop, 1)} m`} />
        <Stat k="הספק הידראולי" v={`${num(Phyd * 1000, 0)} W`} />
        <Stat k="הספק חשמלי (משוער)" v={`${num(Pel * 1000, 0)} W`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Ultrasonic transit-time water meter
// ---------------------------------------------------------------------------
export function UltrasonicFlowSim() {
  const [v, setV] = useState(1);
  const [L, setL] = useState(0.1);
  const c = 1480;
  const tDown = L / (c + v);
  const tUp = L / (c - v);
  const dt = tUp - tDown;
  const f0 = 1e6;
  const phase = (dt * f0 * 360) % 360;
  const D = 0.02;
  const flow = v * Math.PI * (D / 2) ** 2 * 60000; // L/min

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 40, y: 16, w: w - 60, h: h - 52 };
      const X: Range = [-1500, 1500];
      const Y: Range = [-2.6, 2.6];
      frame(ctx, b, X, Y, { xt: [-1500, -1000, -500, 0, 500, 1000, 1500], xl: "זמן הגעה ביחס ל-L/c [ns]" });
      const t0 = L / c;
      const sDown = (tDown - t0) * 1e9;
      const sUp = (tUp - t0) * 1e9;
      const burst = (t: number, s: number) => Math.exp(-(((t - s) / 600) ** 2)) * Math.sin((2 * Math.PI * (t - s)) / 1000);
      curve(ctx, b, X, Y, (t) => 1.2 + burst(t, sDown), C.a, { w: 2, n: 800 });
      curve(ctx, b, X, Y, (t) => -1.2 + burst(t, sUp), C.d, { w: 2, n: 800 });
      vline(ctx, b, X, sDown, tc("rgba(59,91,219,.6)"));
      vline(ctx, b, X, sUp, tc("rgba(225,29,72,.6)"));
      text(ctx, "עם הזרם", b.x + 6, mapY(b, Y, 2.2), C.a, "left", 12);
      text(ctx, "נגד הזרם", b.x + 6, mapY(b, Y, -0.2), C.d, "left", 12);
    },
    [v, L, tDown, tUp],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="מהירות המים" value={v} min={0} max={3} step={0.05} onChange={setV} fmt={(x) => `${x.toFixed(2)} m/s`} />
      <Slider label="מרחק בין המתמרים" value={L} min={0.03} max={0.3} step={0.01} onChange={setL} fmt={(x) => `${(x * 100).toFixed(0)} cm`} />
      <div className="readouts">
        <Stat k="זמן מעבר" v={`${num(tDown * 1e6, 2)} µs`} />
        <Stat k="הפרש Δt" v={`${num(dt * 1e9, 1)} ns`} tone="good" />
        <Stat k="הסטת פאזה ב-1MHz" v={`${num(phase, 1)}°`} />
        <Stat k="ספיקה (צינור 20mm)" v={`${num(flow, 1)} L/min`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// WiFi link budget ⇒ SNR ⇒ MCS ⇒ rate
// ---------------------------------------------------------------------------
const MCS: [number, number, number, string][] = [
  [2, 1, 1 / 2, "BPSK 1/2"],
  [5, 2, 1 / 2, "QPSK 1/2"],
  [9, 2, 3 / 4, "QPSK 3/4"],
  [11, 4, 1 / 2, "16-QAM 1/2"],
  [15, 4, 3 / 4, "16-QAM 3/4"],
  [18, 6, 2 / 3, "64-QAM 2/3"],
  [20, 6, 3 / 4, "64-QAM 3/4"],
  [25, 6, 5 / 6, "64-QAM 5/6"],
  [29, 8, 3 / 4, "256-QAM 3/4"],
  [31, 8, 5 / 6, "256-QAM 5/6"],
  [34, 10, 3 / 4, "1024-QAM 3/4"],
  [37, 10, 5 / 6, "1024-QAM 5/6"],
];
const SUBC: Record<number, number> = { 20: 234, 40: 468, 80: 980, 160: 1960 };

export function WifiLinkSim() {
  const [band, setBand] = useState<"2.4" | "5" | "6">("5");
  const [d, setD] = useState(8);
  const [walls, setWalls] = useState(0);
  const [bw, setBw] = useState(80);
  const f = Number(band) * 1e9;
  const width = band === "2.4" ? Math.min(bw, 40) : bw;
  const wallLoss = { "2.4": 6, "5": 10, "6": 12 }[band];
  const link = (dist: number) => {
    const pl1 = 20 * Math.log10((4 * Math.PI * f) / 3e8);
    const pl = pl1 + 30 * Math.log10(Math.max(1, dist)) + walls * wallLoss;
    const pr = 20 + 3 - pl;
    const noise = -174 + 10 * Math.log10(width * 1e6) + 7;
    const snr = pr - noise;
    let m = -1;
    MCS.forEach((x, i) => {
      if (snr >= x[0]) m = i;
    });
    const rate = m < 0 ? 0 : (SUBC[width] * MCS[m][1] * MCS[m][2]) / 13.6e-6 / 1e6;
    const shannon = (width * 1e6 * Math.log2(1 + Math.pow(10, snr / 10))) / 1e6;
    return { pr, snr, m, rate, shannon: Math.max(0, shannon) };
  };
  const cur = link(d);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 56, y: 14, w: w - 76, h: h - 50 };
      const X: Range = [1, 60];
      const top = Math.max(200, link(1).shannon * 0.75);
      const Y: Range = [0, top];
      frame(ctx, b, X, Y, { xt: [1, 10, 20, 30, 40, 50, 60], yt: [0, top / 4, top / 2, (3 * top) / 4].map((v) => Math.round(v)), xl: "מרחק [m]", yl: "קצב [Mb/s]" });
      curve(ctx, b, X, Y, (x) => Math.min(top, link(x).shannon * 0.75), tc("rgba(147,51,234,.55)"), { w: 1.6, dash: [5, 4] });
      curve(ctx, b, X, Y, (x) => link(x).rate, C.a, { w: 2.6, n: 400 });
      dot(ctx, mapX(b, X, d), mapY(b, Y, cur.rate), C.c, 7);
    },
    [band, d, walls, width],
  );

  return (
    <div className="sim">
      <Seg value={band} onChange={setBand} options={[["2.4", "2.4GHz"], ["5", "5GHz"], ["6", "6GHz"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, "קצב בפועל (לפי MCS)"], [tc("rgba(147,51,234,.55)"), "75% מגבול שנון"], [C.c, "המכשיר שלך"]]} />
      <Slider label="מרחק מהנתב" value={d} min={1} max={60} step={1} onChange={setD} fmt={(x) => `${x} m`} />
      <Slider label="מספר קירות" value={walls} min={0} max={4} step={1} onChange={setWalls} />
      <Slider label="רוחב ערוץ" value={[20, 40, 80, 160].indexOf(bw)} min={0} max={3} step={1} onChange={(i) => setBw([20, 40, 80, 160][Math.round(i)])} fmt={() => `${width} MHz`} />
      <div className="readouts">
        <Stat k="עוצמה בקליטה" v={`${num(cur.pr, 0)} dBm`} />
        <Stat k="SNR" v={`${num(cur.snr, 1)} dB`} tone={cur.snr > 30 ? "good" : cur.snr > 10 ? "warn" : "bad"} />
        <Stat k="אפנון" v={cur.m < 0 ? "אין קישור" : MCS[cur.m][3]} />
        <Stat k="קצב" v={`${num(cur.rate, 0)} Mb/s`} tone="good" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// CSMA/CA: saturated stations with binary exponential backoff
// ---------------------------------------------------------------------------
function runCsma(N: number, W0: number, events: number, seed: number) {
  const r = rng(seed);
  const cwMax = 1024;
  const cw = new Array(N).fill(W0);
  const cnt = cw.map((c) => Math.floor(r() * c));
  const frame = 12;
  let idle = 0;
  let succ = 0;
  let coll = 0;
  const strip: ("i" | "s" | "c")[] = [];
  for (let e = 0; e < events; e++) {
    const m = Math.min(...cnt);
    idle += m;
    for (let i = 0; i < Math.min(m, 6) && strip.length < 90; i++) strip.push("i");
    for (let i = 0; i < N; i++) cnt[i] -= m;
    const tx = [];
    for (let i = 0; i < N; i++) if (cnt[i] === 0) tx.push(i);
    if (tx.length === 1) {
      succ += frame;
      cw[tx[0]] = W0;
      if (strip.length < 90) strip.push("s");
    } else {
      coll += frame;
      tx.forEach((i) => (cw[i] = Math.min(cwMax, cw[i] * 2)));
      if (strip.length < 90) strip.push("c");
    }
    tx.forEach((i) => (cnt[i] = Math.floor(r() * cw[i])));
  }
  const tot = idle + succ + coll;
  return { idle: idle / tot, succ: succ / tot, coll: coll / tot, strip };
}

export function CsmaSim() {
  const [n, setN] = useState(10);
  const [w0, setW0] = useState(16);
  const sweep = useMemo(() => Array.from({ length: 40 }, (_, i) => runCsma(i + 1, w0, 1500, 7 + i)), [w0]);
  const cur = useMemo(() => runCsma(n, w0, 4000, 99), [n, w0]);

  const ref = useCanvas(
    (ctx, w, h) => {
      // timeline strip
      const sw = (w - 40) / 90;
      cur.strip.forEach((s, i) => {
        ctx.fillStyle = s === "s" ? C.good : s === "c" ? C.d : tc("rgba(15,23,42,.12)");
        ctx.fillRect(20 + i * sw, 10, sw - 1, 22);
      });
      text(ctx, "ציר זמן: ירוק = שידור מוצלח, אדום = התנגשות, אפור = המתנה", w - 20, 46, C.text, "right", 11);
      const b: Box = { x: 50, y: 62, w: w - 70, h: h - 98 };
      const X: Range = [0.5, 40.5];
      const Y: Range = [0, 1];
      frame(ctx, b, X, Y, { xt: [1, 10, 20, 30, 40], yt: [0, 0.25, 0.5, 0.75, 1], fy: (v) => `${Math.round(v * 100)}%`, xl: "מספר מכשירים פעילים", yl: "חלק מזמן האוויר" });
      const bwid = b.w / 40;
      sweep.forEach((s, i) => {
        const x = b.x + i * bwid + 1;
        const y0 = b.y + b.h;
        const hs = s.succ * b.h;
        const hc = s.coll * b.h;
        ctx.fillStyle = C.good;
        ctx.fillRect(x, y0 - hs, bwid - 2, hs);
        ctx.fillStyle = C.d;
        ctx.fillRect(x, y0 - hs - hc, bwid - 2, hc);
        ctx.fillStyle = tc("rgba(15,23,42,.12)");
        ctx.fillRect(x, b.y, bwid - 2, b.h - hs - hc);
      });
      vline(ctx, b, X, n, C.c);
    },
    [sweep, cur, n],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.good, "שידור מוצלח"], [C.d, "התנגשות"], [tc("rgba(15,23,42,.25)"), "ערוץ ריק (backoff)"]]} />
      <Slider label="מספר מכשירים" value={n} min={1} max={40} step={1} onChange={setN} />
      <Slider label="חלון התחלתי W" value={w0} min={4} max={128} step={4} onChange={setW0} />
      <div className="readouts">
        <Stat k="ניצולת (שידור מוצלח)" v={`${num(cur.succ * 100, 1)}%`} tone="good" />
        <Stat k="התנגשויות" v={`${num(cur.coll * 100, 1)}%`} tone={cur.coll > 0.2 ? "bad" : undefined} />
        <Stat k="ערוץ ריק" v={`${num(cur.idle * 100, 1)}%`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Camera sensor: photons ⇒ electrons ⇒ noise ⇒ image
// ---------------------------------------------------------------------------
export function CameraSensorSim() {
  const [lux, setLux] = useState(2000);
  const [fn, setFn] = useState(2);
  const [tExp, setTExp] = useState(1 / 100);
  const [iso, setIso] = useState(100);
  const [pix, setPix] = useState<"phone" | "big">("phone");
  const p = pix === "phone" ? 1.4 : 4;
  const FW = pix === "phone" ? 6000 : 50000;
  const RN = 2.5;
  const QE = 0.6;
  const K = 1700;
  const eAt = (refl: number) => (K * lux * refl * tExp * QE * p * p) / (fn * fn);
  const Nmid = eAt(0.18);
  const NmidC = Math.min(Nmid, FW);
  const snr = NmidC / Math.sqrt(NmidC + RN * RN);
  // ISO 100 maps a full well to white; the display then applies a gamma curve, like a real camera
  const toDn = (e: number) => 255 * Math.pow(Math.min(1, Math.max(0, (e / FW) * (iso / 100))), 1 / 2.2);
  const dnMid = toDn(NmidC);
  const W = 64;
  const H = 36;
  const img = useMemo(() => {
    const r = rng(5);
    const px: number[] = [];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        // scene: left-to-right reflectance ramp, bright window top-right, dark box bottom-left
        let refl = 0.03 + 0.9 * (x / (W - 1)) ** 1.6;
        if (x > 46 && y < 12) refl = 2.5;
        if (x < 14 && y > 24) refl = 0.02;
        const e = Math.min(FW, eAt(refl));
        const noisy = Math.max(0, Math.min(FW, e + gauss(r) * Math.sqrt(e + RN * RN)));
        px.push(toDn(noisy));
      }
    return px;
  }, [lux, fn, tExp, iso, pix]);
  const clipped = img.filter((v) => v >= 254.5).length / img.length;

  const ref = useCanvas(
    (ctx, w, h) => {
      const s = Math.min((w - 20) / W, (h - 20) / H);
      const ox = (w - s * W) / 2;
      const oy = (h - s * H) / 2;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const v = Math.round(img[y * W + x]);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(ox + x * s, oy + y * s, s + 0.5, s + 0.5);
        }
      ctx.strokeStyle = C.axis;
      ctx.strokeRect(ox, oy, s * W, s * H);
    },
    [img],
  );

  return (
    <div className="sim">
      <Seg value={pix} onChange={setPix} options={[["phone", "חיישן טלפון (1.4µm)"], ["big", "מצלמה גדולה (4µm)"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="בהירות הסצנה" value={lux} min={0.5} max={50000} log onChange={setLux} fmt={(x) => `${x < 10 ? x.toFixed(1) : Math.round(x)} lux`} />
      <Slider label="צמצם (מספר f)" value={fn} min={1.4} max={16} log onChange={setFn} fmt={(x) => `f/${x.toFixed(1)}`} />
      <Slider label="זמן חשיפה" value={tExp} min={1 / 8000} max={1} log onChange={setTExp} fmt={(x) => (x >= 0.25 ? `${x.toFixed(2)} s` : `1/${Math.round(1 / x)} s`)} />
      <Slider label="ISO (הגבר)" value={iso} min={100} max={12800} log onChange={setIso} fmt={(x) => `${Math.round(x)}`} />
      <div className="readouts">
        <Stat k="אלקטרונים באפור 18%" v={num(Nmid, 0)} />
        <Stat k="SNR באפור" v={`${num(snr, 1)} (${num(20 * Math.log10(Math.max(snr, 1e-3)), 0)}dB)`} tone={snr > 20 ? "good" : snr > 5 ? "warn" : "bad"} />
        <Stat k="בהירות באפור" v={`${Math.round(dnMid)} / 255`} />
        <Stat k="פיקסלים שרופים" v={`${num(clipped * 100, 1)}%`} tone={clipped > 0.05 ? "bad" : undefined} />
        <Stat k="טווח דינמי" v={`${num(20 * Math.log10(FW / RN), 0)} dB`} />
      </div>
    </div>
  );
}
