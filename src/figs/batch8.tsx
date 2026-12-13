import type { ReactElement } from "react";
import { Arrow, Box, K, Svg, T, Wire, plot, sine } from "./kit";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------- rfid
export function RfidCoupling() {
  const lines: ReactElement[] = [];
  for (let i = 1; i <= 4; i++) {
    const rx = 24 + i * 22;
    const ry = 30 + i * 18;
    lines.push(<ellipse key={i} cx={90} cy={120} rx={rx} ry={ry} fill="none" stroke={K.a} strokeWidth={1.2} strokeDasharray="4 4" opacity={0.75 - i * 0.12} />);
  }
  return (
    <Svg h={240}>
      {lines}
      {/* reader coil (side view) */}
      <rect x={82} y={70} width={16} height={100} rx={4} fill={tc("rgba(59,91,219,.2)")} stroke={K.a} strokeWidth={2.2} />
      <T x={90} y={196} s={11} c={K.a} b>
        סליל הקורא
      </T>
      <T x={90} y={212} s={10} c={K.dim}>
        I בתדר 13.56MHz
      </T>
      {/* card coil */}
      <rect x={220} y={84} width={12} height={72} rx={3} fill={tc("rgba(217,119,6,.22)")} stroke={K.c} strokeWidth={2.2} />
      <rect x={246} y={108} width={34} height={24} rx={4} fill={K.panel} stroke={K.text} strokeWidth={1.6} />
      <T x={263} y={124} s={10} c={K.text} b>
        שבב
      </T>
      <Wire d="M232 96 H246 V108" c={K.c} />
      <Wire d="M232 144 H246 V132" c={K.c} />
      <T x={250} y={182} s={11} c={K.c} b>
        סליל הכרטיס + C
      </T>
      <T x={250} y={198} s={10} c={K.dim}>
        ⁦V = ωMI⁩, מוגבר פי Q
      </T>
      <Arrow x1={110} y1={40} x2={210} y2={40} c={K.dim} both w={1.4} head={6} />
      <T x={160} y={32} s={10.5} c={K.dim}>
        מרחק z — השדה דועך כמו ⁦1/z³⁩
      </T>
    </Svg>
  );
}

export function LoadModulation() {
  const x0 = 30;
  const L = 300;
  const env = (u: number) => (Math.floor(u * 10) % 2 === 1 && u > 0.2 && u < 0.85 ? 0.85 : 1);
  let d = "";
  const n = 600;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const y = 100 - 50 * env(u) * Math.sin(2 * Math.PI * 60 * u);
    d += `${i ? "L" : "M"}${(x0 + L * u).toFixed(1)} ${y.toFixed(1)} `;
  }
  return (
    <Svg h={220}>
      <path d={d} fill="none" stroke={K.a} strokeWidth={1.1} />
      <path d={plot(x0, 100, L, (u) => 50 * env(u), 300)} fill="none" stroke={K.c} strokeWidth={2.2} />
      <T x={180} y={22} s={11} c={K.text} b>
        הזרם בסליל הקורא
      </T>
      <T x={x0 + L} y={44} s={10.5} c={K.c} a="right">
        המעטפת — הכרטיס ממתג עומס
      </T>
      {/* tag switch states */}
      {Array.from({ length: 10 }, (_, k) => {
        const u = k / 10;
        const on = env(u + 0.05) < 1;
        return <rect key={k} x={x0 + L * u + 1} y={172} width={L / 10 - 2} height={16} rx={3} fill={on ? K.d : K.panel} stroke={K.line} />;
      })}
      <T x={180} y={206} s={10.5} c={K.dim}>
        מתג העומס בכרטיס (אדום = עומס מחובר)
      </T>
    </Svg>
  );
}

