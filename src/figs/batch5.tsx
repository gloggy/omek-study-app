import { Arrow, Box, K, Svg, T, Wire, plot } from "./kit";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------- 1st / 2nd order
export function FoStep() {
  const X0 = 40;
  const Y0 = 196;
  const W = 300;
  const H = 150;
  const tau = 0.2; // fraction of the width
  return (
    <Svg h={240}>
      <line x1={X0} y1={Y0} x2={X0 + W} y2={Y0} stroke={K.line} />
      <line x1={X0} y1={20} x2={X0} y2={Y0} stroke={K.line} />
      <line x1={X0} y1={Y0 - H} x2={X0 + W} y2={Y0 - H} stroke={K.dim} strokeDasharray="4 4" />
      <path d={plot(X0, Y0, W, (u) => H * (1 - Math.exp(-u / tau)))} fill="none" stroke={K.b} strokeWidth={2.6} />
      <line x1={X0} y1={Y0} x2={X0 + tau * W} y2={Y0 - H} stroke={K.c} strokeWidth={1.6} strokeDasharray="5 3" />
      {[1, 3, 5].map((k) => {
        const x = X0 + k * tau * W;
        const y = Y0 - H * (1 - Math.exp(-k));
        return (
          <g key={k}>
            <line x1={x} y1={Y0} x2={x} y2={y} stroke={K.dim} strokeDasharray="2 3" />
            <circle cx={x} cy={y} r={4} fill={K.c} />
            <T x={x} y={Y0 + 16} s={10.5} c={K.dim}>
              {k === 1 ? "τ" : `${k}τ`}
            </T>
            <T x={k === 5 ? x - 6 : x + 4} y={y + 16} s={10.5} c={K.c} a={k === 5 ? "right" : "left"} b>
              {["", "63%", "", "95%", "", "99%"][k]}
            </T>
          </g>
        );
      })}
      <T x={X0 + tau * W - 6} y={Y0 - H - 8} s={10} c={K.c} a="right">
        המשיק
      </T>
      <T x={X0 + W} y={Y0 - H - 8} s={10.5} c={K.dim} a="right">
        הערך הסופי K
      </T>
    </Svg>
  );
}

