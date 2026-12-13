import { Arrow, Box, K, Svg, T, Wire, plot } from "./kit";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------- PN junction
export function PnDepletion() {
  return (
    <Svg h={250}>
      <rect x={20} y={30} width={160} height={110} fill={tc("rgba(59,91,219,.14)")} stroke={K.a} />
      <rect x={180} y={30} width={160} height={110} fill={tc("rgba(225,29,72,.12)")} stroke={K.d} />
      <rect x={146} y={30} width={68} height={110} fill={tc("rgba(255,255,255,.75)")} stroke={K.c} strokeDasharray="4 3" />
      {[50, 72, 94, 116].map((y, i) =>
        [40, 70, 100, 125].map((x, j) => <circle key={`e${i}${j}`} cx={x + (i % 2) * 8} cy={y} r={4} fill={K.b} />),
      )}
      {[50, 72, 94, 116].map((y, i) =>
        [235, 262, 290, 318].map((x, j) => <circle key={`h${i}${j}`} cx={x + (i % 2) * 8} cy={y} r={4} fill="none" stroke={K.d} strokeWidth={1.8} />),
      )}
      {[48, 72, 96, 120].map((y) => (
        <g key={y}>
          <T x={162} y={y + 5} s={14} c={K.a} b>
            ⊕
          </T>
          <T x={198} y={y + 5} s={14} c={K.d} b>
            ⊖
          </T>
        </g>
      ))}
      <Arrow x1={170} y1={150} x2={192} y2={150} c={K.c} w={2} head={6} />
      <T x={180} y={168} s={11} c={K.c} b>
        E
      </T>
      <T x={80} y={22} s={12} c={K.a} b>
        צד n (אלקטרונים)
      </T>
      <T x={282} y={22} s={12} c={K.d} b>
        צד p (חורים)
      </T>
      <T x={180} y={186} s={11} c={K.dim}>
        אזור מחסור: רק יונים קבועים
      </T>
      {/* potential */}
      <path d="M20 214 H146 C170 214 190 238 214 238 H340" fill="none" stroke={K.e} strokeWidth={2.4} />
      <Arrow x1={350} y1={238} x2={350} y2={214} c={K.e} w={1.3} both head={5} />
      <T x={344} y={206} s={10.5} c={K.e} a="right" b>
        V_bi
      </T>
      <T x={60} y={246} s={10} c={K.dim}>
        פוטנציאל
      </T>
    </Svg>
  );
}

export function DiodeIV() {
  const X0 = 180;
  const Y0 = 170;
  const iv = (v: number) => 1e-6 * (Math.exp(v / 0.05) - 1);
  return (
    <Svg h={240}>
      <line x1={20} y1={Y0} x2={346} y2={Y0} stroke={K.line} />
      <line x1={X0} y1={20} x2={X0} y2={226} stroke={K.line} />
      <path d={plot(X0, Y0, 160, (u) => Math.min(150, iv(u * 0.9) * 2.2e5), 200)} fill="none" stroke={K.b} strokeWidth={2.6} />
      <path d={`M${X0} ${Y0} L${X0 - 120} ${Y0 + 3} Q${X0 - 132} ${Y0 + 4} ${X0 - 136} ${Y0 + 50}`} fill="none" stroke={K.b} strokeWidth={2.6} />
      <line x1={X0 + 0.7 * 178} y1={Y0} x2={X0 + 0.7 * 178} y2={Y0 + 8} stroke={K.c} strokeWidth={2} />
      <T x={X0 + 125} y={Y0 + 22} s={11} c={K.c} b>
        ≈0.7V
      </T>
      <T x={X0 + 150} y={50} s={11} c={K.b} a="right" b>
        עלייה אקספוננציאלית
      </T>
      <T x={X0 - 70} y={Y0 - 10} s={10.5} c={K.dim}>
        זרם זעיר I_S
      </T>
      <T x={X0 - 136} y={Y0 + 66} s={10.5} c={K.d} b>
        פריצה
      </T>
      <T x={340} y={Y0 + 18} s={11} c={K.dim} a="right">
        V
      </T>
      <T x={X0 + 8} y={30} s={11} c={K.dim} a="left">
        I
      </T>
      <T x={X0 + 80} y={Y0 + 40} s={10.5} c={K.dim}>
        ממתח קדמי
      </T>
      <T x={X0 - 80} y={Y0 + 40} s={10.5} c={K.dim}>
        ממתח אחורי
      </T>
    </Svg>
  );
}