export function RfidBands() {
  const x0 = 40;
  const L = 280;
  return (
    <Svg h={230}>
      <line x1={x0} y1={180} x2={x0 + L} y2={180} stroke={K.line} />
      <line x1={x0} y1={180} x2={x0} y2={24} stroke={K.line} />
      <path d={plot(x0, 180, L, (u) => Math.min(150, 150 * Math.pow(0.08 / (u + 0.08), 3)))} fill="none" stroke={K.a} strokeWidth={2.6} />
      <path d={plot(x0, 180, L, (u) => Math.min(150, 150 * (0.08 / (u + 0.08))))} fill="none" stroke={K.c} strokeWidth={2.6} />
      <T x={x0 + 60} y={70} s={11} c={K.c} b a="left">
        שדה רחוק ⁦∝ 1/r (UHF)⁩
      </T>
      <T x={x0 + 90} y={170} s={11} c={K.a} b a="left">
        שדה קרוב ⁦∝ 1/r³ (NFC)⁩
      </T>
      <T x={x0 + L} y={200} s={10.5} c={K.dim} a="right">
        מרחק
      </T>
      <T x={x0 + 6} y={20} s={10.5} c={K.dim} a="left">
        עוצמת השדה
      </T>
      <T x={180} y={220} s={10} c={K.dim}>
        NFC: ס״מ ספורים · UHF: מטרים
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- mic
export function DynamicMic() {
  return (
    <Svg h={230}>
      <path d={sine(10, 115, 70, 18, 2.5)} fill="none" stroke={K.w} strokeWidth={2} />
      <T x={46} y={78} s={10.5} c={K.w} b>
        גל קול
      </T>
      {/* diaphragm */}
      <path d="M110 50 Q96 115 110 180" fill="none" stroke={K.a} strokeWidth={3} />
      <T x={110} y={200} s={10.5} c={K.a} b>
        ממברנה
      </T>
      {/* coil */}
      <rect x={112} y={96} width={70} height={38} fill={tc("rgba(217,119,6,.2)")} stroke={K.c} strokeWidth={2} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <line key={i} x1={122 + i * 10} y1={96} x2={122 + i * 10} y2={134} stroke={K.c} strokeWidth={1.6} />
      ))}
      <T x={147} y={152} s={10.5} c={K.c} b>
        סליל
      </T>
      {/* magnet */}
      <rect x={196} y={70} width={60} height={30} fill={tc("rgba(225,29,72,.25)")} stroke={K.d} strokeWidth={2} />
      <rect x={196} y={130} width={60} height={30} fill={tc("rgba(225,29,72,.25)")} stroke={K.d} strokeWidth={2} />
      <rect x={160} y={104} width={96} height={22} fill={tc("rgba(59,91,219,.2)")} stroke={K.a} strokeWidth={1.6} />
      <T x={226} y={62} s={10.5} c={K.d} b>
        מגנט
      </T>
      <Arrow x1={140} y1={174} x2={180} y2={174} c={K.text} both w={1.6} head={6} />
      <T x={300} y={110} s={11} c={K.text} b>
        V = B·ℓ·v
      </T>
      <Wire d="M182 115 H290 V140" c={K.text} />
      <T x={300} y={160} s={10} c={K.dim}>
        למגבר
      </T>
    </Svg>
  );
}

export function CondenserMic() {
  return (
    <Svg h={234}>
      <path d={sine(10, 115, 70, 18, 2.5)} fill="none" stroke={K.w} strokeWidth={2} />
      <path d="M120 40 Q108 115 120 190" fill="none" stroke={K.a} strokeWidth={3} />
      <T x={110} y={208} s={10.5} c={K.a} b>
        ממברנה (+)
      </T>
      <rect x={168} y={40} width={12} height={150} fill={K.panel} stroke={K.text} strokeWidth={2} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={168} y={50 + i * 20} width={12} height={6} fill={K.dark} />
      ))}
      <T x={180} y={224} s={10.5} c={K.text} b>
        לוח אחורי מחורר (−)
      </T>
      <Arrow x1={126} y1={115} x2={164} y2={115} c={K.c} both w={1.6} head={6} />
      <T x={146} y={106} s={11} c={K.c} b>
        d
      </T>
      <Wire d="M120 40 V22 H290 V60" c={K.d} />
      <Wire d="M180 190 V200 H290 V170" c={K.text} />
      <rect x={270} y={60} width={40} height={110} rx={6} fill={K.panel} stroke={K.line} />
      <T x={290} y={110} s={10.5} c={K.text} b>
        48V
      </T>
      <T x={290} y={126} s={10} c={K.dim}>
        + מגבר
      </T>
      <T x={290} y={16} s={10.5} c={K.d} b>
        ΔV = V·Δd/d
      </T>
    </Svg>
  );
}