export function FoSpecs() {
  const X0 = 30;
  const Y0 = 200;
  const W = 310;
  const H = 120;
  const z = 0.35;
  const wn = 14;
  const wd = wn * Math.sqrt(1 - z * z);
  const y = (u: number) => 1 - Math.exp(-z * wn * u) * (Math.cos(wd * u) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * u));
  const tp = Math.PI / wd;
  const ymax = y(tp);
  return (
    <Svg h={240}>
      <line x1={X0} y1={Y0} x2={X0 + W} y2={Y0} stroke={K.line} />
      <line x1={X0} y1={20} x2={X0} y2={Y0} stroke={K.line} />
      <rect x={X0} y={Y0 - H * 1.02} width={W} height={H * 0.04} fill={tc("rgba(22,163,74,.15)")} />
      <line x1={X0} y1={Y0 - H} x2={X0 + W} y2={Y0 - H} stroke={K.dim} strokeDasharray="4 4" />
      <path d={plot(X0, Y0, W, (u) => H * y(u))} fill="none" stroke={K.a} strokeWidth={2.6} />
      <line x1={X0 + tp * W} y1={Y0 - H} x2={X0 + tp * W} y2={Y0 - H * ymax} stroke={K.d} strokeWidth={2} />
      <T x={X0 + tp * W + 6} y={Y0 - H * ymax + 4} s={10.5} c={K.d} a="left" b>
        {`חריגה ${Math.round((ymax - 1) * 100)}%`}
      </T>
      <line x1={X0 + tp * W} y1={Y0} x2={X0 + tp * W} y2={Y0 - H * ymax} stroke={K.dim} strokeDasharray="2 3" />
      <T x={X0 + tp * W} y={Y0 + 16} s={10} c={K.dim}>
        t_p
      </T>
      <line x1={X0 + 0.82 * W} y1={Y0} x2={X0 + 0.82 * W} y2={Y0 - H} stroke={K.g} strokeDasharray="2 3" />
      <T x={X0 + 0.82 * W} y={Y0 + 16} s={10} c={K.g}>
        t_s (‏±2%)
      </T>
      <Arrow x1={X0 + 0.02 * W} y1={Y0 + 30} x2={X0 + 0.14 * W} y2={Y0 + 30} c={K.c} w={1.2} head={5} both />
      <T x={X0 + 0.08 * W} y={Y0 + 26} s={10} c={K.c}>
        t_r
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- stability
export function DelayLoop() {
  return (
    <Svg h={200}>
      <circle cx={40} cy={70} r={13} fill={K.panel} stroke={K.line} strokeWidth={1.6} />
      <T x={40} y={75} s={13} b>
        Σ
      </T>
      <Arrow x1={53} y1={70} x2={82} y2={70} />
      <Box x={82} y={50} w={64} h={40} c={K.c} label="בקר K" s={12} />
      <Arrow x1={146} y1={70} x2={166} y2={70} />
      <Box x={166} y={50} w={74} h={40} c={K.d} label="השהיה" sub="e^(−sT)" s={12} />
      <Arrow x1={240} y1={70} x2={260} y2={70} />
      <Box x={260} y={50} w={74} h={40} c={K.a} label="מערכת" s={12} />
      <Wire d="M334 70 H350 V130 H40 V83" c={K.dim} dash="5 3" />
      <path d={`M60 172 ${Array.from({ length: 50 }, (_, i) => `L${60 + i * 5.6} ${172 - 18 * Math.exp(0.012 * i * 5.6) * Math.sin(i * 0.5) * 0.4}`).join(" ")}`} fill="none" stroke={K.d} strokeWidth={2} />
      <T x={180} y={150} s={10.5} c={K.d}>
        הגבר גבוה + השהיה ⇒ תנודה שגדלה
      </T>
    </Svg>
  );
}

export function RootLocusFig() {
  const cx = 230;
  const cy = 115;
  const s = 52;
  // three poles at −1 (triple); locus branches: one to −∞ on real axis, two at ±60° crossing the jω axis at ±√3
  const br = (sign: number) => {
    let d = `M${cx - s} ${cy}`;
    for (let k = 0; k <= 30; k++) {
      const r = (k / 30) * 3.2;
      d += ` L${cx - s + r * s * Math.cos(Math.PI / 3)} ${cy - sign * r * s * Math.sin(Math.PI / 3)}`;
    }
    return d;
  };
  return (
    <Svg h={230}>
      <line x1={20} y1={cy} x2={350} y2={cy} stroke={K.line} />
      <line x1={cx} y1={10} x2={cx} y2={220} stroke={K.line} />
      <rect x={cx} y={10} width={120} height={210} fill={tc("rgba(225,29,72,.07)")} />
      <T x={310} y={196} s={10.5} c={K.d}>
        לא יציב
      </T>
      <T x={90} y={30} s={10.5} c={K.g}>
        יציב
      </T>
      <path d={br(1)} fill="none" stroke={K.c} strokeWidth={2.2} />
      <path d={br(-1)} fill="none" stroke={K.c} strokeWidth={2.2} />
      <Arrow x1={cx - s} y1={cy} x2={30} y2={cy} c={K.c} w={2.2} />
      <g transform={`translate(${cx - s} ${cy})`}>
        <line x1={-7} y1={-7} x2={7} y2={7} stroke={K.d} strokeWidth={3} />
        <line x1={7} y1={-7} x2={-7} y2={7} stroke={K.d} strokeWidth={3} />
      </g>
      {[1, -1].map((sg) => (
        <circle key={sg} cx={cx} cy={cy - sg * Math.sqrt(3) * s} r={6} fill="none" stroke={K.text} strokeWidth={2} />
      ))}
      <T x={cx + 10} y={cy - Math.sqrt(3) * s + 4} s={10.5} c={K.text} a="left">
        K = 8: חציית הציר
      </T>
      <T x={cx - s} y={cy + 22} s={10.5} c={K.d}>
        ‎−1 (קוטב משולש)
      </T>
      <T x={60} y={210} s={10.5} c={K.c}>
        ‏K עולה ⇒ הקטבים זזים
      </T>
    </Svg>
  );
}

export function BodeMargins() {
  const X0 = 40;
  const W = 300;
  // L = K/(s+1)^3 with K = 4, log axis 0.1..10
  const K0 = 4;
  const mag = (u: number) => {
    const w = 10 ** (-1 + 2 * u);
    return 20 * Math.log10(K0 / (1 + w * w) ** 1.5);
  };
  const ph = (u: number) => -3 * Math.atan(10 ** (-1 + 2 * u)) * (180 / Math.PI);
  const yM = (db: number) => 100 - db * 2.2;
  const yP = (deg: number) => 130 + (-deg - 0) * 0.42;
  const wc = Math.sqrt(K0 ** (2 / 3) - 1);
  const uc = (Math.log10(wc) + 1) / 2;
  const u180 = (Math.log10(Math.sqrt(3)) + 1) / 2;
  return (
    <Svg h={240}>
      <line x1={X0} y1={yM(0)} x2={X0 + W} y2={yM(0)} stroke={K.dim} strokeDasharray="4 4" />
      <T x={X0 - 4} y={yM(0) + 4} s={10} c={K.dim} a="right">
        0dB
      </T>
      <path d={plot(X0, 0, W, (u) => -Math.max(10, yM(mag(u))))} fill="none" stroke={K.a} strokeWidth={2.4} />
      <line x1={X0} y1={yP(-180)} x2={X0 + W} y2={yP(-180)} stroke={K.dim} strokeDasharray="4 4" />
      <T x={X0 - 4} y={yP(-180) + 4} s={10} c={K.dim} a="right">
        ‎−180°
      </T>
      <path d={plot(X0, 0, W, (u) => -yP(ph(u)))} fill="none" stroke={K.c} strokeWidth={2.4} />
      {/* phase margin */}
      <line x1={X0 + uc * W} y1={yM(0)} x2={X0 + uc * W} y2={yP(-180)} stroke={K.dim} strokeDasharray="2 3" />
      <Arrow x1={X0 + uc * W} y1={yP(-180)} x2={X0 + uc * W} y2={yP(ph(uc))} c={K.g} w={2.2} head={6} both />
      <T x={X0 + uc * W - 6} y={(yP(-180) + yP(ph(uc))) / 2 + 4} s={10.5} c={K.g} a="right" b>
        שולי פאזה
      </T>
      {/* gain margin */}
      <line x1={X0 + u180 * W} y1={yM(0)} x2={X0 + u180 * W} y2={yP(-180)} stroke={K.dim} strokeDasharray="2 3" />
      <Arrow x1={X0 + u180 * W} y1={yM(0)} x2={X0 + u180 * W} y2={yM(mag(u180))} c={K.d} w={2.2} head={6} both />
      <T x={X0 + u180 * W + 6} y={yM(mag(u180) / 2) + 4} s={10.5} c={K.d} a="left" b>
        שולי הגבר
      </T>
      <T x={X0 + 4} y={30} s={10.5} c={K.a} a="left" b>
        |L| [dB]
      </T>
      <T x={X0 + 4} y={232} s={10.5} c={K.c} a="left" b>
        ∠L
      </T>
      <T x={X0 + W} y={232} s={10} c={K.dim} a="right">
        תדר (לוגריתמי)
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- CMOS
function Fet({ x, y, p, label }: { x: number; y: number; p?: boolean; label: string }) {
  return (
    <g>
      <rect x={x - 10} y={y - 14} width={20} height={28} rx={3} fill={K.panel} stroke={p ? K.d : K.a} strokeWidth={1.8} />
      <T x={x} y={y + 4} s={9} c={p ? K.d : K.a} b>
        {label}
      </T>
    </g>
  );
}
export function CmosNand() {
  return (
    <Svg h={240}>
      <Wire d="M60 20 H260" c={K.d} w={2.4} />
      <T x={270} y={24} s={10.5} c={K.d} a="left" b>
        VDD
      </T>
      <Wire d="M110 20 V46 M210 20 V46 M110 74 V100 H210 V74" />
      <Fet x={110} y={60} p label="P_A" />
      <Fet x={210} y={60} p label="P_B" />
      <Wire d="M160 100 V126 M160 154 V166 M160 194 V220" />
      <Fet x={160} y={140} label="N_A" />
      <Fet x={160} y={180} label="N_B" />
      <Wire d="M60 220 H260" c={K.dim} w={2.4} />
      <T x={270} y={224} s={10.5} c={K.dim} a="left" b>
        GND
      </T>
      <Wire d="M160 100 H300" c={K.g} w={2.2} />
      <T x={306} y={104} s={11} c={K.g} a="left" b>
        Y = ¬(A·B)
      </T>
      <T x={60} y={64} s={10.5} c={K.d} a="right">
        במקביל
      </T>
      <T x={128} y={164} s={10.5} c={K.a} a="right">
        בטור
      </T>
    </Svg>
  );
}

export function VtcFig() {
  const X0 = 50;
  const Y0 = 196;
  const W = 260;
  const H = 160;
  const vtc = (u: number) => 1 / (1 + Math.exp((u - 0.5) * 22));
  return (
    <Svg h={240}>
      <line x1={X0} y1={Y0} x2={X0 + W} y2={Y0} stroke={K.line} />
      <line x1={X0} y1={20} x2={X0} y2={Y0} stroke={K.line} />
      <path d={plot(X0, Y0, W, (u) => H * vtc(u))} fill="none" stroke={K.a} strokeWidth={2.6} />
      <path d={plot(X0, Y0, W, (u) => 120 * Math.exp(-(((u - 0.5) / 0.07) ** 2)))} fill={tc("rgba(225,29,72,.15)")} stroke={K.d} strokeWidth={1.8} />
      <T x={X0 + W / 2 + 26} y={Y0 - 112} s={10.5} c={K.d} a="left" b>
        זרם רגעי
      </T>
      <T x={X0 + 30} y={Y0 - H - 6} s={10.5} c={K.a} a="left" b>
        V_out
      </T>
      <T x={X0 + W} y={Y0 + 18} s={10.5} c={K.dim} a="right">
        V_in
      </T>
      <T x={X0 + W / 2} y={Y0 + 18} s={10} c={K.dim}>
        VDD/2
      </T>
      <T x={X0 + 50} y={Y0 + 34} s={10} c={K.dim}>
        NMOS כבוי
      </T>
      <T x={X0 + W - 40} y={Y0 + 34} s={10} c={K.dim}>
        PMOS כבוי
      </T>
    </Svg>
  );
}

export function PowerBreakdown() {
  const nodes = ["180", "130", "90", "65", "45", "32", "22"];
  const dyn = [90, 85, 75, 62, 55, 52, 50];
  const leak = [2, 5, 14, 30, 40, 44, 42];
  return (
    <Svg h={230}>
      <line x1={40} y1={190} x2={340} y2={190} stroke={K.line} />
      {nodes.map((n, i) => {
        const x = 52 + i * 42;
        return (
          <g key={n}>
            <rect x={x} y={190 - dyn[i] * 1.5} width={26} height={dyn[i] * 1.5} fill={tc("rgba(59,91,219,.55)")} />
            <rect x={x} y={190 - (dyn[i] + leak[i]) * 1.5} width={26} height={leak[i] * 1.5} fill={tc("rgba(225,29,72,.7)")} />
            <T x={x + 13} y={206} s={10} c={K.dim}>
              {n}
            </T>
          </g>
        );
      })}
      <T x={190} y={224} s={10.5} c={K.dim}>
        צומת טכנולוגי [nm] (סכמטי)
      </T>
      <rect x={250} y={22} width={12} height={12} fill={tc("rgba(59,91,219,.55)")} />
      <T x={268} y={32} s={10.5} c={K.a} a="left">
        דינמי
      </T>
      <rect x={250} y={40} width={12} height={12} fill={tc("rgba(225,29,72,.7)")} />
      <T x={268} y={50} s={10.5} c={K.d} a="left">
        זליגה
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- LED
export function LedBands() {
  return (
    <Svg h={220}>
      <path d="M20 60 H140 C170 60 190 90 220 90 H340" fill="none" stroke={K.a} strokeWidth={2.4} />
      <path d="M20 140 H140 C170 140 190 170 220 170 H340" fill="none" stroke={K.d} strokeWidth={2.4} />
      <T x={30} y={52} s={10.5} c={K.a} a="left">
        פס הולכה
      </T>
      <T x={30} y={160} s={10.5} c={K.d} a="left">
        פס ערכיות
      </T>
      {[60, 85, 110].map((x) => (
        <circle key={x} cx={x} cy={52} r={4.5} fill={K.b} />
      ))}
      {[250, 280, 310].map((x) => (
        <circle key={x} cx={x} cy={178} r={4.5} fill="none" stroke={K.d} strokeWidth={1.8} />
      ))}
      <Arrow x1={110} y1={60} x2={150} y2={74} c={K.b} w={1.4} head={5} />
      <Arrow x1={250} y1={170} x2={210} y2={156} c={K.d} w={1.4} head={5} />
      <circle cx={180} cy={82} r={5} fill={K.b} />
      <Arrow x1={180} y1={88} x2={180} y2={152} c={K.text} w={1.6} head={6} />
      <path d="M190 118 q8 -8 16 0 t16 0 t16 0 t16 0" fill="none" stroke={K.c} strokeWidth={2.2} />
      <Arrow x1={250} y1={118} x2={266} y2={118} c={K.c} w={2} head={6} />
      <T x={290} y={114} s={11} c={K.c} a="left" b>
        hν ≈ E_g
      </T>
      <T x={90} y={200} s={10.5} c={K.dim}>
        צד n
      </T>
      <T x={290} y={200} s={10.5} c={K.dim}>
        צד p
      </T>
    </Svg>
  );
}

export function LedColors() {
  const mats: [string, number, string][] = [
    ["GaAs", 1.42, tc("#7a2030")],
    ["AlGaInP", 1.95, tc("#ff3b30")],
    ["AlGaInP", 2.1, tc("#ffb000")],
    ["InGaN", 2.35, tc("#30d158")],
    ["InGaN", 2.75, tc("#3b82f6")],
    ["GaN/AlGaN", 3.3, tc("#a855f7")],
  ];
  return (
    <Svg h={230}>
      <defs>
        <linearGradient id="spec" x1="0" x2="1">
          <stop offset="0%" stopColor={tc("#8b5cf6")} />
          <stop offset="20%" stopColor={tc("#3b82f6")} />
          <stop offset="40%" stopColor={tc("#22c55e")} />
          <stop offset="58%" stopColor={tc("#eab308")} />
          <stop offset="75%" stopColor={tc("#f97316")} />
          <stop offset="100%" stopColor={tc("#dc2626")} />
        </linearGradient>
      </defs>
      <rect x={40} y={170} width={280} height={14} rx={3} fill="url(#spec)" />
      <T x={40} y={200} s={10} c={K.dim}>
        380nm
      </T>
      <T x={320} y={200} s={10} c={K.dim}>
        750nm
      </T>
      {mats.map(([m, e, c], i) => {
        const lam = 1240 / e;
        const x = 40 + ((Math.min(780, Math.max(370, lam)) - 380) / 370) * 280;
        return (
          <g key={i}>
            <rect x={x - 9} y={160 - e * 38} width={18} height={e * 38} rx={3} fill={c} opacity={0.85} />
            <T x={x} y={152 - e * 38} s={9.5} c={K.text} b>
              {`${e}eV`}
            </T>
            <T x={x} y={218} s={9} c={K.dim}>
              {lam > 760 ? "IR" : `${Math.round(lam)}`}
            </T>
          </g>
        );
      })}
      <T x={180} y={22} s={10.5} c={K.dim}>
        פער גדול יותר ⇒ אורך גל קצר יותר
      </T>
    </Svg>
  );
}

export function LedResistor() {
  return (
    <Svg h={200}>
      <Wire d="M60 50 V30 H300 V60 M300 120 V170 H60 V110" />
      <rect x={42} y={50} width={36} height={60} rx={5} fill={K.panel} stroke={K.c} />
      <T x={60} y={84} s={11} c={K.c} b>
        V_s
      </T>
      <path d="M150 30 l6 -8 l12 16 l12 -16 l12 16 l12 -16 l6 8" fill={K.dark} stroke={K.c} strokeWidth={2.2} />
      <T x={180} y={60} s={11} c={K.c} b>
        R
      </T>
      <path d="M288 66 L312 66 L300 86 Z" fill={K.d} />
      <line x1={288} y1={88} x2={312} y2={88} stroke={K.d} strokeWidth={2.4} />
      <Wire d="M300 88 V120" />
      <Arrow x1={318} y1={72} x2={336} y2={60} c={K.c} w={1.4} head={5} />
      <Arrow x1={318} y1={84} x2={336} y2={72} c={K.c} w={1.4} head={5} />
      <T x={262} y={80} s={11} c={K.d} a="right" b>
        V_f
      </T>
      <T x={180} y={192} s={11} c={K.text}>
        R = (V_s − V_f) / I_f
      </T>
    </Svg>
  );
}

export function LaserThreshold() {
  const X0 = 40;
  const Y0 = 196;
  return (
    <Svg h={230}>
      <line x1={X0} y1={Y0} x2={340} y2={Y0} stroke={K.line} />
      <line x1={X0} y1={20} x2={X0} y2={Y0} stroke={K.line} />
      <path d={`M${X0} ${Y0} L${X0 + 130} ${Y0 - 12} L${X0 + 290} ${Y0 - 170}`} fill="none" stroke={K.d} strokeWidth={2.6} />
      <line x1={X0 + 130} y1={Y0} x2={X0 + 130} y2={Y0 - 12} stroke={K.dim} strokeDasharray="2 3" />
      <T x={X0 + 130} y={Y0 + 16} s={10.5} c={K.c} b>
        I_th
      </T>
      <T x={X0 + 60} y={Y0 - 24} s={10.5} c={K.dim}>
        פליטה ספונטנית (LED)
      </T>
      <T x={X0 + 200} y={Y0 - 120} s={10.5} c={K.d} a="right" b>
        לייזר
      </T>
      <T x={334} y={Y0 + 16} s={10.5} c={K.dim} a="right">
        זרם
      </T>
      <T x={X0 + 6} y={30} s={10.5} c={K.dim} a="left">
        הספק אופטי
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- fiber
export function FiberTir() {
  const y1 = 80;
  const y2 = 140;
  let d = "M20 100";
  let x = 60;
  let up = true;
  d += ` L${x} ${y1}`;
  while (x < 330) {
    x += 54;
    d += ` L${Math.min(x, 340)} ${up ? y2 : y1}`;
    up = !up;
  }
  return (
    <Svg h={220}>
      <rect x={20} y={56} width={320} height={108} rx={10} fill={tc("rgba(59,91,219,.08)")} stroke={K.line} />
      <rect x={20} y={y1} width={320} height={y2 - y1} fill={tc("rgba(13,148,136,.12)")} />
      <path d={d} fill="none" stroke={K.c} strokeWidth={2.2} />
      <T x={30} y={72} s={10.5} c={K.dim} a="left">
        מעטפת n₂
      </T>
      <T x={30} y={114} s={10.5} c={K.b} a="left" b>
        ליבה n₁ &gt; n₂
      </T>
      <path d={`M114 ${y2} m-16 0 a16 16 0 0 1 16 -16`} fill="none" stroke={K.d} strokeWidth={1.4} />
      <T x={132} y={y2 - 8} s={10} c={K.d} a="left">
        θ &gt; θ_c
      </T>
      <T x={180} y={196} s={10.5} c={K.dim}>
        כל פגיעה בגבול — החזרה מלאה, בלי הפסד
      </T>
    </Svg>
  );
}

export function FiberLoss() {
  const X0 = 40;
  const Y0 = 190;
  const W = 300;
  // 700..1700 nm
  const att = (u: number) => {
    const lam = 0.7 + u * 1.0;
    const ray = 0.9 / lam ** 4;
    const ir = 6e-12 * Math.exp(48 / (lam * 2.2)) * 0 + 0.02 * Math.exp((lam - 1.55) * 9);
    const oh = 0.5 * Math.exp(-(((lam - 1.383) / 0.02) ** 2));
    return ray + ir + oh;
  };
  return (
    <Svg h={230}>
      <line x1={X0} y1={Y0} x2={X0 + W} y2={Y0} stroke={K.line} />
      <line x1={X0} y1={20} x2={X0} y2={Y0} stroke={K.line} />
      <path d={plot(X0, Y0, W, (u) => Math.min(165, 55 * att(u)), 300)} fill="none" stroke={K.c} strokeWidth={2.4} />
      {[
        [0.85, "850"],
        [1.31, "1310"],
        [1.55, "1550"],
      ].map(([l, s]) => {
        const x = X0 + (((l as number) - 0.7) / 1.0) * W;
        return (
          <g key={s as string}>
            <rect x={x - 12} y={30} width={24} height={Y0 - 30} fill={tc("rgba(22,163,74,.08)")} />
            <T x={x} y={Y0 + 16} s={10} c={K.g} b>
              {s as string}
            </T>
          </g>
        );
      })}
      <T x={X0 + 50} y={50} s={10.5} c={K.dim}>
        פיזור ריילי ∝ 1/λ⁴
      </T>
      <T x={X0 + 210} y={96} s={10} c={K.dim}>
        OH
      </T>
      <T x={X0 + W} y={Y0 + 34} s={10.5} c={K.dim} a="right">
        אורך גל [nm]
      </T>
      <T x={X0 + 6} y={18} s={10.5} c={K.dim} a="left">
        הנחתה [dB/km]
      </T>
    </Svg>
  );
}

export function FiberModes() {
  return (
    <Svg h={230}>
      <rect x={20} y={20} width={320} height={80} rx={8} fill={tc("rgba(59,91,219,.08)")} stroke={K.line} />
      <rect x={20} y={34} width={320} height={52} fill={tc("rgba(13,148,136,.1)")} />
      <line x1={20} y1={60} x2={340} y2={60} stroke={K.g} strokeWidth={2} />
      <path d="M20 60 L70 36 L130 84 L190 36 L250 84 L310 36 L340 50" fill="none" stroke={K.c} strokeWidth={1.8} />
      <path d="M20 60 L110 40 L200 80 L290 40 L340 52" fill="none" stroke={K.e} strokeWidth={1.8} />
      <T x={180} y={114} s={10.5} c={K.text}>
        רב-אופני: מסלולים באורכים שונים ⇒ הפולס נמרח
      </T>
      <rect x={20} y={136} width={320} height={50} rx={8} fill={tc("rgba(59,91,219,.08)")} stroke={K.line} />
      <rect x={20} y={156} width={320} height={10} fill={tc("rgba(13,148,136,.25)")} />
      <line x1={20} y1={161} x2={340} y2={161} stroke={K.g} strokeWidth={2.2} />
      <T x={180} y={206} s={10.5} c={K.text}>
        חד-אופני (ליבה ~9µm): מסלול אחד
      </T>
    </Svg>
  );
}