function DiodeSym({ x, y, rot = 0 }: { x: number; y: number; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d="M-9 -9 L9 0 L-9 9 Z" fill={K.b} />
      <line x1={9} y1={-9} x2={9} y2={9} stroke={K.b} strokeWidth={2.4} />
    </g>
  );
}

export function BridgeRectifier() {
  return (
    <Svg h={240}>
      <path d={plot(14, 60, 80, (u) => 24 * Math.sin(2 * Math.PI * 2 * u))} fill="none" stroke={K.a} strokeWidth={2} />
      <T x={54} y={104} s={11} c={K.a} b>
        AC נכנס
      </T>
      {/* diamond */}
      <Wire d="M150 120 L190 80 L230 120 L190 160 Z" c={K.line} />
      <DiodeSym x={170} y={100} rot={-45} />
      <DiodeSym x={210} y={100} rot={45} />
      <DiodeSym x={170} y={140} rot={-135} />
      <DiodeSym x={210} y={140} rot={135} />
      <Wire d="M110 120 H150 M230 120 H262" c={K.line} />
      <Wire d="M190 80 V40 H300 V62 M190 160 V200 H300 V178" c={K.line} />
      <rect x={292} y={62} width={16} height={34} rx={3} fill={K.panel} stroke={K.c} />
      <Wire d="M282 106 H318 M282 116 H318" c={K.w} w={3} />
      <Wire d="M300 96 V106 M300 116 V178" c={K.line} />
      <T x={330} y={84} s={11} c={K.c} a="left" b>
        R
      </T>
      <T x={330} y={116} s={11} c={K.w} a="left" b>
        C
      </T>
      <path d={plot(196, 228, 130, (u) => 22 * Math.abs(Math.sin(2 * Math.PI * 2 * u)))} fill="none" stroke={tc("rgba(13,148,136,.5)")} strokeWidth={1.6} />
      <path d={plot(196, 228, 130, (u) => 22 * (0.88 + 0.12 * Math.abs(Math.cos(Math.PI * 4 * u))))} fill="none" stroke={K.g} strokeWidth={2.2} />
      <T x={150} y={226} s={10.5} c={K.g} a="right" b>
        יציאה מוחלקת
      </T>
    </Svg>
  );
}