export function PolarPatterns() {
  const pat: [string, string, (t: number) => number][] = [
    ["כל-כיווני", K.a, () => 1],
    ["קרדיואיד", K.c, (t) => 0.5 * (1 + Math.cos(t))],
    ["שמונה", K.e, (t) => Math.abs(Math.cos(t))],
  ];
  return (
    <Svg h={200}>
      {pat.map(([name, col, f], k) => {
        const cx = 64 + k * 116;
        const cy = 96;
        const R = 48;
        let d = "";
        for (let i = 0; i <= 120; i++) {
          const t = (2 * Math.PI * i) / 120;
          const r = R * f(t);
          d += `${i ? "L" : "M"}${(cx + r * Math.cos(t - Math.PI / 2)).toFixed(1)} ${(cy + r * Math.sin(t - Math.PI / 2)).toFixed(1)} `;
        }
        return (
          <g key={name}>
            <circle cx={cx} cy={cy} r={R} fill="none" stroke={K.line} strokeDasharray="3 3" />
            <path d={d + "Z"} fill={col} fillOpacity={0.2} stroke={col} strokeWidth={2.2} />
            <circle cx={cx} cy={cy} r={4} fill={K.text} />
            <Arrow x1={cx} y1={cy - R - 22} x2={cx} y2={cy - R - 4} c={K.dim} w={1.4} head={6} />
            <T x={cx} y={176} s={11} c={col} b>
              {name}
            </T>
          </g>
        );
      })}
      <T x={180} y={196} s={10} c={K.dim}>
        החץ = כיוון הקול הקדמי
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- state space
export function StateBlock() {
  return (
    <Svg h={210}>
      <T x={18} y={84} s={12} c={K.text} b>
        u
      </T>
      <Box x={40} y={66} w={40} h={30} label="B" c={K.a} />
      <circle cx={112} cy={81} r={11} fill={K.panel} stroke={K.text} strokeWidth={1.6} />
      <T x={112} y={86} s={13} c={K.text} b>
        +
      </T>
      <Box x={140} y={62} w={56} h={38} label="∫" sub="ẋ ⇒ x" c={K.c} />
      <Box x={230} y={66} w={40} h={30} label="C" c={K.b} />
      <T x={330} y={86} s={12} c={K.text} b>
        y
      </T>
      <Box x={140} y={140} w={56} h={30} label="A" c={K.e} />
      <Arrow x1={24} y1={81} x2={40} y2={81} />
      <Arrow x1={80} y1={81} x2={101} y2={81} />
      <Arrow x1={123} y1={81} x2={140} y2={81} />
      <T x={130} y={70} s={10} c={K.dim}>
        ẋ
      </T>
      <Arrow x1={196} y1={81} x2={230} y2={81} />
      <Arrow x1={270} y1={81} x2={318} y2={81} />
      <Wire d="M212 81 V155 H196" />
      <Arrow x1={140} y1={155} x2={112} y2={155} c={K.line} head={0} />
      <Arrow x1={112} y1={155} x2={112} y2={92} />
      <T x={212} y={74} s={10.5} c={K.c} b>
        x
      </T>
      <T x={180} y={198} s={10.5} c={K.dim}>
        ẋ = Ax + Bu ,   y = Cx
      </T>
    </Svg>
  );
}

export function PhasePortrait() {
  // damped oscillator trajectory
  let d = "";
  let x = 1;
  let v = 0;
  const dt = 0.02;
  for (let i = 0; i < 900; i++) {
    const a = -4 * x - 0.6 * v;
    v += a * dt;
    x += v * dt;
    d += `${i ? "L" : "M"}${(180 + 120 * x).toFixed(1)} ${(110 - 45 * v).toFixed(1)} `;
  }
  return (
    <Svg h={230}>
      <line x1={40} y1={110} x2={320} y2={110} stroke={K.line} />
      <line x1={180} y1={14} x2={180} y2={206} stroke={K.line} />
      <path d={d} fill="none" stroke={K.a} strokeWidth={2} />
      <circle cx={300} cy={110} r={5} fill={K.c} />
      <T x={300} y={98} s={10.5} c={K.c} b>
        התחלה
      </T>
      <circle cx={180} cy={110} r={4} fill={K.g} />
      <T x={320} y={126} s={10.5} c={K.dim} a="right">
        מיקום x₁
      </T>
      <T x={186} y={22} s={10.5} c={K.dim} a="left">
        מהירות x₂
      </T>
      <T x={180} y={200} s={10.5} c={K.dim}>
        קטבים מרוכבים יציבים ⇒ ספירלה פנימה
      </T>
    </Svg>
  );
}

export function ObserverBlock() {
  return (
    <Svg h={220}>
      <Box x={120} y={20} w={120} h={40} label="מערכת אמיתית" sub="x לא נמדד" c={K.a} s={12} />
      <Box x={120} y={110} w={120} h={40} label="מודל + L·(y − ŷ)" sub="x̂" c={K.c} s={11.5} />
      <Box x={10} y={64} w={70} h={36} label="−K" c={K.e} />
      <Arrow x1={80} y1={76} x2={120} y2={42} />
      <Arrow x1={80} y1={88} x2={120} y2={124} />
      <T x={96} y={60} s={10} c={K.dim}>
        u
      </T>
      <Arrow x1={240} y1={40} x2={300} y2={40} />
      <T x={312} y={44} s={12} c={K.text} b>
        y
      </T>
      <Wire d="M290 40 V130 H240" c={K.b} />
      <T x={300} y={150} s={10.5} c={K.b}>
        y נכנס למשערך
      </T>
      <Wire d="M120 140 H45 V100" c={K.c} />
      <T x={70} y={168} s={10.5} c={K.c} b>
        x̂ למשוב
      </T>
      <T x={180} y={206} s={10.5} c={K.dim}>
        השגיאה דועכת לפי A − LC
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- digital control
export function DigitalLoop() {
  return (
    <Svg h={200}>
      <Box x={10} y={40} w={64} h={36} label="ADC" sub="כל T" c={K.b} s={12} />
      <Box x={100} y={40} w={70} h={36} label="מחשב" sub="u[k]" c={K.a} s={12} />
      <Box x={196} y={40} w={70} h={36} label="DAC+ZOH" c={K.c} s={11} />
      <Box x={290} y={40} w={62} h={36} label="מפעל" sub="רציף" c={K.e} s={12} />
      <Arrow x1={74} y1={58} x2={100} y2={58} />
      <Arrow x1={170} y1={58} x2={196} y2={58} />
      <Arrow x1={266} y1={58} x2={290} y2={58} />
      <Wire d="M321 76 V130 H42 V76" />
      <Arrow x1={42} y1={100} x2={42} y2={78} />
      <T x={180} y={148} s={10.5} c={K.dim}>
        חיישן (+ מסנן נגד-התחזות)
      </T>
      <T x={180} y={182} s={10.5} c={K.d}>
        ההשהיה: ⁦T/2⁩ מה-ZOH + זמן חישוב
      </T>
    </Svg>
  );
}

export function ZohDelay() {
  const x0 = 30;
  const L = 300;
  const f = (u: number) => 44 * Math.sin(2 * Math.PI * 1.2 * u) - 14;
  const N = 12;
  let stairs = "";
  for (let k = 0; k < N; k++) {
    const u0 = k / N;
    const u1 = (k + 1) / N;
    const y = 120 - f(u0);
    stairs += `${k ? "L" : "M"}${(x0 + L * u0).toFixed(1)} ${y.toFixed(1)} L${(x0 + L * u1).toFixed(1)} ${y.toFixed(1)} `;
  }
  return (
    <Svg h={220}>
      <line x1={x0} y1={120} x2={x0 + L} y2={120} stroke={K.line} />
      <path d={plot(x0, 120, L, f)} fill="none" stroke={K.a} strokeWidth={2.2} />
      <path d={stairs} fill="none" stroke={K.c} strokeWidth={2.2} />
      <path d={plot(x0, 120, L, (u) => f(Math.max(0, u - 0.5 / N)))} fill="none" stroke={K.d} strokeWidth={1.6} strokeDasharray="5 4" />
      <T x={x0 + 6} y={24} s={11} c={K.a} b a="left">
        האות הרציף
      </T>
      <T x={x0 + 6} y={42} s={11} c={K.c} b a="left">
        מוצא ה-ZOH (מדרגות)
      </T>
      <T x={x0 + 6} y={60} s={11} c={K.d} b a="left">
        ״הממוצע״ שלו — מאחר ב-⁦T/2⁩
      </T>
      <T x={180} y={206} s={10.5} c={K.dim}>
        השהיה ⇒ איבוד פאזה ⁦ω·T/2⁩ בחוג
      </T>
    </Svg>
  );
}

export function SToZ() {
  return (
    <Svg h={220}>
      {/* s-plane */}
      <rect x={20} y={30} width={60} height={150} fill={tc("rgba(22,163,74,.15)")} />
      <line x1={20} y1={105} x2={150} y2={105} stroke={K.line} />
      <line x1={80} y1={20} x2={80} y2={190} stroke={K.d} strokeWidth={2} />
      <T x={85} y={14} s={11} c={K.text} b>
        מישור s
      </T>
      <T x={50} y={200} s={10} c={K.g}>
        יציב
      </T>
      <T x={92} y={40} s={10} c={K.d} a="left">
        jω
      </T>
      <Arrow x1={160} y1={105} x2={200} y2={105} c={K.dim} />
      <T x={180} y={92} s={10.5} c={K.dim}>
        z = e^(sT)
      </T>
      {/* z-plane */}
      <circle cx={280} cy={105} r={60} fill={tc("rgba(22,163,74,.15)")} stroke={K.d} strokeWidth={2} />
      <line x1={210} y1={105} x2={350} y2={105} stroke={K.line} />
      <line x1={280} y1={35} x2={280} y2={175} stroke={K.line} />
      <circle cx={340} cy={105} r={4} fill={K.c} />
      <T x={340} y={124} s={10} c={K.c}>
        z=1
      </T>
      <T x={280} y={22} s={11} c={K.text} b>
        מישור z
      </T>
      <T x={280} y={200} s={10} c={K.g}>
        יציב = בתוך המעגל
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- polarization
export function PolTypes() {
  let circ = "";
  for (let i = 0; i <= 200; i++) {
    const t = (i / 200) * 4 * Math.PI;
    circ += `${i ? "L" : "M"}${(220 + i * 0.6).toFixed(1)} ${(110 - 40 * Math.cos(t)).toFixed(1)} `;
  }
  const arrows: ReactElement[] = [];
  for (let i = 0; i < 9; i++) {
    const t = (i / 8) * 4 * Math.PI;
    const x = 220 + (i / 8) * 120;
    arrows.push(<line key={i} x1={x} y1={110} x2={x + 22 * Math.sin(t)} y2={110 - 40 * Math.cos(t)} stroke={K.c} strokeWidth={1.8} />);
  }
  return (
    <Svg h={210}>
      <line x1={20} y1={110} x2={160} y2={110} stroke={K.line} />
      <path d={sine(20, 110, 140, 44, 2)} fill="none" stroke={K.a} strokeWidth={2.4} />
      {Array.from({ length: 9 }, (_, i) => {
        const x = 20 + (i / 8) * 140;
        return <line key={i} x1={x} y1={110} x2={x} y2={110 - 44 * Math.sin((2 * Math.PI * 2 * i) / 8)} stroke={K.a} strokeWidth={1.4} opacity={0.7} />;
      })}
      <T x={90} y={186} s={11.5} c={K.a} b>
        ליניארי
      </T>
      <line x1={220} y1={110} x2={340} y2={110} stroke={K.line} />
      {arrows}
      <path d={circ} fill="none" stroke={K.c} strokeWidth={1.4} opacity={0.6} />
      <T x={280} y={186} s={11.5} c={K.c} b>
        מעגלי (השדה מסתובב)
      </T>
      <T x={180} y={22} s={10.5} c={K.dim}>
        החצים: השדה החשמלי לאורך הקרן
      </T>
    </Svg>
  );
}

function PolDisk({ x, ang, c, label }: { x: number; ang: number; c: string; label: string }) {
  const r = 30;
  const a = (ang * Math.PI) / 180;
  return (
    <g>
      <circle cx={x} cy={100} r={r} fill={K.panel} stroke={c} strokeWidth={2} />
      {[-16, -8, 0, 8, 16].map((o) => (
        <line
          key={o}
          x1={x + o * Math.cos(a) - 24 * Math.sin(a) * Math.sqrt(1 - (o / 30) ** 2)}
          y1={100 + o * Math.sin(a) + 24 * Math.cos(a) * Math.sqrt(1 - (o / 30) ** 2)}
          x2={x + o * Math.cos(a) + 24 * Math.sin(a) * Math.sqrt(1 - (o / 30) ** 2)}
          y2={100 + o * Math.sin(a) - 24 * Math.cos(a) * Math.sqrt(1 - (o / 30) ** 2)}
          stroke={c}
          strokeWidth={1.4}
        />
      ))}
      <T x={x} y={150} s={10.5} c={c} b>
        {label}
      </T>
    </g>
  );
}

export function Malus() {
  return (
    <Svg h={210}>
      <T x={30} y={60} s={10.5} c={K.dim}>
        אור טבעי
      </T>
      {[0, 45, 90, 135].map((g) => (
        <line key={g} x1={30 - 14 * Math.sin((g * Math.PI) / 180)} y1={100 - 14 * Math.cos((g * Math.PI) / 180)} x2={30 + 14 * Math.sin((g * Math.PI) / 180)} y2={100 + 14 * Math.cos((g * Math.PI) / 180)} stroke={K.c} strokeWidth={2} />
      ))}
      <Arrow x1={50} y1={100} x2={86} y2={100} c={K.c} />
      <PolDisk x={120} ang={0} c={K.a} label="מקטב 0°" />
      <Arrow x1={152} y1={100} x2={196} y2={100} c={K.c} />
      <line x1={174} y1={84} x2={174} y2={116} stroke={K.c} strokeWidth={2.4} />
      <T x={174} y={72} s={10.5} c={K.text} b>
        I₀/2
      </T>
      <PolDisk x={230} ang={50} c={K.e} label="מקטב θ" />
      <Arrow x1={262} y1={100} x2={300} y2={100} c={K.c} />
      <line x1={286} y1={90} x2={296} y2={112} stroke={K.c} strokeWidth={2} />
      <T x={312} y={130} s={11} c={K.text} b>
        I = ½I₀cos²θ
      </T>
      <T x={180} y={192} s={10.5} c={K.dim}>
        הקווים: ציר המעבר של כל מקטב
      </T>
    </Svg>
  );
}

export function LcdPixel() {
  const twist = (x0: number, on: boolean) => (
    <g>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = on ? 0 : (i / 5) * (Math.PI / 2);
        const cx = x0 + 20 + i * 18;
        return <ellipse key={i} cx={cx} cy={100} rx={4} ry={16} transform={`rotate(${(a * 180) / Math.PI + (on ? 90 : 0)} ${cx} 100)`} fill={tc("rgba(147,51,234,.35)")} stroke={K.e} />;
      })}
    </g>
  );
  const panel = (x0: number, on: boolean, title: string) => (
    <g>
      <rect x={x0} y={70} width={6} height={60} fill={K.a} />
      <rect x={x0 + 130} y={70} width={6} height={60} fill={K.c} />
      {twist(x0, on)}
      <T x={x0 + 68} y={40} s={11.5} c={K.text} b>
        {title}
      </T>
      <T x={x0 + 68} y={160} s={10.5} c={on ? K.d : K.g} b>
        {on ? "נחסם ⇒ כהה" : "מסתובב 90° ⇒ בהיר"}
      </T>
      <rect x={x0 + 146} y={86} width={20} height={28} rx={4} fill={on ? tc("rgba(15,23,42,.6)") : tc("#f59e0b")} />
    </g>
  );
  return (
    <Svg h={200}>
      {panel(4, false, "בלי מתח")}
      {panel(186, true, "עם מתח")}
      <T x={180} y={190} s={10} c={K.dim}>
        מקטבים ניצבים (כחול/כתום), גביש נוזלי באמצע
      </T>
    </Svg>
  );
}
