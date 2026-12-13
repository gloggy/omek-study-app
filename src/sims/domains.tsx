import { useMemo, useState } from "react";
import { C, curve, frame, hline, mapX, mapY, text, useCanvas, vline, type Box, type Range } from "../lib/canvas";
import { Legend, Seg, Slider, Stat, num } from "./ui";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------------------
// Cruise control: open loop vs P vs PI, with a hill at t = 30 s
// ---------------------------------------------------------------------------
type Ctl = "open" | "p" | "pi";
const TAU = 8; // s
const GAIN = 200; // km/h at full throttle
const HILL = 25; // km/h lost on the hill at constant throttle
const TEND = 70;
const DTS = 0.05;

function simulate(ctl: Ctl, kp: number, ki: number, target: number) {
  let v = 60;
  let integ = 0;
  const vs: number[] = [];
  const us: number[] = [];
  for (let t = 0; t <= TEND; t += DTS) {
    const d = t >= 30 ? HILL : 0;
    const e = target - v;
    let u: number;
    if (ctl === "open") u = target / GAIN;
    else {
      const raw = kp * e + (ctl === "pi" ? ki * integ : 0);
      u = Math.max(0, Math.min(1, raw));
      // anti-windup: only integrate while the throttle is not pinned
      if (ctl === "pi" && raw === u) integ += e * DTS;
    }
    v += ((-v + GAIN * u - d) / TAU) * DTS;
    vs.push(v);
    us.push(u);
  }
  return { vs, us };
}

