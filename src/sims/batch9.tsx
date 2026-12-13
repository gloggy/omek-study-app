import { useMemo, useState } from "react";
import { C, curve, dot, frame, hline, mapX, mapY, text, useCanvas, vline, type Box, type Range } from "../lib/canvas";
import { gauss, rng } from "./batch2";
import { Legend, Seg, Slider, Stat, num, si } from "./ui";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------------------
// Laser diode: L-I curve, threshold and cavity modes
// ---------------------------------------------------------------------------
export function LaserLISim() {
  const [I, setI] = useState(30);
  const [R2, setR2] = useState(0.32);
  const [Lum, setLum] = useState(300);
  const R1 = 0.9;
  const alpha = 10; // 1/cm
  const Lcm = Lum * 1e-4;
  const am = Math.log(1 / (R1 * R2)) / (2 * Lcm);
  const gth = alpha + am;
  const Ith = (Lum / 1000) * (20 + 0.25 * gth);
  const etaD = (0.85 * am) / (alpha + am);
  const hv = 1.24 / 1.31;
  const P = (i: number) => (i <= Ith ? 0.002 * i : 0.002 * Ith + etaD * hv * (i - Ith));
  const Pnow = P(I);
  const dLam = (1.31 * 1.31) / (2 * 3.6 * Lum) * 1000; // nm

  const ref = useCanvas(
    (ctx, w, h) => {
      const half = (w - 30) / 2;
      const b1: Box = { x: 50, y: 14, w: half - 50, h: h - 50 };
      const X1: Range = [0, 80];
      const Pmax = Math.max(5, P(80) * 1.1);
      const Y1: Range = [0, Pmax];
      frame(ctx, b1, X1, Y1, { xt: [0, 20, 40, 60, 80], yt: [0, Math.round(Pmax / 2), Math.round(Pmax)], xl: "זרם [mA]", yl: "הספק [mW]" });
      curve(ctx, b1, X1, Y1, P, C.d, { w: 2.6 });
      vline(ctx, b1, X1, Ith, C.c, `סף ${num(Ith, 1)}mA`);
      dot(ctx, mapX(b1, X1, I), mapY(b1, Y1, Pnow), C.a, 6);
      // spectrum
      const b2: Box = { x: half + 40, y: 14, w: half - 30, h: h - 50 };
      const X2: Range = [-12, 12];
      const Y2: Range = [0, 1.1];
      frame(ctx, b2, X2, Y2, { xt: [-10, -5, 0, 5, 10], fx: (v) => `${1310 + v}`, xl: "אורך גל [nm]" });
      const gw = 9;
      curve(ctx, b2, X2, Y2, (d) => Math.exp(-((d / gw) ** 2)), tc("rgba(59,91,219,.5)"), { w: 1.6, dash: [5, 4] });
      const above = I > Ith;
      const width = above ? Math.max(0.6, gw / (1 + 4 * (I / Ith - 1))) : gw;
      ctx.lineWidth = 2;
      for (let k = -40; k <= 40; k++) {
        const d = k * dLam;
        if (d < -12 || d > 12) continue;
        const hgt = above ? Math.exp(-((d / width) ** 2)) : 0.25 * Math.exp(-((d / gw) ** 2));
        ctx.strokeStyle = above ? C.d : tc("rgba(225,29,72,.45)");
        ctx.beginPath();
        ctx.moveTo(mapX(b2, X2, d), mapY(b2, Y2, 0));
        ctx.lineTo(mapX(b2, X2, d), mapY(b2, Y2, hgt));
        ctx.stroke();
      }
      text(ctx, above ? "מעל הסף: מעט אופנים חזקים" : "מתחת לסף: פליטה ספונטנית רחבה", b2.x + b2.w - 4, b2.y + 16, C.text, "right", 11);
    },
    [I, R2, Lum, Ith, Pnow, dLam],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.d, "עקומת L-I / אופני מהוד"], [C.c, "זרם הסף"], [tc("rgba(59,91,219,.5)"), "עקומת ההגבר"]]} />
      <Slider label="זרם שאיבה" value={I} min={0} max={80} step={0.5} onChange={setI} fmt={(x) => `${x} mA`} />
      <Slider label="החזרת המראה היוצאת R₂" value={R2} min={0.05} max={0.95} step={0.01} onChange={setR2} fmt={(x) => x.toFixed(2)} />
      <Slider label="אורך המהוד" value={Lum} min={100} max={1000} step={10} onChange={setLum} fmt={(x) => `${x} µm`} />
      <div className="readouts">
        <Stat k="הגבר סף" v={`${num(gth, 0)} /cm`} />
        <Stat k="זרם סף" v={`${num(Ith, 1)} mA`} />
        <Stat k="שיפוע" v={`${num(etaD * hv, 2)} W/A`} />
        <Stat k="הספק" v={`${num(Pnow, 2)} mW`} tone={I > Ith ? "good" : "warn"} />
        <Stat k="מרווח אופנים" v={`${num(dLam, 2)} nm`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Fabry-Perot etalon: transmission comb, finesse and sensitivity
// ---------------------------------------------------------------------------
export function FabryPerotSim() {
  const [R, setR] = useState(0.9);
  const [d, setD] = useState(200);
  const [shift, setShift] = useState(0);
  const F = (4 * R) / (1 - R) ** 2;
  const fin = (Math.PI * Math.sqrt(R)) / (1 - R);
  const dTot = d * 1000 + shift; // nm
  const Tl = (lam: number) => 1 / (1 + F * Math.sin((2 * Math.PI * dTot) / lam) ** 2);
  const fsr = (1550 * 1550) / (2 * dTot); // nm
  const fwhm = fsr / fin;

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 50, y: 14, w: w - 70, h: h - 50 };
      const span = Math.min(30, Math.max(fsr * 2.5, 0.5));
      const X: Range = [1550 - span / 2, 1550 + span / 2];
      const Y: Range = [0, 1.05];
      const ticks = [X[0], 1550 - span / 4, 1550, 1550 + span / 4, X[1]];
      frame(ctx, b, X, Y, { xt: ticks, fx: (v) => v.toFixed(span < 3 ? 2 : 1), yt: [0, 0.5, 1], fy: (v) => `${Math.round(v * 100)}%`, xl: "אורך גל [nm]", yl: "העברה" });
      curve(ctx, b, X, Y, Tl, C.a, { w: 2.2, n: Math.min(40000, Math.max(2400, Math.ceil((8 * span) / fwhm))) });
      vline(ctx, b, X, 1550, C.c, "1550nm");
      dot(ctx, mapX(b, X, 1550), mapY(b, Y, Tl(1550)), C.c, 6);
    },
    [R, d, shift],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="החזרת המראות R" value={R} min={0.3} max={0.995} step={0.005} onChange={setR} fmt={(x) => x.toFixed(3)} />
      <Slider label="מרווח בין המראות" value={d} min={20} max={2000} step={10} onChange={setD} fmt={(x) => `${x} µm`} />
      <Slider label="שינוי זעיר במרווח" value={shift} min={0} max={800} step={1} onChange={setShift} fmt={(x) => `${x} nm`} />
      <div className="readouts">
        <Stat k="פינסה" v={num(fin, 1)} />
        <Stat k="מרווח בין פסים (FSR)" v={`${num(fsr, 3)} nm`} />
        <Stat k="רוחב פס" v={fwhm < 1 ? `${num(fwhm * 1000, 1)} pm` : `${num(fwhm, 2)} nm`} />
        <Stat k="העברה ב-1550nm" v={`${num(Tl(1550) * 100, 1)}%`} tone={Tl(1550) > 0.5 ? "good" : "warn"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Photodiode receiver: responsivity, bandwidth and noise
// ---------------------------------------------------------------------------
type Mat = "si" | "ge" | "ingaas";
const MAT: Record<Mat, { name: string; cut: number; lo: number; eta: number; dark: number; er: number }> = {
  si: { name: "Si", cut: 1.1, lo: 0.35, eta: 0.85, dark: 1e-9, er: 11.7 },
  ge: { name: "Ge", cut: 1.85, lo: 0.6, eta: 0.65, dark: 1e-7, er: 16 },
  ingaas: { name: "InGaAs", cut: 1.68, lo: 0.9, eta: 0.8, dark: 1e-8, er: 13.9 },
};

export function PhotodiodeSim() {
  const [mat, setMat] = useState<Mat>("si");
  const [lam, setLam] = useState(850);
  const [P, setP] = useState(1e-6);
  const [RL, setRL] = useState(1000);
  const [diam, setDiam] = useState(100);
  const [bias, setBias] = useState(3);
  const m = MAT[mat];
  const resp = (lm: number) => {
    const l = lm / 1000;
    if (l > m.cut || l < m.lo * 0.8) return 0;
    const edge = 1 - Math.exp(-(m.cut - l) / 0.05);
    const blue = 1 - Math.exp(-(l - m.lo * 0.8) / 0.12);
    return ((m.eta * l) / 1.24) * edge * blue;
  };
  const Rr = resp(lam);
  const q = 1.602e-19;
  const kT = 1.38e-23 * 300;
  const W = 1e-6 * Math.sqrt(1 + bias / 0.7);
  const A = Math.PI * (diam * 1e-6 / 2) ** 2;
  const Cj = (8.85e-12 * m.er * A) / W + 0.1e-12;
  const fRC = 1 / (2 * Math.PI * RL * Cj);
  const fTr = (0.45 * 1e5) / W;
  const B = 1 / Math.sqrt(1 / fRC ** 2 + 1 / fTr ** 2);
  const Id = m.dark * (diam / 100) ** 2 * (1 + bias / 5);
  const Iph = Rr * P;
  const shot = 2 * q * (Iph + Id) * B;
  const th = (4 * kT * B) / RL;
  const snrAt = (pw: number) => {
    const ip = Rr * pw;
    return (ip * ip) / (2 * q * (ip + Id) * B + th);
  };
  const snr = snrAt(P);

  const ref = useCanvas(
    (ctx, w, h) => {
      const half = (w - 30) / 2;
      const b1: Box = { x: 50, y: 14, w: half - 50, h: h - 50 };
      const X1: Range = [300, 1900];
      const Y1: Range = [0, 1.4];
      frame(ctx, b1, X1, Y1, { xt: [400, 800, 1200, 1600], yt: [0, 0.5, 1], xl: "λ [nm]", yl: "R [A/W]" });
      curve(ctx, b1, X1, Y1, (l) => l / 1000 / 1.24, tc("rgba(15,23,42,.25)"), { w: 1.2, dash: [4, 4] });
      curve(ctx, b1, X1, Y1, resp, C.a, { w: 2.6, n: 400 });
      dot(ctx, mapX(b1, X1, lam), mapY(b1, Y1, Rr), C.c, 6);
      const b2: Box = { x: half + 50, y: 14, w: half - 40, h: h - 50 };
      const X2: Range = [-9, -2];
      const Y2: Range = [-20, 80];
      frame(ctx, b2, X2, Y2, { xt: [-9, -7, -5, -3], fx: (v) => (v === -9 ? "1nW" : v === -7 ? "100nW" : v === -5 ? "10µW" : "1mW"), yt: [0, 20, 40, 60, 80], fy: (v) => `${v}dB`, xl: "הספק אופטי", yl: "SNR" });
      curve(ctx, b2, X2, Y2, (lp) => Math.max(-20, 10 * Math.log10(Math.max(1e-6, snrAt(Math.pow(10, lp))))), C.good, { w: 2.4 });
      hline(ctx, b2, Y2, 20, tc("rgba(15,23,42,.3)"), "SNR = 20dB");
      dot(ctx, mapX(b2, X2, Math.log10(P)), mapY(b2, Y2, Math.max(-20, Math.min(80, 10 * Math.log10(Math.max(1e-6, snr))))), C.c, 6);
    },
    [mat, lam, P, RL, diam, bias, Rr, snr, B],
  );

  return (
    <div className="sim">
      <Seg value={mat} onChange={setMat} options={[["si", "סיליקון"], ["ge", "גרמניום"], ["ingaas", "InGaAs"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, "רספונסיביות"], [tc("rgba(15,23,42,.25)"), "η = 100%"], [C.good, "SNR מול הספק"]]} />
      <Slider label="אורך גל" value={lam} min={350} max={1800} step={10} onChange={setLam} fmt={(x) => `${x} nm`} />
      <Slider label="הספק אופטי" value={P} min={1e-9} max={1e-3} log onChange={setP} fmt={(x) => (x >= 1e-6 ? `${num(x * 1e6, 2)} µW` : `${num(x * 1e9, 1)} nW`)} />
      <Slider label="נגד עומס" value={RL} min={50} max={1e6} log onChange={setRL} fmt={(x) => (x >= 1000 ? `${num(x / 1000, 1)} kΩ` : `${Math.round(x)} Ω`)} />
      <Slider label="קוטר הגלאי" value={diam} min={20} max={1000} step={10} onChange={setDiam} fmt={(x) => `${x} µm`} />
      <Slider label="מתח אחורי" value={bias} min={0} max={10} step={0.5} onChange={setBias} fmt={(x) => `${x} V`} />
      <div className="readouts">
        <Stat k="רספונסיביות" v={`${num(Rr, 2)} A/W`} tone={Rr > 0.1 ? "good" : "bad"} />
        <Stat k="זרם אור" v={Iph >= 1e-6 ? `${num(Iph * 1e6, 2)} µA` : `${num(Iph * 1e9, 1)} nA`} />
        <Stat k="רוחב סרט" v={si(B, "Hz")} />
        <Stat k="SNR" v={`${num(10 * Math.log10(Math.max(snr, 1e-9)), 1)} dB`} tone={snr > 100 ? "good" : snr > 10 ? "warn" : "bad"} />
        <Stat k="רעש שולט" v={shot > th ? "זריקה" : "תרמי"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Mach-Zehnder modulator: bias point, drive swing, extinction
// ---------------------------------------------------------------------------
const BITS = [1, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 0, 0, 1, 0, 1];

export function MzmSim() {
  const [bias, setBias] = useState(2);
  const [amp, setAmp] = useState(1);
  const Vpi = 4;
  const T = (v: number) => Math.cos((Math.PI * v) / (2 * Vpi)) ** 2;
  const lv = T(bias - amp);
  const hv = T(bias + amp);
  const hi = Math.max(lv, hv);
  const lo = Math.min(lv, hv);
  const er = 10 * Math.log10(Math.max(hi, 1e-4) / Math.max(lo, 1e-4));
  const inverted = hv < lv;

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = h * 0.48;
      const b1: Box = { x: 50, y: 14, w: w - 70, h: top - 30 };
      const X1: Range = [0, 8];
      const Y1: Range = [0, 1.05];
      frame(ctx, b1, X1, Y1, { xt: [0, 2, 4, 6, 8], fx: (v) => `${v}V`, yt: [0, 0.5, 1], fy: (v) => `${Math.round(v * 100)}%`, yl: "העברה" });
      ctx.fillStyle = tc("rgba(217,119,6,.15)");
      ctx.fillRect(mapX(b1, X1, Math.max(0, bias - amp)), b1.y, mapX(b1, X1, Math.min(8, bias + amp)) - mapX(b1, X1, Math.max(0, bias - amp)), b1.h);
      curve(ctx, b1, X1, Y1, T, C.a, { w: 2.6 });
      vline(ctx, b1, X1, bias, C.c, "נקודת עבודה");
      dot(ctx, mapX(b1, X1, bias - amp), mapY(b1, Y1, lv), C.d, 5);
      dot(ctx, mapX(b1, X1, bias + amp), mapY(b1, Y1, hv), C.good, 5);
      // waveforms
      const b2: Box = { x: 50, y: top + 10, w: w - 70, h: h - top - 40 };
      const X2: Range = [0, BITS.length];
      const Y2: Range = [-0.1, 2.3];
      frame(ctx, b2, X2, Y2, { xt: [0, 4, 8, 12, 16], xl: "זמן [ביטים]" });
      const drive = (t: number) => {
        const k = Math.min(BITS.length - 1, Math.floor(t));
        const prev = BITS[Math.max(0, k - 1)];
        const cur = BITS[k];
        const fr = t - k;
        const s = 1 / (1 + Math.exp(-(fr - 0.12) * 30));
        return prev + (cur - prev) * s;
      };
      curve(ctx, b2, X2, Y2, (t) => 1.3 + 0.9 * drive(t), tc("rgba(147,51,234,.7)"), { w: 1.8, n: 800 });
      curve(ctx, b2, X2, Y2, (t) => T(bias + amp * (2 * drive(t) - 1)), C.c, { w: 2.4, n: 800 });
      text(ctx, "מתח חשמלי", b2.x + 6, mapY(b2, Y2, 2.25), C.e, "left", 11);
      text(ctx, "עוצמת אור ביציאה", b2.x + 6, mapY(b2, Y2, 1.12), C.c, "left", 11);
    },
    [bias, amp, lv, hv],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="נקודת עבודה (bias)" value={bias} min={0} max={8} step={0.1} onChange={setBias} fmt={(x) => `${x.toFixed(1)} V`} />
      <Slider label="משרעת האות" value={amp} min={0} max={4} step={0.1} onChange={setAmp} fmt={(x) => `±${x.toFixed(1)} V`} />
      <div className="readouts">
        <Stat k="V_π" v="4 V" />
        <Stat k="רמת ״1״ / ״0״" v={`${num(hi * 100, 0)}% / ${num(lo * 100, 0)}%`} />
        <Stat k="יחס כיבוי" v={`${num(er, 1)} dB`} tone={er > 10 ? "good" : er > 5 ? "warn" : "bad"} />
        <Stat k="קוטביות" v={inverted ? "הפוכה" : "רגילה"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Eye diagram: NRZ vs PAM4 through a band-limited, noisy channel
// ---------------------------------------------------------------------------
function erfc(x: number) {
  const t = 1 / (1 + 0.5 * Math.abs(x));
  const y = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? y : 2 - y;
}

export function EyeDiagramSim() {
  const [fmt, setFmt] = useState<"nrz" | "pam4">("nrz");
  const [bw, setBw] = useState(0.7);
  const [noise, setNoise] = useState(0.04);
  const S = 32;
  const data = useMemo(() => {
    const r = rng(11);
    const levels = fmt === "nrz" ? [0, 1] : [0, 1 / 3, 2 / 3, 1];
    const sym = Array.from({ length: 300 }, () => levels[Math.floor(r() * levels.length)]);
    const a = 1 - Math.exp(-(2 * Math.PI * bw) / S);
    let y = sym[0];
    const out: number[] = [];
    sym.forEach((s) => {
      for (let i = 0; i < S; i++) {
        y += a * (s - y);
        out.push(y + noise * gauss(r));
      }
    });
    // decision statistics at the eye centre (sample S-1 of each symbol is the end; centre ≈ best at end for RC)
    const best = S - 2;
    const groups: number[][] = levels.map(() => []);
    sym.forEach((s, k) => {
      if (k < 3) return;
      groups[levels.indexOf(s)].push(out[k * S + best]);
    });
    const st = groups.map((g) => {
      const mu = g.reduce((p, v) => p + v, 0) / g.length;
      const sd = Math.sqrt(g.reduce((p, v) => p + (v - mu) ** 2, 0) / g.length);
      return { mu, sd };
    });
    let qmin = Infinity;
    for (let i = 0; i + 1 < st.length; i++) qmin = Math.min(qmin, (st[i + 1].mu - st[i].mu) / (st[i + 1].sd + st[i].sd + 1e-9));
    return { out, qmin };
  }, [fmt, bw, noise]);
  const ber = 0.5 * erfc(data.qmin / Math.SQRT2) * (fmt === "pam4" ? 1.5 : 1);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 40, y: 14, w: w - 60, h: h - 40 };
      const X: Range = [0, 2];
      const Y: Range = [-0.35, 1.35];
      frame(ctx, b, X, Y, { xt: [0, 0.5, 1, 1.5, 2], xl: "זמן [סמלים]" });
      ctx.strokeStyle = tc("rgba(59,91,219,.18)");
      ctx.lineWidth = 1;
      const o = data.out;
      for (let k = 4; k < 290; k += 1) {
        ctx.beginPath();
        for (let i = 0; i <= 2 * S; i++) {
          const v = o[(k - 1) * S + S / 2 + i];
          if (v === undefined) break;
          const px = mapX(b, X, i / S);
          const py = mapY(b, Y, Math.max(-0.35, Math.min(1.35, v)));
          if (i) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        }
        ctx.stroke();
      }
    },
    [data],
  );

  return (
    <div className="sim">
      <Seg value={fmt} onChange={setFmt} options={[["nrz", "NRZ (2 רמות)"], ["pam4", "PAM4 (4 רמות)"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="רוחב סרט / קצב סמלים" value={bw} min={0.15} max={1.5} step={0.05} onChange={setBw} fmt={(x) => x.toFixed(2)} />
      <Slider label="רעש (σ)" value={noise} min={0} max={0.2} step={0.005} onChange={setNoise} fmt={(x) => x.toFixed(3)} />
      <div className="readouts">
        <Stat k="ביטים לסמל" v={fmt === "nrz" ? "1" : "2"} />
        <Stat k="Q (העין הגרועה)" v={num(data.qmin, 1)} tone={data.qmin > 6 ? "good" : data.qmin > 3 ? "warn" : "bad"} />
        <Stat k="BER משוער" v={ber < 1e-15 ? "< 10⁻¹⁵" : ber.toExponential(1)} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Planar MOSFET vs FinFET: subthreshold swing, DIBL and leakage
// ---------------------------------------------------------------------------
export function FinfetLeakSim() {
  const [Lg, setLg] = useState(20);
  const [Vth, setVth] = useState(0.3);
  const [Vds, setVds] = useState(0.8);
  const Vdd = 0.8;
  const dev = (fin: boolean) => {
    const S = fin ? 60 + 12 * Math.exp(-Lg / 15) : 60 + 80 * Math.exp(-Lg / 20);
    const dibl = fin ? 80 * Math.exp(-Lg / 15) : 300 * Math.exp(-Lg / 18);
    const vth = Vth - (dibl / 1000) * Vds;
    const Is = 1.25e-5 * (fin ? 1.3 : 1);
    const I = (vg: number) => {
      const x = ((vg - vth) * Math.LN10) / (S / 1000);
      const l = x > 30 ? x : Math.log1p(Math.exp(x));
      return Is * l * (1 + 0.2 * l);
    };
    return { S, dibl, vth, I, ioff: I(0), ion: I(Vdd) };
  };
  const pl = dev(false);
  const fn = dev(true);
  const width = 2e8; // µm of total transistor width in a chip
  const leak = (d: ReturnType<typeof dev>) => d.ioff * width * Vdd;

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 60, y: 14, w: w - 80, h: h - 50 };
      const X: Range = [0, 1];
      const Y: Range = [-12, -2];
      frame(ctx, b, X, Y, { xt: [0, 0.2, 0.4, 0.6, 0.8, 1], fx: (v) => `${v}V`, yt: [-12, -10, -8, -6, -4, -2], fy: (v) => `10^${v}`, xl: "V_G", yl: "I_D [A/µm]" });
      const lg = (d: ReturnType<typeof dev>) => (vg: number) => Math.max(-12, Math.min(-2, Math.log10(d.I(vg))));
      curve(ctx, b, X, Y, lg(pl), C.d, { w: 2.4, dash: [6, 4] });
      curve(ctx, b, X, Y, lg(fn), C.a, { w: 2.6 });
      vline(ctx, b, X, Vdd, tc("rgba(15,23,42,.35)"), "V_DD");
      dot(ctx, mapX(b, X, 0), mapY(b, Y, lg(pl)(0)), C.d, 5);
      dot(ctx, mapX(b, X, 0), mapY(b, Y, lg(fn)(0)), C.a, 5);
      text(ctx, "I_off", mapX(b, X, 0) + 8, mapY(b, Y, lg(pl)(0)) - 6, C.d, "left", 11);
    },
    [Lg, Vth, Vds],
  );

  const w = (x: number) => (x >= 1 ? `${num(x, 1)} W` : `${num(x * 1000, 1)} mW`);
  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.d, "מישורי"], [C.a, "FinFET"]]} />
      <Slider label="אורך שער" value={Lg} min={10} max={60} step={1} onChange={setLg} fmt={(x) => `${x} nm`} />
      <Slider label="מתח סף V_th" value={Vth} min={0.1} max={0.5} step={0.01} onChange={setVth} fmt={(x) => `${x.toFixed(2)} V`} />
      <Slider label="מתח ניקוז V_DS" value={Vds} min={0.05} max={1} step={0.05} onChange={setVds} fmt={(x) => `${x.toFixed(2)} V`} />
      <div className="readouts">
        <Stat k="S מישורי / FinFET" v={`${num(pl.S, 0)} / ${num(fn.S, 0)} mV/dec`} />
        <Stat k="DIBL מישורי / FinFET" v={`${num(pl.dibl, 0)} / ${num(fn.dibl, 0)} mV/V`} />
        <Stat k="I_on/I_off מישורי" v={`10^${num(Math.log10(pl.ion / pl.ioff), 1)}`} />
        <Stat k="I_on/I_off FinFET" v={`10^${num(Math.log10(fn.ion / fn.ioff), 1)}`} tone="good" />
        <Stat k="דליפה במעבד: מישורי" v={w(leak(pl))} tone={leak(pl) > 10 ? "bad" : leak(pl) > 1 ? "warn" : "good"} />
        <Stat k="דליפה במעבד: FinFET" v={w(leak(fn))} tone={leak(fn) > 10 ? "bad" : leak(fn) > 1 ? "warn" : "good"} />
      </div>
    </div>
  );
}