export function PnBands() {
  const panel = (x: number, dip: number, title: string, color: string) => {
    const w = 104;
    const ec = (u: number) => 40 + (u < 0.4 ? 0 : u > 0.6 ? dip : dip * ((u - 0.4) / 0.2));
    return (
      <g>
        <path d={plot(x, 0, w, (u) => -ec(u))} fill="none" stroke={K.a} strokeWidth={2.2} />
        <path d={plot(x, 0, w, (u) => -(ec(u) + 70))} fill="none" stroke={K.d} strokeWidth={2.2} />
        <line x1={x} y1={88} x2={x + w * 0.45} y2={88} stroke={K.c} strokeDasharray="4 3" />
        <line x1={x + w * 0.55} y1={88 + dip - 40} x2={x + w} y2={88 + dip - 40} stroke={K.c} strokeDasharray="4 3" />
        <T x={x + w / 2} y={196} s={11} c={color} b>
          {title}
        </T>
      </g>
    );
  };
  return (
    <Svg h={210}>
      {panel(12, 40, "שיווי משקל", K.text)}
      {panel(128, 18, "ממתח קדמי", K.g)}
      {panel(244, 70, "ממתח אחורי", K.d)}
      <T x={16} y={30} s={10} c={K.a} a="left">
        E_c
      </T>
      <T x={16} y={124} s={10} c={K.d} a="left">
        E_v
      </T>
      <T x={180} y={16} s={10.5} c={K.dim}>
        גובה ה״מדרגה״ = המחסום שהאלקטרונים צריכים לטפס
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- MOSFET
export function MosfetCross() {
  return (
    <Svg h={240}>
      <rect x={20} y={110} width={320} height={110} fill={tc("rgba(225,29,72,.12)")} stroke={K.d} />
      <T x={180} y={210} s={11.5} c={K.d} b>
        מצע p
      </T>
      <rect x={40} y={110} width={70} height={40} rx={8} fill={tc("rgba(59,91,219,.35)")} stroke={K.a} />
      <rect x={250} y={110} width={70} height={40} rx={8} fill={tc("rgba(59,91,219,.35)")} stroke={K.a} />
      <T x={75} y={135} s={12} c={K.text} b>
        n+
      </T>
      <T x={285} y={135} s={12} c={K.text} b>
        n+
      </T>
      <rect x={110} y={100} width={140} height={10} fill={tc("rgba(147,51,234,.5)")} />
      <rect x={110} y={70} width={140} height={30} rx={4} fill={K.panel} stroke={K.c} strokeWidth={2} />
      <T x={180} y={90} s={12} c={K.c} b>
        שער (gate)
      </T>
      <T x={262} y={104} s={9.5} c={K.e} a="left">
        תחמוצת
      </T>
      <path d="M110 113 Q180 118 250 113" fill="none" stroke={K.b} strokeWidth={5} strokeLinecap="round" />
      <T x={180} y={136} s={10.5} c={K.b} b>
        תעלת אלקטרונים
      </T>
      <Wire d="M75 110 V40 M285 110 V40 M180 70 V40" />
      <T x={75} y={32} s={11.5} b>
        מקור (S)
      </T>
      <T x={285} y={32} s={11.5} b>
        ניקוז (D)
      </T>
      <T x={180} y={32} s={11.5} c={K.c} b>
        V_GS
      </T>
      <Arrow x1={110} y1={160} x2={250} y2={160} c={K.dim} w={1.2} both head={5} />
      <T x={180} y={176} s={10.5} c={K.dim}>
        אורך התעלה L
      </T>
    </Svg>
  );
}

export function MosfetCurves() {
  const X0 = 40;
  const Y0 = 200;
  const W = 290;
  const k = 1;
  const vth = 1;
  const curves = [2, 2.5, 3, 3.5];
  return (
    <Svg h={230}>
      <Wire d={`M${X0} 20 V${Y0} H${X0 + W}`} c={K.line} />
      {curves.map((vgs, i) => {
        const vov = vgs - vth;
        const id = (vds: number) => (vds < vov ? k * (vov * vds - (vds * vds) / 2) : 0.5 * k * vov * vov * (1 + 0.04 * (vds - vov)));
        return (
          <g key={vgs}>
            <path d={plot(X0, Y0, W, (u) => id(u * 5) * 26)} fill="none" stroke={[K.a, K.b, K.c, K.d][i]} strokeWidth={2.2} />
            <T x={X0 + W + 4} y={Y0 - id(5) * 26 + 4} s={10} c={[K.a, K.b, K.c, K.d][i]} a="left">
              {`${vgs}V`}
            </T>
          </g>
        );
      })}
      <path d={plot(X0, Y0, (2.5 / 5) * W, (u) => 0.5 * k * (u * 2.5) ** 2 * 26)} fill="none" stroke={tc("rgba(15,23,42,.5)")} strokeDasharray="4 4" strokeWidth={1.4} />
      <T x={X0 + 40} y={60} s={11} c={K.dim} b>
        לינארי
      </T>
      <T x={X0 + 200} y={60} s={11} c={K.dim} b>
        רוויה
      </T>
      <T x={X0 + W} y={Y0 + 16} s={10.5} c={K.dim} a="right">
        V_DS
      </T>
      <T x={X0 + 6} y={16} s={10.5} c={K.dim} a="left">
        I_D
      </T>
      <T x={X0 + W + 4} y={30} s={9.5} c={K.dim} a="left">
        V_GS
      </T>
    </Svg>
  );
}

export function CmosInverter() {
  return (
    <Svg h={250}>
      <Wire d="M200 20 V58 M200 112 V138 M200 192 V230" c={K.line} />
      <T x={210} y={26} s={11} c={K.d} a="left" b>
        V_DD
      </T>
      <path d="M186 224 H214 M191 230 H209 M196 236 H204" stroke={K.line} strokeWidth={2} />
      <Box x={178} y={58} w={44} h={54} label="PMOS" c={K.d} s={10.5} />
      <Box x={178} y={138} w={44} h={54} label="NMOS" c={K.a} s={10.5} />
      <Wire d="M60 125 H140 V85 H178 M140 125 V165 H178" c={K.c} />
      <circle cx={140} cy={125} r={3.5} fill={K.c} />
      <T x={60} y={116} s={11.5} c={K.c} a="left" b>
        כניסה
      </T>
      <Wire d="M200 125 H320" c={K.b} />
      <circle cx={200} cy={125} r={3.5} fill={K.b} />
      <T x={320} y={116} s={11.5} c={K.b} a="right" b>
        יציאה
      </T>
      <T x={290} y={160} s={10.5} c={K.dim}>
        כניסה 1 ← NMOS פתוח ← יציאה 0
      </T>
      <T x={290} y={178} s={10.5} c={K.dim}>
        כניסה 0 ← PMOS פתוח ← יציאה 1
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- RLC
export function LcTank() {
  const frame = (x: number, cap: number, cur: number, label: string) => (
    <g>
      <rect x={x} y={30} width={74} height={120} rx={10} fill={K.dark} stroke={K.line} />
      {/* capacitor */}
      <line x1={x + 14} y1={60} x2={x + 34} y2={60} stroke={K.w} strokeWidth={3} />
      <line x1={x + 14} y1={70} x2={x + 34} y2={70} stroke={K.w} strokeWidth={3} />
      <rect x={x + 16} y={52} width={16} height={6} fill={K.c} opacity={Math.abs(cap)} />
      <T x={x + 24} y={50} s={9} c={K.c}>
        {cap > 0.1 ? "+ −" : cap < -0.1 ? "− +" : ""}
      </T>
      {/* inductor */}
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${x + 46} ${86 + i * 12} q12 6 0 12`} fill="none" stroke={K.e} strokeWidth={2.4} />
      ))}
      <Wire d={`M${x + 24} 70 V140 H${x + 46} V134 M${x + 24} 60 V40 H${x + 46} V86`} c={K.line} w={1.4} />
      {Math.abs(cur) > 0.1 && <Arrow x1={x + 62} y1={cur > 0 ? 130 : 90} x2={x + 62} y2={cur > 0 ? 90 : 130} c={K.g} w={1.8} head={6} />}
      <rect x={x + 8} y={158} width={26} height={6} rx={3} fill={K.c} opacity={0.25 + 0.75 * cap * cap} />
      <rect x={x + 40} y={158} width={26} height={6} rx={3} fill={K.e} opacity={0.25 + 0.75 * cur * cur} />
      <T x={x + 37} y={184} s={10.5} c={K.dim}>
        {label}
      </T>
    </g>
  );
  return (
    <Svg h={200}>
      {frame(8, 1, 0, "קבל מלא")}
      {frame(96, 0, 1, "זרם מקסימלי")}
      {frame(184, -1, 0, "מלא הפוך")}
      {frame(272, 0, -1, "זרם הפוך")}
      <T x={180} y={18} s={10.5} c={K.dim}>
        פס צהוב: אנרגיה בקבל · פס סגול: אנרגיה בסליל
      </T>
    </Svg>
  );
}

export function DampingCurves() {
  const X0 = 30;
  const Y0 = 190;
  const W = 310;
  const H = 120;
  const step = (z: number) => (u: number) => {
    const t = u * 12;
    if (z < 1) {
      const wd = Math.sqrt(1 - z * z);
      return 1 - Math.exp(-z * t) * (Math.cos(wd * t) + (z / wd) * Math.sin(wd * t));
    }
    if (z === 1) return 1 - Math.exp(-t) * (1 + t);
    const r1 = -z + Math.sqrt(z * z - 1);
    const r2 = -z - Math.sqrt(z * z - 1);
    return 1 + (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r1 - r2);
  };
  return (
    <Svg h={230}>
      <Wire d={`M${X0} 30 V${Y0} H${X0 + W}`} c={K.line} />
      <line x1={X0} y1={Y0 - H} x2={X0 + W} y2={Y0 - H} stroke={tc("rgba(15,23,42,.25)")} strokeDasharray="4 4" />
      <path d={plot(X0, Y0, W, (u) => step(0.15)(u) * H)} fill="none" stroke={K.d} strokeWidth={2.4} />
      <path d={plot(X0, Y0, W, (u) => step(1)(u) * H)} fill="none" stroke={K.g} strokeWidth={2.4} />
      <path d={plot(X0, Y0, W, (u) => step(3)(u) * H)} fill="none" stroke={K.a} strokeWidth={2.4} />
      <T x={X0 + 62} y={36} s={11} c={K.d} b>
        תת-ריסון (ζ = 0.15)
      </T>
      <T x={X0 + 190} y={Y0 - H - 8} s={11} c={K.g} b>
        קריטי (ζ = 1)
      </T>
      <T x={X0 + 240} y={Y0 - 50} s={11} c={K.a} b>
        על-ריסון (ζ = 3)
      </T>
      <T x={X0 + W} y={Y0 + 16} s={10.5} c={K.dim} a="right">
        זמן
      </T>
    </Svg>
  );
}

export function ResonanceCurve() {
  const X0 = 30;
  const Y0 = 200;
  const W = 310;
  const curve = (Q: number) => (u: number) => {
    const x = 0.3 + u * 1.4; // f / f0
    return 150 / Math.sqrt(1 + Q * Q * (x - 1 / x) ** 2) * Math.min(1, Q / 12);
  };
  return (
    <Svg h={230}>
      <Wire d={`M${X0} 20 V${Y0} H${X0 + W}`} c={K.line} />
      <line x1={X0 + ((1 - 0.3) / 1.4) * W} y1={20} x2={X0 + ((1 - 0.3) / 1.4) * W} y2={Y0} stroke={K.c} strokeDasharray="4 4" />
      <path d={plot(X0, Y0, W, curve(2), 300)} fill="none" stroke={K.a} strokeWidth={2.2} />
      <path d={plot(X0, Y0, W, curve(5), 300)} fill="none" stroke={K.b} strokeWidth={2.2} />
      <path d={plot(X0, Y0, W, curve(12), 300)} fill="none" stroke={K.d} strokeWidth={2.4} />
      <T x={X0 + ((1 - 0.3) / 1.4) * W} y={Y0 + 16} s={11} c={K.c} b>
        f₀
      </T>
      <T x={X0 + 210} y={50} s={11} c={K.d} b>
        Q = 12 (חד)
      </T>
      <T x={X0 + 236} y={130} s={11} c={K.b} b>
        Q = 5
      </T>
      <T x={X0 + 250} y={168} s={11} c={K.a} b>
        Q = 2
      </T>
      <T x={X0 + 6} y={16} s={10.5} c={K.dim} a="left">
        זרם
      </T>
      <T x={X0 + W} y={Y0 + 16} s={10.5} c={K.dim} a="right">
        תדר
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- transmission lines
export function TlineLadder() {
  return (
    <Svg h={190}>
      <Wire d="M20 60 H340 M20 150 H340" c={K.line} />
      {[0, 1, 2, 3, 4].map((i) => {
        const x = 40 + i * 62;
        return (
          <g key={i}>
            {[0, 1, 2].map((j) => (
              <path key={j} d={`M${x + j * 10} 60 q5 -10 10 0`} fill={K.dark} stroke={K.e} strokeWidth={2.2} />
            ))}
            <Wire d={`M${x + 38} 60 V96 M${x + 38} 114 V150`} c={K.line} />
            <line x1={x + 28} y1={96} x2={x + 48} y2={96} stroke={K.w} strokeWidth={3} />
            <line x1={x + 28} y1={114} x2={x + 48} y2={114} stroke={K.w} strokeWidth={3} />
          </g>
        );
      })}
      <T x={56} y={40} s={11} c={K.e} b>
        L′·Δz
      </T>
      <T x={112} y={136} s={11} c={K.w} b>
        C′·Δz
      </T>
      <T x={180} y={180} s={11} c={K.dim}>
        הגל ״טוען ופורק״ את התאים בזה אחר זה
      </T>
    </Svg>
  );
}

export function Reflections() {
  const row = (y: number, label: string, gamma: number, color: string) => (
    <g>
      <line x1={20} y1={y} x2={300} y2={y} stroke={K.line} strokeWidth={2} />
      <path d={`M60 ${y} L70 ${y - 22} L100 ${y - 22} L110 ${y}`} fill={tc("rgba(59,91,219,.25)")} stroke={K.a} strokeWidth={1.8} />
      <Arrow x1={118} y1={y - 12} x2={150} y2={y - 12} c={K.a} w={1.4} head={5} />
      {gamma !== 0 && (
        <>
          <path d={`M200 ${y} L210 ${y - 22 * gamma} L240 ${y - 22 * gamma} L250 ${y}`} fill={tc("rgba(217,119,6,.25)")} stroke={color} strokeWidth={1.8} />
          <Arrow x1={196} y1={y + (gamma > 0 ? -12 : 12)} x2={164} y2={y + (gamma > 0 ? -12 : 12)} c={color} w={1.4} head={5} />
        </>
      )}
      <rect x={300} y={y - 14} width={12} height={28} rx={2} fill={K.panel} stroke={color} />
      <T x={322} y={y + 4} s={11} c={color} a="left" b>
        {label}
      </T>
    </g>
  );
  return (
    <Svg h={220}>
      {row(50, "מותאם", 0, K.g)}
      {row(120, "פתוח", 1, K.c)}
      {row(190, "קצר", -1, K.d)}
      <T x={180} y={14} s={10.5} c={K.dim}>
        פולס יוצא (כחול) ופולס חוזר (צהוב)
      </T>
    </Svg>
  );
}

export function QuarterWave() {
  return (
    <Svg h={170}>
      <Wire d="M20 70 H120 M20 110 H120" c={K.a} w={3} />
      <Wire d="M120 66 H250 M120 114 H250" c={K.c} w={6} />
      <rect x={250} y={70} width={22} height={40} rx={3} fill={K.panel} stroke={K.d} strokeWidth={2} />
      <T x={70} y={58} s={11} c={K.a} b>
        Z₁ = 50Ω
      </T>
      <T x={185} y={54} s={11} c={K.c} b>
        Z₀ = √(Z₁Z₂) = 70.7Ω
      </T>
      <T x={290} y={94} s={11} c={K.d} a="left" b>
        Z₂ = 100Ω
      </T>
      <Arrow x1={120} y1={136} x2={250} y2={136} c={K.dim} w={1.3} both head={5} />
      <T x={185} y={154} s={11} c={K.dim} b>
        λ/4
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- Laplace
export function SPlane() {
  const cx = 180;
  const cy = 120;
  const resp = (x: number, y: number, sigma: number, w: number, color: string) => (
    <g>
      <circle cx={x} cy={y} r={5} fill="none" stroke={color} strokeWidth={2.4} />
      <path d={`M${x - 4} ${y - 4} L${x + 4} ${y + 4} M${x + 4} ${y - 4} L${x - 4} ${y + 4}`} stroke={color} strokeWidth={2} />
      <path
        d={plot(x - 22, y - 26, 44, (u) => {
          const t = u * 6;
          const env = Math.exp(sigma * t);
          return Math.max(-14, Math.min(14, 10 * env * (w ? Math.cos(w * t) : 1)));
        }, 120)}
        fill="none"
        stroke={color}
        strokeWidth={1.6}
      />
    </g>
  );
  return (
    <Svg h={240}>
      <rect x={20} y={20} width={160} height={200} fill={tc("rgba(22,163,74,.06)")} />
      <rect x={180} y={20} width={160} height={200} fill={tc("rgba(225,29,72,.06)")} />
      <line x1={20} y1={cy} x2={340} y2={cy} stroke={K.line} />
      <line x1={cx} y1={20} x2={cx} y2={220} stroke={K.line} />
      <T x={334} y={cy - 6} s={11} c={K.dim} a="right">
        σ
      </T>
      <T x={cx + 8} y={30} s={11} c={K.dim} a="left">
        jω
      </T>
      {resp(70, 70, -0.6, 3, K.g)}
      {resp(110, cy, -0.6, 0, K.g)}
      {resp(cx, 60, 0, 3, K.c)}
      {resp(270, 70, 0.25, 3, K.d)}
      {resp(250, cy + 50, 0.3, 0, K.d)}
      <T x={90} y={212} s={11} c={K.g} b>
        יציב: דועך
      </T>
      <T x={270} y={212} s={11} c={K.d} b>
        לא יציב: גדל
      </T>
      <T x={cx + 8} y={86} s={10} c={K.c} a="left">
        על הציר: נמשך
      </T>
    </Svg>
  );
}

export function PoleStep() {
  const zs: [number, string][] = [
    [0.2, K.d],
    [0.7, K.g],
    [1.5, K.a],
  ];
  const step = (z: number) => (u: number) => {
    const t = u * 9;
    if (z < 1) {
      const wd = Math.sqrt(1 - z * z);
      return 1 - Math.exp(-z * t) * (Math.cos(wd * t) + (z / wd) * Math.sin(wd * t));
    }
    const r1 = -z + Math.sqrt(z * z - 1);
    const r2 = -z - Math.sqrt(z * z - 1);
    return 1 + (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r1 - r2);
  };
  const cx = 100;
  const cy = 115;
  const R = 60;
  return (
    <Svg h={230}>
      <line x1={20} y1={cy} x2={170} y2={cy} stroke={K.line} />
      <line x1={cx + 50} y1={30} x2={cx + 50} y2={200} stroke={K.line} />
      <path d={`M${cx + 50} ${cy - R} A ${R} ${R} 0 0 0 ${cx + 50} ${cy + R}`} fill="none" stroke={tc("rgba(15,23,42,.2)")} strokeDasharray="3 4" />
      {zs.map(([z, c]) => {
        const pts = z < 1 ? [[-z * R, Math.sqrt(1 - z * z) * R], [-z * R, -Math.sqrt(1 - z * z) * R]] : [[(-z + Math.sqrt(z * z - 1)) * R, 0], [(-z - Math.sqrt(z * z - 1)) * R * 0.6, 0]];
        return pts.map(([x, y], i) => (
          <path key={`${z}${i}`} d={`M${cx + 50 + x - 4} ${cy - y - 4} l8 8 m0 -8 l-8 8`} stroke={c} strokeWidth={2.2} />
        ));
      })}
      <T x={cx} y={214} s={10.5} c={K.dim}>
        קטבים (מעגל ברדיוס ω₀)
      </T>
      <Wire d="M190 30 V190 H346" c={K.line} />
      <line x1={190} y1={190 - 100} x2={346} y2={190 - 100} stroke={tc("rgba(15,23,42,.25)")} strokeDasharray="4 4" />
      {zs.map(([z, c]) => (
        <path key={z} d={plot(190, 190, 156, (u) => step(z)(u) * 100)} fill="none" stroke={c} strokeWidth={2.2} />
      ))}
      <T x={268} y={214} s={10.5} c={K.dim}>
        תגובה למדרגה
      </T>
      <T x={300} y={40} s={10.5} c={K.d} a="left" b>
        ζ=0.2
      </T>
      <T x={300} y={78} s={10.5} c={K.g} a="left" b>
        ζ=0.7
      </T>
      <T x={300} y={140} s={10.5} c={K.a} a="left" b>
        ζ=1.5
      </T>
    </Svg>
  );
}

export function PoleZeroBode() {
  const X0 = 40;
  const W = 300;
  const lx = (dec: number) => X0 + (dec / 4) * W;
  const y = (db: number) => 50 - db * 1.6;
  return (
    <Svg h={220}>
      <Wire d={`M${X0} 24 V196 H${X0 + W}`} c={K.line} />
      <path d={`M${X0} ${y(0)} H${lx(1)} L${lx(2)} ${y(-20)} H${lx(3)} L${lx(4)} ${y(-60)}`} fill="none" stroke={K.a} strokeWidth={2.6} />
      <circle cx={lx(1)} cy={y(0)} r={5} fill="none" stroke={K.d} strokeWidth={2} />
      <path d={`M${lx(1) - 4} ${y(0) - 4} l8 8 m0 -8 l-8 8`} stroke={K.d} strokeWidth={2} />
      <circle cx={lx(2)} cy={y(-20)} r={5} fill="none" stroke={K.g} strokeWidth={2} />
      <path d={`M${lx(3) - 4} ${y(-20) - 4} l8 8 m0 -8 l-8 8`} stroke={K.d} strokeWidth={2} />
      <path d={`M${lx(3) + 6} ${y(-20) - 4} l8 8 m0 -8 l-8 8`} stroke={K.d} strokeWidth={2} />
      <T x={lx(1)} y={y(0) - 12} s={10.5} c={K.d} b>
        קוטב: −20dB/dec
      </T>
      <T x={lx(2) + 6} y={y(-20) + 20} s={10.5} c={K.g} b>
        אפס: מבטל
      </T>
      <T x={lx(3) + 4} y={y(-20) - 12} s={10.5} c={K.d} b>
        שני קטבים: −40
      </T>
      <T x={X0 + W} y={212} s={10.5} c={K.dim} a="right">
        log f
      </T>
      <T x={X0 + 6} y={20} s={10.5} c={K.dim} a="left">
        |H| [dB]
      </T>
    </Svg>
  );
}

