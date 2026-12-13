import { useMemo, useState } from "react";
import { C, curve, dot, frame, hline, mapX, mapY, text, useCanvas, vline, type Box, type Range } from "../lib/canvas";
import { Legend, Seg, Slider, Stat, num } from "./ui";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------------------
// RFID / NFC: induced voltage vs distance and tuning
// ---------------------------------------------------------------------------
export function RfidLinkSim() {
  const [z, setZ] = useState(4);
  const [a1, setA1] = useState(4);
  const [I, setI] = useState(0.1);
  const [detune, setDetune] = useState(0);
  const [Q, setQ] = useState(15);
  const f = 13.56e6;
  const w = 2 * Math.PI * f;
  const mu0 = 4e-7 * Math.PI;
  const N1 = 3;
  const N2 = 4;
  const a2 = 0.03;
  const Vmin = 4;
  const f0 = f / Math.sqrt(1 + detune / 100);
  const H = (fr: number) => {
    const x = fr / f0 - f0 / fr;
    return 1 / Math.sqrt(1 / (Q * Q) + x * x);
  };
  const Vchip = (zc: number) => {
    const a = a1 / 100;
    const zz = zc / 100;
    const B = (mu0 * N1 * I * a * a) / (2 * Math.pow(a * a + zz * zz, 1.5));
    const V0 = w * N2 * Math.PI * a2 * a2 * B;
    return V0 * H(f);
  };
  let range = 0;
  if (Vchip(0.2) >= Vmin) {
    let lo = 0.2;
    let hi = 60;
    for (let i = 0; i < 50; i++) {
      const m = (lo + hi) / 2;
      if (Vchip(m) >= Vmin) lo = m;
      else hi = m;
    }
    range = lo;
  }
  const v = Vchip(z);

  const ref = useCanvas(
    (ctx, wd, h) => {
      const half = (wd - 30) / 2;
      const b1: Box = { x: 50, y: 14, w: half - 50, h: h - 50 };
      const X1: Range = [0, 20];
      const Y1: Range = [-1, 3];
      frame(ctx, b1, X1, Y1, { xt: [0, 5, 10, 15, 20], yt: [-1, 0, 1, 2, 3], fy: (e) => (e < 0 ? "0.1V" : `${Math.pow(10, e)}V`), xl: "מרחק [cm]", yl: "מתח בשבב" });
      ctx.fillStyle = tc("rgba(22,163,74,.1)");
      ctx.fillRect(b1.x, b1.y, b1.w, mapY(b1, Y1, Math.log10(Vmin)) - b1.y);
      curve(ctx, b1, X1, Y1, (zc) => Math.max(-1, Math.min(3, Math.log10(Vchip(Math.max(0.2, zc))))), C.a, { w: 2.6 });
      hline(ctx, b1, Y1, Math.log10(Vmin), C.good, "סף הפעלה");
      dot(ctx, mapX(b1, X1, z), mapY(b1, Y1, Math.max(-1, Math.min(3, Math.log10(v)))), C.c, 6);
      // resonance curve
      const b2: Box = { x: half + 50, y: 14, w: half - 40, h: h - 50 };
      const X2: Range = [12, 15.2];
      const top = Math.max(Q, 10) * 1.15;
      const Y2: Range = [0, top];
      frame(ctx, b2, X2, Y2, { xt: [12, 13, 13.56, 14, 15], yt: [0, Math.round(top / 2), Math.round(top)], xl: "תדר [MHz]", yl: "הגבר התהודה" });
      curve(ctx, b2, X2, Y2, (fm) => H(fm * 1e6), C.c, { w: 2.4, n: 400 });
      vline(ctx, b2, X2, 13.56, C.a, "13.56");
      text(ctx, `f₀ = ${num(f0 / 1e6, 2)}MHz`, b2.x + b2.w - 4, b2.y + 16, C.text, "right", 11);
    },
    [z, a1, I, detune, Q, v],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, "מתח בשבב מול מרחק"], [C.good, "סף הפעלה (4V)"], [C.c, "עקומת התהודה של הכרטיס"]]} />
      <Slider label="מרחק מהקורא" value={z} min={0.5} max={20} step={0.5} onChange={setZ} fmt={(x) => `${x} cm`} />
      <Slider label="רדיוס סליל הקורא" value={a1} min={1} max={10} step={0.5} onChange={setA1} fmt={(x) => `${x} cm`} />
      <Slider label="זרם בסליל הקורא" value={I} min={0.02} max={0.5} step={0.01} onChange={setI} fmt={(x) => `${x.toFixed(2)} A`} />
      <Slider label="סטייה בקבל" value={detune} min={-20} max={20} step={1} onChange={setDetune} fmt={(x) => `${x > 0 ? "+" : ""}${x}%`} />
      <Slider label="Q של הכרטיס" value={Q} min={5} max={60} step={1} onChange={setQ} />
      <div className="readouts">
        <Stat k="מתח בשבב" v={`${num(v, 2)} V`} tone={v >= Vmin ? "good" : "bad"} />
        <Stat k="טווח פעולה" v={range > 0 ? `${num(range, 1)} cm` : "—"} />
        <Stat k="רוחב סרט (f₀/Q)" v={`${num(f0 / Q / 1e3, 0)} kHz`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Microphones: sensitivity, self-noise, max SPL, response and polar pattern
// ---------------------------------------------------------------------------
type MicKind = "dyn" | "cond" | "mems";
const MICS: Record<MicKind, { name: string; sens: number; noise: number; maxSpl: number; resp: (f: number) => number }> = {
  dyn: {
    name: "דינמי",
    sens: 2,
    noise: 18,
    maxSpl: 155,
    resp: (f) => -12 * Math.max(0, Math.log2(60 / f)) + 4 * Math.exp(-((Math.log2(f / 5000) / 0.6) ** 2)) - 14 * Math.max(0, Math.log2(f / 12000)),
  },
  cond: {
    name: "קבלי אולפן",
    sens: 20,
    noise: 10,
    maxSpl: 135,
    resp: (f) => -6 * Math.max(0, Math.log2(30 / f)) + 2.5 * Math.exp(-((Math.log2(f / 11000) / 0.5) ** 2)),
  },
  mems: {
    name: "MEMS",
    sens: 12.6,
    noise: 29,
    maxSpl: 120,
    resp: (f) => -6 * Math.max(0, Math.log2(90 / f)) + 10 * Math.max(0, Math.log2(f / 8000)) ** 1.6 / 1.4,
  },
};

export function MicResponseSim() {
  const [kind, setKind] = useState<MicKind>("cond");
  const [pat, setPat] = useState<"omni" | "card" | "fig8">("card");
  const [spl, setSpl] = useState(74);
  const [ang, setAng] = useState(0);
  const m = MICS[kind];
  const g = (t: number) => (pat === "omni" ? 1 : pat === "card" ? 0.5 * (1 + Math.cos(t)) : Math.abs(Math.cos(t)));
  const gain = g((ang * Math.PI) / 180);
  const p = 20e-6 * Math.pow(10, spl / 20);
  const vOut = m.sens * p * gain; // mV
  const snr = spl + 20 * Math.log10(Math.max(gain, 1e-4)) - m.noise;
  const over = spl > m.maxSpl;

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 50, y: 14, w: w * 0.58 - 60, h: h - 50 };
      const X: Range = [Math.log10(20), Math.log10(20000)];
      const Y: Range = [-20, 12];
      frame(ctx, b, X, Y, { xt: [20, 100, 1000, 10000, 20000].map(Math.log10), fx: (v) => { const f = Math.pow(10, v); return f >= 1000 ? `${Math.round(f / 1000)}k` : `${Math.round(f)}`; }, yt: [-20, -10, 0, 10], fy: (v) => `${v}dB`, xl: "תדר [Hz]" });
      (Object.keys(MICS) as MicKind[]).forEach((k) => {
        curve(ctx, b, X, Y, (lf) => Math.max(-20, Math.min(12, MICS[k].resp(Math.pow(10, lf)))), k === kind ? C.a : tc("rgba(15,23,42,.18)"), { w: k === kind ? 2.6 : 1.4 });
      });
      // polar
      const cx = w * 0.58 + (w * 0.42) / 2;
      const cy = h / 2;
      const R = Math.min(w * 0.42, h) / 2 - 34;
      ctx.strokeStyle = C.grid;
      [0.25, 0.5, 0.75, 1].forEach((r) => {
        ctx.beginPath();
        ctx.arc(cx, cy, R * r, 0, 2 * Math.PI);
        ctx.stroke();
      });
      ctx.beginPath();
      for (let i = 0; i <= 180; i++) {
        const t = (2 * Math.PI * i) / 180;
        const r = R * g(t);
        const x = cx + r * Math.sin(t);
        const y = cy - r * Math.cos(t);
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.fillStyle = tc("rgba(217,119,6,.2)");
      ctx.fill();
      ctx.strokeStyle = C.c;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      const t = (ang * Math.PI) / 180;
      dot(ctx, cx + (R + 12) * Math.sin(t), cy - (R + 12) * Math.cos(t), C.d, 6);
      text(ctx, "מקור", cx + (R + 26) * Math.sin(t), cy - (R + 26) * Math.cos(t) + 4, C.d, "center", 11);
      text(ctx, "למעלה = קדימה", cx, h - 6, C.text, "center", 11);
    },
    [kind, pat, ang],
  );

  return (
    <div className="sim">
      <Seg value={kind} onChange={setKind} options={[["dyn", "דינמי"], ["cond", "קבלי אולפן"], ["mems", "MEMS (טלפון)"]]} />
      <Seg value={pat} onChange={setPat} options={[["omni", "כל-כיווני"], ["card", "קרדיואיד"], ["fig8", "שמונה"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, `תגובת תדר: ${m.name}`], [C.c, "כיווניות"], [C.d, "מקור הקול"]]} />
      <Slider label="עוצמת הקול" value={spl} min={20} max={150} step={1} onChange={setSpl} fmt={(x) => `${x} dB SPL`} />
      <Slider label="זווית המקור" value={ang} min={0} max={180} step={5} onChange={setAng} fmt={(x) => `${x}°`} />
      <div className="readouts">
        <Stat k="מתח ביציאה" v={vOut >= 1 ? `${num(vOut, 2)} mV` : `${num(vOut * 1000, 1)} µV`} />
        <Stat k="SNR" v={`${num(snr, 0)} dB`} tone={snr > 40 ? "good" : snr > 15 ? "warn" : "bad"} />
        <Stat k="הנחתה מהזווית" v={gain < 1e-3 ? "≈ −∞ dB" : `${num(20 * Math.log10(gain), 1)} dB`} />
        <Stat k="SPL מרבי" v={`${m.maxSpl} dB`} tone={over ? "bad" : undefined} />
      </div>
      {over && <p className="small muted">מעל ה-SPL המרבי של המיקרופון — העיוות גדל מאוד.</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// State feedback on a mass-spring-damper
// ---------------------------------------------------------------------------
export function StateFeedbackSim() {
  const [k1, setK1] = useState(0);
  const [k2, setK2] = useState(0);
  const a1 = 0.8 + k2;
  const a0 = 4 + k1;
  const disc = a1 * a1 - 4 * a0;
  const poles: [number, number][] = disc >= 0 ? [[(-a1 + Math.sqrt(disc)) / 2, 0], [(-a1 - Math.sqrt(disc)) / 2, 0]] : [[-a1 / 2, Math.sqrt(-disc) / 2], [-a1 / 2, -Math.sqrt(-disc) / 2]];
  const stable = poles.every((p) => p[0] < 0);
  const wn = a0 > 0 ? Math.sqrt(a0) : NaN;
  const zeta = a0 > 0 ? a1 / (2 * Math.sqrt(a0)) : NaN;
  const sim = useMemo(() => {
    const dt = 0.005;
    const out: { t: number; x1: number; x2: number; u: number }[] = [];
    let x1 = 1;
    let x2 = 0;
    for (let i = 0; i <= 2000; i++) {
      const u = -k1 * x1 - k2 * x2;
      out.push({ t: i * dt, x1, x2, u });
      const f = (y1: number, y2: number) => [y2, -4 * y1 - 0.8 * y2 + (-k1 * y1 - k2 * y2)];
      const [d1, d2] = f(x1, x2);
      const [e1, e2] = f(x1 + 0.5 * dt * d1, x2 + 0.5 * dt * d2);
      x1 += dt * e1;
      x2 += dt * e2;
      if (Math.abs(x1) > 50) break;
    }
    return out;
  }, [k1, k2]);
  const uMax = Math.max(...sim.map((s) => Math.abs(s.u)));

  const ref = useCanvas(
    (ctx, w, h) => {
      // s-plane
      const bs: Box = { x: 40, y: 14, w: Math.min(220, w * 0.34), h: h - 50 };
      const R = Math.max(4, ...poles.map((p) => Math.max(Math.abs(p[0]), Math.abs(p[1])))) * 1.2;
      const Xs: Range = [-R, R * 0.4];
      const Ys: Range = [-R, R];
      frame(ctx, bs, Xs, Ys, { xt: [Math.round(-R), 0], yt: [Math.round(-R), 0, Math.round(R)], xl: "Re", yl: "Im" });
      ctx.fillStyle = tc("rgba(225,29,72,.08)");
      ctx.fillRect(mapX(bs, Xs, 0), bs.y, bs.x + bs.w - mapX(bs, Xs, 0), bs.h);
      vline(ctx, bs, Xs, 0, tc("rgba(15,23,42,.4)"));
      // open-loop poles
      text(ctx, "×", mapX(bs, Xs, -0.4), mapY(bs, Ys, 1.96) + 5, tc("rgba(15,23,42,.35)"), "center", 16);
      text(ctx, "×", mapX(bs, Xs, -0.4), mapY(bs, Ys, -1.96) + 5, tc("rgba(15,23,42,.35)"), "center", 16);
      poles.forEach((p) => text(ctx, "×", mapX(bs, Xs, p[0]), mapY(bs, Ys, p[1]) + 6, stable ? C.good : C.d, "center", 20));
      // time response
      const bx = bs.x + bs.w + 50;
      const bt: Box = { x: bx, y: 14, w: w - bx - 16, h: (h - 70) / 2 };
      const X: Range = [0, 10];
      const top = Math.max(1.2, Math.min(5, uMax * 0.6));
      const Y: Range = [-top, top];
      frame(ctx, bt, X, Y, { xt: [0, 2, 4, 6, 8, 10], yt: [-1, 0, 1] });
      const at = (key: "x1" | "x2" | "u", t: number) => {
        const s = sim[Math.min(sim.length - 1, Math.round(t / 0.005))];
        return Math.max(-top, Math.min(top, s[key]));
      };
      curve(ctx, bt, X, Y, (t) => at("x1", t), C.a, { w: 2.4 });
      curve(ctx, bt, X, Y, (t) => at("x2", t), C.b, { w: 1.6 });
      curve(ctx, bt, X, Y, (t) => at("u", t), C.c, { w: 1.6, dash: [5, 4] });
      // phase portrait
      const bp: Box = { x: bx, y: bt.y + bt.h + 26, w: bt.w, h: bt.h };
      const Xp: Range = [-1.2, 1.2];
      const Yp: Range = [-2.5, 2.5];
      frame(ctx, bp, Xp, Yp, { xt: [-1, 0, 1], yt: [-2, 0, 2], xl: "x₁ מיקום", yl: "x₂ מהירות" });
      ctx.save();
      ctx.beginPath();
      ctx.rect(bp.x, bp.y, bp.w, bp.h);
      ctx.clip();
      ctx.strokeStyle = C.e;
      ctx.lineWidth = 2;
      ctx.beginPath();
      sim.forEach((s, i) => {
        const px = mapX(bp, Xp, s.x1);
        const py = mapY(bp, Yp, s.x2);
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
      dot(ctx, mapX(bp, Xp, 1), mapY(bp, Yp, 0), C.c, 5);
    },
    [sim, poles, stable, uMax],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, "x₁ מיקום"], [C.b, "x₂ מהירות"], [C.c, "u = −Kx"], [C.e, "מסלול במישור הפאזה"]]} />
      <Slider label="k₁ (משוב מיקום)" value={k1} min={-6} max={40} step={0.5} onChange={setK1} />
      <Slider label="k₂ (משוב מהירות)" value={k2} min={-3} max={12} step={0.1} onChange={setK2} fmt={(x) => x.toFixed(1)} />
      <div className="readouts">
        <Stat k="קטבים" v={poles[1][1] !== 0 ? `${num(poles[0][0], 2)} ± ${num(Math.abs(poles[0][1]), 2)}j` : `${num(poles[0][0], 2)}, ${num(poles[1][0], 2)}`} tone={stable ? "good" : "bad"} />
        <Stat k="ω_n" v={Number.isNaN(wn) ? "—" : `${num(wn, 2)} rad/s`} />
        <Stat k="ζ" v={Number.isNaN(zeta) ? "—" : num(zeta, 2)} tone={zeta > 0.5 && zeta < 1.1 ? "good" : "warn"} />
        <Stat k="מאמץ מרבי |u|" v={num(uMax, 1)} tone={uMax > 30 ? "bad" : undefined} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Digital control: sampled P-control of a motor position loop
// ---------------------------------------------------------------------------
export function DigitalLoopSim() {
  const [Kp, setKp] = useState(8);
  const [Tms, setTms] = useState(20);
  const [delay, setDelay] = useState<"0" | "1">("0");
  const tau = 0.2;
  const T = Tms / 1000;
  const sim = useMemo(() => {
    const dt = 0.0005;
    const steps = Math.round(4 / dt);
    const run = (digital: boolean) => {
      let y = 0;
      let v = 0;
      let u = 0;
      let pending = 0;
      let next = 0;
      const ys: number[] = [];
      const us: number[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i * dt;
        if (!digital) u = Kp * (1 - y);
        else if (t >= next - 1e-9) {
          const cmd = Kp * (1 - y);
          if (delay === "1") {
            u = pending;
            pending = cmd;
          } else u = cmd;
          next += T;
        }
        ys.push(y);
        us.push(u);
        // plant: tau*y'' + y' = u
        const a = (u - v) / tau;
        v += a * dt;
        y += v * dt;
        if (Math.abs(y) > 20) break;
      }
      return { ys, us, dt };
    };
    return { cont: run(false), dig: run(true) };
  }, [Kp, T, delay]);
  // loop analysis: L = Kp / (jw (jw tau + 1))
  let wc = 1;
  {
    let lo = 0.01;
    let hi = 1000;
    for (let i = 0; i < 80; i++) {
      const m = Math.sqrt(lo * hi);
      if (Kp / (m * Math.sqrt(1 + m * m * tau * tau)) > 1) lo = m;
      else hi = m;
    }
    wc = lo;
  }
  const pm = 90 - (Math.atan(wc * tau) * 180) / Math.PI;
  const loss = (wc * (T / 2 + (delay === "1" ? T : 0)) * 180) / Math.PI;
  const pmEff = pm - loss;
  const os = (ys: number[]) => Math.max(0, (Math.max(...ys) - 1) * 100);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 50, y: 14, w: w - 70, h: h - 50 };
      const X: Range = [0, 4];
      const Y: Range = [-0.2, 2.2];
      frame(ctx, b, X, Y, { xt: [0, 1, 2, 3, 4], yt: [0, 0.5, 1, 1.5, 2], xl: "זמן [s]", yl: "מיקום" });
      hline(ctx, b, Y, 1, tc("rgba(15,23,42,.3)"), "יעד");
      const at = (arr: number[], t: number) => {
        const i = Math.round(t / sim.cont.dt);
        return i < arr.length ? Math.max(-0.2, Math.min(2.2, arr[i])) : NaN;
      };
      curve(ctx, b, X, Y, (t) => at(sim.cont.ys, t), tc("rgba(15,23,42,.35)"), { w: 1.8, dash: [6, 4], n: 800 });
      curve(ctx, b, X, Y, (t) => at(sim.dig.ys, t), C.a, { w: 2.4, n: 1600 });
      // command staircase, scaled
      const us = sim.dig.us;
      const sc = 1 / Math.max(1, Kp);
      ctx.strokeStyle = tc("rgba(217,119,6,.65)");
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < us.length; i += 4) {
        const px = mapX(b, X, i * sim.dig.dt);
        const py = mapY(b, Y, Math.max(-0.2, Math.min(2.2, us[i] * sc)));
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
    },
    [sim, Kp],
  );

  return (
    <div className="sim">
      <Seg value={delay} onChange={setDelay} options={[["0", "בלי השהיית חישוב"], ["1", "השהיית חישוב של מחזור"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, "בקר ספרתי"], [tc("rgba(15,23,42,.35)"), "בקר רציף (השוואה)"], [tc("rgba(217,119,6,.65)"), "פקודה u (מדרגות, מוקטנת)"]]} />
      <Slider label="הגבר K_p" value={Kp} min={1} max={40} step={0.5} onChange={setKp} />
      <Slider label="זמן דגימה T" value={Tms} min={1} max={200} step={1} onChange={setTms} fmt={(x) => `${x} ms`} />
      <div className="readouts">
        <Stat k="תדר חצייה" v={`${num(wc, 1)} rad/s`} />
        <Stat k="שולי פאזה (רציף)" v={`${num(pm, 0)}°`} />
        <Stat k="פאזה שהלכה על ההשהיה" v={`${num(loss, 1)}°`} tone={loss > 20 ? "warn" : undefined} />
        <Stat k="שולי פאזה (ספרתי)" v={`${num(pmEff, 0)}°`} tone={pmEff > 45 ? "good" : pmEff > 0 ? "warn" : "bad"} />
        <Stat k="נחשול ספרתי / רציף" v={`${num(os(sim.dig.ys), 0)}% / ${num(os(sim.cont.ys), 0)}%`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Polarizers and Malus' law
// ---------------------------------------------------------------------------
export function PolarizersSim() {
  const [src, setSrc] = useState<"un" | "pol">("un");
  const [mid, setMid] = useState<"on" | "off">("off");
  const [t1, setT1] = useState(0);
  const [t2, setT2] = useState(45);
  const [t3, setT3] = useState(90);
  const rad = (d: number) => (d * Math.PI) / 180;
  const stages = mid === "on" ? [t1, t2, t3] : [t1, t3];
  const I: number[] = [1];
  let pol: number | null = src === "un" ? null : 0;
  stages.forEach((t) => {
    const prev = I[I.length - 1];
    const next = pol === null ? prev / 2 : prev * Math.cos(rad(t - pol)) ** 2;
    I.push(next);
    pol = t;
  });
  const final = I[I.length - 1];

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = h * 0.55;
      const cy = top / 2 + 6;
      const n = stages.length;
      const xs = stages.map((_, i) => 70 + ((w - 140) * (i + 0.5)) / n);
      // beam segments
      const segs = [40, ...xs, w - 30];
      for (let i = 0; i < segs.length - 1; i++) {
        const inten = I[i];
        ctx.fillStyle = tc("rgba(217,119,6," + (0.15 + 0.75 * inten).toFixed(2) + ")");
        const th = 4 + 26 * inten;
        ctx.fillRect(segs[i], cy - th / 2, segs[i + 1] - segs[i], th);
        text(ctx, `${num(inten * 100, 1)}%`, (segs[i] + segs[i + 1]) / 2, cy + 34, C.text, "center", 12);
      }
      // polarizer disks
      stages.forEach((t, i) => {
        const x = xs[i];
        ctx.fillStyle = tc("rgba(241,245,249,.9)");
        ctx.strokeStyle = C.a;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, cy, 16, 40, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = C.a;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - 30 * Math.sin(rad(t)) * 0.4, cy - 30 * Math.cos(rad(t)));
        ctx.lineTo(x + 30 * Math.sin(rad(t)) * 0.4, cy + 30 * Math.cos(rad(t)));
        ctx.stroke();
        text(ctx, `${t}°`, x, cy - 50, C.a, "center", 12);
      });
      // curve: final intensity vs middle angle
      const b: Box = { x: 50, y: top + 22, w: w - 70, h: h - top - 50 };
      const X: Range = [0, 180];
      const Y: Range = [0, src === "un" ? 0.55 : 1.05];
      frame(ctx, b, X, Y, { xt: [0, 45, 90, 135, 180], yt: src === "un" ? [0, 0.25, 0.5] : [0, 0.5, 1], fy: (v) => `${Math.round(v * 100)}%`, xl: mid === "on" ? "זווית המקטב האמצעי [°]" : "זווית המקטב האחרון [°]" });
      // final intensity as a function of the angle of the polarizer being varied
      const fin = (ta: number) => {
        let p: number | null = src === "un" ? null : 0;
        let v = 1;
        (mid === "on" ? [t1, ta, t3] : [t1, ta]).forEach((t) => {
          v = p === null ? v / 2 : v * Math.cos(rad(t - p)) ** 2;
          p = t;
        });
        return v;
      };
      curve(ctx, b, X, Y, fin, C.e, { w: 2.2 });
      const cur = mid === "on" ? t2 : t3;
      dot(ctx, mapX(b, X, cur), mapY(b, Y, fin(cur)), C.c, 6);
    },
    [src, mid, t1, t2, t3, I],
  );

  return (
    <div className="sim">
      <Seg value={src} onChange={setSrc} options={[["un", "אור לא מקוטב"], ["pol", "אור מקוטב ב-0°"]]} />
      <Seg value={mid} onChange={setMid} options={[["off", "שני מקטבים"], ["on", "שלושה מקטבים"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="מקטב ראשון" value={t1} min={0} max={180} step={5} onChange={setT1} fmt={(x) => `${x}°`} />
      {mid === "on" && <Slider label="מקטב אמצעי" value={t2} min={0} max={180} step={5} onChange={setT2} fmt={(x) => `${x}°`} />}
      <Slider label="מקטב אחרון" value={t3} min={0} max={180} step={5} onChange={setT3} fmt={(x) => `${x}°`} />
      <div className="readouts">
        <Stat k="עוצמה סופית" v={`${num(final * 100, 1)}%`} tone={final > 0.01 ? "good" : "bad"} />
        <Stat k="הזווית בין הראשון לאחרון" v={`${Math.abs(t3 - t1)}°`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Fresnel reflection and Brewster's angle
// ---------------------------------------------------------------------------
export function BrewsterSim() {
  const [n2, setN2] = useState(1.5);
  const [ang, setAng] = useState(45);
  const n1 = 1;
  const R = (deg: number) => {
    const ti = (deg * Math.PI) / 180;
    const st = (n1 / n2) * Math.sin(ti);
    const ct = Math.sqrt(Math.max(0, 1 - st * st));
    const ci = Math.cos(ti);
    const rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct);
    const rp = (n2 * ci - n1 * ct) / (n2 * ci + n1 * ct);
    return { Rs: rs * rs, Rp: rp * rp };
  };
  const thB = (Math.atan(n2 / n1) * 180) / Math.PI;
  const cur = R(ang);
  const dop = (cur.Rs - cur.Rp) / Math.max(1e-9, cur.Rs + cur.Rp);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 50, y: 14, w: w - 70, h: h - 50 };
      const X: Range = [0, 90];
      const Y: Range = [0, 1];
      frame(ctx, b, X, Y, { xt: [0, 15, 30, 45, 60, 75, 90], yt: [0, 0.25, 0.5, 0.75, 1], fy: (v) => `${Math.round(v * 100)}%`, xl: "זווית פגיעה [°]", yl: "החזרה" });
      curve(ctx, b, X, Y, (d) => R(Math.min(89.9, d)).Rs, C.d, { w: 2.4 });
      curve(ctx, b, X, Y, (d) => R(Math.min(89.9, d)).Rp, C.a, { w: 2.4 });
      vline(ctx, b, X, thB, C.good, `ברוסטר ${num(thB, 1)}°`);
      dot(ctx, mapX(b, X, ang), mapY(b, Y, cur.Rs), C.d, 5);
      dot(ctx, mapX(b, X, ang), mapY(b, Y, cur.Rp), C.a, 5);
    },
    [n2, ang],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.d, "קיטוב s (ניצב למישור הפגיעה — ״אופקי״)"], [C.a, "קיטוב p (במישור הפגיעה)"], [C.good, "זווית ברוסטר"]]} />
      <Slider label="מקדם שבירה n₂" value={n2} min={1.05} max={2.5} step={0.01} onChange={setN2} fmt={(x) => x.toFixed(2)} />
      <Slider label="זווית פגיעה" value={ang} min={0} max={89} step={1} onChange={setAng} fmt={(x) => `${x}°`} />
      <div className="readouts">
        <Stat k="R_s" v={`${num(cur.Rs * 100, 1)}%`} />
        <Stat k="R_p" v={`${num(cur.Rp * 100, 2)}%`} />
        <Stat k="קיטוב האור המוחזר" v={`${num(dop * 100, 0)}%`} tone={dop > 0.9 ? "good" : undefined} />
        <Stat k="זווית ברוסטר" v={`${num(thB, 1)}°`} />
      </div>
    </div>
  );
}
