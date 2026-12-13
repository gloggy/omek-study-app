import { useEffect, useMemo, useRef, useState } from "react";
import { C, curve, dot, frame, hline, mapX, mapY, subBox, text, useCanvas, vline, type Box, type Range } from "../lib/canvas";
import { Legend, Seg, Slider, Stat, num, si } from "./ui";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------------------
// Thevenin: a divider with a load, and its equivalent
// ---------------------------------------------------------------------------
export function TheveninSim() {
  const [Vs, setVs] = useState(12);
  const [R1, setR1] = useState(4);
  const [R2, setR2] = useState(12);
  const [RL, setRL] = useState(3);
  const Vth = (Vs * R2) / (R1 + R2);
  const Rth = (R1 * R2) / (R1 + R2);
  const IL = Vth / (Rth + RL); // mA (kΩ)
  const VL = IL * RL;
  const PL = VL * IL; // mW

  const ref = useCanvas(
    (ctx, w, h) => {
      const gap = 50;
      const bw = (w - 70 - gap) / 2;
      const LX: Range = [-1, 2];
      const b1: Box = { x: 44, y: 16, w: bw, h: h - 52 };
      const b2: Box = { x: 44 + bw + gap, y: 16, w: bw, h: h - 52 };
      const fmtR = (lv: number) => (10 ** lv >= 1 ? `${10 ** lv}k` : `${10 ** lv * 1000}`);
      const Y1: Range = [0, Vs * 1.05 || 1];
      frame(ctx, b1, LX, Y1, { xt: [-1, 0, 1, 2], yt: [0, Vs / 2, Vs], fx: fmtR, fy: (v) => `${num(v, 1)}V`, xl: "R_L [Ω]", yl: "מתח על העומס" });
      curve(ctx, b1, LX, Y1, (lv) => (Vth * 10 ** lv) / (Rth + 10 ** lv), C.a, { w: 2.4 });
      hline(ctx, b1, Y1, Vth, tc("rgba(217,119,6,.6)"), "V_th");
      dot(ctx, mapX(b1, LX, Math.log10(RL)), mapY(b1, Y1, VL), C.b, 6);
      const Pmax = (Vth * Vth) / (4 * Rth) || 1;
      const Y2: Range = [0, Pmax * 1.15];
      frame(ctx, b2, LX, Y2, { xt: [-1, 0, 1, 2], yt: [0, Pmax / 2, Pmax], fx: fmtR, fy: (v) => `${num(v, 1)}mW`, xl: "R_L [Ω]", yl: "הספק לעומס" });
      curve(ctx, b2, LX, Y2, (lv) => (Vth * Vth * 10 ** lv) / (Rth + 10 ** lv) ** 2, C.b, { w: 2.4 });
      vline(ctx, b2, LX, Math.log10(Rth), C.c, "R_L = R_th");
      dot(ctx, mapX(b2, LX, Math.log10(RL)), mapY(b2, Y2, PL), C.c, 6);
    },
    [Vs, R1, R2, RL],
  );

  return (
    <div className="sim">
      <div className="twin-circuits" dir="ltr">
        <figure>
          <svg viewBox="0 0 200 120">
            <path d="M20 95 V20 H70 M110 20 H150 V45 M150 75 V95 H20 M150 20 H185 V45 M185 75 V95 H150" fill="none" stroke={tc("#64748b")} strokeWidth={2} />
            <circle cx={20} cy={58} r={12} fill={tc("#f1f5f9")} stroke={tc("#3b5bdb")} strokeWidth={2} />
            <rect x={70} y={13} width={40} height={14} rx={3} fill={tc("#f1f5f9")} stroke={tc("#d97706")} strokeWidth={2} />
            <rect x={143} y={45} width={14} height={30} rx={3} fill={tc("#f1f5f9")} stroke={tc("#d97706")} strokeWidth={2} />
            <rect x={178} y={45} width={14} height={30} rx={3} fill={tc("#f1f5f9")} stroke={tc("#0d9488")} strokeWidth={2} />
            <text x={20} y={62} fill={tc("#3b5bdb")} fontSize={9} textAnchor="middle">{Vs}V</text>
            <text x={90} y={10} fill={tc("#d97706")} fontSize={9} textAnchor="middle">R1={R1}k</text>
            <text x={136} y={64} fill={tc("#d97706")} fontSize={9} textAnchor="end">R2={R2}k</text>
            <text x={198} y={40} fill={tc("#0d9488")} fontSize={9} textAnchor="end">RL</text>
          </svg>
          <figcaption>המעגל המקורי</figcaption>
        </figure>
        <span className="eq-sign">≡</span>
        <figure>
          <svg viewBox="0 0 200 120">
            <path d="M30 95 V20 H80 M120 20 H170 V45 M170 75 V95 H30" fill="none" stroke={tc("#64748b")} strokeWidth={2} />
            <circle cx={30} cy={58} r={12} fill={tc("#f1f5f9")} stroke={tc("#3b5bdb")} strokeWidth={2} />
            <rect x={80} y={13} width={40} height={14} rx={3} fill={tc("#f1f5f9")} stroke={tc("#d97706")} strokeWidth={2} />
            <rect x={163} y={45} width={14} height={30} rx={3} fill={tc("#f1f5f9")} stroke={tc("#0d9488")} strokeWidth={2} />
            <text x={30} y={62} fill={tc("#3b5bdb")} fontSize={8.5} textAnchor="middle">{num(Vth, 1)}V</text>
            <text x={100} y={10} fill={tc("#d97706")} fontSize={9} textAnchor="middle">Rth={num(Rth, 2)}k</text>
            <text x={190} y={64} fill={tc("#0d9488")} fontSize={9}>RL</text>
          </svg>
          <figcaption>השקול של תבנין — אותו מתח ואותו זרם בעומס</figcaption>
        </figure>
      </div>
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="מקור `V_s`" value={Vs} min={1} max={24} step={0.5} onChange={setVs} fmt={(x) => `${x} V`} />
      <Slider label="`R1`" value={R1} min={0.5} max={20} step={0.5} onChange={setR1} fmt={(x) => `${x} kΩ`} />
      <Slider label="`R2`" value={R2} min={0.5} max={20} step={0.5} onChange={setR2} fmt={(x) => `${x} kΩ`} />
      <Slider label="עומס `R_L`" value={RL} min={0.1} max={100} log onChange={setRL} fmt={(x) => si(x * 1000, "Ω")} />
      <div className="readouts">
        <Stat k="`V_th = V_s·R2/(R1+R2)`" v={`${num(Vth)} V`} />
        <Stat k="`R_th = R1 ∥ R2`" v={`${num(Rth)} kΩ`} />
        <Stat k="מתח על העומס" v={`${num(VL)} V`} />
        <Stat k="זרם בעומס" v={`${num(IL)} mA`} />
        <Stat k="הספק בעומס" v={`${num(PL)} mW`} tone={Math.abs(RL - Rth) / Rth < 0.15 ? "good" : undefined} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Op-amp configurations
// ---------------------------------------------------------------------------
type OpCfg = "inv" | "noninv" | "follower" | "comp";

export function OpAmpSim() {
  const [cfg, setCfg] = useState<OpCfg>("inv");
  const [Rin, setRin] = useState(10);
  const [Rf, setRf] = useState(47);
  const [amp, setAmp] = useState(1);
  const [Vcc, setVcc] = useState(12);
  const [ref0, setRef0] = useState(0.3);
  const rail = Vcc - 1;
  const gain = cfg === "inv" ? -Rf / Rin : cfg === "noninv" ? 1 + Rf / Rin : cfg === "follower" ? 1 : NaN;
  const out = (vin: number) => {
    if (cfg === "comp") return vin > ref0 ? rail : -rail;
    return Math.max(-rail, Math.min(rail, gain * vin));
  };
  const peak = Math.abs(gain * amp);
  const clipping = cfg !== "comp" && peak > rail;

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 44, y: 14, w: w - 60, h: h - 46 };
      const X: Range = [0, 2];
      const Y: Range = [-Vcc - 1, Vcc + 1];
      frame(ctx, b, X, Y, { xt: [0, 0.5, 1, 1.5, 2], yt: [-Vcc, -Vcc / 2, 0, Vcc / 2, Vcc], fy: (v) => `${num(v, 0)}V`, xl: "מחזורים" });
      hline(ctx, b, Y, rail, tc("rgba(225,29,72,.5)"), "רוויה");
      hline(ctx, b, Y, -rail, tc("rgba(225,29,72,.5)"));
      if (cfg === "comp") hline(ctx, b, Y, ref0, tc("rgba(217,119,6,.6)"), "סף");
      curve(ctx, b, X, Y, (x) => amp * Math.sin(2 * Math.PI * x), C.a, { w: 2 });
      curve(ctx, b, X, Y, (x) => out(amp * Math.sin(2 * Math.PI * x)), C.b, { w: 2.6, n: 800 });
    },
    [cfg, Rin, Rf, amp, Vcc, ref0],
  );

  return (
    <div className="sim">
      <Seg
        value={cfg}
        onChange={setCfg}
        options={[
          ["inv", "מגבר מהפך"],
          ["noninv", "מגבר לא מהפך"],
          ["follower", "עוקב מתח"],
          ["comp", "משווה"],
        ]}
      />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, "כניסה"], [C.b, "יציאה"]]} />
      {(cfg === "inv" || cfg === "noninv") && (
        <>
          <Slider label="`R_in`" value={Rin} min={1} max={100} step={1} onChange={setRin} fmt={(x) => `${x} kΩ`} />
          <Slider label="`R_f` (משוב)" value={Rf} min={1} max={220} step={1} onChange={setRf} fmt={(x) => `${x} kΩ`} />
        </>
      )}
      {cfg === "comp" && <Slider label="מתח סף" value={ref0} min={-2} max={2} step={0.05} onChange={setRef0} fmt={(x) => `${x.toFixed(2)} V`} />}
      <Slider label="משרעת הכניסה" value={amp} min={0.05} max={5} step={0.05} onChange={setAmp} fmt={(x) => `${x.toFixed(2)} V`} />
      <Slider label="ספק `±V_cc`" value={Vcc} min={3} max={15} step={0.5} onChange={setVcc} fmt={(x) => `±${x} V`} />
      <div className="readouts">
        <Stat k="הגבר" v={cfg === "comp" ? "״אינסופי״ (בלי משוב)" : `${num(gain, 2)} (${num(20 * Math.log10(Math.abs(gain)), 1)} dB)`} />
        <Stat k="שיא היציאה" v={cfg === "comp" ? `±${rail} V` : `${num(Math.min(peak, rail), 2)} V`} />
        <Stat k="מצב" v={clipping ? "קיטוע — היציאה ״נתקעת״ בספק" : cfg === "comp" ? "היציאה קופצת בין הספקים" : "לינארי"} tone={clipping ? "bad" : "good"} />
        {cfg !== "comp" && (
          <Stat
            k="מתח בין הכניסות"
            v={clipping ? "לא אפס! ברוויה המשוב נשבר, והקצר הווירטואלי לא מתקיים" : "≈ 0 (קצר וירטואלי)"}
            tone={clipping ? "bad" : undefined}
          />
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Convolution
// ---------------------------------------------------------------------------
type XSig = "pulse" | "step" | "two";
type HSig = "rc" | "avg" | "echo";
const DT = 0.01;
const T0 = -1;
const T1 = 7;

const xOf = (k: XSig) => (t: number) =>
  k === "pulse" ? (t >= 0 && t < 1 ? 1 : 0) : k === "step" ? (t >= 0 ? 1 : 0) : (t >= 0 && t < 0.6) || (t >= 2 && t < 2.6) ? 1 : 0;
const hOf = (k: HSig) => (t: number) =>
  t < 0 ? 0 : k === "rc" ? Math.exp(-t / 0.7) / 0.7 : k === "avg" ? (t < 1.5 ? 1 / 1.5 : 0) : Math.abs(t) < DT / 2 || Math.abs(t - 1.5) < DT / 2 ? (t < 1 ? 1 : 0.6) / DT : 0;

export function ConvolutionSim() {
  const [xs, setXs] = useState<XSig>("pulse");
  const [hs, setHs] = useState<HSig>("rc");
  const [t, setT] = useState(1.5);
  const x = xOf(xs);
  const hf = hOf(hs);

  const y = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; T0 + i * DT <= T1; i++) {
      const ti = T0 + i * DT;
      let s = 0;
      for (let tau = T0; tau <= T1; tau += DT) s += x(tau) * hf(ti - tau) * DT;
      out.push(s);
    }
    return out;
  }, [xs, hs]);
  const yAt = (tt: number) => y[Math.max(0, Math.min(y.length - 1, Math.round((tt - T0) / DT)))];
  const ymax = Math.max(1.05, ...y) * 1.1;

  const ref = useCanvas(
    (ctx, w, h) => {
      const X: Range = [T0, T1];
      const b1: Box = { x: 40, y: 14, w: w - 56, h: h * 0.5 - 34 };
      const hmax = hs === "echo" ? 1.3 : hs === "rc" ? 1 / 0.7 : 1;
      const Y1: Range = [0, Math.max(1.1, hmax * 1.1)];
      frame(ctx, b1, X, Y1, { xt: [-1, 0, 1, 2, 3, 4, 5, 6, 7], yt: [0, 1], xl: "τ" });
      // product area
      ctx.fillStyle = tc("rgba(217,119,6,.28)");
      for (let tau = T0; tau <= T1; tau += DT) {
        const v = x(tau) * (hs === "echo" ? 0 : hf(t - tau));
        if (v > 0) ctx.fillRect(mapX(b1, X, tau), mapY(b1, Y1, v), Math.max(1, (DT / (T1 - T0)) * b1.w + 0.5), mapY(b1, Y1, 0) - mapY(b1, Y1, v));
      }
      curve(ctx, b1, X, Y1, x, C.a, { w: 2.2, n: 800 });
      if (hs === "echo") {
        for (const [d, a] of [[0, 1], [1.5, 0.6]] as [number, number][]) {
          const px = mapX(b1, X, t - d);
          ctx.strokeStyle = C.d;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(px, mapY(b1, Y1, 0));
          ctx.lineTo(px, mapY(b1, Y1, a));
          ctx.stroke();
          dot(ctx, px, mapY(b1, Y1, a), C.d, 4);
        }
      } else {
        curve(ctx, b1, X, Y1, (tau) => hf(t - tau), C.d, { w: 2.2, n: 800 });
      }
      vline(ctx, b1, X, t, tc("rgba(15,23,42,.5)"), "t");

      const b2: Box = { x: 40, y: h * 0.5 + 18, w: w - 56, h: h * 0.5 - 52 };
      const Y2: Range = [0, ymax];
      frame(ctx, b2, X, Y2, { xt: [-1, 0, 1, 2, 3, 4, 5, 6, 7], yt: [0, 1], xl: "t", yl: "y(t) = השטח המשותף" });
      curve(ctx, b2, X, Y2, (tt) => yAt(tt), tc("rgba(13,148,136,.25)"), { w: 1.6 });
      curve(ctx, subBox(b2, X, T0, Math.max(T0 + 1e-6, t)), [T0, Math.max(T0 + 1e-6, t)], Y2, (tt) => yAt(tt), C.b, { w: 2.6, n: Math.max(20, Math.round(((t - T0) / (T1 - T0)) * 600)) });
      dot(ctx, mapX(b2, X, t), mapY(b2, Y2, yAt(t)), C.c, 6);
    },
    [xs, hs, t, y],
  );

  return (
    <div className="sim">
      <div className="sim-row">
        <Seg value={xs} onChange={setXs} options={[["pulse", "x: פולס"], ["step", "x: מדרגה"], ["two", "x: שני פולסים"]]} />
        <Seg value={hs} onChange={setHs} options={[["rc", "h: RC"], ["avg", "h: ממוצע נע"], ["echo", "h: הד"]]} />
      </div>
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend items={[[C.a, "x(τ) — הכניסה"], [C.d, "h(t−τ) — התגובה, הפוכה ומוזזת"], [tc("rgba(217,119,6,.6)"), "המכפלה (השטח = y(t))"]]} />
      <Slider label="הזזה `t`" value={t} min={-1} max={7} step={0.02} onChange={setT} fmt={(v) => v.toFixed(2)} />
      <div className="readouts">
        <Stat k="`y(t) = ∫x(τ)·h(t−τ)dτ`" v={num(yAt(t), 3)} />
        <Stat k="מה המערכת עושה" v={hs === "rc" ? "מחליקה (מסנן מעביר נמוכים)" : hs === "avg" ? "ממצעת על חלון של 1.5" : "מוסיפה עותק מאוחר ומוחלש"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Number representations
// ---------------------------------------------------------------------------
export function NumbersSim() {
  const [mode, setMode] = useState<"int" | "float">("int");
  const [bits, setBits] = useState([0, 1, 1, 0, 1, 0, 0, 1]); // MSB first
  const [input, setInput] = useState("0.1");

  const u = bits.reduce((a, b) => a * 2 + b, 0);
  const s = u >= 128 ? u - 256 : u;
  const sm = (bits[0] ? -1 : 1) * (u & 127);
  const setFrom = (v: number) => setBits(Array.from({ length: 8 }, (_, i) => ((v & 255) >> (7 - i)) & 1));

  const val = Number(input);
  const valid = input.trim() !== "" && Number.isFinite(val);
  const buf = new DataView(new ArrayBuffer(4));
  buf.setFloat32(0, valid ? val : 0);
  const word = buf.getUint32(0);
  const fbits = Array.from({ length: 32 }, (_, i) => (word >>> (31 - i)) & 1);
  const exp = (word >>> 23) & 255;
  const mant = word & 0x7fffff;
  const stored = buf.getFloat32(0);
  const err = valid ? stored - val : 0;

  return (
    <div className="sim">
      <Seg value={mode} onChange={setMode} options={[["int", "שלמים — 8 ביט"], ["float", "נקודה צפה — 32 ביט"]]} />
      {mode === "int" ? (
        <>
          <div className="bitrow" dir="ltr">
            {bits.map((b, i) => (
              <button key={i} type="button" className={"bit " + (b ? "on" : "")} onClick={() => setBits(bits.map((v, j) => (j === i ? 1 - v : v)))}>
                {b}
                <small>{i === 0 ? "−128 / סימן" : 2 ** (7 - i)}</small>
              </button>
            ))}
          </div>
          <div className="sim-row">
            <button type="button" className="btn" onClick={() => setFrom(u + 1)}>
              +1
            </button>
            <button type="button" className="btn" onClick={() => setFrom(-s)}>
              הפוך סימן (‎~x + 1)
            </button>
            <button type="button" className="btn" onClick={() => setFrom(127)}>
              127
            </button>
            <button type="button" className="btn" onClick={() => setFrom(128)}>
              −128
            </button>
          </div>
          <div className="readouts">
            <Stat k="ללא סימן (unsigned)" v={u} />
            <Stat k="משלים ל-2 (signed)" v={s} tone={s < 0 ? "warn" : undefined} />
            <Stat k="גודל וסימן" v={sm === 0 && bits[0] ? "−0 (!)" : sm} />
            <Stat k="הקסדצימלי" v={`0x${u.toString(16).toUpperCase().padStart(2, "0")}`} />
          </div>
          <p className="sim-note">נסה: 127 ועוד 1. ב-unsigned זה 128, אבל במשלים ל-2 זה קופץ ל-−128 — גלישה. ושים לב ש״גודל וסימן״ מבזבז ייצוג על −0.</p>
        </>
      ) : (
        <>
          <div className="sim-row">
            <input className="num-in" dir="ltr" value={input} onChange={(e) => setInput(e.target.value)} />
            {["0.1", "0.5", "1/3", "16777217", "1e-45", "3.4e38"].map((v) => (
              <button key={v} type="button" className="btn" onClick={() => setInput(v === "1/3" ? String(1 / 3) : v)}>
                {v}
              </button>
            ))}
          </div>
          <div className="floatbits" dir="ltr">
            {fbits.map((b, i) => (
              <span key={i} className={i === 0 ? "sgn" : i <= 8 ? "exp" : "man"}>
                {b}
              </span>
            ))}
          </div>
          <Legend items={[[C.d, "סימן (1)"], [C.c, "מעריך (8)"], [C.a, "מנטיסה (23)"]]} />
          <div className="readouts">
            <Stat
              k="מעריך"
              v={exp === 255 ? "255 — ערך מיוחד" : exp === 0 ? (mant ? "0 — תת-נורמלי: 2⁻¹²⁶, בלי ה-1 החבוי" : "0 — אפס") : `${exp} − 127 = ${exp - 127}`}
            />
            <Stat
              k="מנטיסה"
              v={exp === 255 ? (mant ? "NaN" : "∞ — גלישה") : `${exp === 0 ? "0" : "1"}.${mant.toString(2).padStart(23, "0").replace(/0+$/, "") || "0"}₂`}
              tone={exp === 255 || exp === 0 ? "warn" : undefined}
            />
            <Stat k="הערך שנשמר בפועל" v={valid ? stored.toPrecision(17) : "—"} />
            <Stat k="שגיאת עיגול" v={valid ? (err === 0 ? "0 — מיוצג בדיוק" : err.toExponential(3)) : "—"} tone={err === 0 ? "good" : "warn"} />
          </div>
          <p className="sim-note">0.1 לא מיוצג בדיוק — כמו ש-1/3 לא נכתב בדיוק בעשרוני. 16,777,217 (‎2²⁴+1) כבר לא נכנס ב-24 ביטים של דיוק.</p>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sorting
// ---------------------------------------------------------------------------
type Algo = "bubble" | "insertion" | "merge" | "quick";
interface Frame {
  a: number[];
  hi: number[];
  cmp: number;
  wr: number;
}

function* run(algo: Algo, input: number[]): Generator<Frame> {
  const a = [...input];
  let cmp = 0;
  let wr = 0;
  const f = (hi: number[]): Frame => ({ a: [...a], hi, cmp, wr });
  if (algo === "bubble") {
    for (let i = 0; i < a.length; i++)
      for (let j = 0; j < a.length - 1 - i; j++) {
        cmp++;
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          wr += 2;
        }
        yield f([j, j + 1]);
      }
  } else if (algo === "insertion") {
    for (let i = 1; i < a.length; i++) {
      let j = i;
      while (j > 0) {
        cmp++;
        yield f([j - 1, j]);
        if (a[j - 1] <= a[j]) break;
        [a[j - 1], a[j]] = [a[j], a[j - 1]];
        wr += 2;
        j--;
      }
    }
  } else if (algo === "merge") {
    function* ms(lo: number, hi: number): Generator<Frame> {
      if (hi - lo < 2) return;
      const mid = (lo + hi) >> 1;
      yield* ms(lo, mid);
      yield* ms(mid, hi);
      const left = a.slice(lo, mid);
      const right = a.slice(mid, hi);
      let i = 0;
      let j = 0;
      let k = lo;
      while (i < left.length && j < right.length) {
        cmp++;
        a[k++] = left[i] <= right[j] ? left[i++] : right[j++];
        wr++;
        yield f([k - 1]);
      }
      while (i < left.length) {
        a[k++] = left[i++];
        wr++;
        yield f([k - 1]);
      }
      while (j < right.length) {
        a[k++] = right[j++];
        wr++;
        yield f([k - 1]);
      }
    }
    yield* ms(0, a.length);
  } else {
    function* qs(lo: number, hi: number): Generator<Frame> {
      if (lo >= hi) return;
      const p = a[hi];
      let i = lo;
      for (let j = lo; j < hi; j++) {
        cmp++;
        yield f([j, hi]);
        if (a[j] < p) {
          [a[i], a[j]] = [a[j], a[i]];
          wr += 2;
          i++;
        }
      }
      [a[i], a[hi]] = [a[hi], a[i]];
      wr += 2;
      yield f([i]);
      yield* qs(lo, i - 1);
      yield* qs(i + 1, hi);
    }
    yield* qs(0, a.length - 1);
  }
  yield f([]);
}

const ALGO_LABEL: Record<Algo, string> = { bubble: "בועות", insertion: "הכנסה", merge: "מיזוג", quick: "מהיר (Quick)" };

function makeData(kind: "random" | "nearly" | "reversed", n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i + 1);
  if (kind === "reversed") return a.reverse();
  if (kind === "nearly") {
    for (let k = 0; k < 2; k++) {
      const i = Math.floor(Math.random() * (n - 1));
      [a[i], a[i + 1]] = [a[i + 1], a[i]];
    }
    return a;
  }
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function SortSim() {
  const [algo, setAlgo] = useState<Algo>("bubble");
  const [kind, setKind] = useState<"random" | "nearly" | "reversed">("random");
  const [n, setN] = useState(24);
  const [data, setData] = useState(() => makeData("random", 24));
  const [frame, setFrame] = useState<Frame>({ a: data, hi: [], cmp: 0, wr: 0 });
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(30);
  const [results, setResults] = useState<Partial<Record<Algo, number>>>({});
  const gen = useRef<Generator<Frame> | null>(null);
  const lastFrame = useRef<Frame | null>(null);
  const finished = useRef(false);

  const reset = (d = data, a = algo) => {
    gen.current = run(a, d);
    lastFrame.current = null;
    finished.current = false;
    setFrame({ a: d, hi: [], cmp: 0, wr: 0 });
    setPlaying(false);
  };
  useEffect(() => reset(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const step = (k: number) => {
    if (!gen.current || finished.current) return;
    let last: Frame | null = null;
    for (let i = 0; i < k; i++) {
      const r = gen.current.next();
      if (r.done) {
        finished.current = true;
        break;
      }
      last = r.value;
    }
    if (last) lastFrame.current = last;
    const final = lastFrame.current;
    if (finished.current) {
      setPlaying(false);
      // The generator may finish on a step that yields nothing new — use the last frame we saw.
      if (final) {
        setFrame({ ...final, hi: [] });
        setResults((m) => ({ ...m, [algo]: final.cmp }));
      }
    } else if (last) setFrame(last);
  };

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => step(Math.max(1, Math.round(speed / 10))), 30);
    return () => clearInterval(id);
  });

  const ref = useCanvas(
    (ctx, w, h) => {
      const bw = (w - 20) / frame.a.length;
      frame.a.forEach((v, i) => {
        const bh = (v / frame.a.length) * (h - 24);
        ctx.fillStyle = frame.hi.includes(i) ? C.c : finished.current ? C.good : C.a;
        ctx.fillRect(10 + i * bw + 1, h - 10 - bh, Math.max(1, bw - 2), bh);
      });
    },
    [frame],
  );

  const nlogn = Math.round(n * Math.log2(n));
  return (
    <div className="sim">
      <Seg
        value={algo}
        onChange={(v) => {
          setAlgo(v);
          reset(data, v);
        }}
        options={(Object.keys(ALGO_LABEL) as Algo[]).map((k) => [k, ALGO_LABEL[k]] as [Algo, string])}
      />
      <canvas ref={ref} className="cv" dir="ltr" />
      <div className="sim-row">
        <button type="button" className="btn primary" onClick={() => (finished.current ? reset() : setPlaying(!playing))}>
          {finished.current ? "↺ שוב" : playing ? "⏸ עצור" : "▶ הפעל"}
        </button>
        <button type="button" className="btn" disabled={playing} onClick={() => step(1)}>
          צעד אחד
        </button>
        <Seg
          value={kind}
          onChange={(v) => {
            setKind(v);
            const d = makeData(v, n);
            setData(d);
            setResults({});
            reset(d);
          }}
          options={[
            ["random", "אקראי"],
            ["nearly", "כמעט ממוין"],
            ["reversed", "הפוך"],
          ]}
        />
      </div>
      <Slider
        label="גודל המערך `n`"
        value={n}
        min={8}
        max={64}
        step={4}
        onChange={(v) => {
          setN(v);
          const d = makeData(kind, v);
          setData(d);
          setResults({});
          reset(d);
        }}
      />
      <Slider label="מהירות" value={speed} min={10} max={200} step={10} onChange={setSpeed} />
      <div className="readouts">
        <Stat k="השוואות" v={frame.cmp} />
        <Stat k="כתיבות למערך" v={frame.wr} />
        <Stat k="`n²/2`" v={Math.round((n * n) / 2)} />
        <Stat k="`n·log₂n`" v={nlogn} />
      </div>
      {Object.keys(results).length > 0 && (
        <div className="readouts">
          {(Object.keys(ALGO_LABEL) as Algo[])
            .filter((k) => results[k] !== undefined)
            .map((k) => (
              <Stat key={k} k={`${ALGO_LABEL[k]} — השוואות על אותו מערך`} v={results[k]} tone={results[k]! <= nlogn * 1.3 ? "good" : "warn"} />
            ))}
        </div>
      )}
    </div>
  );
}
