import { useMemo, useState } from "react";
import { C, curve, dot, frame, hline, mapX, mapY, text, useCanvas, vline, type Box, type Range } from "../lib/canvas";
import { Legend, Seg, Slider, Stat, num, si } from "./ui";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------------------
// First-order system: step, ramp and sine inputs
// ---------------------------------------------------------------------------
export function FirstOrderSim() {
  const [input, setInput] = useState<"step" | "ramp" | "sine">("step");
  const [tau, setTau] = useState(2);
  const [K, setK] = useState(1);
  const [fHz, setF] = useState(0.1);
  const Tend = 20;
  const sim = useMemo(() => {
    const dt = 0.005;
    const a = 1 - Math.exp(-dt / tau);
    const u = (t: number) => (input === "step" ? (t >= 1 ? 1 : 0) : input === "ramp" ? Math.max(0, t - 1) * 0.2 : Math.sin(2 * Math.PI * fHz * t));
    const ts: number[] = [];
    const us: number[] = [];
    const ys: number[] = [];
    let y = 0;
    for (let t = 0; t <= Tend + 1e-9; t += dt) {
      y += a * (K * u(t) - y);
      ts.push(t);
      us.push(u(t));
      ys.push(y);
    }
    return { ts, us, ys, dt };
  }, [input, tau, K, fHz]);
  const at = (arr: number[], t: number) => arr[Math.min(arr.length - 1, Math.round(t / sim.dt))];
  const w = 2 * Math.PI * fHz;
  const ampRatio = 1 / Math.sqrt(1 + (w * tau) ** 2);
  const lagDeg = (Math.atan(w * tau) * 180) / Math.PI;
  let t63 = NaN;
  if (input === "step") {
    const i = sim.ys.findIndex((v) => v >= 0.632 * K);
    if (i >= 0) t63 = sim.ts[i] - 1;
  }

  const ref = useCanvas(
    (ctx, wd, h) => {
      const b: Box = { x: 46, y: 12, w: wd - 60, h: h - 46 };
      const X: Range = [0, Tend];
      const ymax = input === "ramp" ? 4 : Math.max(1.2, K * 1.15);
      const Y: Range = input === "sine" ? [-Math.max(1.2, K * 1.15), Math.max(1.2, K * 1.15)] : [0, ymax];
      frame(ctx, b, X, Y, { xt: [0, 5, 10, 15, 20], yt: input === "sine" ? [Y[0], 0, Y[1]].map((v) => Number(v.toFixed(1))) : [0, Number((ymax / 2).toFixed(1)), Number(ymax.toFixed(1))], xl: "t [s]" });
      curve(ctx, b, X, Y, (t) => (input === "sine" ? at(sim.us, t) : K * at(sim.us, t)), tc("rgba(15,23,42,.55)"), { w: 1.6, dash: [6, 4] });
      curve(ctx, b, X, Y, (t) => at(sim.ys, t), C.b, { w: 2.6 });
      if (input === "step" && !Number.isNaN(t63)) {
        hline(ctx, b, Y, 0.632 * K, tc("rgba(217,119,6,.45)"), "63%");
        dot(ctx, mapX(b, X, t63 + 1), mapY(b, Y, 0.632 * K), C.c, 6);
      }
    },
    [sim, input, K],
  );

  return (
    <div className="sim">
      <Seg value={input} onChange={setInput} options={[["step", "מדרגה"], ["ramp", "רמפה"], ["sine", "סינוס"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[tc("rgba(15,23,42,.6)"), "כניסה"], [C.b, "יציאה"]]} />
      <Slider label="קבוע זמן `τ`" value={tau} min={0.1} max={5} step={0.05} onChange={setTau} fmt={(x) => `${x.toFixed(2)} s`} />
      <Slider label="הגבר סטטי `K`" value={K} min={0.5} max={2} step={0.05} onChange={setK} fmt={(x) => x.toFixed(2)} />
      {input === "sine" && <Slider label="תדר הכניסה" value={fHz} min={0.01} max={2} log onChange={setF} fmt={(x) => `${num(x, 3)} Hz`} />}
      <div className="readouts">
        {input === "step" && (
          <>
            <Stat k="זמן ל-63% (נמדד)" v={`${num(t63, 2)} s`} />
            <Stat k="זמן עלייה `≈ 2.2τ`" v={`${num(2.2 * tau, 2)} s`} />
            <Stat k="זמן התייצבות `≈ 4τ`" v={`${num(4 * tau, 1)} s`} />
          </>
        )}
        {input === "ramp" && <Stat k="פיגור קבוע בזמן" v={`τ = ${num(tau, 2)} s`} />}
        {input === "sine" && (
          <>
            <Stat k="יחס משרעות" v={num(ampRatio * K, 3)} tone={ampRatio < 0.71 ? "warn" : "good"} />
            <Stat k="פיגור פאזה" v={`${num(lagDeg, 1)}°`} />
            <Stat k="תדר הפינה `1/(2πτ)`" v={`${num(1 / (2 * Math.PI * tau), 3)} Hz`} />
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Gain / phase margins with delay, and the closed-loop step
// ---------------------------------------------------------------------------
const TAUS = [1, 0.5, 0.2];
function Lof(w: number, K: number, T: number) {
  let mag = K;
  let ph = -w * T;
  for (const t of TAUS) {
    mag /= Math.hypot(1, w * t);
    ph -= Math.atan(w * t);
  }
  return { mag, ph };
}

export function MarginsSim() {
  const [K, setK] = useState(3);
  const [T, setT] = useState(0);
  const m = useMemo(() => {
    const ws = Array.from({ length: 800 }, (_, i) => 10 ** (-2 + (4 * i) / 799));
    let wc = NaN;
    let w180 = NaN;
    for (let i = 1; i < ws.length; i++) {
      const a = Lof(ws[i - 1], K, T);
      const b = Lof(ws[i], K, T);
      if (Number.isNaN(wc) && a.mag >= 1 && b.mag < 1) wc = ws[i];
      if (Number.isNaN(w180) && a.ph > -Math.PI && b.ph <= -Math.PI) w180 = ws[i];
    }
    const PM = Number.isNaN(wc) ? Infinity : 180 + (Lof(wc, K, T).ph * 180) / Math.PI;
    const GM = Number.isNaN(w180) ? Infinity : -20 * Math.log10(Lof(w180, K, T).mag);
    return { ws, wc, w180, PM, GM };
  }, [K, T]);

  const step = useMemo(() => {
    const dt = 0.002;
    const n = Math.round(30 / dt);
    const dN = Math.round(T / dt);
    const ebuf = new Array<number>(dN + 1).fill(0);
    const x = [0, 0, 0];
    const ys: number[] = [];
    for (let k = 0; k < n; k++) {
      const e = 1 - x[2];
      ebuf.push(e);
      const u = K * ebuf.shift()!;
      x[0] += ((u - x[0]) / TAUS[0]) * dt;
      x[1] += ((x[0] - x[1]) / TAUS[1]) * dt;
      x[2] += ((x[1] - x[2]) / TAUS[2]) * dt;
      ys.push(Math.max(-10, Math.min(10, x[2])));
    }
    const final = K / (1 + K);
    const peak = Math.max(...ys);
    return { ys, dt, final, over: Math.max(0, (peak - final) / final) };
  }, [K, T]);

  const stable = m.PM > 0 && m.GM > 0;
  const ref = useCanvas(
    (ctx, w, h) => {
      const hh = (h - 80) / 3;
      const X: Range = [-2, 2];
      const lx = (wv: number) => Math.log10(wv);
      const top: Box = { x: 52, y: 10, w: w - 66, h: hh };
      const YM: Range = [-60, 30];
      frame(ctx, top, X, YM, { xt: [-2, -1, 0, 1, 2], fx: (v) => `10^${v}`, yt: [-60, -30, 0, 30], fy: (v) => `${v}dB` });
      curve(ctx, top, X, YM, (u) => 20 * Math.log10(Lof(10 ** u, K, T).mag), C.a, { w: 2.2 });
      hline(ctx, top, YM, 0, tc("rgba(15,23,42,.3)"));
      const mid: Box = { x: 52, y: top.y + hh + 14, w: top.w, h: hh };
      const YP: Range = [-360, 0];
      frame(ctx, mid, X, YP, { xt: [-2, -1, 0, 1, 2], fx: (v) => `10^${v}`, yt: [-360, -270, -180, -90, 0], fy: (v) => `${v}°` });
      curve(ctx, mid, X, YP, (u) => Math.max(-360, (Lof(10 ** u, K, T).ph * 180) / Math.PI), C.c, { w: 2.2 });
      hline(ctx, mid, YP, -180, tc("rgba(15,23,42,.3)"));
      if (!Number.isNaN(m.wc)) {
        vline(ctx, top, X, lx(m.wc), tc("rgba(22,163,74,.6)"));
        vline(ctx, mid, X, lx(m.wc), tc("rgba(22,163,74,.6)"));
        const p = (Lof(m.wc, K, T).ph * 180) / Math.PI;
        ctx.save();
        ctx.strokeStyle = C.good;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(mapX(mid, X, lx(m.wc)), mapY(mid, YP, -180));
        ctx.lineTo(mapX(mid, X, lx(m.wc)), mapY(mid, YP, Math.max(-360, p)));
        ctx.stroke();
        ctx.restore();
      }
      if (!Number.isNaN(m.w180)) {
        const g = 20 * Math.log10(Lof(m.w180, K, T).mag);
        ctx.save();
        ctx.strokeStyle = C.d;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(mapX(top, X, lx(m.w180)), mapY(top, YM, 0));
        ctx.lineTo(mapX(top, X, lx(m.w180)), mapY(top, YM, Math.max(-60, Math.min(30, g))));
        ctx.stroke();
        ctx.restore();
      }
      const bot: Box = { x: 52, y: mid.y + hh + 30, w: top.w, h: h - mid.y - hh - 54 };
      const XT: Range = [0, 30];
      const YT: Range = [0, 2];
      frame(ctx, bot, XT, YT, { xt: [0, 10, 20, 30], yt: [0, 1, 2], xl: "תגובה למדרגה בחוג סגור, t [s]" });
      curve(ctx, bot, XT, YT, (t) => step.ys[Math.min(step.ys.length - 1, Math.round(t / step.dt))], stable ? C.b : C.d, { w: 2.2, n: 600 });
      hline(ctx, bot, YT, step.final, tc("rgba(15,23,42,.3)"));
    },
    [K, T, m, step, stable],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv tall" dir="ltr" style={{ height: 520 }} />
      <Legend items={[[C.a, "|L(jω)|"], [C.c, "∠L(jω)"], [C.good, "שולי פאזה"], [C.d, "שולי הגבר"], [C.b, "תגובה בחוג סגור"]]} />
      <Slider label="הגבר `K`" value={K} min={0.2} max={40} log onChange={setK} fmt={(x) => num(x, 2)} />
      <Slider label="השהיה `T`" value={T} min={0} max={1} step={0.01} onChange={setT} fmt={(x) => `${Math.round(x * 1000)} ms`} />
      <div className="readouts">
        <Stat k="שולי פאזה" v={Number.isFinite(m.PM) ? `${num(m.PM, 1)}°` : "∞"} tone={m.PM > 45 ? "good" : m.PM > 0 ? "warn" : "bad"} />
        <Stat k="שולי הגבר" v={Number.isFinite(m.GM) ? `${num(m.GM, 1)} dB` : "∞"} tone={m.GM > 6 ? "good" : m.GM > 0 ? "warn" : "bad"} />
        <Stat k="חריגה בחוג סגור" v={stable ? `${num(100 * step.over, 0)}%` : "—"} />
        <Stat k="מצב" v={stable ? "יציב" : "לא יציב"} tone={stable ? "good" : "bad"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// CMOS: voltage transfer, speed and power (dynamic vs leakage)
// ---------------------------------------------------------------------------
export function CmosPowerSim() {
  const [V, setV] = useState(1.0);
  const [fG, setF] = useState(3);
  const [Vth, setVth] = useState(0.35);
  const aC = 10e-9; // α·C of the whole chip
  const delayRel = (v: number, vt: number) => (v / Math.max(0.02, v - vt) ** 1.3) / (1 / 0.65 ** 1.3);
  const fmax = (v: number) => 4 / delayRel(v, Vth); // GHz
  const leakI = (v: number) => 15 * 10 ** (-(Vth - 0.35) / 0.09) * Math.exp((v - 1) / 0.6);
  const Pdyn = (v: number) => aC * v * v * fG * 1e9;
  const Pleak = (v: number) => v * leakI(v);
  const ok = fG <= fmax(V);
  // lowest feasible voltage for this frequency
  let vmin = NaN;
  for (let v = 0.4; v <= 1.5; v += 0.005)
    if (fG <= fmax(v)) {
      vmin = v;
      break;
    }

  const ref = useCanvas(
    (ctx, w, h) => {
      const half = (w - 30) / 2;
      // VTC
      const a: Box = { x: 40, y: 12, w: half - 50, h: h - 46 };
      const X: Range = [0, 1.5];
      frame(ctx, a, X, X, { xt: [0, 0.5, 1, 1.5], yt: [0, 0.5, 1, 1.5], xl: "V_in", yl: "V_out" });
      const gain = 6 + 30 * Math.max(0, V - Vth);
      curve(ctx, a, X, X, (vi) => (vi > V ? NaN : V / (1 + Math.exp((vi - V / 2) * (gain / V)))), C.a, { w: 2.4 });
      // Power vs V
      const b: Box = { x: half + 50, y: 12, w: half - 30, h: h - 46 };
      const XV: Range = [0.4, 1.5];
      const pmax = Math.max(20, Pdyn(1.5) + Pleak(1.5)) * 1.05;
      const YP: Range = [0, pmax];
      frame(ctx, b, XV, YP, { xt: [0.5, 1, 1.5], yt: [0, pmax / 2, pmax], fy: (v) => `${Math.round(v)}W`, xl: "V_DD", yl: "הספק" });
      ctx.save();
      if (!Number.isNaN(vmin)) {
        ctx.fillStyle = tc("rgba(225,29,72,.08)");
        ctx.fillRect(b.x, b.y, mapX(b, XV, vmin) - b.x, b.h);
      } else {
        ctx.fillStyle = tc("rgba(225,29,72,.08)");
        ctx.fillRect(b.x, b.y, b.w, b.h);
      }
      ctx.restore();
      curve(ctx, b, XV, YP, (v) => Pdyn(v), C.a, { w: 2 });
      curve(ctx, b, XV, YP, (v) => Pleak(v), C.d, { w: 2 });
      curve(ctx, b, XV, YP, (v) => Pdyn(v) + Pleak(v), C.c, { w: 2.6 });
      dot(ctx, mapX(b, XV, V), mapY(b, YP, Math.min(pmax, Pdyn(V) + Pleak(V))), ok ? C.good : C.d, 6);
      if (!Number.isNaN(vmin)) text(ctx, "איטי מדי", b.x + 6, b.y + 14, C.d, "left", 11);
    },
    [V, fG, Vth, vmin, ok],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, "אופיין / הספק דינמי"], [C.d, "זליגה"], [C.c, "הספק כולל"]]} />
      <Slider label="מתח `V_DD`" value={V} min={0.4} max={1.5} step={0.01} onChange={setV} fmt={(x) => `${x.toFixed(2)} V`} />
      <Slider label="תדר השעון" value={fG} min={0.5} max={6} step={0.1} onChange={setF} fmt={(x) => `${x.toFixed(1)} GHz`} />
      <Slider label="מתח סף `V_th`" value={Vth} min={0.15} max={0.5} step={0.01} onChange={setVth} fmt={(x) => `${x.toFixed(2)} V`} />
      <div className="readouts">
        <Stat k="הספק דינמי `αCV²f`" v={`${num(Pdyn(V), 1)} W`} />
        <Stat k="זליגה" v={`${num(Pleak(V), 1)} W`} tone={Pleak(V) > Pdyn(V) * 0.5 ? "bad" : undefined} />
        <Stat k="תדר מקסימלי במתח הזה" v={`${num(fmax(V), 2)} GHz`} tone={ok ? "good" : "bad"} />
        <Stat k="המתח הנמוך שעוד עומד בתדר" v={Number.isNaN(vmin) ? "אין" : `${vmin.toFixed(2)} V`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// LED with a series resistor
// ---------------------------------------------------------------------------
const LEDS = {
  ir: { name: "אינפרא-אדום", vf: 1.2, nm: 940, color: tc("#7a2030") },
  red: { name: "אדום", vf: 1.9, nm: 630, color: tc("#ff3b30") },
  green: { name: "ירוק", vf: 2.9, nm: 525, color: tc("#30d158") },
  blue: { name: "כחול", vf: 3.0, nm: 460, color: tc("#3b82f6") },
  white: { name: "לבן", vf: 3.1, nm: 0, color: tc("#f5f5f5") },
};
export function LedSim() {
  const [kind, setKind] = useState<keyof typeof LEDS>("red");
  const [Vs, setVs] = useState(5);
  const [R, setR] = useState(220);
  const L = LEDS[kind];
  const n = 2;
  const Vt = 0.0259;
  const Rs = 8;
  const Is = 0.02 / Math.exp(L.vf / (n * Vt)); // 20mA at V_f
  const vOf = (i: number) => n * Vt * Math.log(i / Is + 1) + i * Rs;
  const op = useMemo(() => {
    let lo = 0;
    let hi = 5;
    for (let k = 0; k < 80; k++) {
      const mid = (lo + hi) / 2;
      if (mid * R + vOf(mid) > Vs) hi = mid;
      else lo = mid;
    }
    return lo;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, Vs, R]);
  const I = op;
  const VL = vOf(I);
  const burnt = I > 0.05;

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 50, y: 12, w: w - 200, h: h - 46 };
      const X: Range = [0, Math.max(4, Vs)];
      const Y: Range = [0, 0.06];
      frame(ctx, b, X, Y, { xt: [0, 1, 2, 3, 4, ...(Vs > 6 ? [Math.round(Vs)] : [])], yt: [0, 0.02, 0.04, 0.06], fy: (v) => `${Math.round(v * 1000)}mA`, xl: "V" });
      curve(ctx, b, X, Y, (v) => {
        // invert v→i by bisection on the monotone vOf
        let lo = 0;
        let hi = 1;
        for (let k = 0; k < 40; k++) {
          const mid = (lo + hi) / 2;
          if (vOf(mid) > v) hi = mid;
          else lo = mid;
        }
        return lo;
      }, L.color === tc("#f5f5f5") ? C.text : L.color, { w: 2.4 });
      if (R > 0) curve(ctx, b, X, Y, (v) => (Vs - v) / R, C.c, { w: 1.8, dash: [6, 4] });
      hline(ctx, b, Y, 0.03, tc("rgba(225,29,72,.5)"), "מקסימום 30mA");
      dot(ctx, mapX(b, X, VL), mapY(b, Y, Math.min(I, 0.06)), burnt ? C.d : C.good, 7);
      // glow
      const cx = w - 75;
      const cy = h / 2 - 10;
      const lvl = burnt ? 0 : Math.min(1, I / 0.02);
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 60);
      g.addColorStop(0, L.color);
      g.addColorStop(1, tc("rgba(0,0,0,0)"));
      ctx.globalAlpha = 0.15 + 0.85 * lvl;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 60, 0, 2 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = burnt ? "#333" : L.color;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, Math.PI, 0);
      ctx.lineTo(cx + 16, cy + 22);
      ctx.lineTo(cx - 16, cy + 22);
      ctx.closePath();
      ctx.globalAlpha = 0.4 + 0.6 * lvl;
      ctx.fill();
      ctx.globalAlpha = 1;
      text(ctx, burnt ? "נשרף!" : lvl < 0.05 ? "כבוי" : kind === "ir" ? "(רק מצלמה רואה)" : "דולק", cx, cy + 48, burnt ? C.d : C.text, "center", 12);
    },
    [kind, Vs, R, I, VL, burnt],
  );

  return (
    <div className="sim">
      <Seg value={kind} onChange={setKind} options={Object.entries(LEDS).map(([k, v]) => [k, v.name] as [keyof typeof LEDS, string])} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[L.color === tc("#f5f5f5") ? C.text : L.color, "אופיין ה-LED"], [C.c, "קו העומס של הנגד"], [C.good, "נקודת העבודה"]]} />
      <Slider label="מתח הספק `V_s`" value={Vs} min={0} max={12} step={0.1} onChange={setVs} fmt={(x) => `${x.toFixed(1)} V`} />
      <Slider label="נגד טורי `R`" value={R} min={0} max={2000} step={10} onChange={setR} fmt={(x) => (x === 0 ? "0 (בלי נגד!)" : si(x, "Ω"))} />
      <div className="readouts">
        <Stat k="זרם" v={`${num(I * 1000, 1)} mA`} tone={burnt ? "bad" : I > 0.03 ? "warn" : "good"} />
        <Stat k="מתח על ה-LED" v={`${num(VL, 2)} V`} />
        <Stat k="הספק ב-LED / בנגד" v={`${num(VL * I * 1000, 0)} / ${num(I * I * R * 1000, 0)} mW`} />
        <Stat k="אורך גל" v={L.nm ? `${L.nm} nm` : "כחול + זרחן"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Ray in an optical fiber: total internal reflection
// ---------------------------------------------------------------------------
export function FiberRaySim() {
  const [n1, setN1] = useState(1.48);
  const [n2, setN2] = useState(1.46);
  const [th0, setTh0] = useState(10);
  const NA = n1 > n2 ? Math.sqrt(n1 * n1 - n2 * n2) : 0;
  const thMax = NA >= 1 ? 90 : (Math.asin(NA) * 180) / Math.PI;
  const th1 = Math.asin(Math.sin((th0 * Math.PI) / 180) / n1); // inside the core, vs the axis
  const inc = Math.PI / 2 - th1; // angle of incidence on the boundary
  const tir = n1 > n2 && Math.sin(inc) > n2 / n1;
  const thc = n1 > n2 ? (Math.asin(n2 / n1) * 180) / Math.PI : NaN;

  const ref = useCanvas(
    (ctx, w, h) => {
      const x0 = 70;
      const cy = h / 2;
      const coreH = 70;
      const cladH = 130;
      ctx.fillStyle = tc("rgba(59,91,219,.08)");
      ctx.fillRect(x0, cy - cladH / 2, w - x0 - 10, cladH);
      ctx.fillStyle = tc("rgba(13,148,136,.14)");
      ctx.fillRect(x0, cy - coreH / 2, w - x0 - 10, coreH);
      text(ctx, `ליבה n₁ = ${n1.toFixed(3)}`, w - 16, cy + 4, C.b, "right", 12);
      text(ctx, `מעטפת n₂ = ${n2.toFixed(3)}`, w - 16, cy - cladH / 2 + 16, C.text, "right", 11);
      // acceptance cone
      ctx.save();
      ctx.strokeStyle = tc("rgba(22,163,74,.5)");
      ctx.setLineDash([4, 4]);
      for (const s of [1, -1]) {
        ctx.beginPath();
        ctx.moveTo(x0, cy);
        ctx.lineTo(x0 - 60, cy - s * 60 * Math.tan((Math.min(thMax, 80) * Math.PI) / 180));
        ctx.stroke();
      }
      ctx.restore();
      // incoming ray
      const tin = (th0 * Math.PI) / 180;
      ctx.strokeStyle = C.c;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x0 - 60, cy + 60 * Math.tan(tin));
      ctx.lineTo(x0, cy);
      // zigzag
      let x = x0;
      let y = cy;
      let dir = -1;
      let escaped = false;
      for (let k = 0; k < 60 && x < w - 10; k++) {
        const yb = dir < 0 ? cy - coreH / 2 : cy + coreH / 2;
        const dx = Math.abs(yb - y) / Math.max(1e-6, Math.tan(th1));
        x += dx;
        y = yb;
        ctx.lineTo(Math.min(x, w - 10), y);
        if (x >= w - 10) break;
        if (!tir) {
          ctx.stroke();
          // refracted out through the cladding
          const sOut = (n1 / n2) * Math.sin(inc);
          const tOut = sOut < 1 ? Math.asin(sOut) : Math.PI / 2;
          ctx.strokeStyle = C.d;
          ctx.beginPath();
          ctx.moveTo(x, y);
          const L = 70;
          ctx.lineTo(x + L * Math.sin(tOut), y + dir * L * Math.cos(tOut));
          ctx.stroke();
          escaped = true;
          break;
        }
        dir = -dir;
      }
      if (!escaped) ctx.stroke();
      text(ctx, "אוויר", x0 - 50, cy - 70, C.text, "left", 11);
    },
    [n1, n2, th0, th1, tir, inc, thMax],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.c, "הקרן"], [C.d, "אור שבורח"], [tc("rgba(22,163,74,.7)"), "חרוט הקבלה (NA)"]]} />
      <Slider label="מקדם שבירה של הליבה `n₁`" value={n1} min={1.4} max={1.6} step={0.001} onChange={setN1} fmt={(x) => x.toFixed(3)} />
      <Slider label="מקדם שבירה של המעטפת `n₂`" value={n2} min={1.3} max={1.6} step={0.001} onChange={setN2} fmt={(x) => x.toFixed(3)} />
      <Slider label="זווית כניסה מאוויר" value={th0} min={0} max={45} step={0.5} onChange={setTh0} fmt={(x) => `${x}°`} />
      <div className="readouts">
        <Stat k="צמצם נומרי NA" v={num(NA, 3)} />
        <Stat k="זווית קבלה מקסימלית" v={n1 > n2 ? `${num(thMax, 1)}°` : "—"} />
        <Stat k="זווית קריטית" v={Number.isNaN(thc) ? "אין (n₂ ≥ n₁)" : `${num(thc, 1)}°`} />
        <Stat k="מצב" v={tir ? "כלוא — החזרה מלאה" : "בורח דרך המעטפת"} tone={tir ? "good" : "bad"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Optical link budget
// ---------------------------------------------------------------------------
const BANDS = { "850": 2.5, "1310": 0.35, "1550": 0.2 } as const;
export function LinkBudgetSim() {
  const [band, setBand] = useState<keyof typeof BANDS>("1550");
  const [len, setLen] = useState(80);
  const [tx, setTx] = useState(0);
  const [conn, setConn] = useState(2);
  const [amp, setAmp] = useState<"off" | "on">("off");
  const sens = -28;
  const a = BANDS[band];
  const ampAt = len / 2;
  const pAt = (x: number) => tx - a * x - conn * 0.5 + (amp === "on" && x >= ampAt ? 20 : 0);
  const rx = pAt(len);
  const margin = rx - sens;
  const maxLen = (tx - conn * 0.5 - sens + (amp === "on" ? 20 : 0)) / a;

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 52, y: 12, w: w - 66, h: h - 46 };
      const X: Range = [0, Math.max(10, len * 1.1)];
      const Y: Range = [-45, 10];
      frame(ctx, b, X, Y, { xt: [0, X[1] / 4, X[1] / 2, (3 * X[1]) / 4, X[1]].map((v) => Math.round(v)), yt: [-40, -30, -20, -10, 0, 10], fy: (v) => `${v}`, xl: "מרחק [km]", yl: "הספק [dBm]" });
      hline(ctx, b, Y, sens, C.d, "רגישות המקלט");
      curve(ctx, b, X, Y, (x) => (x <= len ? pAt(x) : NaN), C.c, { w: 2.6, n: 600 });
      dot(ctx, mapX(b, X, len), mapY(b, Y, Math.max(-45, rx)), margin >= 3 ? C.good : margin >= 0 ? C.c : C.d, 7);
      if (amp === "on") text(ctx, "מגבר +20dB", mapX(b, X, ampAt), mapY(b, Y, pAt(ampAt)) - 10, C.good, "center", 11);
    },
    [band, len, tx, conn, amp, rx, margin],
  );

  return (
    <div className="sim">
      <Seg value={band} onChange={setBand} options={[["850", "850nm (2.5dB/km)"], ["1310", "1310nm (0.35)"], ["1550", "1550nm (0.2)"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="אורך הסיב" value={len} min={0.1} max={400} log onChange={setLen} fmt={(x) => `${num(x, 1)} km`} />
      <Slider label="הספק משדר" value={tx} min={-6} max={6} step={0.5} onChange={setTx} fmt={(x) => `${x} dBm`} />
      <Slider label="מספר מחברים (0.5dB כל אחד)" value={conn} min={0} max={10} step={1} onChange={setConn} />
      <Seg value={amp} onChange={setAmp} options={[["off", "בלי מגבר"], ["on", "מגבר אופטי באמצע (+20dB)"]]} />
      <div className="readouts">
        <Stat k="הספק במקלט" v={`${num(rx, 1)} dBm`} />
        <Stat k="מרווח" v={`${num(margin, 1)} dB`} tone={margin >= 3 ? "good" : margin >= 0 ? "warn" : "bad"} />
        <Stat k="אורך מקסימלי" v={`${num(maxLen, 0)} km`} />
      </div>
    </div>
  );
}