export function CruiseSim() {
  const [ctl, setCtl] = useState<Ctl>("pi");
  const [kp, setKp] = useState(0.05);
  const [ki, setKi] = useState(0.01);
  const target = 90;
  const { vs, us } = useMemo(() => simulate(ctl, kp, ki, target), [ctl, kp, ki]);
  const at = (t: number) => vs[Math.min(vs.length - 1, Math.round(t / DTS))];
  const peak = Math.max(...vs.slice(0, Math.round(29 / DTS)));
  const overshoot = Math.max(0, peak - target);
  const ssFlat = at(29);
  const ssHill = at(TEND);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b1: Box = { x: 46, y: 14, w: w - 62, h: h * 0.62 - 30 };
      const X: Range = [0, TEND];
      const Y: Range = [40, 130];
      frame(ctx, b1, X, Y, { xt: [0, 10, 20, 30, 40, 50, 60, 70], yt: [50, 70, 90, 110, 130], fy: (v) => `${v}`, yl: "מהירות [קמ״ש]" });
      ctx.fillStyle = tc("rgba(100,116,139,.10)");
      ctx.fillRect(mapX(b1, X, 30), b1.y, mapX(b1, X, TEND) - mapX(b1, X, 30), b1.h);
      text(ctx, "עלייה ⛰", mapX(b1, X, 50), b1.y + 14, C.text, "center");
      hline(ctx, b1, Y, target, tc("rgba(22,163,74,.7)"), "יעד 90");
      curve(ctx, b1, X, Y, (t) => at(t), C.a, { w: 2.6, n: 700 });
      const b2: Box = { x: 46, y: h * 0.62 + 10, w: w - 62, h: h * 0.38 - 40 };
      const U: Range = [0, 1.05];
      frame(ctx, b2, X, U, { xt: [0, 10, 20, 30, 40, 50, 60, 70], yt: [0, 0.5, 1], fy: (v) => `${Math.round(v * 100)}%`, xl: "t [s]", yl: "דוושת גז" });
      curve(ctx, b2, X, U, (t) => us[Math.min(us.length - 1, Math.round(t / DTS))], C.c, { w: 2, n: 700 });
      vline(ctx, b2, X, 30, tc("rgba(15,23,42,.25)"));
    },
    [vs, us],
  );

  return (
    <div className="sim">
      <Seg
        value={ctl}
        onChange={setCtl}
        options={[
          ["open", "בלי משוב (גז קבוע)"],
          ["p", "בקר P"],
          ["pi", "בקר PI"],
        ]}
      />
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend items={[[C.a, "מהירות הרכב"], [C.c, "כמה הבקר לוחץ על הגז"]]} />
      {ctl !== "open" && <Slider label="הגבר יחסי `K_p`" value={kp} min={0.005} max={0.3} step={0.005} onChange={setKp} fmt={(x) => x.toFixed(3)} />}
      {ctl === "pi" && <Slider label="הגבר אינטגרלי `K_i`" value={ki} min={0} max={0.06} step={0.001} onChange={setKi} fmt={(x) => x.toFixed(3)} />}
      <div className="readouts">
        <Stat k="מהירות לפני העלייה" v={`${num(ssFlat, 1)} קמ״ש`} tone={Math.abs(ssFlat - target) < 1 ? "good" : "warn"} />
        <Stat k="מהירות בסוף העלייה" v={`${num(ssHill, 1)} קמ״ש`} tone={Math.abs(ssHill - target) < 1 ? "good" : "bad"} />
        <Stat k="חריגת יתר" v={`${num(overshoot, 1)} קמ״ש`} tone={overshoot > 5 ? "warn" : undefined} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Thin lens ray tracing
// ---------------------------------------------------------------------------
export function LensSim() {
  const [f0, setF] = useState(15); // cm
  const [kind, setKind] = useState<"conv" | "div">("conv");
  const [d0, setD] = useState(40); // cm
  const [ho] = useState(6); // cm
  const f = kind === "conv" ? f0 : -f0;
  const di = Math.abs(d0 - f) < 1e-6 ? Infinity : (d0 * f) / (d0 - f);
  const M = Number.isFinite(di) ? -di / d0 : Infinity;
  const hi = M * ho;
  const real = Number.isFinite(di) && di > 0;

  const ref = useCanvas(
    (ctx, w, h) => {
      const X: Range = [-80, 80];
      const Y: Range = [-22, 22];
      const b: Box = { x: 10, y: 10, w: w - 20, h: h - 20 };
      const px = (x: number) => mapX(b, X, x);
      const py = (y: number) => mapY(b, Y, y);
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px(-80), py(0));
      ctx.lineTo(px(80), py(0));
      ctx.stroke();
      // lens
      ctx.strokeStyle = C.water;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px(0), py(-19));
      ctx.lineTo(px(0), py(19));
      ctx.stroke();
      const tip = (y: number, up: boolean) => {
        const s = kind === "conv" ? (up ? -1 : 1) : up ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(px(-1.6), py(y + s * 1.8));
        ctx.lineTo(px(0), py(y));
        ctx.lineTo(px(1.6), py(y + s * 1.8));
        ctx.stroke();
      };
      tip(19, true);
      tip(-19, false);
      for (const s of [-1, 1]) {
        ctx.fillStyle = C.c;
        ctx.beginPath();
        ctx.arc(px(s * f0), py(0), 3.5, 0, Math.PI * 2);
        ctx.fill();
        text(ctx, s * f0 < 0 ? "F" : "F′", px(s * f0), py(0) + 16, C.c, "center");
      }
      // object
      const arrow = (x: number, y: number, color: string, dash = false) => {
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 3;
        ctx.setLineDash(dash ? [5, 4] : []);
        ctx.beginPath();
        ctx.moveTo(px(x), py(0));
        ctx.lineTo(px(x), py(y));
        ctx.stroke();
        ctx.setLineDash([]);
        const dir = y >= 0 ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(px(x), py(y));
        ctx.lineTo(px(x) - 6, py(y) - dir * 9);
        ctx.lineTo(px(x) + 6, py(y) - dir * 9);
        ctx.closePath();
        ctx.fill();
      };
      arrow(-d0, ho, C.good);
      // rays: through the centre, parallel → through F′, through F → parallel
      const ray = (pts: [number, number][], color: string, dash = false) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.setLineDash(dash ? [4, 4] : []);
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))));
        ctx.stroke();
        ctx.setLineDash([]);
      };
      const ext = (x0: number, y0: number, slope: number, x1: number): [number, number] => [x1, y0 + slope * (x1 - x0)];
      // 1) through centre
      const s1 = -ho / d0; // slope from object top through (0,0)
      ray([[-d0, ho], ext(0, 0, s1, 80)], C.a);
      // 2) parallel, then towards / away from F′
      const s2 = -ho / f;
      ray([[-d0, ho], [0, ho], ext(0, ho, s2, 80)], C.d);
      // 3) toward F, then parallel
      const s3 = ho / (f - d0) ; // line from (-d0, ho) through (-f, 0)
      const yAtLens = ho + s3 * d0;
      if (Math.abs(f - d0) > 0.5 && Math.abs(yAtLens) < 40) ray([[-d0, ho], [0, yAtLens], [80, yAtLens]], C.e);
      // virtual extensions
      if (!real && Number.isFinite(di)) {
        ray([[0, 0], ext(0, 0, s1, Math.max(-80, di))], tc("rgba(59,91,219,.5)"), true);
        ray([[0, ho], ext(0, ho, s2, Math.max(-80, di))], tc("rgba(225,29,72,.5)"), true);
      }
      if (Number.isFinite(di) && Math.abs(di) < 80 && Math.abs(hi) < 22) arrow(di, hi, real ? C.b : tc("rgba(13,148,136,.7)"), !real);
      text(ctx, "עצם", px(-d0), py(ho) - 12, C.good, "center");
      if (Number.isFinite(di) && Math.abs(di) < 80) text(ctx, real ? "תמונה ממשית" : "תמונה מדומה", px(di), py(hi) + (hi >= 0 ? -12 : 22), C.b, "center");
    },
    [f0, kind, d0],
  );

  return (
    <div className="sim">
      <Seg value={kind} onChange={setKind} options={[["conv", "עדשה מרכזת"], ["div", "עדשה מפזרת"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, "קרן דרך המרכז"], [C.d, "קרן מקבילה"], [C.e, "קרן דרך המוקד"]]} />
      <Slider label="מרחק העצם מהעדשה" value={d0} min={3} max={75} step={0.5} onChange={setD} fmt={(x) => `${x} cm`} />
      <Slider label="אורך מוקד `f`" value={f0} min={5} max={30} step={0.5} onChange={setF} fmt={(x) => `${x} cm`} />
      <div className="readouts">
        <Stat k="מרחק התמונה `1/f = 1/d_o + 1/d_i`" v={Number.isFinite(di) ? `${num(di, 1)} cm` : "∞ (הקרניים יוצאות מקבילות)"} />
        <Stat k="הגדלה `M = −d_i/d_o`" v={Number.isFinite(M) ? num(M, 2) : "∞"} />
        <Stat k="סוג התמונה" v={!Number.isFinite(di) ? "אין תמונה" : `${real ? "ממשית" : "מדומה"}, ${M < 0 ? "הפוכה" : "ישרה"}, ${Math.abs(M) > 1 ? "מוגדלת" : "מוקטנת"}`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Semiconductor: doping, temperature, carriers and the Fermi level
// ---------------------------------------------------------------------------
const KB = 8.617e-5; // eV/K
const EG = 1.12; // eV, silicon
const NI300 = 1.0e10; // cm^-3

export function SemiSim() {
  const [type, setType] = useState<"i" | "n" | "p">("n");
  const [logN, setLogN] = useState(15);
  const [T, setT] = useState(300);
  const ni = NI300 * Math.pow(T / 300, 1.5) * Math.exp((-EG / (2 * KB)) * (1 / T - 1 / 300));
  const N = type === "i" ? 0 : 10 ** logN;
  const maj = N / 2 + Math.sqrt((N / 2) ** 2 + ni * ni);
  const min = (ni * ni) / maj;
  const n = type === "p" ? min : maj;
  const p = type === "p" ? maj : min;
  const efi = KB * T * Math.log(n / ni); // Ef − Ei, eV
  const sigma = 1.602e-19 * (n * 1350 + p * 480); // S/cm
  const rho = 1 / sigma;
  const intrinsicLike = type !== "i" && ni > 0.3 * N;

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = 40;
      const bot = h - 40;
      const yE = (e: number) => bot - ((e + 0.2) / (EG + 0.4)) * (bot - top);
      const x0 = 30;
      const x1 = w - 30;
      ctx.fillStyle = tc("rgba(59,91,219,.14)");
      ctx.fillRect(x0, top - 20, x1 - x0, yE(EG) - top + 20);
      ctx.fillStyle = tc("rgba(225,29,72,.14)");
      ctx.fillRect(x0, yE(0), x1 - x0, bot + 20 - yE(0));
      ctx.lineWidth = 2;
      ctx.strokeStyle = C.a;
      ctx.beginPath();
      ctx.moveTo(x0, yE(EG));
      ctx.lineTo(x1, yE(EG));
      ctx.stroke();
      ctx.strokeStyle = C.d;
      ctx.beginPath();
      ctx.moveTo(x0, yE(0));
      ctx.lineTo(x1, yE(0));
      ctx.stroke();
      text(ctx, "פס ההולכה E_c", x1 - 4, yE(EG) - 6, C.a, "right");
      text(ctx, "פס הערכיות E_v", x1 - 4, yE(0) + 16, C.d, "right");
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = tc("rgba(15,23,42,.35)");
      ctx.beginPath();
      ctx.moveTo(x0, yE(EG / 2));
      ctx.lineTo(x1, yE(EG / 2));
      ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, "E_i", x0 + 4, yE(EG / 2) - 6, C.text);
      const ef = Math.max(-0.15, Math.min(EG + 0.15, EG / 2 + efi));
      ctx.strokeStyle = C.c;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x0, yE(ef));
      ctx.lineTo(x1, yE(ef));
      ctx.stroke();
      text(ctx, "רמת פרמי E_F", x0 + 4, yE(ef) + (efi >= 0 ? 16 : -8), C.c);
      // carriers: count ~ log10 of the concentration
      const count = (c: number) => Math.max(0, Math.min(40, Math.round((Math.log10(Math.max(c, 1)) - 4) * 3)));
      const ne = count(n);
      const nh = count(p);
      for (let i = 0; i < ne; i++) {
        ctx.fillStyle = C.b;
        ctx.beginPath();
        ctx.arc(x0 + 20 + ((i * 53) % (x1 - x0 - 40)), yE(EG) - 8 - ((i * 7) % 14), 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < nh; i++) {
        ctx.strokeStyle = C.d;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x0 + 30 + ((i * 47) % (x1 - x0 - 50)), yE(0) + 8 + ((i * 5) % 14), 3.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      text(ctx, `E_g = ${EG} eV`, x0 + 4, yE(EG * 0.8), C.text);
    },
    [type, logN, T],
  );

  const fmtC = (v: number) => `${v.toExponential(1).replace("e+", "×10^").replace("e-", "×10^-")} cm⁻³`;
  return (
    <div className="sim">
      <Seg value={type} onChange={setType} options={[["i", "סיליקון טהור"], ["n", "סימום n (זרחן)"], ["p", "סימום p (בורון)"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.b, "אלקטרונים (סקאלה לוגריתמית)"], [C.d, "חורים"], [C.c, "רמת פרמי"]]} />
      {type !== "i" && <Slider label="ריכוז הסימום" value={logN} min={13} max={19} step={0.1} onChange={setLogN} fmt={(x) => `10^${x.toFixed(1)} cm⁻³`} />}
      <Slider label="טמפרטורה" value={T} min={200} max={650} step={5} onChange={setT} fmt={(x) => `${x} K (${x - 273}°C)`} />
      <div className="readouts">
        <Stat k="ריכוז עצמי `n_i`" v={fmtC(ni)} />
        <Stat k="אלקטרונים `n`" v={fmtC(n)} />
        <Stat k="חורים `p`" v={fmtC(p)} />
        <Stat k="`n·p = n_i²`" v="תמיד (בשיווי משקל)" />
        <Stat k="`E_F − E_i`" v={`${num(efi, 3)} eV`} />
        <Stat k="התנגדות סגולית" v={`${rho >= 1000 ? rho.toExponential(1) : num(rho, 3)} Ω·cm`} tone={intrinsicLike ? "warn" : undefined} />
      </div>
      {intrinsicLike && <p className="sim-note">בטמפרטורה הזו נשאים ״עצמיים״ שנוצרים מחום כבר מתחרים בסימום — ההתקן מאבד את ההתנהגות שתוכננה. זו הסיבה שלשבבי סיליקון יש טמפרטורת עבודה מקסימלית.</p>}
    </div>
  );
}
