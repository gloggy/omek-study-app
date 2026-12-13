import { useMemo, useRef, useState, type PointerEvent } from "react";
import { C, curve, dot, frame, hline, mapX, mapY, text, useCanvas, useTime, vline, type Box, type Range } from "../lib/canvas";
import { gauss, rng } from "./batch2";
import { Legend, Seg, Slider, Stat, num, si } from "./ui";
import { tc, tcRgb } from "../lib/theme";

// ---------------------------------------------------------------------------
// Buck converter: inductor current and output ripple, CCM / DCM, losses
// ---------------------------------------------------------------------------
export function BuckSim() {
  const [Vin, setVin] = useState(12);
  const [D, setD] = useState(0.4);
  const [Luh, setL] = useState(22);
  const [Cuf, setC] = useState(47);
  const [fk, setF] = useState(300);
  const [R, setR] = useState(5);
  const Ron = 0.05;
  const Vd = 0.4;

  const sim = useMemo(() => {
    const L = Luh * 1e-6;
    const Cap = Cuf * 1e-6;
    const T = 1 / (fk * 1e3);
    const n = 100;
    const dt = T / n;
    let v = Math.max(0, D * Vin - (1 - D) * Vd);
    let i = v / R;
    // run long enough for the LC/RC transient to die out (decay time ~2RC in both modes)
    const cycles = Math.min(4000, Math.max(200, Math.ceil((8 * R * Cap) / T)));
    const keep = 4;
    const ts: number[] = [];
    const iL: number[] = [];
    const vo: number[] = [];
    const sw: boolean[] = [];
    let sumP = 0;
    let sumPout = 0;
    let sumCond = 0;
    for (let c = 0; c < cycles; c++) {
      for (let k = 0; k < n; k++) {
        const on = k < D * n;
        let vL: number;
        if (on) vL = Vin - i * Ron - v;
        else vL = i > 0 ? -Vd - v : 0;
        i += (vL / L) * dt;
        if (!on && i < 0) i = 0; // diode blocks: discontinuous mode
        v += ((i - v / R) / Cap) * dt;
        if (c >= cycles - 20) {
          sumP += (on ? Vin * i : 0) * dt;
          sumPout += ((v * v) / R) * dt;
          sumCond += (on ? i * i * Ron : i * Vd) * dt;
        }
        if (c >= cycles - keep && k % 2 === 0) {
          ts.push(((c - (cycles - keep)) * n + k) * dt);
          iL.push(i);
          vo.push(v);
          sw.push(on);
        }
      }
    }
    const span = 20 * T;
    const Pout = sumPout / span;
    const Pcond = sumCond / span;
    const Iout = Pout / Math.max(1e-9, (vo.reduce((a, b) => a + b, 0) / vo.length));
    const tr = 20e-9; // switching transition time
    const Psw = Vin * Iout * tr * fk * 1e3;
    const eff = Pout / (Pout + Pcond + Psw);
    const vAvg = vo.reduce((a, b) => a + b, 0) / vo.length;
    return {
      ts,
      iL,
      vo,
      sw,
      vAvg,
      dI: Math.max(...iL) - Math.min(...iL),
      dV: Math.max(...vo) - Math.min(...vo),
      dcm: Math.min(...iL) <= 1e-6,
      eff,
      Psw,
      Pcond,
      T,
      sumP,
    };
  }, [Vin, D, Luh, Cuf, fk, R]);

  const ref = useCanvas(
    (ctx, w, h) => {
      const X: Range = [0, 4 * sim.T];
      const top: Box = { x: 52, y: 12, w: w - 66, h: (h - 64) * 0.55 };
      const imax = Math.max(...sim.iL) * 1.2 + 0.05;
      const Y: Range = [0, imax];
      frame(ctx, top, X, Y, { yt: [0, imax / 2, imax], fy: (v) => `${num(v, 2)}A`, yl: "זרם בסליל" });
      // switch state shading
      ctx.save();
      ctx.fillStyle = tc("rgba(217,119,6,.08)");
      for (let c = 0; c < 4; c++) ctx.fillRect(mapX(top, X, c * sim.T), top.y, (top.w / 4) * D, top.h);
      ctx.restore();
      const at = (arr: number[], t: number) => arr[Math.min(arr.length - 1, Math.max(0, Math.round((t / X[1]) * (arr.length - 1))))];
      curve(ctx, top, X, Y, (t) => at(sim.iL, t), C.e, { w: 2.4, n: 800 });
      hline(ctx, top, Y, sim.vAvg / R, tc("rgba(22,163,74,.7)"), "זרם העומס");
      const bot: Box = { x: 52, y: top.y + top.h + 30, w: top.w, h: h - top.h - 74 };
      const vmid = sim.vAvg;
      const half = Math.max(sim.dV * 0.8, vmid * 0.002, 0.001);
      const YV: Range = [vmid - half, vmid + half];
      frame(ctx, bot, X, YV, {
        yt: [vmid - half, vmid, vmid + half],
        fy: (v) => `${num(v, 3)}`,
        xt: [0, sim.T, 2 * sim.T, 3 * sim.T, 4 * sim.T],
        fx: (v) => `${num(v * 1e6, 1)}µs`,
        yl: "V_out (מוגדל)",
      });
      curve(ctx, bot, X, YV, (t) => at(sim.vo, t), C.good, { w: 2.2, n: 800 });
    },
    [sim, D, R],
  );

  const tone = (x: number, warn: number, bad: number) => (x > bad ? "bad" : x > warn ? "warn" : "good");
  return (
    <div className="sim">
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend items={[[tc("rgba(217,119,6,.5)"), "המתג סגור"], [C.e, "זרם בסליל"], [C.good, "מתח ביציאה"]]} />
      <Slider label="מתח כניסה `V_in`" value={Vin} min={5} max={24} step={0.5} onChange={setVin} fmt={(x) => `${x.toFixed(1)} V`} />
      <Slider label="מחזור עבודה `D`" value={D} min={0.05} max={0.95} step={0.01} onChange={setD} fmt={(x) => `${Math.round(x * 100)}%`} />
      <Slider label="סליל `L`" value={Luh} min={1} max={220} log onChange={setL} fmt={(x) => `${num(x, 1)} µH`} />
      <Slider label="קבל `C`" value={Cuf} min={2} max={470} log onChange={setC} fmt={(x) => `${num(x, 1)} µF`} />
      <Slider label="תדר מיתוג `f_sw`" value={fk} min={50} max={2000} log onChange={setF} fmt={(x) => `${Math.round(x)} kHz`} />
      <Slider label="עומס `R`" value={R} min={0.5} max={200} log onChange={setR} fmt={(x) => si(x, "Ω")} />
      <div className="readouts">
        <Stat k="‏V_out (ממוצע)" v={`${num(sim.vAvg, 2)} V`} />
        <Stat k="אידאלי `D·V_in`" v={`${num(D * Vin, 2)} V`} />
        <Stat k="אדוות זרם `ΔI`" v={`${num(sim.dI, 2)} A`} tone={tone(sim.dI / Math.max(1e-6, sim.vAvg / R), 0.4, 1)} />
        <Stat k="אדוות מתח" v={si(sim.dV, "V")} tone={tone(sim.dV / Math.max(1e-6, sim.vAvg), 0.01, 0.05)} />
        <Stat k="מצב הולכה" v={sim.dcm ? "לא רציף (DCM)" : "רציף (CCM)"} tone={sim.dcm ? "warn" : "good"} />
        <Stat k="נצילות משוערת" v={`${num(100 * sim.eff, 1)}%`} tone={sim.eff > 0.9 ? "good" : sim.eff > 0.8 ? "warn" : "bad"} />
        <Stat k="הפסדי מיתוג / הולכה" v={`${num(sim.Psw, 2)} / ${num(sim.Pcond, 2)} W`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Li-ion CC-CV charging
// ---------------------------------------------------------------------------
export function CcCvSim() {
  const [Icc, setI] = useState(2);
  const [Vmax, setVmax] = useState(4.2);
  const cap = 4; // Ah
  const Rint = 0.08;
  const ocv = (s: number) => 3.3 + 0.55 * s + 0.35 * s * s - 0.12 * Math.exp(-12 * s);
  const res = useMemo(() => {
    let soc = 0.02;
    const dt = 10; // s
    const ts: number[] = [];
    const V: number[] = [];
    const I: number[] = [];
    const S: number[] = [];
    let t = 0;
    let t80 = NaN;
    let tcv = NaN;
    while (t < 6 * 3600) {
      let i = Icc;
      if (ocv(soc) + i * Rint > Vmax) {
        i = Math.max(0, (Vmax - ocv(soc)) / Rint);
        if (Number.isNaN(tcv)) tcv = t;
      }
      const v = ocv(soc) + i * Rint;
      ts.push(t / 60);
      V.push(v);
      I.push(i);
      S.push(soc);
      if (soc >= 0.8 && Number.isNaN(t80)) t80 = t;
      if (i < 0.05 * cap) break;
      soc = Math.min(1.2, soc + (i * dt) / 3600 / cap);
      t += dt;
    }
    return { ts, V, I, S, t80, tcv, tEnd: t, socEnd: soc };
  }, [Icc, Vmax]);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 46, y: 14, w: w - 92, h: h - 48 };
      const tmax = Math.max(60, Math.ceil(res.tEnd / 60 / 30) * 30);
      const X: Range = [0, tmax];
      const YV: Range = [3.0, 4.5];
      const YI: Range = [0, 4.5];
      frame(ctx, b, X, YV, { xt: [0, tmax / 4, tmax / 2, (3 * tmax) / 4, tmax].map(Math.round), yt: [3, 3.5, 4, 4.5], xl: "זמן [דקות]", yl: "V" });
      const at = (arr: number[], m: number) => arr[Math.min(arr.length - 1, Math.round((m * 60) / 10))];
      const cl = (f: (m: number) => number) => f;
      curve(ctx, b, X, YV, cl((m) => at(res.V, m)), C.a, { w: 2.4 });
      curve(ctx, b, X, YV, cl((m) => (YV[0] + (at(res.I, m) / YI[1]) * (YV[1] - YV[0]))), C.c, { w: 2.2 });
      curve(ctx, b, X, YV, cl((m) => YV[0] + Math.min(1, at(res.S, m)) * (YV[1] - YV[0])), C.good, { w: 2, dash: [6, 4] });
      if (!Number.isNaN(res.tcv)) vline(ctx, b, X, res.tcv / 60, tc("rgba(15,23,42,.35)"), "CC ← → CV");
      // right axis labels for current / SOC
      [0, 0.5, 1].forEach((f) => {
        text(ctx, `${num(f * YI[1], 1)}A · ${Math.round(f * 100)}%`, b.x + b.w + 4, mapY(b, YV, YV[0] + f * (YV[1] - YV[0])) + 4, C.text, "left", 10);
      });
    },
    [res],
  );

  const mins = (s: number) => (Number.isNaN(s) ? "—" : `${Math.round(s / 60)} דק׳`);
  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, "מתח התא"], [C.c, "זרם טעינה"], [C.good, "אחוז טעינה"]]} />
      <Slider label="זרם טעינה (שלב CC)" value={Icc} min={0.4} max={4} step={0.1} onChange={setI} fmt={(x) => `${x.toFixed(1)} A (${num(x / cap, 2)}C)`} />
      <Slider label="מתח הסיום (שלב CV)" value={Vmax} min={4.0} max={4.35} step={0.05} onChange={setVmax} fmt={(x) => `${x.toFixed(2)} V`} />
      <div className="readouts">
        <Stat k="עד 80%" v={mins(res.t80)} />
        <Stat k="מעבר ל-CV" v={mins(res.tcv)} />
        <Stat k="עד סיום (זרם < 0.05C)" v={mins(res.tEnd)} />
        <Stat k="טעינה בסוף" v={`${Math.round(Math.min(1, res.socEnd) * 100)}%`} tone={Vmax > 4.25 ? "warn" : undefined} />
      </div>
      {Vmax > 4.25 && (
        <p className="muted" style={{ fontSize: 13 }}>
          מעל 4.2V התא מקבל עוד קצת קיבולת — אבל מזדקן מהר יותר ומסוכן יותר. לכן טלפונים מציעים ״טעינה מותאמת״ שעוצרת ב-80%.
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// GPS in 2D: pseudoranges, clock bias, geometry
// ---------------------------------------------------------------------------
export function GpsFixSim() {
  const [nSat, setN] = useState(3);
  const [bias, setBias] = useState(0.8);
  const [sigma, setSigma] = useState(0.03);
  const [spread, setSpread] = useState(140);
  const [solveClock, setSolve] = useState<"no" | "yes">("no");
  const [rx, setRx] = useState({ x: 0.6, y: -0.4 });
  const [seed, setSeed] = useState(1);
  const SAT_R = 9;

  const sats = useMemo(
    () =>
      Array.from({ length: nSat }, (_, k) => {
        const a = ((90 - spread / 2 + (spread * k) / Math.max(1, nSat - 1)) * Math.PI) / 180;
        return { x: SAT_R * Math.cos(a), y: SAT_R * Math.sin(a) - 3 };
      }),
    [nSat, spread],
  );

  const sol = useMemo(() => {
    const r = rng(seed * 31 + nSat);
    const rho = sats.map((s) => Math.hypot(rx.x - s.x, rx.y - s.y) + bias + sigma * gauss(r));
    const nu = solveClock === "yes" ? 3 : 2;
    if (sats.length < nu) return { ok: false as const, rho };
    let x = 0;
    let y = 0;
    let b = 0;
    let G: number[][] = [];
    for (let it = 0; it < 12; it++) {
      G = [];
      const dr: number[] = [];
      sats.forEach((s, i) => {
        const d = Math.hypot(x - s.x, y - s.y);
        const row = [(x - s.x) / d, (y - s.y) / d];
        if (nu === 3) row.push(1);
        G.push(row);
        dr.push(rho[i] - (d + (nu === 3 ? b : 0)));
      });
      // normal equations (GᵀG) δ = Gᵀ dr
      const A = Array.from({ length: nu }, (_, i) => Array.from({ length: nu }, (_, j) => G.reduce((s, row) => s + row[i] * row[j], 0)));
      const v = Array.from({ length: nu }, (_, i) => G.reduce((s, row, k) => s + row[i] * dr[k], 0));
      const d = solve(A, v);
      if (!d) return { ok: false as const, rho };
      x += d[0];
      y += d[1];
      if (nu === 3) b += d[2];
    }
    const A = Array.from({ length: nu }, (_, i) => Array.from({ length: nu }, (_, j) => G.reduce((s, row) => s + row[i] * row[j], 0)));
    const inv = invert(A);
    const hdop = inv ? Math.sqrt(inv[0][0] + inv[1][1]) : NaN;
    return { ok: true as const, rho, x, y, b, hdop };
  }, [sats, rx, bias, sigma, solveClock, seed]);

  const VIEW: Range = [-4, 4];
  const layout = (w: number, h: number) => {
    const side = Math.min(w - 20, h - 20);
    return { x: (w - side) / 2, y: 10, w: side, h: side } as Box;
  };
  const sizeRef = useRef({ w: 1, h: 1 });

  const ref = useCanvas(
    (ctx, w, h) => {
      sizeRef.current = { w, h };
      const b = layout(w, h);
      frame(ctx, b, VIEW, VIEW, { xt: [-4, -2, 0, 2, 4], yt: [-4, -2, 0, 2, 4] });
      const px = (v: number) => mapX(b, VIEW, v);
      const py = (v: number) => mapY(b, VIEW, v);
      const scale = b.w / (VIEW[1] - VIEW[0]);
      const cols = [C.a, C.c, C.e, C.b, C.d, C.water];
      ctx.save();
      ctx.beginPath();
      ctx.rect(b.x, b.y, b.w, b.h);
      ctx.clip();
      sats.forEach((s, i) => {
        ctx.strokeStyle = cols[i % cols.length];
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(px(s.x), py(s.y), sol.rho[i] * scale, 0, 2 * Math.PI);
        ctx.stroke();
        if (sol.ok && solveClock === "yes") {
          ctx.setLineDash([]);
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          ctx.arc(px(s.x), py(s.y), Math.max(0, sol.rho[i] - sol.b) * scale, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      });
      ctx.restore();
      // satellites: icons at the edge, in their direction
      sats.forEach((s, i) => {
        const a = Math.atan2(s.y - 0, s.x - 0);
        const ex = Math.max(VIEW[0] + 0.3, Math.min(VIEW[1] - 0.3, 3.7 * Math.cos(a) * 1.3));
        const ey = Math.max(VIEW[0] + 0.3, Math.min(VIEW[1] - 0.3, 3.7 * Math.sin(a) * 1.3));
        ctx.fillStyle = cols[i % cols.length];
        ctx.fillRect(px(ex) - 9, py(ey) - 5, 18, 10);
        ctx.fillRect(px(ex) - 16, py(ey) - 1.5, 32, 3);
        text(ctx, `${i + 1}`, px(ex), py(ey) - 10, cols[i % cols.length], "center", 11);
      });
      dot(ctx, px(rx.x), py(rx.y), tc("#1e293b"), 6);
      text(ctx, "אמת", px(rx.x) + 9, py(rx.y) + 4, tc("#1e293b"), "left");
      if (sol.ok) {
        ctx.strokeStyle = C.c;
        ctx.lineWidth = 3;
        const sx = px(sol.x);
        const sy = py(sol.y);
        ctx.beginPath();
        ctx.moveTo(sx - 8, sy - 8);
        ctx.lineTo(sx + 8, sy + 8);
        ctx.moveTo(sx + 8, sy - 8);
        ctx.lineTo(sx - 8, sy + 8);
        ctx.stroke();
      }
    },
    [sats, sol, rx, solveClock],
  );

  const onDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const b = layout(r.width, r.height);
    const x = VIEW[0] + ((e.clientX - r.left - b.x) / b.w) * (VIEW[1] - VIEW[0]);
    const y = VIEW[1] - ((e.clientY - r.top - b.y) / b.h) * (VIEW[1] - VIEW[0]);
    if (x > VIEW[0] && x < VIEW[1] && y > VIEW[0] && y < VIEW[1]) setRx({ x, y });
  };

  const err = sol.ok ? Math.hypot(sol.x - rx.x, sol.y - rx.y) : NaN;
  return (
    <div className="sim">
      <canvas ref={ref} className="cv tall clickable" dir="ltr" onPointerDown={onDown} />
      <Legend items={[[C.a, "מעגל לפי פסאודו-מרחק"], [tc("#1e293b"), "המיקום האמיתי"], [C.c, "הפתרון של המקלט"]]} />
      <Seg value={solveClock} onChange={setSolve} options={[["no", "מניח שהשעון מדויק (2 נעלמים)"], ["yes", "פותר גם את השעון (3 נעלמים)"]]} />
      <Slider label="מספר לוויינים" value={nSat} min={2} max={6} step={1} onChange={setN} />
      <Slider label="שגיאת השעון `c·b`" value={bias} min={0} max={2} step={0.05} onChange={setBias} fmt={(x) => `${num(x, 2)} יח׳`} />
      <Slider label="רעש מדידה" value={sigma} min={0} max={0.3} step={0.01} onChange={setSigma} fmt={(x) => `±${num(x, 2)}`} />
      <Slider label="פיזור הלוויינים בשמיים" value={spread} min={15} max={170} step={5} onChange={setSpread} fmt={(x) => `${x}°`} />
      <div className="sim-row">
        <button type="button" className="btn" onClick={() => setSeed((s) => s + 1)}>
          מדידה חדשה (רעש אחר)
        </button>
      </div>
      <div className="readouts">
        <Stat k="שגיאת מיקום" v={sol.ok ? `${num(err, 2)} יח׳` : "אין מספיק לוויינים"} tone={!sol.ok ? "bad" : err > 0.5 ? "bad" : err > 0.1 ? "warn" : "good"} />
        {sol.ok && solveClock === "yes" && <Stat k="שגיאת השעון שנמצאה" v={`${num(sol.b, 2)} (אמת ${num(bias, 2)})`} />}
        {sol.ok && <Stat k="HDOP (גיאומטריה)" v={num(sol.hdop, 2)} tone={sol.hdop > 4 ? "bad" : sol.hdop > 2 ? "warn" : "good"} />}
      </div>
      <p className="muted" style={{ fontSize: 13 }}>
        לחץ על המפה כדי להזיז את המקלט. הלוויינים רחוקים, ולכן רואים רק קשתות של המעגלים.
      </p>
    </div>
  );
}

function solve(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}
function invert(A: number[][]): number[][] | null {
  const n = A.length;
  const cols = Array.from({ length: n }, (_, j) => solve(A, Array.from({ length: n }, (_, i) => (i === j ? 1 : 0))));
  if (cols.some((c) => !c)) return null;
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => cols[j]![i]));
}

// ---------------------------------------------------------------------------
// Capacitive touch: mutual vs self capacitance, noise, centroid
// ---------------------------------------------------------------------------
export function TouchSim() {
  const COLS = 10;
  const ROWS = 6;
  const PITCH = 5; // mm
  const [mode, setMode] = useState<"mutual" | "self">("mutual");
  const [two, setTwo] = useState<"one" | "two">("one");
  const [fingers, setFingers] = useState([
    { x: 2.6, y: 1.2 },
    { x: 7.2, y: 4.4 },
  ]);
  const [noise, setNoise] = useState(0.06);
  const [thr, setThr] = useState(0.35);
  const [avgN, setAvgN] = useState(4);
  const drag = useRef<number | null>(null);
  const t = useTime(true);
  const frameNo = Math.floor(t * 30);
  const active = two === "two" ? fingers : fingers.slice(0, 1);
  const sig = 0.75;
  const touchAt = (x: number, y: number) => active.reduce((s, f) => s + Math.exp(-((x - f.x) ** 2 + (y - f.y) ** 2) / (2 * sig * sig)), 0);

  const r = rng(frameNo + 7);
  const sd = noise / Math.sqrt(avgN);
  const grid = Array.from({ length: ROWS }, (_, i) => Array.from({ length: COLS }, (_, j) => touchAt(j, i) + sd * gauss(r)));
  const rowsP = Array.from({ length: ROWS }, (_, i) => active.reduce((s, f) => s + Math.exp(-((i - f.y) ** 2) / (2 * sig * sig)), 0) + sd * gauss(r));
  const colsP = Array.from({ length: COLS }, (_, j) => active.reduce((s, f) => s + Math.exp(-((j - f.x) ** 2) / (2 * sig * sig)), 0) + sd * gauss(r));

  // detection
  const det: { x: number; y: number }[] = [];
  if (mode === "mutual") {
    for (let i = 0; i < ROWS; i++)
      for (let j = 0; j < COLS; j++) {
        const v = grid[i][j];
        if (v < thr) continue;
        let peak = true;
        for (let di = -1; di <= 1; di++)
          for (let dj = -1; dj <= 1; dj++) {
            if (!di && !dj) continue;
            const g = grid[i + di]?.[j + dj];
            if (g !== undefined && g > v) peak = false;
          }
        if (!peak) continue;
        let sx = 0;
        let sy = 0;
        let sw = 0;
        for (let di = -1; di <= 1; di++)
          for (let dj = -1; dj <= 1; dj++) {
            const g = grid[i + di]?.[j + dj];
            if (g === undefined || g <= 0) continue;
            sx += (j + dj) * g;
            sy += (i + di) * g;
            sw += g;
          }
        det.push({ x: sx / sw, y: sy / sw });
      }
  } else {
    const peaks = (arr: number[]) => {
      const out: number[] = [];
      arr.forEach((v, k) => {
        if (v < thr || (arr[k - 1] ?? -1) > v || (arr[k + 1] ?? -1) > v) return;
        const a = arr[k - 1] ?? 0;
        const c = arr[k + 1] ?? 0;
        const w = Math.max(0, a) + v + Math.max(0, c);
        out.push((Math.max(0, a) * (k - 1) + v * k + Math.max(0, c) * (k + 1)) / w);
      });
      return out;
    };
    for (const y of peaks(rowsP)) for (const x of peaks(colsP)) det.push({ x, y });
  }
  const isReal = (d: { x: number; y: number }) => active.some((f) => Math.hypot(f.x - d.x, f.y - d.y) < 0.8);
  const ghosts = det.filter((d) => !isReal(d)).length;
  const f0 = active[0];
  const near = det.reduce((best, d) => Math.min(best, Math.hypot(d.x - f0.x, d.y - f0.y)), Infinity);

  const layout = (w: number, h: number) => {
    const cell = Math.min((w - 70) / COLS, (h - 50) / ROWS);
    return { x0: 50, y0: 16, cell };
  };

  const ref = useCanvas(
    (ctx, w, h) => {
      const { x0, y0, cell } = layout(w, h);
      const cx = (j: number) => x0 + (j + 0.5) * cell;
      const cy = (i: number) => y0 + (i + 0.5) * cell;
      // electrodes
      ctx.save();
      for (let i = 0; i < ROWS; i++) {
        ctx.fillStyle = tc("rgba(217,119,6,.12)");
        ctx.fillRect(x0, cy(i) - 3, COLS * cell, 6);
      }
      for (let j = 0; j < COLS; j++) {
        ctx.fillStyle = tc("rgba(13,148,136,.12)");
        ctx.fillRect(cx(j) - 3, y0, 6, ROWS * cell);
      }
      if (mode === "mutual") {
        for (let i = 0; i < ROWS; i++)
          for (let j = 0; j < COLS; j++) {
            const v = Math.max(0, Math.min(1, grid[i][j]));
            ctx.fillStyle = `rgba(${tcRgb("225,29,72")},${(0.05 + 0.85 * v).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(cx(j), cy(i), cell * 0.32, 0, 2 * Math.PI);
            ctx.fill();
          }
      } else {
        for (let i = 0; i < ROWS; i++) {
          const v = Math.max(0, Math.min(1.2, rowsP[i]));
          ctx.fillStyle = C.c;
          ctx.fillRect(x0 - 8 - v * 34, cy(i) - 5, v * 34, 10);
        }
        for (let j = 0; j < COLS; j++) {
          const v = Math.max(0, Math.min(1.2, colsP[j]));
          ctx.fillStyle = C.b;
          ctx.fillRect(cx(j) - 5, y0 + ROWS * cell + 6, 10, v * 24);
        }
      }
      ctx.restore();
      // true fingers
      active.forEach((f) => {
        ctx.strokeStyle = tc("rgba(15,23,42,.7)");
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(x0 + (f.x + 0.5) * cell, y0 + (f.y + 0.5) * cell, cell * 0.8, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
      });
      // detections
      det.forEach((d) => {
        const real = isReal(d);
        const px = x0 + (d.x + 0.5) * cell;
        const py = y0 + (d.y + 0.5) * cell;
        ctx.strokeStyle = real ? C.good : C.d;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px - 7, py);
        ctx.lineTo(px + 7, py);
        ctx.moveTo(px, py - 7);
        ctx.lineTo(px, py + 7);
        ctx.stroke();
        if (!real) text(ctx, "רפאים", px, py - 10, C.d, "center", 10);
      });
    },
    [frameNo, mode, two, fingers, noise, thr, avgN],
  );

  const toGrid = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const { x0, y0, cell } = layout(r.width, r.height);
    return {
      x: Math.max(0, Math.min(COLS - 1, (e.clientX - r.left - x0) / cell - 0.5)),
      y: Math.max(0, Math.min(ROWS - 1, (e.clientY - r.top - y0) / cell - 0.5)),
    };
  };
  const onDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const p = toGrid(e);
    const idx = two === "two" && Math.hypot(p.x - fingers[1].x, p.y - fingers[1].y) < Math.hypot(p.x - fingers[0].x, p.y - fingers[0].y) ? 1 : 0;
    drag.current = idx;
    e.currentTarget.setPointerCapture(e.pointerId);
    setFingers((fs) => fs.map((f, i) => (i === idx ? p : f)));
  };
  const onMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (drag.current === null) return;
    const p = toGrid(e);
    const idx = drag.current;
    setFingers((fs) => fs.map((f, i) => (i === idx ? p : f)));
  };

  return (
    <div className="sim">
      <Seg value={mode} onChange={setMode} options={[["mutual", "קיבול הדדי (כל צומת)"], ["self", "קיבול עצמי (שורות + עמודות)"]]} />
      <Seg value={two} onChange={setTwo} options={[["one", "אצבע אחת"], ["two", "שתי אצבעות"]]} />
      <canvas
        ref={ref}
        className="cv tall clickable"
        dir="ltr"
        style={{ touchAction: "none" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      />
      <Legend items={[[tc("rgba(15,23,42,.7)"), "אצבע אמיתית"], [C.good, "מגע שזוהה"], [C.d, "מגע שגוי / רפאים"]]} />
      <Slider label="רעש (מטען, תצוגה)" value={noise} min={0} max={0.5} step={0.01} onChange={setNoise} fmt={(x) => num(x, 2)} />
      <Slider label="מיצוע: מחזורי עירור לכל מדידה" value={avgN} min={1} max={64} log onChange={(v) => setAvgN(Math.round(v))} fmt={(x) => String(Math.round(x))} />
      <Slider label="סף זיהוי" value={thr} min={0.1} max={0.9} step={0.01} onChange={setThr} fmt={(x) => num(x, 2)} />
      <div className="readouts">
        <Stat k="מגעים שזוהו" v={String(det.length)} tone={det.length === active.length && !ghosts ? "good" : "bad"} />
        <Stat k="שגויים / רפאים" v={String(ghosts)} tone={ghosts ? "bad" : "good"} />
        <Stat k="שגיאת מיקום (אצבע 1)" v={Number.isFinite(near) ? `${num(near * PITCH, 1)} mm` : "—"} tone={near * PITCH > 2 ? "warn" : "good"} />
        <Stat k="מרווח האלקטרודות" v={`${PITCH} mm`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pendulum with a human stopwatch
// ---------------------------------------------------------------------------
const agm = (a: number, b: number) => {
  for (let i = 0; i < 12; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return a;
};
const PLANETS: Record<string, [string, number]> = {
  earth: ["כדור הארץ", 9.81],
  moon: ["הירח", 1.62],
  mars: ["מאדים", 3.71],
  mystery: ["כוכב מסתורי", 6.4],
};

export function PendulumSim() {
  const [L, setL] = useState(1);
  const [amp, setAmp] = useState(8);
  const [planet, setPlanet] = useState<keyof typeof PLANETS>("earth");
  const [log, setLog] = useState<{ n: number; t: number; T: number; g: number }[]>([]);
  const g = PLANETS[planet][1];
  const th0 = (amp * Math.PI) / 180;
  const T0 = 2 * Math.PI * Math.sqrt(L / g);
  const Tex = T0 / agm(1, Math.cos(th0 / 2));
  const clock = useTime(true);
  const theta = th0 * Math.cos((2 * Math.PI * clock) / Tex);

  const measure = (n: number) => {
    const reaction = 0.14 * gauss(Math.random) + 0.03 * gauss(Math.random); // start + stop, human
    const t = n * Tex + reaction;
    const T = t / n;
    setLog((l) => [{ n, t, T, g: (4 * Math.PI ** 2 * L) / (T * T) }, ...l].slice(0, 8));
  };

  const ref = useCanvas(
    (ctx, w, h) => {
      const px0 = w / 2;
      const py0 = 18;
      const scale = (h - 60) / 2.1;
      const len = L * scale;
      ctx.fillStyle = tc("#94a3b8");
      ctx.fillRect(px0 - 60, py0 - 8, 120, 8);
      ctx.strokeStyle = tc("rgba(15,23,42,.15)");
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(px0, py0);
      ctx.lineTo(px0, py0 + len + 20);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px0, py0, len, Math.PI / 2 - th0, Math.PI / 2 + th0);
      ctx.stroke();
      ctx.setLineDash([]);
      const bx = px0 + len * Math.sin(theta);
      const by = py0 + len * Math.cos(theta);
      ctx.strokeStyle = tc("#1e293b");
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px0, py0);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.fillStyle = C.a;
      ctx.beginPath();
      ctx.arc(bx, by, 13, 0, 2 * Math.PI);
      ctx.fill();
      text(ctx, `L = ${L.toFixed(2)} m`, 12, h - 12, C.text, "left");
      text(ctx, PLANETS[planet][0], w - 12, h - 12, C.text, "right");
    },
    [theta, L, th0, planet],
  );

  const mean = log.length ? log.reduce((s, m) => s + m.g, 0) / log.length : NaN;
  const sd = log.length > 1 ? Math.sqrt(log.reduce((s, m) => s + (m.g - mean) ** 2, 0) / (log.length - 1)) : NaN;
  return (
    <div className="sim">
      <Seg value={planet} onChange={(p) => (setPlanet(p), setLog([]))} options={Object.entries(PLANETS).map(([k, [n]]) => [k, n] as [keyof typeof PLANETS, string])} />
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Slider label="אורך `L`" value={L} min={0.2} max={2} step={0.05} onChange={(v) => (setL(v), setLog([]))} fmt={(x) => `${x.toFixed(2)} m`} />
      <Slider label="משרעת `θ₀`" value={amp} min={2} max={80} step={1} onChange={(v) => (setAmp(v), setLog([]))} fmt={(x) => `${x}°`} />
      <div className="sim-row" style={{ flexWrap: "wrap", gap: 8 }}>
        <button type="button" className="btn" onClick={() => measure(1)}>
          ⏱ מדוד מחזור אחד
        </button>
        <button type="button" className="btn primary" onClick={() => measure(20)}>
          ⏱ מדוד 20 מחזורים
        </button>
        <button type="button" className="btn" onClick={() => setLog([])}>
          נקה
        </button>
      </div>
      {log.length > 0 && (
        <table className="mini-table" style={{ width: "100%", fontSize: 13, direction: "ltr", textAlign: "center", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ color: tc("#475569") }}>
              <th>N</th>
              <th>t [s]</th>
              <th>T [s]</th>
              <th>g [m/s²]</th>
            </tr>
          </thead>
          <tbody>
            {log.map((m, i) => (
              <tr key={i} style={{ borderTop: "1px solid rgba(15,23,42,.06)" }}>
                <td>{m.n}</td>
                <td>{m.t.toFixed(2)}</td>
                <td>{m.T.toFixed(3)}</td>
                <td>{m.g.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="readouts">
        <Stat k="‏T לפי `2π√(L/g)`" v={planet === "mystery" ? "?" : `${num(T0, 3)} s`} />
        <Stat k="‏T האמיתי (משרעת)" v={planet === "mystery" ? "?" : `${num(Tex, 3)} s`} tone={Tex / T0 > 1.01 ? "warn" : undefined} />
        <Stat k="‏g ממוצע מהמדידות" v={Number.isNaN(mean) ? "—" : `${num(mean, 2)}${Number.isNaN(sd) ? "" : ` ± ${num(sd, 2)}`}`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// T² vs L: least-squares line, systematic length offset
// ---------------------------------------------------------------------------
export function GFitSim() {
  const [nPts, setN] = useState(6);
  const [react, setReact] = useState(0.2);
  const [off, setOff] = useState(0);
  const [nCyc, setCyc] = useState(20);
  const [seed, setSeed] = useState(4);
  const g = 9.81;
  const data = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: nPts }, (_, k) => {
      const Ltrue = 0.3 + (1.2 * k) / Math.max(1, nPts - 1);
      const T = 2 * Math.PI * Math.sqrt(Ltrue / g);
      const sT = react / nCyc;
      const Tm = T + sT * gauss(r);
      return { L: Ltrue + off / 100, y: Tm * Tm, sy: 2 * Tm * sT };
    });
  }, [nPts, react, off, nCyc, seed]);
  const fit = useMemo(() => {
    const n = data.length;
    const mx = data.reduce((s, d) => s + d.L, 0) / n;
    const my = data.reduce((s, d) => s + d.y, 0) / n;
    const sxx = data.reduce((s, d) => s + (d.L - mx) ** 2, 0);
    const b = data.reduce((s, d) => s + (d.L - mx) * (d.y - my), 0) / sxx;
    const a = my - b * mx;
    const res = data.reduce((s, d) => s + (d.y - a - b * d.L) ** 2, 0);
    const s2 = n > 2 ? res / (n - 2) : 0;
    const sb = Math.sqrt(s2 / sxx);
    const sa = Math.sqrt(s2 * (1 / n + (mx * mx) / sxx));
    return { a, b, sa, sb };
  }, [data]);
  const gFit = (4 * Math.PI ** 2) / fit.b;
  const sg = (gFit * fit.sb) / fit.b;
  const single = data[data.length - 1];
  const gSingle = (4 * Math.PI ** 2 * single.L) / single.y;

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 48, y: 14, w: w - 64, h: h - 50 };
      const X: Range = [0, 1.6];
      const Y: Range = [-0.5, 7];
      frame(ctx, b, X, Y, { xt: [0, 0.4, 0.8, 1.2, 1.6], yt: [0, 2, 4, 6], xl: "L [m]", yl: "T² [s²]" });
      hline(ctx, b, Y, 0, tc("rgba(15,23,42,.2)"));
      curve(ctx, b, X, Y, (x) => fit.a + fit.b * x, C.c, { w: 2 });
      curve(ctx, b, X, Y, (x) => ((4 * Math.PI ** 2) / g) * x, tc("rgba(22,163,74,.6)"), { w: 1.2, dash: [5, 4] });
      for (const d of data) {
        const px = mapX(b, X, d.L);
        ctx.strokeStyle = C.b;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px, mapY(b, Y, d.y - d.sy));
        ctx.lineTo(px, mapY(b, Y, d.y + d.sy));
        ctx.stroke();
        dot(ctx, px, mapY(b, Y, d.y), C.b, 4);
      }
      dot(ctx, mapX(b, X, 0), mapY(b, Y, fit.a), C.d, 5);
      text(ctx, "חיתוך", mapX(b, X, 0) + 8, mapY(b, Y, fit.a) - 6, C.d, "left");
    },
    [data, fit],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.b, "מדידות (עם שגיאה)"], [C.c, "קו מותאם"], [tc("rgba(22,163,74,.6)"), "התיאוריה עם g = 9.81"]]} />
      <Slider label="מספר אורכים" value={nPts} min={3} max={15} step={1} onChange={setN} />
      <Slider label="זמן תגובה (סטיית תקן)" value={react} min={0.02} max={0.5} step={0.01} onChange={setReact} fmt={(x) => `${num(x, 2)} s`} />
      <Slider label="מחזורים בכל מדידה" value={nCyc} min={1} max={50} step={1} onChange={setCyc} />
      <Slider label="היסט שיטתי באורך" value={off} min={-5} max={5} step={0.5} onChange={setOff} fmt={(x) => `${x > 0 ? "+" : ""}${x} cm`} />
      <div className="sim-row">
        <button type="button" className="btn" onClick={() => setSeed((s) => s + 1)}>
          מדידות חדשות
        </button>
      </div>
      <div className="readouts">
        <Stat k="‏g מהשיפוע" v={`${num(gFit, 3)} ± ${num(sg, 3)}`} tone={Math.abs(gFit - g) > 3 * sg + 0.02 ? "bad" : "good"} />
        <Stat k="חיתוך" v={`${num(fit.a, 3)} ± ${num(fit.sa, 3)} s²`} tone={Math.abs(fit.a) > 2 * fit.sa + 0.01 ? "warn" : "good"} />
        <Stat k="‏g מאורך אחד בלבד" v={num(gSingle, 3)} tone={Math.abs(gSingle - g) > 0.05 ? "warn" : undefined} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Franck–Hertz tube: Monte-Carlo electrons, I(U) sweep, glow zones
// ---------------------------------------------------------------------------
const GASES = {
  hg: { name: "כספית", E: 4.9, Uc: 2.2, Umax: 30, glow: "rgba(147,51,234," },
  ne: { name: "ניאון", E: 18.6, Uc: 0.8, Umax: 80, glow: "rgba(234,88,12," },
};

export function FranckHertzSim() {
  const [gas, setGas] = useState<keyof typeof GASES>("hg");
  const [T, setT] = useState(180);
  const [Ur, setUr] = useState(1.5);
  const [U, setU] = useState(14);
  const G = GASES[gas];
  // mean free path (as a fraction of the cathode–grid gap) for inelastic collisions above threshold
  const lam = gas === "hg" ? 0.08 * Math.exp((170 - T) / 25) : 0.05;
  const run = (Uacc: number, M: number, seed: number, hist?: number[]) => {
    const r = rng(seed);
    let pass = 0;
    const Ueff = Uacc - G.Uc;
    for (let m = 0; m < M; m++) {
      let x = 0;
      let E = 0.25 * -Math.log(Math.max(1e-9, r())); // thermal spread from the hot cathode
      if (Ueff <= 0) {
        if (E + Ueff > Ur) pass++;
        continue;
      }
      for (let k = 0; k < 20; k++) {
        // position where the electron reaches the threshold energy
        const xth = x + Math.max(0, (G.E - E) / Ueff);
        if (xth >= 1) {
          E += (1 - x) * Ueff;
          x = 1;
          break;
        }
        const s = -lam * Math.log(Math.max(1e-9, r())); // distance travelled above threshold before an inelastic hit
        if (xth + s >= 1) {
          E += (1 - x) * Ueff;
          x = 1;
          break;
        }
        x = xth + s;
        E = s * Ueff; // the excitation took exactly G.E
        if (hist) hist[Math.min(hist.length - 1, Math.floor(x * hist.length))]++;
      }
      if (E > Ur) pass++;
    }
    // elastic scattering losses grow with vapour density
    const loss = gas === "hg" ? Math.exp(-(T - 140) / 45) : 0.8;
    // collection efficiency grows with the field (space charge, geometry) ⇒ the rising envelope of a real curve
    return (pass / M) * loss * Math.pow(Math.max(0, Uacc) / G.Umax, 1.4);
  };
  const curveData = useMemo(() => {
    const N = 300;
    return Array.from({ length: N + 1 }, (_, i) => {
      const u = (G.Umax * i) / N;
      return { u, I: run(u, 900, 17) };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gas, T, Ur]);
  const zones = useMemo(() => {
    const hist = Array(80).fill(0);
    run(U, 2000, 99, hist);
    const mx = Math.max(1, ...hist);
    return hist.map((v: number) => v / mx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gas, T, Ur, U]);
  const peaks = useMemo(() => {
    const s = curveData.map((p, i) => {
      let a = 0;
      let n = 0;
      for (let k = -2; k <= 2; k++) {
        const q = curveData[i + k];
        if (q) {
          a += q.I;
          n++;
        }
      }
      return a / n;
    });
    const imax = Math.max(...s);
    const out: number[] = [];
    for (let i = 6; i < s.length - 6; i++) {
      let ok = s[i] > 0.04 * imax;
      for (let k = -6; k <= 6 && ok; k++) if (k && s[i + k] > s[i]) ok = false;
      if (ok && (!out.length || curveData[i].u - out[out.length - 1] > G.E * 0.5)) out.push(curveData[i].u);
    }
    return out;
  }, [curveData, G.E]);
  const spacing = peaks.length > 1 ? (peaks[peaks.length - 1] - peaks[0]) / (peaks.length - 1) : NaN;
  const Inow = curveData[Math.round((U / G.Umax) * (curveData.length - 1))]?.I ?? 0;

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 50, y: 12, w: w - 64, h: h - 120 };
      const X: Range = [0, G.Umax];
      const imax = Math.max(0.01, ...curveData.map((p) => p.I)) * 1.1;
      const Y: Range = [0, imax];
      const step = G.Umax / 6;
      frame(ctx, b, X, Y, { xt: Array.from({ length: 7 }, (_, i) => Math.round(i * step)), yt: [0, imax / 2, imax], fy: (v) => num((v / imax) * 100, 0), xl: "U [V]", yl: "זרם (יחסי)" });
      curve(ctx, b, X, Y, (u) => curveData[Math.round((u / G.Umax) * (curveData.length - 1))].I, C.b, { w: 2.4 });
      peaks.forEach((p) => vline(ctx, b, X, p, tc("rgba(217,119,6,.35)")));
      dot(ctx, mapX(b, X, U), mapY(b, Y, Inow), C.c, 6);
      // tube
      const ty = b.y + b.h + 40;
      const tx0 = b.x + 20;
      const tw = b.w - 60;
      ctx.fillStyle = tc("rgba(15,23,42,.04)");
      ctx.fillRect(tx0, ty, tw, 44);
      zones.forEach((v: number, i: number) => {
        ctx.fillStyle = `${G.glow}${(0.85 * v).toFixed(2)})`;
        ctx.fillRect(tx0 + (i / zones.length) * tw, ty + 2, tw / zones.length + 0.5, 40);
      });
      ctx.fillStyle = C.d;
      ctx.fillRect(tx0 - 8, ty - 4, 6, 52);
      ctx.strokeStyle = C.c;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(tx0 + tw + 4, ty - 4);
      ctx.lineTo(tx0 + tw + 4, ty + 48);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.good;
      ctx.fillRect(tx0 + tw + 22, ty - 4, 6, 52);
      text(ctx, "K", tx0 - 5, ty + 62, C.d, "center");
      text(ctx, "G", tx0 + tw + 4, ty + 62, C.c, "center");
      text(ctx, "A", tx0 + tw + 25, ty + 62, C.good, "center");
      text(ctx, gas === "hg" ? "אזורי עירור (UV — לא נראה בעין)" : "אזורי עירור (זוהר כתום)", tx0 + tw / 2, ty + 62, C.text, "center");
    },
    [curveData, zones, U, peaks, gas],
  );

  return (
    <div className="sim">
      <Seg value={gas} onChange={(g) => (setGas(g), setU(g === "hg" ? 14 : 40))} options={[["hg", "כספית (Hg)"], ["ne", "ניאון (Ne)"]]} />
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend items={[[C.b, "זרם אנודה מול מתח מאיץ"], [C.c, "נקודת העבודה"], [tc("rgba(217,119,6,.6)"), "שיאים שזוהו"]]} />
      <Slider label="מתח מאיץ `U`" value={U} min={0} max={G.Umax} step={0.1} onChange={setU} fmt={(x) => `${x.toFixed(1)} V`} />
      <Slider label="מתח מעכב `U_r`" value={Ur} min={0} max={4} step={0.1} onChange={setUr} fmt={(x) => `${x.toFixed(1)} V`} />
      {gas === "hg" && <Slider label="טמפרטורת התנור" value={T} min={130} max={220} step={1} onChange={setT} fmt={(x) => `${x}°C`} />}
      <div className="readouts">
        <Stat k="שיאים ב-" v={peaks.length ? peaks.map((p) => p.toFixed(1)).join(", ") + " V" : "—"} />
        <Stat k="מרווח ממוצע" v={Number.isNaN(spacing) ? "—" : `${num(spacing, 2)} V`} />
        {gas === "hg" ? (
          <Stat k="אורך גל `1240/ΔU`" v={Number.isNaN(spacing) ? "—" : `${Math.round(1240 / spacing)} nm`} />
        ) : (
          <Stat k="האור הכתום" v="ממעברי ביניים (~2eV), לא מהעירור עצמו" />
        )}
        <Stat k="השיא הראשון (מתח מגע)" v={peaks.length ? `${num(peaks[0], 1)} V` : "—"} />
      </div>
    </div>
  );
}
