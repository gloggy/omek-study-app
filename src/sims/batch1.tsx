import { useMemo, useState } from "react";
import { C, curve, dot, frame, hline, mapX, mapY, subBox, text, useCanvas, useTime, vline, type Box, type Range } from "../lib/canvas";
import { Legend, Seg, Slider, Stat, num, si } from "./ui";
import { tc } from "../lib/theme";

const VT300 = 0.02585;

// ---------------------------------------------------------------------------
// Diode + resistor: operating point on the load line
// ---------------------------------------------------------------------------
export function DiodeSim() {
  const [Vs, setVs] = useState(3);
  const [R, setR] = useState(1000);
  const [T, setT] = useState(25);
  const [logIs, setLogIs] = useState(-14);
  const Tk = T + 273.15;
  const Vt = VT300 * (Tk / 300);
  // I_S roughly doubles every 10°C
  const Is = 10 ** logIs * 2 ** ((T - 25) / 10);
  const id = (v: number) => Is * (Math.exp(v / Vt) - 1);

  // operating point: Vs = I·R + Vd  (bisection on Vd)
  const op = useMemo(() => {
    let lo = -Vs;
    let hi = Math.max(0, Vs);
    for (let k = 0; k < 80; k++) {
      const mid = (lo + hi) / 2;
      if (id(mid) * R + mid > Vs) hi = mid;
      else lo = mid;
    }
    const vd = (lo + hi) / 2;
    return { vd, i: (Vs - vd) / R };
  }, [Vs, R, T, logIs]);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 50, y: 16, w: w - 66, h: h - 50 };
      const X: Range = [0, Math.max(1, Vs) * 1.05];
      const Imax = Math.max(op.i * 1.6, 1e-4);
      const Y: Range = [0, Imax];
      frame(ctx, b, X, Y, {
        xt: Array.from({ length: 6 }, (_, i) => Number(((X[1] * i) / 5).toFixed(2))),
        yt: [0, Imax / 2, Imax],
        fy: (v) => si(v, "A"),
        xl: "מתח על הדיודה [V]",
        yl: "זרם",
      });
      curve(ctx, b, X, Y, (v) => Math.min(Imax * 2, id(v)), C.b, { w: 2.6, n: 800 });
      curve(ctx, b, X, Y, (v) => (Vs - v) / R, C.c, { w: 2, dash: [6, 4] });
      dot(ctx, mapX(b, X, op.vd), mapY(b, Y, op.i), C.d, 7);
      text(ctx, "קו העומס של הנגד", mapX(b, X, X[1] * 0.15), mapY(b, Y, (Vs - X[1] * 0.15) / R) - 8, C.c, "left");
    },
    [Vs, R, T, logIs, op.vd],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.b, "אופיין הדיודה"], [C.c, "קו העומס של הנגד"], [C.d, "נקודת העבודה"]]} />
      <Slider label="מתח המקור `V_s`" value={Vs} min={0.2} max={12} step={0.1} onChange={setVs} fmt={(x) => `${x.toFixed(1)} V`} />
      <Slider label="נגד טורי `R`" value={R} min={10} max={100000} log onChange={setR} fmt={(x) => si(x, "Ω")} />
      <Slider label="טמפרטורה" value={T} min={-20} max={125} step={1} onChange={setT} fmt={(x) => `${x}°C`} />
      <Slider label="זרם רוויה `I_S` (10^x A)" value={logIs} min={-16} max={-8} step={0.5} onChange={setLogIs} fmt={(x) => `10^${x}`} />
      <div className="readouts">
        <Stat k="מתח על הדיודה" v={`${num(op.vd, 3)} V`} />
        <Stat k="זרם" v={si(op.i, "A")} />
        <Stat k="הספק בדיודה" v={si(op.vd * op.i, "W")} tone={op.vd * op.i > 0.5 ? "bad" : undefined} />
        <Stat k="`V_T = kT/q`" v={`${num(Vt * 1000, 1)} mV`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Rectifier with a smoothing capacitor
// ---------------------------------------------------------------------------
export function RectifierSim() {
  const [mode, setMode] = useState<"half" | "full">("full");
  const [Cuf, setC] = useState(470);
  const [RL, setRL] = useState(200);
  const Vp = 12;
  const f = 50;
  const Vd = 0.7;

  const wave = useMemo(() => {
    const dt = 1e-5;
    const n = Math.round(0.06 / dt);
    const out: { vin: number; vout: number }[] = [];
    let v = 0;
    const Cap = Cuf * 1e-6;
    for (let i = 0; i < n; i++) {
      const t = i * dt;
      const s = Vp * Math.sin(2 * Math.PI * f * t);
      const rect = mode === "full" ? Math.abs(s) - 2 * Vd : s - Vd;
      if (rect > v) v = rect; // diode conducts: the capacitor follows the input
      else v -= (v / RL / Cap) * dt; // diode off: the capacitor feeds the load
      out.push({ vin: s, vout: Math.max(0, v) });
    }
    return out;
  }, [mode, Cuf, RL]);

  const late = wave.slice(Math.round(wave.length * 0.5));
  const vmax = Math.max(...late.map((p) => p.vout));
  const vmin = Math.min(...late.map((p) => p.vout));
  const ripple = vmax - vmin;
  const iLoad = (vmax + vmin) / 2 / RL;
  const predicted = iLoad / ((mode === "full" ? 2 * f : f) * Cuf * 1e-6);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 40, y: 14, w: w - 56, h: h - 46 };
      const X: Range = [0, 60];
      const Y: Range = [-13, 13];
      frame(ctx, b, X, Y, { xt: [0, 10, 20, 30, 40, 50, 60], yt: [-12, -6, 0, 6, 12], xl: "t [ms]", yl: "V" });
      curve(ctx, b, X, Y, (ms) => wave[Math.min(wave.length - 1, Math.round(ms * 100))].vin, tc("rgba(59,91,219,.55)"), { w: 1.4, n: 600 });
      curve(ctx, b, X, Y, (ms) => wave[Math.min(wave.length - 1, Math.round(ms * 100))].vout, C.good, { w: 2.6, n: 600 });
    },
    [wave],
  );

  return (
    <div className="sim">
      <Seg value={mode} onChange={setMode} options={[["half", "חצי גל (דיודה אחת)"], ["full", "גל מלא (גשר)"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[tc("rgba(59,91,219,.7)"), "כניסת AC (12V שיא, 50Hz)"], [C.good, "מתח על העומס"]]} />
      <Slider label="קבל החלקה `C`" value={Cuf} min={10} max={4700} log onChange={setC} fmt={(x) => `${Math.round(x)} µF`} />
      <Slider label="נגד עומס `R_L`" value={RL} min={20} max={5000} log onChange={setRL} fmt={(x) => si(x, "Ω")} />
      <div className="readouts">
        <Stat k="אדווה (ripple)" v={`${num(ripple, 2)} V`} tone={ripple > 2 ? "bad" : ripple > 0.5 ? "warn" : "good"} />
        <Stat k="חיזוי: `I/(f·C)`" v={`${num(predicted, 2)} V`} />
        <Stat k="זרם עומס" v={si(iLoad, "A")} />
        <Stat k="תדר האדווה" v={`${mode === "full" ? 100 : 50} Hz`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// MOSFET: channel cross-section + I–V family
// ---------------------------------------------------------------------------
export function MosfetSim() {
  const [vgs, setVgs] = useState(1.5);
  const [vds, setVds] = useState(0.6);
  const [wl, setWl] = useState(10);
  const [vth, setVth] = useState(0.5);
  const kp = 200e-6;
  const k = kp * wl;
  const vov = vgs - vth;
  const idOf = (vg: number, vd: number) => {
    const ov = vg - vth;
    if (ov <= 0) return 0;
    return vd < ov ? k * (ov * vd - (vd * vd) / 2) : 0.5 * k * ov * ov * (1 + 0.05 * (vd - ov));
  };
  const Id = idOf(vgs, vds);
  const region = vov <= 0 ? "קטעון" : vds < vov ? "לינארי (טריודה)" : "רוויה";

  const ref = useCanvas(
    (ctx, w, h) => {
      // cross-section
      const cw = Math.min(260, w * 0.42);
      const x0 = 14;
      const yS = 70;
      ctx.fillStyle = tc("rgba(225,29,72,.12)");
      ctx.fillRect(x0, yS, cw, h - yS - 14);
      ctx.fillStyle = tc("rgba(59,91,219,.35)");
      ctx.fillRect(x0 + 6, yS, 52, 34);
      ctx.fillRect(x0 + cw - 58, yS, 52, 34);
      ctx.fillStyle = tc("rgba(147,51,234,.5)");
      ctx.fillRect(x0 + 58, yS - 8, cw - 116, 8);
      ctx.fillStyle = C.c;
      ctx.globalAlpha = 0.35 + 0.5 * Math.min(1, Math.max(0, vgs / 3));
      ctx.fillRect(x0 + 58, yS - 30, cw - 116, 22);
      ctx.globalAlpha = 1;
      text(ctx, "שער", x0 + cw / 2, yS - 36, C.c, "center");
      text(ctx, "S", x0 + 32, yS + 22, "#fff", "center", 13);
      text(ctx, "D", x0 + cw - 32, yS + 22, "#fff", "center", 13);
      // channel thickness along x: ∝ (Vgs − Vth − V(x)), pinched at the drain in saturation
      if (vov > 0) {
        const L = cw - 116;
        ctx.fillStyle = C.b;
        ctx.beginPath();
        ctx.moveTo(x0 + 58, yS);
        for (let i = 0; i <= 60; i++) {
          const u = i / 60;
          const vEff = Math.min(vds, vov);
          const vx = vEff * (1 - Math.sqrt(1 - u)); // local channel voltage (rough)
          const th = Math.max(0, vov - vx) / Math.max(vov, 0.01);
          ctx.lineTo(x0 + 58 + u * L, yS + 2 + 12 * th);
        }
        ctx.lineTo(x0 + 58 + L, yS);
        ctx.closePath();
        ctx.fill();
      }
      text(ctx, vov <= 0 ? "אין תעלה" : vds >= vov ? "נצבטת ליד הניקוז" : "תעלה רציפה", x0 + cw / 2, h - 24, vov <= 0 ? C.d : C.b, "center");

      // I–V family
      const b: Box = { x: cw + 70, y: 16, w: w - cw - 86, h: h - 50 };
      const X: Range = [0, 3];
      const Imax = Math.max(0.5 * k * Math.max(vov, 0.5) ** 2 * 1.5, 1e-4);
      const Y: Range = [0, Imax];
      frame(ctx, b, X, Y, { xt: [0, 1, 2, 3], yt: [0, Imax / 2, Imax], fy: (v) => si(v, "A"), xl: "V_DS [V]", yl: "I_D" });
      for (const d of [-0.5, 0, 0.5]) {
        const vg = vgs + d;
        curve(ctx, b, X, Y, (vd) => idOf(vg, vd), d === 0 ? C.a : tc("rgba(59,91,219,.35)"), { w: d === 0 ? 2.6 : 1.4 });
      }
      curve(ctx, subBox(b, X, 0, Math.min(3, Math.max(0.01, vov + 0.5))), [0, Math.min(3, Math.max(0.01, vov + 0.5))], Y, (vd) => 0.5 * k * vd * vd, tc("rgba(15,23,42,.35)"), { dash: [4, 4], w: 1.2 });
      dot(ctx, mapX(b, X, vds), mapY(b, Y, Id), C.d, 6);
    },
    [vgs, vds, wl, vth],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="`V_GS` (שער)" value={vgs} min={0} max={3} step={0.05} onChange={setVgs} fmt={(x) => `${x.toFixed(2)} V`} />
      <Slider label="`V_DS` (ניקוז)" value={vds} min={0} max={3} step={0.05} onChange={setVds} fmt={(x) => `${x.toFixed(2)} V`} />
      <Slider label="`W/L`" value={wl} min={1} max={40} step={1} onChange={setWl} />
      <Slider label="מתח סף `V_th`" value={vth} min={0.2} max={1} step={0.05} onChange={setVth} fmt={(x) => `${x.toFixed(2)} V`} />
      <div className="readouts">
        <Stat k="אזור עבודה" v={region} tone={region === "קטעון" ? "warn" : region === "רוויה" ? "good" : undefined} />
        <Stat k="זרם `I_D`" v={si(Id, "A")} />
        <Stat k="`V_GS − V_th`" v={`${num(vov, 2)} V`} />
        <Stat k="`g_m = 2I_D/(V_GS−V_th)`" v={vov > 0 && vds >= vov ? si((2 * Id) / vov, "S") : "—"} />
        <Stat k="`R_on` (ב-V_DS קטן)" v={vov > 0 ? si(1 / (k * vov), "Ω") : "∞"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// RLC step response + energy bars
// ---------------------------------------------------------------------------
export function RlcStepSim() {
  const [R, setR] = useState(10);
  const [Lmh, setL] = useState(1);
  const [Cuf, setC] = useState(1);
  const L = Lmh * 1e-3;
  const Cap = Cuf * 1e-6;
  const w0 = 1 / Math.sqrt(L * Cap);
  const zeta = (R / 2) * Math.sqrt(Cap / L);
  const tEnd = Math.max(12 / w0, Math.min(60 / w0, 8 / (zeta * w0)));
  const t = useTime(true);
  const play = ((t * 0.35) % 1) * tEnd;

  const sim = useMemo(() => {
    const n = 3000;
    const dt = tEnd / n;
    let q = 0;
    let i = 0;
    const vc: number[] = [];
    const il: number[] = [];
    for (let k = 0; k <= n; k++) {
      vc.push(q / Cap);
      il.push(i);
      const di = (1 - R * i - q / Cap) / L;
      i += di * dt;
      q += i * dt;
    }
    return { vc, il, dt };
  }, [R, Lmh, Cuf]);
  const at = (arr: number[], tt: number) => arr[Math.min(arr.length - 1, Math.max(0, Math.round(tt / sim.dt)))];
  const vcNow = at(sim.vc, play);
  const ilNow = at(sim.il, play);
  const eC = 0.5 * Cap * vcNow * vcNow;
  const eL = 0.5 * L * ilNow * ilNow;
  const eMax = Math.max(0.5 * Cap * 4, 1e-12);
  const overshoot = Math.max(0, Math.max(...sim.vc) - 1);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 40, y: 14, w: w - 130, h: h - 46 };
      const X: Range = [0, tEnd * 1000];
      const Y: Range = [0, 2.05];
      frame(ctx, b, X, Y, { xt: [0, X[1] / 4, X[1] / 2, (3 * X[1]) / 4, X[1]].map((v) => Number(v.toPrecision(2))), yt: [0, 1, 2], xl: "t [ms]", yl: "V_C" });
      hline(ctx, b, Y, 1, tc("rgba(15,23,42,.3)"), "מתח המקור");
      curve(ctx, b, X, Y, (ms) => at(sim.vc, ms / 1000), C.a, { w: 2.6, n: 900 });
      vline(ctx, b, X, play * 1000, tc("rgba(217,119,6,.6)"));
      dot(ctx, mapX(b, X, play * 1000), mapY(b, Y, vcNow), C.c, 5);
      // energy bars
      const bx = w - 76;
      const bh = h - 70;
      const bar = (x: number, e: number, color: string, label: string) => {
        const hh = Math.min(1, e / eMax) * bh;
        ctx.fillStyle = tc("rgba(15,23,42,.06)");
        ctx.fillRect(x, 20, 24, bh);
        ctx.fillStyle = color;
        ctx.fillRect(x, 20 + bh - hh, 24, hh);
        text(ctx, label, x + 12, h - 30, color, "center");
      };
      bar(bx, eC, C.c, "C");
      bar(bx + 32, eL, C.e, "L");
      text(ctx, "אנרגיה", bx + 28, 14, C.text, "center");
    },
    [sim, play],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="`R`" value={R} min={0.5} max={300} log onChange={setR} fmt={(x) => si(x, "Ω")} />
      <Slider label="`L`" value={Lmh} min={0.1} max={10} log onChange={setL} fmt={(x) => `${num(x, 2)} mH`} />
      <Slider label="`C`" value={Cuf} min={0.1} max={10} log onChange={setC} fmt={(x) => `${num(x, 2)} µF`} />
      <div className="readouts">
        <Stat k="`f₀ = 1/(2π√(LC))`" v={si(w0 / (2 * Math.PI), "Hz")} />
        <Stat k="מקדם ריסון `ζ`" v={num(zeta, 3)} tone={zeta < 0.95 ? "warn" : zeta <= 1.05 ? "good" : undefined} />
        <Stat k="סוג" v={zeta < 0.98 ? "תת-ריסון — צלצול" : zeta <= 1.02 ? "ריסון קריטי" : "על-ריסון — זחילה"} />
        <Stat k="חריגת יתר" v={`${Math.round(overshoot * 100)}%`} />
        <Stat k="נגד לריסון קריטי `2√(L/C)`" v={si(2 * Math.sqrt(L / Cap), "Ω")} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Series resonance: |I| and V_C vs frequency
// ---------------------------------------------------------------------------
export function ResonanceSim() {
  const [R, setR] = useState(20);
  const [f, setF] = useState(3000);
  const L = 1e-3;
  const Cap = 1e-6;
  const f0 = 1 / (2 * Math.PI * Math.sqrt(L * Cap));
  const Q = (1 / R) * Math.sqrt(L / Cap);
  const Iof = (ff: number) => {
    const w = 2 * Math.PI * ff;
    const X = w * L - 1 / (w * Cap);
    return 1 / Math.sqrt(R * R + X * X);
  };
  const I = Iof(f);
  const Vc = I / (2 * Math.PI * f * Cap);
  const VL = I * 2 * Math.PI * f * L;

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 48, y: 14, w: w - 64, h: h - 48 };
      const LX: Range = [Math.log10(500), Math.log10(50000)];
      const Imax = 1 / Math.min(R, 2) * 1.1;
      const Y: Range = [0, Math.min(Imax, 1 / R * 1.15)];
      frame(ctx, b, LX, Y, {
        xt: [500, 1000, 2000, 5000, 10000, 20000, 50000].map((v) => Math.log10(v)),
        yt: [0, Y[1] / 2, Y[1]],
        fx: (lv) => si(10 ** lv, "Hz"),
        fy: (v) => si(v, "A"),
        xl: "תדר",
        yl: "זרם",
      });
      curve(ctx, b, LX, Y, (lv) => Iof(10 ** lv), C.a, { w: 2.6, n: 600 });
      vline(ctx, b, LX, Math.log10(f0), C.c, "f₀");
      hline(ctx, b, Y, 1 / R / Math.SQRT2, tc("rgba(217,119,6,.35)"), "−3dB");
      dot(ctx, mapX(b, LX, Math.log10(f)), mapY(b, Y, I), C.d, 6);
    },
    [R, f],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="תדר המקור" value={f} min={500} max={50000} log onChange={setF} fmt={(x) => si(x, "Hz")} />
      <Slider label="`R` (L = 1mH, C = 1µF)" value={R} min={1} max={200} log onChange={setR} fmt={(x) => si(x, "Ω")} />
      <div className="readouts">
        <Stat k="`f₀`" v={si(f0, "Hz")} />
        <Stat k="`Q = (1/R)√(L/C)`" v={num(Q, 2)} />
        <Stat k="רוחב פס `f₀/Q`" v={si(f0 / Q, "Hz")} />
        <Stat k="זרם" v={si(I, "A")} />
        <Stat k="מתח על הקבל (מקור 1V)" v={`${num(Vc, 2)} V`} tone={Vc > 1.5 ? "warn" : undefined} />
        <Stat k="מתח על הסליל" v={`${num(VL, 2)} V`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Transmission line: a pulse and its reflection
// ---------------------------------------------------------------------------
type LoadKind = "match" | "open" | "short" | "custom";

export function TlinePulseSim() {
  const [load, setLoad] = useState<LoadKind>("open");
  const [ZL, setZL] = useState(150);
  const [vel, setVel] = useState(0.66);
  const Z0 = 50;
  const zl = load === "match" ? Z0 : load === "open" ? Infinity : load === "short" ? 0 : ZL;
  const gamma = zl === Infinity ? 1 : (zl - Z0) / (zl + Z0);
  const len = 20; // m
  const v = vel * 3e8;
  const tRound = (2 * len) / v; // s
  const t = useTime(true);
  const tt = ((t * 0.25) % 1) * tRound * 1.6;

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 30, y: 20, w: w - 90, h: h - 60 };
      const X: Range = [0, len];
      const Y: Range = [-1.3, 2.2];
      frame(ctx, b, X, Y, { xt: [0, 5, 10, 15, 20], yt: [-1, 0, 1, 2], xl: "מרחק לאורך הקו [m]", yl: "מתח" });
      const width = 2.2; // m
      const pulse = (x: number) => (x >= 0 && x <= width ? 1 : 0);
      const fwd = (z: number) => pulse(v * tt - z);
      const back = (z: number) => gamma * pulse(v * tt - (2 * len - z));
      curve(ctx, b, X, Y, (z) => fwd(z), tc("rgba(59,91,219,.6)"), { w: 1.4, n: 800 });
      curve(ctx, b, X, Y, (z) => back(z), tc("rgba(217,119,6,.7)"), { w: 1.4, n: 800 });
      curve(ctx, b, X, Y, (z) => fwd(z) + back(z), C.b, { w: 2.6, n: 800 });
      // load
      const lx = b.x + b.w + 14;
      ctx.fillStyle = C.wall;
      ctx.fillRect(lx, b.y + b.h / 2 - 30, 26, 60);
      text(ctx, load === "match" ? "50Ω" : load === "open" ? "פתוח" : load === "short" ? "קצר" : `${ZL}Ω`, lx + 13, b.y + b.h / 2 + 46, C.text, "center");
    },
    [tt, load, ZL],
  );

  return (
    <div className="sim">
      <Seg
        value={load}
        onChange={setLoad}
        options={[
          ["match", "מותאם (50Ω)"],
          ["open", "קצה פתוח"],
          ["short", "קצר"],
          ["custom", "עומס לבחירה"],
        ]}
      />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[tc("rgba(59,91,219,.8)"), "גל יוצא"], [tc("rgba(217,119,6,.9)"), "גל חוזר"], [C.b, "המתח בפועל (סכום)"]]} />
      {load === "custom" && <Slider label="`Z_L`" value={ZL} min={5} max={500} log onChange={(x) => setZL(Math.round(x))} fmt={(x) => `${Math.round(x)} Ω`} />}
      <Slider label="מהירות ההתפשטות (חלק מ-c)" value={vel} min={0.5} max={1} step={0.01} onChange={setVel} fmt={(x) => `${x.toFixed(2)}c`} />
      <div className="readouts">
        <Stat k="`Γ = (Z_L − Z₀)/(Z_L + Z₀)`" v={num(gamma, 3)} tone={Math.abs(gamma) < 0.05 ? "good" : Math.abs(gamma) > 0.5 ? "bad" : "warn"} />
        <Stat k="הספק מוחזר `|Γ|²`" v={`${Math.round(gamma * gamma * 100)}%`} />
        <Stat k="זמן הלוך-חזור (20 מ׳)" v={si(tRound, "s")} />
        <Stat k="VSWR" v={Math.abs(gamma) >= 0.999 ? "∞" : num((1 + Math.abs(gamma)) / (1 - Math.abs(gamma)), 2)} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Standing wave envelope
// ---------------------------------------------------------------------------
export function StandingWaveSim() {
  const [load, setLoad] = useState<LoadKind>("custom");
  const [ZL, setZL] = useState(100);
  const Z0 = 50;
  const zl = load === "match" ? Z0 : load === "open" ? 1e9 : load === "short" ? 0 : ZL;
  const gamma = (zl - Z0) / (zl + Z0);
  const t = useTime(true);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 40, y: 16, w: w - 56, h: h - 50 };
      const X: Range = [-2, 0]; // in wavelengths, load at 0
      const Y: Range = [-2.2, 2.2];
      frame(ctx, b, X, Y, { xt: [-2, -1.5, -1, -0.5, 0], yt: [-2, -1, 0, 1, 2], fx: (v) => `${v}λ`, xl: "מרחק מהעומס" });
      const env = (z: number) => Math.sqrt(1 + gamma * gamma + 2 * gamma * Math.cos(4 * Math.PI * z));
      curve(ctx, b, X, Y, env, C.c, { w: 2.2, n: 600 });
      curve(ctx, b, X, Y, (z) => -env(z), C.c, { w: 2.2, n: 600 });
      const wt = t * 3;
      curve(ctx, b, X, Y, (z) => Math.cos(wt - 2 * Math.PI * z) + gamma * Math.cos(wt + 2 * Math.PI * z), C.b, { w: 1.8, n: 600 });
    },
    [t, gamma],
  );

  const vswr = Math.abs(gamma) >= 0.999 ? Infinity : (1 + Math.abs(gamma)) / (1 - Math.abs(gamma));
  return (
    <div className="sim">
      <Seg value={load} onChange={setLoad} options={[["match", "מותאם"], ["open", "פתוח"], ["short", "קצר"], ["custom", "עומס לבחירה"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.c, "מעטפת (|V| המקסימלי בכל נקודה)"], [C.b, "המתח ברגע הנוכחי"]]} />
      {load === "custom" && <Slider label="`Z_L` (קו של 50Ω)" value={ZL} min={5} max={500} log onChange={(x) => setZL(Math.round(x))} fmt={(x) => `${Math.round(x)} Ω`} />}
      <div className="readouts">
        <Stat k="`Γ`" v={num(gamma, 3)} />
        <Stat k="VSWR" v={vswr === Infinity ? "∞" : num(vswr, 2)} tone={vswr < 1.5 ? "good" : vswr < 3 ? "warn" : "bad"} />
        <Stat k="מרחק בין מינימומים" v="λ/2" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// s-plane: click to place a conjugate pole pair
// ---------------------------------------------------------------------------
export function PolesSim() {
  const [pole, setPole] = useState({ s: -0.6, w: 4 });
  const S: Range = [-5, 2];
  const Wr: Range = [-8, 8];

  const ref = useCanvas(
    (ctx, w, h) => {
      const side = Math.min(260, w * 0.42);
      const b: Box = { x: 14, y: 14, w: side, h: h - 40 };
      ctx.fillStyle = tc("rgba(22,163,74,.07)");
      ctx.fillRect(b.x, b.y, mapX(b, S, 0) - b.x, b.h);
      ctx.fillStyle = tc("rgba(225,29,72,.08)");
      ctx.fillRect(mapX(b, S, 0), b.y, b.x + b.w - mapX(b, S, 0), b.h);
      frame(ctx, b, S, Wr, { xt: [-4, -2, 0, 2], yt: [-8, -4, 0, 4, 8], xl: "σ", yl: "jω" });
      for (const sign of [1, -1]) {
        const px = mapX(b, S, pole.s);
        const py = mapY(b, Wr, sign * pole.w);
        ctx.strokeStyle = pole.s < 0 ? C.good : pole.s === 0 ? C.c : C.d;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px - 7, py - 7);
        ctx.lineTo(px + 7, py + 7);
        ctx.moveTo(px + 7, py - 7);
        ctx.lineTo(px - 7, py + 7);
        ctx.stroke();
      }
      text(ctx, "לחץ כדי להזיז", b.x + b.w / 2, h - 8, C.text, "center");

      const r: Box = { x: side + 64, y: 14, w: w - side - 80, h: (h - 60) / 2 };
      const T: Range = [0, 6];
      const Y: Range = [-1.6, 1.6];
      frame(ctx, r, T, Y, { xt: [0, 2, 4, 6], yt: [-1, 0, 1], xl: "t", yl: "תגובת הלם" });
      curve(ctx, r, T, Y, (t) => Math.max(-1.6, Math.min(1.6, Math.exp(pole.s * t) * Math.cos(pole.w * t))), C.a, { w: 2.2, n: 600 });

      const r2: Box = { x: side + 64, y: r.y + r.h + 32, w: r.w, h: r.h - 6 };
      const LX: Range = [-1, 1.3];
      const DB: Range = [-40, 25];
      frame(ctx, r2, LX, DB, { xt: [-1, 0, 1], yt: [-40, -20, 0, 20], fx: (lv) => `${num(10 ** lv, 1)}`, fy: (d) => `${d}dB`, xl: "ω" });
      const mag = (om: number) => {
        const a = Math.hypot(-pole.s, om - pole.w);
        const c = Math.hypot(-pole.s, om + pole.w);
        const dc = pole.s * pole.s + pole.w * pole.w;
        return 20 * Math.log10(dc / Math.max(1e-6, a * c));
      };
      if (pole.s < 0) curve(ctx, r2, LX, DB, (lv) => Math.max(-40, Math.min(25, mag(10 ** lv))), C.b, { w: 2.2, n: 400 });
      else text(ctx, "לא יציבה — אין תגובת תדר משמעותית", r2.x + r2.w / 2, r2.y + r2.h / 2, C.d, "center");
    },
    [pole],
  );

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const cv = e.currentTarget;
    const rect = cv.getBoundingClientRect();
    const side = Math.min(260, rect.width * 0.42);
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x < 14 || x > 14 + side) return;
    const s = S[0] + ((x - 14) / side) * (S[1] - S[0]);
    const w = Math.abs(Wr[1] - ((y - 14) / (rect.height - 40)) * (Wr[1] - Wr[0]));
    setPole({ s: Math.round(s * 10) / 10, w: Math.round(w * 10) / 10 });
  };

  const zeta = -pole.s / Math.hypot(pole.s, pole.w);
  return (
    <div className="sim">
      <canvas
        ref={ref}
        className="cv tall clickable"
        dir="ltr"
        onClick={onClick}
      />
      <div className="readouts">
        <Stat k="קטבים" v={`${num(pole.s, 2)} ± ${num(pole.w, 2)}j`} />
        <Stat k="יציבות" v={pole.s < 0 ? "יציבה" : pole.s === 0 ? "שולית — תנודה נמשכת" : "לא יציבה"} tone={pole.s < 0 ? "good" : pole.s === 0 ? "warn" : "bad"} />
        <Stat k="תדר התנודה" v={`${num(pole.w, 2)} rad/s`} />
        <Stat k="קבוע זמן הדעיכה `1/|σ|`" v={pole.s < 0 ? `${num(-1 / pole.s, 2)} s` : "—"} />
        <Stat k="ריסון `ζ`" v={pole.s < 0 ? num(zeta, 2) : "—"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Second-order system: ζ and ω0 → poles and step response
// ---------------------------------------------------------------------------
export function SecondOrderSim() {
  const [zeta, setZeta] = useState(0.3);
  const [w0, setW0] = useState(4);
  const step = (t: number) => {
    const z = zeta;
    if (z < 1) {
      const wd = w0 * Math.sqrt(1 - z * z);
      return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t));
    }
    if (Math.abs(z - 1) < 1e-6) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    const r1 = w0 * (-z + Math.sqrt(z * z - 1));
    const r2 = w0 * (-z - Math.sqrt(z * z - 1));
    return 1 + (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r1 - r2);
  };
  const os = zeta < 1 ? Math.exp((-Math.PI * zeta) / Math.sqrt(1 - zeta * zeta)) : 0;
  const ts = 4 / (zeta * w0);

  const ref = useCanvas(
    (ctx, w, h) => {
      const side = Math.min(220, w * 0.36);
      const b: Box = { x: 14, y: 14, w: side, h: h - 40 };
      const S: Range = [-12, 2];
      const W: Range = [-10, 10];
      frame(ctx, b, S, W, { xt: [-10, -5, 0], yt: [-10, 0, 10], xl: "σ", yl: "jω" });
      ctx.strokeStyle = tc("rgba(15,23,42,.18)");
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.ellipse(mapX(b, S, 0), mapY(b, W, 0), (w0 / (S[1] - S[0])) * b.w, (w0 / (W[1] - W[0])) * b.h, 0, Math.PI / 2, (3 * Math.PI) / 2);
      ctx.stroke();
      ctx.setLineDash([]);
      const poles: [number, number][] =
        zeta < 1
          ? [
              [-zeta * w0, w0 * Math.sqrt(1 - zeta * zeta)],
              [-zeta * w0, -w0 * Math.sqrt(1 - zeta * zeta)],
            ]
          : [
              [w0 * (-zeta + Math.sqrt(zeta * zeta - 1)), 0],
              [w0 * (-zeta - Math.sqrt(zeta * zeta - 1)), 0],
            ];
      for (const [ps, pw] of poles) {
        const px = mapX(b, S, Math.max(S[0], ps));
        const py = mapY(b, W, pw);
        ctx.strokeStyle = C.c;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px - 6, py - 6);
        ctx.lineTo(px + 6, py + 6);
        ctx.moveTo(px + 6, py - 6);
        ctx.lineTo(px - 6, py + 6);
        ctx.stroke();
      }
      const r: Box = { x: side + 60, y: 14, w: w - side - 76, h: h - 46 };
      const T: Range = [0, 6];
      const Y: Range = [0, 2];
      frame(ctx, r, T, Y, { xt: [0, 1, 2, 3, 4, 5, 6], yt: [0, 1, 2], xl: "t [s]", yl: "תגובה למדרגה" });
      hline(ctx, r, Y, 1, tc("rgba(15,23,42,.3)"));
      curve(ctx, r, T, Y, step, C.a, { w: 2.6, n: 700 });
      if (ts < 6) vline(ctx, r, T, ts, C.good, "t_s");
    },
    [zeta, w0],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="מקדם ריסון `ζ`" value={zeta} min={0.02} max={2} step={0.01} onChange={setZeta} fmt={(x) => x.toFixed(2)} />
      <Slider label="תדר טבעי `ω₀`" value={w0} min={1} max={10} step={0.1} onChange={setW0} fmt={(x) => `${x.toFixed(1)} rad/s`} />
      <div className="readouts">
        <Stat k="חריגת יתר `e^(−πζ/√(1−ζ²))`" v={`${Math.round(os * 100)}%`} tone={os > 0.3 ? "warn" : "good"} />
        <Stat k="זמן התייצבות `4/(ζω₀)`" v={`${num(ts, 2)} s`} />
        <Stat k="סוג" v={zeta < 1 ? "תת-ריסון" : zeta === 1 ? "קריטי" : "על-ריסון"} />
      </div>
    </div>
  );
}
