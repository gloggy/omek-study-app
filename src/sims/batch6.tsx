import { useEffect, useMemo, useRef, useState } from "react";
import { C, curve, dot, frame, hline, mapX, mapY, text, useCanvas, useTime, vline, type Box, type Range } from "../lib/canvas";
import { gauss, rng } from "./batch2";
import { Legend, Seg, Slider, Stat, num } from "./ui";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------------------
// Refrigerator / heat pump: energy balance and COP
// ---------------------------------------------------------------------------
export function FridgeCopSim() {
  const [mode, setMode] = useState<"cool" | "heat">("cool");
  const [tIn, setTIn] = useState(4);
  const [tOut, setTOut] = useState(25);
  const [load, setLoad] = useState(1);
  const [approach, setApproach] = useState(8);
  const eta = 0.45;
  const lowC = mode === "cool" ? tIn : tOut;
  const highC = mode === "cool" ? tOut : tIn;
  const copAt = (lo: number, hi: number) => {
    const Tc = lo - approach + 273.15;
    const Th = hi + approach + 273.15;
    const carnot = mode === "cool" ? Tc / (Th - Tc) : Th / (Th - Tc);
    return { carnot, real: Math.max(0.3, eta * carnot) };
  };
  const { carnot, real } = copAt(lowC, highC);
  const W = load / real;
  const Qc = mode === "cool" ? load : load - W;
  const Qh = mode === "cool" ? load + W : load;

  const ref = useCanvas(
    (ctx, w, h) => {
      // energy bars
      const bx = 20;
      const bw = Math.min(220, w * 0.38);
      const maxQ = Math.max(Qh, 0.01) * 1.15;
      const bar = (y: number, v: number, color: string, label: string) => {
        ctx.fillStyle = color;
        ctx.fillRect(bx, y, (bw * v) / maxQ, 26);
        text(ctx, `${label}: ${num(v, 2)} kW`, bx + 4, y + 42, C.text, "left", 12);
      };
      bar(16, Qc, C.water, "חום מהצד הקר Q_c");
      bar(76, W, C.c, "חשמל W");
      bar(136, Qh, C.d, "חום לצד החם Q_h");
      text(ctx, "Q_h = Q_c + W", bx, h - 12, C.text, "left", 12);
      // COP vs outside temperature
      const b: Box = { x: bw + 80, y: 14, w: w - bw - 96, h: h - 48 };
      const X: Range = [-10, 50];
      const Y: Range = [0, 10];
      frame(ctx, b, X, Y, { xt: [-10, 0, 10, 20, 30, 40, 50], yt: [0, 2, 4, 6, 8, 10], xl: "טמפרטורה בחוץ [°C]", yl: "COP" });
      curve(ctx, b, X, Y, (t) => (mode === "cool" ? copAt(tIn, t).real : copAt(t, tIn).real), C.good, { w: 2.4 });
      dot(ctx, mapX(b, X, tOut), mapY(b, Y, Math.min(10, real)), C.c, 6);
      hline(ctx, b, Y, 1, tc("rgba(15,23,42,.3)"), "תנור חשמלי: COP = 1");
    },
    [mode, tIn, tOut, load, approach, real, W, Qc, Qh],
  );

  return (
    <div className="sim">
      <Seg value={mode} onChange={setMode} options={[["cool", "קירור (מקרר / מזגן בקיץ)"], ["heat", "חימום (משאבת חום)"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="טמפרטורה בפנים" value={tIn} min={-20} max={30} step={1} onChange={setTIn} fmt={(x) => `${x}°C`} />
      <Slider label="טמפרטורה בחוץ" value={tOut} min={-10} max={50} step={1} onChange={setTOut} fmt={(x) => `${x}°C`} />
      <Slider label={mode === "cool" ? "עומס קירור" : "חום נדרש"} value={load} min={0.1} max={5} step={0.1} onChange={setLoad} fmt={(x) => `${x.toFixed(1)} kW`} />
      <Slider label="הפרש במחליפי החום" value={approach} min={2} max={15} step={1} onChange={setApproach} fmt={(x) => `${x} K`} />
      <div className="readouts">
        <Stat k="COP קרנו (גבול)" v={num(carnot, 1)} />
        <Stat k="COP מציאותי" v={num(real, 2)} tone={real > 3 ? "good" : real > 1.5 ? "warn" : "bad"} />
        <Stat k="חשמל נדרש" v={`${num(W, 2)} kW`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Radar A-scope: range, resolution, ambiguity, 1/R⁴
// ---------------------------------------------------------------------------
export function RadarScopeSim() {
  const [tauUs, setTau] = useState(2);
  const [prf, setPrf] = useState(1000);
  const [rPair, setRPair] = useState(40);
  const [sep, setSep] = useState(400);
  const [rFar, setRFar] = useState(130);
  const c = 3e8;
  const Rmax = c / (2 * prf) / 1000; // km
  const res = (c * tauUs * 1e-6) / 2; // m
  const targets = [
    { R: rPair, s: 1 },
    { R: rPair + sep / 1000, s: 1 },
    { R: rFar, s: 3 },
  ];
  const noise = useMemo(() => {
    const r = rng(3);
    return Array.from({ length: 1200 }, () => Math.abs(gauss(r)));
  }, []);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 50, y: 12, w: w - 64, h: h - 46 };
      const X: Range = [0, Rmax];
      const Y: Range = [-10, 60];
      frame(ctx, b, X, Y, { xt: [0, Rmax / 4, Rmax / 2, (3 * Rmax) / 4, Rmax].map((v) => Math.round(v)), yt: [0, 20, 40, 60], fy: (v) => `${v}dB`, xl: "טווח נראה [km]" });
      const half = res / 1000; // km — half-width of the matched-filter output
      const amp = (x: number) => {
        let p = 0;
        for (const t of targets) {
          const Rapp = t.R % Rmax;
          const d = Math.abs(x - Rapp);
          if (d < half * 2) p += t.s * 1e12 * (1 / t.R ** 4) * (1 - d / (half * 2));
        }
        const n = noise[Math.min(noise.length - 1, Math.floor((x / Rmax) * noise.length))];
        return 10 * Math.log10(p + 0.3 + 0.4 * n);
      };
      curve(ctx, b, X, Y, amp, C.b, { w: 1.6, n: 1200 });
      targets.forEach((t, i) => {
        if (t.R > Rmax) text(ctx, i === 2 ? "הרחוקה (מקופלת!)" : "", mapX(b, X, t.R % Rmax), b.y + 16, C.d, "center", 11);
      });
    },
    [tauUs, prf, rPair, sep, rFar, Rmax, res, noise],
  );

  const resolved = sep > res;
  const pairDb = 10 * Math.log10(1e12 / rPair ** 4);
  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.b, "עוצמת ההד אחרי מסנן מתואם (dB)"]]} />
      <Slider label="אורך הפולס `τ`" value={tauUs} min={0.05} max={20} log onChange={setTau} fmt={(x) => `${num(x, 2)} µs`} />
      <Slider label="קצב הפולסים PRF" value={prf} min={500} max={5000} step={50} onChange={setPrf} fmt={(x) => `${x} Hz`} />
      <Slider label="מרחק זוג המטרות" value={rPair} min={5} max={140} step={1} onChange={setRPair} fmt={(x) => `${x} km`} />
      <Slider label="המרחק בין שתי המטרות" value={sep} min={20} max={3000} log onChange={setSep} fmt={(x) => `${Math.round(x)} m`} />
      <Slider label="מרחק המטרה הרחוקה" value={rFar} min={20} max={250} step={1} onChange={setRFar} fmt={(x) => `${x} km`} />
      <div className="readouts">
        <Stat k="רזולוציה `cτ/2`" v={res >= 1000 ? `${num(res / 1000, 2)} km` : `${Math.round(res)} m`} />
        <Stat k="הזוג נפרד?" v={resolved ? "כן" : "לא — מתמזגים"} tone={resolved ? "good" : "bad"} />
        <Stat k="טווח חד-ערכי `c/2PRF`" v={`${num(Rmax, 0)} km`} tone={rFar > Rmax ? "bad" : "good"} />
        <Stat k="עוצמת הד הזוג" v={`${num(pairDb, 1)} dB`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Doppler shift
// ---------------------------------------------------------------------------
export function DopplerSim() {
  const [fG, setF] = useState(24);
  const [v, setV] = useState(30);
  const [ang, setAng] = useState(0);
  const lam = 3e8 / (fG * 1e9);
  const vr = v * Math.cos((ang * Math.PI) / 180);
  const fd = (2 * vr) / lam;
  const t = useTime(true);

  const ref = useCanvas(
    (ctx, w, h) => {
      const mid = h / 2;
      const tx = 40;
      const target = w - 80 - ((t * 20 * Math.sign(v)) % 60);
      ctx.fillStyle = tc("#1e293b");
      ctx.fillRect(tx - 14, mid - 30, 8, 60);
      ctx.fillStyle = C.d;
      ctx.fillRect(target, mid - 16, 46, 32);
      text(ctx, v >= 0 ? "← מתקרבת" : "מתרחקת →", target + 23, mid + 34, C.d, "center", 11);
      const k = 1 + Math.max(-0.6, Math.min(0.6, vr / 60)); // exaggerated compression for display
      ctx.strokeStyle = C.c;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let x = tx; x < target; x++) {
        const y = mid - 40 + 12 * Math.sin((x - tx) * 0.12 - t * 8);
        if (x === tx) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = C.b;
      ctx.beginPath();
      for (let x = tx; x < target; x++) {
        const y = mid + 40 + 12 * Math.sin((target - x) * 0.12 * k - t * 8 * k);
        if (x === tx) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      text(ctx, "שידור", tx + 10, mid - 58, C.c, "left", 12);
      text(ctx, "הד (הדחיסה מוגזמת להמחשה)", tx + 10, mid + 66, C.b, "left", 12);
    },
    [t, v, ang, fG],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="תדר הרדאר" value={fG} min={1} max={80} step={1} onChange={setF} fmt={(x) => `${x} GHz`} />
      <Slider label="מהירות המטרה (חיובי = מתקרבת)" value={v} min={-60} max={60} step={1} onChange={setV} fmt={(x) => `${x} m/s (${Math.round(x * 3.6)} km/h)`} />
      <Slider label="זווית בין התנועה לקרן" value={ang} min={0} max={90} step={1} onChange={setAng} fmt={(x) => `${x}°`} />
      <div className="readouts">
        <Stat k="אורך גל" v={`${num(lam * 100, 2)} cm`} />
        <Stat k="מהירות רדיאלית" v={`${num(vr, 1)} m/s`} />
        <Stat k="היסט דופלר `2v/λ`" v={`${num(fd, 0)} Hz`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Microwave oven: standing-wave hot spots, with and without the turntable
// ---------------------------------------------------------------------------
export function OvenModesSim() {
  const [fG, setF] = useState(2.45);
  const [turn, setTurn] = useState<"off" | "on">("off");
  const L = 30; // cm cavity
  const lam = 30 / fG; // cm
  const N = 60;
  const map = useMemo(() => {
    const k = (2 * Math.PI) / lam;
    const I = (x: number, y: number) => {
      const a = Math.sin(k * 0.92 * x + 0.3) * Math.sin(k * 0.6 * y + 1.1);
      const b = Math.sin(k * 0.55 * x + 1.7) * Math.sin(k * 0.95 * y + 0.4);
      return a * a + 0.7 * b * b;
    };
    const out: number[] = [];
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = ((i + 0.5) / N) * L;
        const y = ((j + 0.5) / N) * L;
        if (turn === "off") out.push(I(x, y));
        else {
          const dx = x - L / 2;
          const dy = y - L / 2;
          let s = 0;
          for (let a = 0; a < 36; a++) {
            const th = (a / 36) * 2 * Math.PI;
            s += I(L / 2 + dx * Math.cos(th) - dy * Math.sin(th), L / 2 + dx * Math.sin(th) + dy * Math.cos(th));
          }
          out.push(s / 36);
        }
      }
    return out;
  }, [lam, turn]);
  const stats = useMemo(() => {
    const vals: number[] = [];
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const dx = (i + 0.5) / N - 0.5;
        const dy = (j + 0.5) / N - 0.5;
        if (Math.hypot(dx, dy) < 0.4) vals.push(map[j * N + i]);
      }
    const m = vals.reduce((s, v) => s + v, 0) / vals.length;
    const sd = Math.sqrt(vals.reduce((s, v) => s + (v - m) ** 2, 0) / vals.length);
    return { cv: sd / m };
  }, [map]);
  const clock = useTime(turn === "on");

  const ref = useCanvas(
    (ctx, w, h) => {
      const side = Math.min(w - 20, h - 20);
      const x0 = (w - side) / 2;
      const y0 = 10;
      const cell = side / N;
      const mx = Math.max(...map);
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const v = map[j * N + i] / mx;
          ctx.fillStyle = `rgba(${Math.round(60 + 195 * v)},${Math.round(60 + 60 * v)},${Math.round(110 - 60 * v)},1)`;
          ctx.fillRect(x0 + i * cell, y0 + j * cell, cell + 0.5, cell + 0.5);
        }
      ctx.strokeStyle = tc("rgba(15,23,42,.6)");
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(x0 + side / 2, y0 + side / 2, side * 0.4, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      if (turn === "on") {
        const a = clock * 1.2;
        ctx.strokeStyle = C.c;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x0 + side / 2, y0 + side / 2, side * 0.43, a, a + 0.8);
        ctx.stroke();
      }
      text(ctx, "צלחת", x0 + side / 2, y0 + side * 0.1 + 14, "#fff", "center", 12);
    },
    [map, turn, clock],
  );

  return (
    <div className="sim">
      <Seg value={turn} onChange={setTurn} options={[["off", "בלי סיבוב"], ["on", "צלחת מסתובבת"]]} />
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend items={[[tc("rgb(255,120,50)"), "חם"], [tc("rgb(60,60,110)"), "קר"]]} />
      <Slider label="תדר" value={fG} min={1.5} max={5} step={0.05} onChange={setF} fmt={(x) => `${x.toFixed(2)} GHz`} />
      <div className="readouts">
        <Stat k="אורך גל" v={`${num(lam, 1)} cm`} />
        <Stat k="מרחק בין כתמים `λ/2`" v={`${num(lam / 2, 1)} cm`} />
        <Stat k="אי-אחידות בצלחת (סטייה/ממוצע)" v={`${num(100 * stats.cv, 0)}%`} tone={stats.cv < 0.25 ? "good" : stats.cv < 0.5 ? "warn" : "bad"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Measurement errors: random vs systematic, σ vs σ/√N
// ---------------------------------------------------------------------------
export function ErrorsSim() {
  const TRUE = 10;
  const [sigma, setSigma] = useState(0.3);
  const [bias, setBias] = useState(0);
  const [data, setData] = useState<number[]>([]);
  const seed = useRef(1);
  const add = (n: number) => {
    const r = rng(seed.current++ * 7919);
    setData((d) => [...d, ...Array.from({ length: n }, () => TRUE + bias + sigma * gauss(r))].slice(-20000));
  };
  useEffect(() => setData([]), [sigma, bias]);
  const N = data.length;
  const mean = N ? data.reduce((s, v) => s + v, 0) / N : NaN;
  const sd = N > 1 ? Math.sqrt(data.reduce((s, v) => s + (v - mean) ** 2, 0) / (N - 1)) : NaN;
  const se = sd / Math.sqrt(N);
  const z = (mean - TRUE) / se;

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 40, y: 12, w: w - 56, h: h - 46 };
      const span = Math.max(4 * sigma + bias, 0.5);
      const X: Range = [TRUE - span, TRUE + span];
      const bins = 40;
      const counts = new Array(bins).fill(0);
      for (const v of data) {
        const k = Math.floor(((v - X[0]) / (X[1] - X[0])) * bins);
        if (k >= 0 && k < bins) counts[k]++;
      }
      const cmax = Math.max(1, ...counts);
      const Y: Range = [0, cmax * 1.15];
      frame(ctx, b, X, Y, { xt: [X[0], TRUE, X[1]].map((v) => Number(v.toFixed(2))), yt: [0, Math.round(cmax / 2), cmax], xl: "ערך נמדד" });
      counts.forEach((cnt, k) => {
        const x1 = mapX(b, X, X[0] + ((X[1] - X[0]) * k) / bins);
        const x2 = mapX(b, X, X[0] + ((X[1] - X[0]) * (k + 1)) / bins);
        ctx.fillStyle = tc("rgba(59,91,219,.55)");
        ctx.fillRect(x1 + 0.5, mapY(b, Y, cnt), x2 - x1 - 1, mapY(b, Y, 0) - mapY(b, Y, cnt));
      });
      vline(ctx, b, X, TRUE, C.good, "אמת");
      if (N) {
        vline(ctx, b, X, mean, C.c, "ממוצע");
        if (N > 1) {
          ctx.save();
          ctx.fillStyle = tc("rgba(217,119,6,.25)");
          ctx.fillRect(mapX(b, X, mean - se), b.y, Math.max(2, mapX(b, X, mean + se) - mapX(b, X, mean - se)), b.h);
          ctx.restore();
        }
      }
    },
    [data, sigma, bias, mean, se, N],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[tc("rgba(59,91,219,.6)"), "היסטוגרמת המדידות"], [C.good, "הערך האמיתי (10)"], [C.c, "הממוצע ± σ/√N"]]} />
      <Slider label="שגיאה מקרית `σ`" value={sigma} min={0.02} max={1} step={0.01} onChange={setSigma} fmt={(x) => x.toFixed(2)} />
      <Slider label="שגיאה שיטתית (היסט)" value={bias} min={0} max={0.5} step={0.01} onChange={setBias} fmt={(x) => x.toFixed(2)} />
      <div className="sim-row" style={{ flexWrap: "wrap", gap: 8 }}>
        {[1, 10, 100, 1000].map((n) => (
          <button key={n} type="button" className={n === 10 ? "btn primary" : "btn"} onClick={() => add(n)}>
            +{n} מדידות
          </button>
        ))}
        <button type="button" className="btn" onClick={() => setData([])}>
          נקה
        </button>
      </div>
      <div className="readouts">
        <Stat k="מספר מדידות N" v={String(N)} />
        <Stat k="ממוצע" v={N ? num(mean, 4) : "—"} />
        <Stat k="σ (פיזור מדידה בודדת)" v={N > 1 ? num(sd, 3) : "—"} />
        <Stat k="σ/√N (שגיאת הממוצע)" v={N > 1 ? num(se, 4) : "—"} />
        <Stat k="מרחק מהאמת" v={N > 1 ? `${num(Math.abs(z), 1)}σ` : "—"} tone={N > 1 ? (Math.abs(z) < 2 ? "good" : Math.abs(z) < 3 ? "warn" : "bad") : undefined} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Michelson interferometer: fringes, counting, coherence
// ---------------------------------------------------------------------------
const SOURCES = {
  hene: { name: "לייזר אדום 633nm", lams: [633], lc: 1e5, rgb: [255, 60, 60] },
  green: { name: "לייזר ירוק 532nm", lams: [532], lc: 1e5, rgb: [60, 255, 100] },
  na: { name: "נורת נתרן 589nm", lams: [589], lc: 600, rgb: [255, 200, 40] },
  white: { name: "אור לבן", lams: [450, 490, 530, 570, 610, 650], lc: 1.5, rgb: [255, 255, 255] },
};
const LAM_RGB: Record<number, number[]> = { 450: [90, 60, 255], 490: [40, 160, 255], 530: [60, 255, 90], 570: [220, 255, 40], 610: [255, 140, 30], 650: [255, 40, 40] };

export function MichelsonSim() {
  const [src, setSrc] = useState<keyof typeof SOURCES>("hene");
  const [dUm, setD] = useState(5);
  const [tilt, setTilt] = useState(0);
  const [moving, setMoving] = useState<"off" | "on">("off");
  const clock = useTime(moving === "on");
  const dEff = dUm + (moving === "on" ? ((clock * 0.15) % 3) : 0);
  const S = SOURCES[src];
  const off = useRef<HTMLCanvasElement | null>(null);

  const ref = useCanvas(
    (ctx, w, h) => {
      const R = 140;
      if (!off.current) off.current = document.createElement("canvas");
      const oc = off.current;
      oc.width = R;
      oc.height = R;
      const octx = oc.getContext("2d");
      if (!octx) return;
      const img = octx.createImageData(R, R);
      const thMax = 0.02; // rad at the screen edge
      for (let j = 0; j < R; j++)
        for (let i = 0; i < R; i++) {
          const x = (i / (R - 1)) * 2 - 1;
          const y = (j / (R - 1)) * 2 - 1;
          const th = Math.hypot(x, y) * thMax;
          // path difference in µm: 2d·cosθ + tilt term across the screen
          const delta = 2 * dEff * Math.cos(th) + tilt * 4 * x;
          let r = 0;
          let g = 0;
          let b = 0;
          for (const lam of S.lams) {
            const l = lam / 1000;
            const vis = Math.exp(-((delta / S.lc) ** 2));
            const I = 0.5 * (1 + vis * Math.cos((2 * Math.PI * delta) / l));
            const c = S.lams.length > 1 ? LAM_RGB[lam] : S.rgb;
            r += c[0] * I;
            g += c[1] * I;
            b += c[2] * I;
          }
          const n = S.lams.length > 1 ? S.lams.length / 2.2 : 1;
          const k = (j * R + i) * 4;
          img.data[k] = Math.min(255, r / n);
          img.data[k + 1] = Math.min(255, g / n);
          img.data[k + 2] = Math.min(255, b / n);
          img.data[k + 3] = 255;
        }
      octx.putImageData(img, 0, 0);
      const side = Math.min(w - 20, h - 20);
      ctx.imageSmoothingEnabled = true;
      ctx.save();
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, side / 2, 0, 2 * Math.PI);
      ctx.clip();
      ctx.drawImage(oc, w / 2 - side / 2, h / 2 - side / 2, side, side);
      ctx.restore();
    },
    [src, dEff, tilt],
  );

  const lam0 = S.lams.length > 1 ? 0.55 : S.lams[0] / 1000;
  const fringes = (2 * dEff) / lam0;
  return (
    <div className="sim">
      <Seg value={src} onChange={setSrc} options={Object.entries(SOURCES).map(([k, v]) => [k, v.name] as [keyof typeof SOURCES, string])} />
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Slider label="הפרש אורכי הזרועות `Δd`" value={dUm} min={-20} max={20} step={0.01} onChange={setD} fmt={(x) => `${x.toFixed(2)} µm`} />
      <Slider label="הטיית המראה" value={tilt} min={0} max={2} step={0.01} onChange={setTilt} fmt={(x) => `${x.toFixed(2)} mrad`} />
      <Seg value={moving} onChange={setMoving} options={[["off", "מראה עומדת"], ["on", "הזז את המראה לאט"]]} />
      <div className="readouts">
        <Stat k="הפרש דרכים `2Δd`" v={`${num(2 * dEff, 2)} µm`} />
        <Stat k="פסים מהאפס `2Δd/λ`" v={num(fringes, 2)} />
        <Stat k="אורך קוהרנטיות (בערך)" v={S.lc >= 1000 ? "מטרים" : S.lc >= 10 ? `${S.lc} µm` : `${S.lc} µm — כמעט כלום`} tone={Math.abs(2 * dEff) > S.lc ? "bad" : "good"} />
      </div>
    </div>
  );
}
