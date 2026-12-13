import type { ReactElement } from "react";
import { Arrow, K, Svg, T, Wire, plot } from "./kit";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------- elevator
export function ElevatorRopes() {
  return (
    <Svg h={250}>
      {/* machine room + sheave */}
      <rect x={60} y={14} width={240} height={46} rx={8} fill={K.panel} stroke={K.line} />
      <T x={110} y={42} s={11} c={K.dim}>
        חדר מכונות
      </T>
      <circle cx={210} cy={46} r={26} fill={K.panel} stroke={K.c} strokeWidth={2.4} />
      <circle cx={210} cy={46} r={5} fill={K.c} />
      <T x={242} y={42} s={11} c={K.c} b a="left">
        גלגלת + מנוע
      </T>
      {/* ropes */}
      <Wire d="M184 46 V110" c={K.text} w={2.4} />
      <Wire d="M236 46 V140" c={K.text} w={2.4} />
      <path d="M184 46 A26 26 0 0 1 236 46" fill="none" stroke={K.text} strokeWidth={2.4} />
      {/* car */}
      <rect x={140} y={110} width={80} height={100} rx={6} fill={tc("rgba(59,91,219,.18)")} stroke={K.a} strokeWidth={2.2} />
      <T x={180} y={150} s={13} c={K.a} b>
        תא
      </T>
      <T x={180} y={168} s={10.5} c={K.dim}>
        1000kg + עומס
      </T>
      {/* counterweight */}
      <rect x={224} y={140} width={26} height={70} rx={4} fill={tc("rgba(217,119,6,.25)")} stroke={K.c} strokeWidth={2.2} />
      <T x={296} y={172} s={11} c={K.c} b>
        משקל נגד
      </T>
      <T x={296} y={188} s={10} c={K.dim}>
        תא + ½ עומס
      </T>
      {/* rails + arrows */}
      <line x1={132} y1={70} x2={132} y2={222} stroke={K.line} strokeWidth={2} strokeDasharray="6 4" />
      <line x1={258} y1={70} x2={258} y2={222} stroke={K.line} strokeWidth={2} strokeDasharray="6 4" />
      <Arrow x1={110} y1={200} x2={110} y2={150} c={K.a} w={2.2} />
      <Arrow x1={270} y1={110} x2={270} y2={140} c={K.c} w={2.2} />
      <T x={70} y={176} s={10.5} c={K.a}>
        עולה
      </T>
      <T x={180} y={240} s={10.5} c={K.dim}>
        מסילות מובילות (קו מקווקו)
      </T>
    </Svg>
  );
}

export function SCurve() {
  const x0 = 50;
  const L = 280;
  // piecewise jerk: +j, 0, -j, 0, -j, 0, +j  (normalized 7 phases)
  const seg = [1, 1.2, 1, 3, 1, 1.2, 1];
  const tot = seg.reduce((a, b) => a + b, 0);
  const jerk = [1, 0, -1, 0, -1, 0, 1];
  const N = 280;
  const a: number[] = [];
  const v: number[] = [];
  let av = 0;
  let vv = 0;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * tot;
    let acc = 0;
    let k = 0;
    while (k < 6 && t > acc + seg[k]) acc += seg[k++];
    const dt = tot / N;
    av += jerk[k] * dt;
    vv += av * dt;
    a.push(av);
    v.push(vv);
  }
  const amax = Math.max(...a.map(Math.abs));
  const vmax = Math.max(...v);
  const at = (arr: number[], u: number) => arr[Math.min(N, Math.round(u * N))];
  return (
    <Svg h={240}>
      <line x1={x0} y1={92} x2={x0 + L} y2={92} stroke={K.line} />
      <line x1={x0} y1={200} x2={x0 + L} y2={200} stroke={K.line} />
      <path d={plot(x0, 92, L, (u) => (66 * at(v, u)) / vmax)} fill="none" stroke={K.a} strokeWidth={2.6} />
      <path d={plot(x0, 200, L, (u) => (38 * at(a, u)) / amax)} fill="none" stroke={K.c} strokeWidth={2.4} />
      <T x={x0 + 4} y={20} s={11.5} c={K.a} b a="left">
        מהירות v(t)
      </T>
      <T x={x0 + 4} y={128} s={11.5} c={K.c} b a="left">
        תאוצה a(t)
      </T>
      <T x={x0 + L - 4} y={150} s={10.5} c={K.dim} a="right">
        שיפוע התאוצה = ג׳רק (מוגבל)
      </T>
      <T x={x0 + L} y={226} s={10.5} c={K.dim} a="right">
        זמן
      </T>
      <T x={x0 + 70} y={110} s={10} c={K.dim}>
        האצה
      </T>
      <T x={x0 + 140} y={110} s={10} c={K.dim}>
        מהירות קבועה
      </T>
      <T x={x0 + 220} y={110} s={10} c={K.dim}>
        האטה
      </T>
    </Svg>
  );
}

export function SafetyGear() {
  return (
    <Svg h={240}>
      {/* governor at top */}
      <circle cx={80} cy={46} r={26} fill={K.panel} stroke={K.e} strokeWidth={2.2} />
      <circle cx={80} cy={46} r={4} fill={K.e} />
      <path d="M80 46 L66 30 M80 46 L94 30" stroke={K.e} strokeWidth={3} strokeLinecap="round" />
      <T x={114} y={30} s={11} c={K.e} b a="left">
        ווסת מהירות
      </T>
      <T x={114} y={46} s={10} c={K.dim} a="left">
        משקולות נפתחות במהירות־יתר
      </T>
      {/* governor rope loop */}
      <Wire d="M54 46 V214" c={K.e} w={1.8} dash="5 3" />
      <Wire d="M106 46 V214" c={K.e} w={1.8} />
      {/* car */}
      <rect x={170} y={100} width={100} height={92} rx={6} fill={tc("rgba(59,91,219,.16)")} stroke={K.a} strokeWidth={2} />
      <T x={220} y={150} s={12} c={K.a} b>
        תא
      </T>
      {/* linkage from governor rope to car */}
      <Wire d="M106 160 H170" c={K.e} w={2} />
      {/* rails */}
      <rect x={148} y={70} width={8} height={160} fill={K.line} />
      <rect x={284} y={70} width={8} height={160} fill={K.line} />
      {/* wedges */}
      <path d="M156 192 L170 180 L170 206 Z" fill={K.d} />
      <path d="M284 192 L270 180 L270 206 Z" fill={K.d} />
      <T x={220} y={222} s={11} c={K.d} b>
        טריזים נלחצים למסילות
      </T>
      <Arrow x1={330} y1={110} x2={330} y2={170} c={K.d} w={2.2} />
      <T x={330} y={96} s={10} c={K.d}>
        מהירות־יתר
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- engine
function Cylinder({ x, piston, label, sub, inV, exV, spark, color }: { x: number; piston: number; label: string; sub: string; inV: boolean; exV: boolean; spark?: boolean; color: string }) {
  return (
    <g>
      <rect x={x} y={50} width={64} height={110} rx={4} fill={tc("rgba(15,23,42,.04)")} stroke={K.line} strokeWidth={1.6} />
      <rect x={x + 2} y={52} width={60} height={piston - 52} fill={color} opacity={0.35} />
      <rect x={x + 2} y={piston} width={60} height={20} rx={3} fill={K.panel} stroke={K.text} strokeWidth={1.6} />
      <line x1={x + 32} y1={piston + 20} x2={x + 32} y2={186} stroke={K.text} strokeWidth={2} />
      {/* valves */}
      <path d={`M${x + 14} 40 V${inV ? 58 : 50}`} stroke={K.b} strokeWidth={3} />
      <path d={`M${x + 50} 40 V${exV ? 58 : 50}`} stroke={K.d} strokeWidth={3} />
      {spark && <path d={`M${x + 32} 52 l-6 10 l8 0 l-6 10`} fill="none" stroke={K.c} strokeWidth={2.2} />}
      <T x={x + 32} y={24} s={11.5} c={K.text} b>
        {label}
      </T>
      <T x={x + 32} y={206} s={10} c={K.dim}>
        {sub}
      </T>
    </g>
  );
}

export function FourStroke() {
  return (
    <Svg w={360} h={220}>
      <Cylinder x={14} piston={128} label="יניקה" sub="שסתום יניקה פתוח" inV exV={false} color={K.b} />
      <Cylinder x={100} piston={64} label="דחיסה" sub="שניהם סגורים" inV={false} exV={false} color={K.c} />
      <Cylinder x={186} piston={110} label="עבודה" sub="הצתה ⇒ דחיפה" inV={false} exV={false} spark color={K.d} />
      <Cylinder x={272} piston={66} label="פליטה" sub="שסתום פליטה פתוח" inV={false} exV color={K.line} />
    </Svg>
  );
}

export function OttoPV() {
  // P ∝ V^-γ adiabats between V1=1 and V2=r
  const g = 1.4;
  const r = 8;
  const px = (V: number) => 60 + ((V - 1) / (r - 1)) * 250;
  const py = (P: number) => 200 - P * 9;
  const P1 = 1;
  const P2 = P1 * Math.pow(r, g);
  const P3 = P2 * 1.9;
  const P4 = P3 / Math.pow(r, g);
  const n = 50;
  let comp = "";
  let expn = "";
  for (let i = 0; i <= n; i++) {
    const V = r - ((r - 1) * i) / n;
    comp += `${i ? "L" : "M"}${px(V).toFixed(1)} ${py(Math.min(19, (P1 * Math.pow(r / V, g)) / P2 * 9.5)).toFixed(1)} `;
  }
  for (let i = 0; i <= n; i++) {
    const V = 1 + ((r - 1) * i) / n;
    expn += `${i ? "L" : "M"}${px(V).toFixed(1)} ${py(Math.min(19, (P3 / Math.pow(V, g)) / P2 * 9.5)).toFixed(1)} `;
  }
  const s = (P: number) => py((P / P2) * 9.5);
  const area = `${expn} L${px(r)} ${s(P1)} ${comp.replace(/^M/, "L")} Z`;
  return (
    <Svg h={252}>
      <line x1={50} y1={210} x2={330} y2={210} stroke={K.line} />
      <line x1={50} y1={210} x2={50} y2={14} stroke={K.line} />
      <path d={area} fill={tc("rgba(59,91,219,.16)")} stroke="none" />
      <path d={comp} fill="none" stroke={K.b} strokeWidth={2.4} />
      <path d={expn} fill="none" stroke={K.d} strokeWidth={2.4} />
      <line x1={px(1)} y1={s(P2)} x2={px(1)} y2={s(P3)} stroke={K.c} strokeWidth={2.6} />
      <line x1={px(r)} y1={s(P4)} x2={px(r)} y2={s(P1)} stroke={K.line} strokeWidth={2.4} />
      <T x={px(1) + 8} y={s(P3) + 4} s={11} c={K.c} b a="left">
        הצתה (V קבוע)
      </T>
      <T x={180} y={140} s={11} c={K.a} b>
        עבודה = השטח
      </T>
      <T x={250} y={185} s={10.5} c={K.b} b>
        דחיסה
      </T>
      <T x={250} y={150} s={10.5} c={K.d} b>
        התפשטות
      </T>
      <T x={330} y={246} s={10.5} c={K.dim} a="right">
        נפח V
      </T>
      <T x={56} y={20} s={10.5} c={K.dim} a="left">
        לחץ P
      </T>
      <T x={px(1)} y={226} s={10} c={K.dim}>
        V_min
      </T>
      <T x={px(r)} y={226} s={10} c={K.dim}>
        V_max
      </T>
    </Svg>
  );
}

export function EnginePower() {
  const x0 = 50;
  const L = 270;
  const torque = (u: number) => 100 + 40 * Math.sin(Math.PI * Math.min(1, u * 1.15)) - 30 * Math.max(0, u - 0.75) * 4;
  const power = (u: number) => (torque(u) * u) / 1.05;
  return (
    <Svg h={230}>
      <line x1={x0} y1={196} x2={x0 + L} y2={196} stroke={K.line} />
      <line x1={x0} y1={196} x2={x0} y2={20} stroke={K.line} />
      <path d={plot(x0, 196, L, (u) => torque(u) * 0.9)} fill="none" stroke={K.a} strokeWidth={2.6} />
      <path d={plot(x0, 196, L, (u) => power(u) * 1.15)} fill="none" stroke={K.d} strokeWidth={2.6} />
      <T x={x0 + 40} y={52} s={11.5} c={K.a} b>
        מומנט
      </T>
      <T x={x0 + L - 40} y={36} s={11.5} c={K.d} b>
        הספק = מומנט × ω
      </T>
      <T x={x0 + L} y={214} s={10.5} c={K.dim} a="right">
        סל״ד
      </T>
      <T x={x0 + 140} y={186} s={10} c={K.dim}>
        תיבת ההילוכים שומרת את המנוע כאן
      </T>
      <rect x={x0 + 110} y={20} width={110} height={150} fill={tc("rgba(22,163,74,.08)")} />
    </Svg>
  );
}

// ---------------------------------------------------------------- pump
export function PumpCurve() {
  const x0 = 50;
  const L = 270;
  const pumpH = (u: number) => 160 * (1 - u * u);
  const sysH = (u: number) => 50 + 170 * u * u;
  const uop = Math.sqrt(110 / 330);
  return (
    <Svg h={230}>
      <line x1={x0} y1={200} x2={x0 + L} y2={200} stroke={K.line} />
      <line x1={x0} y1={200} x2={x0} y2={20} stroke={K.line} />
      <path d={plot(x0, 200, L, pumpH)} fill="none" stroke={K.a} strokeWidth={2.6} />
      <path d={plot(x0, 200, L * 0.86, (u) => sysH(u * 0.86))} fill="none" stroke={K.c} strokeWidth={2.6} />
      <line x1={x0} y1={150} x2={x0 + 30} y2={150} stroke={K.c} strokeDasharray="4 3" />
      <circle cx={x0 + L * uop} cy={200 - pumpH(uop)} r={6} fill={K.g} />
      <T x={x0 + L * uop + 10} y={200 - pumpH(uop) - 10} s={11} c={K.g} b a="left">
        נקודת עבודה
      </T>
      <T x={x0 + 8} y={30} s={11} c={K.a} b a="left">
        עקומת משאבה H(Q)
      </T>
      <T x={x0 + L - 4} y={60} s={11} c={K.c} b a="right">
        עקומת מערכת
      </T>
      <T x={x0 + 40} y={166} s={10} c={K.c} a="left">
        גובה סטטי
      </T>
      <T x={x0 + L} y={218} s={10.5} c={K.dim} a="right">
        ספיקה Q
      </T>
      <T x={x0 + 4} y={14} s={10.5} c={K.dim} a="left">
        עומד H
      </T>
    </Svg>
  );
}

export function WaterCircuit() {
  return (
    <Svg w={360} h={220}>
      {/* water side */}
      <T x={90} y={18} s={12} c={K.w} b>
        מים
      </T>
      <rect x={20} y={30} width={140} height={140} rx={10} fill="none" stroke={K.w} strokeWidth={4} />
      <circle cx={20} cy={100} r={16} fill={K.panel} stroke={K.a} strokeWidth={2.2} />
      <path d="M12 100 l12 -6 v12 z" fill={K.a} />
      <T x={20} y={190} s={10} c={K.a}>
        משאבה
      </T>
      <rect x={70} y={22} width={30} height={16} rx={3} fill={K.panel} stroke={K.c} strokeWidth={2} />
      <T x={85} y={58} s={10} c={K.c}>
        ברז
      </T>
      <circle cx={160} cy={100} r={13} fill={K.panel} stroke={K.g} strokeWidth={2} />
      <T x={160} y={104} s={9} c={K.g} b>
        מד
      </T>
      {/* electric side */}
      <T x={270} y={18} s={12} c={K.c} b>
        חשמל
      </T>
      <rect x={200} y={30} width={140} height={140} rx={6} fill="none" stroke={K.line} strokeWidth={2} />
      <circle cx={200} cy={100} r={14} fill={K.panel} stroke={K.a} strokeWidth={2} />
      <T x={200} y={104} s={10} c={K.a} b>
        +
      </T>
      <path d="M255 30 l5 -7 l5 7 l5 -7 l5 7 l5 -7" fill="none" stroke={K.c} strokeWidth={2.2} />
      <circle cx={340} cy={100} r={12} fill={K.panel} stroke={K.g} strokeWidth={2} />
      <T x={340} y={104} s={10} c={K.g} b>
        A
      </T>
      {/* mapping */}
      <T x={180} y={196} s={10.5} c={K.dim}>
        לחץ ⇔ מתח · ספיקה ⇔ זרם · ברז ⇔ נגד · מד-מים ⇔ אמפרמטר
      </T>
      <T x={180} y={214} s={10} c={K.dim}>
        ההבדל: הפסד בצנרת ⁦∝ Q²⁩ (לא ליניארי)
      </T>
    </Svg>
  );
}

export function UltrasonicMeter() {
  return (
    <Svg h={210}>
      <rect x={20} y={70} width={320} height={70} fill={tc("rgba(2,132,199,.12)")} stroke={K.w} strokeWidth={2} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Arrow key={i} x1={40 + i * 60} y1={105} x2={80 + i * 60} y2={105} c={K.w} w={1.6} head={6} />
      ))}
      <T x={180} y={160} s={10.5} c={K.w}>
        זרימת המים v ⟶
      </T>
      <rect x={70} y={52} width={30} height={18} rx={3} fill={K.panel} stroke={K.a} strokeWidth={2} />
      <rect x={260} y={140} width={30} height={18} rx={3} fill={K.panel} stroke={K.d} strokeWidth={2} />
      <T x={85} y={44} s={10.5} c={K.a} b>
        מתמר A
      </T>
      <T x={275} y={176} s={10.5} c={K.d} b>
        מתמר B
      </T>
      <line x1={92} y1={70} x2={268} y2={140} stroke={K.a} strokeWidth={2.2} strokeDasharray="6 4" />
      <line x1={80} y1={70} x2={256} y2={140} stroke={K.d} strokeWidth={2.2} strokeDasharray="2 4" />
      <T x={250} y={30} s={10.5} c={K.a} a="right">
        A⟶B עם הזרם: מהיר
      </T>
      <T x={180} y={196} s={10.5} c={K.d}>
        ⁦B⟶A⁩ נגד הזרם: איטי · ⁦Δt ∝ v⁩
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- wifi
export function WifiChannels() {
  const x0 = 20;
  const step = 21;
  const out: ReactElement[] = [];
  for (let ch = 1; ch <= 13; ch++) {
    const cx = x0 + 40 + (ch - 1) * step;
    const good = ch === 1 || ch === 6 || ch === 11;
    out.push(
      <path
        key={ch}
        d={`M${cx - 47} 170 Q${cx - 40} 70 ${cx} 70 Q${cx + 40} 70 ${cx + 47} 170`}
        fill={good ? tc("rgba(22,163,74,.12)") : "none"}
        stroke={good ? K.g : K.line}
        strokeWidth={good ? 2.4 : 1}
        opacity={good ? 1 : 0.6}
      />,
      <T key={`t${ch}`} x={cx} y={190} s={10} c={good ? K.g : K.dim} b={good}>
        {String(ch)}
      </T>,
    );
  }
  return (
    <Svg h={230}>
      {out}
      <line x1={10} y1={170} x2={350} y2={170} stroke={K.line} />
      <T x={180} y={36} s={11.5} c={K.text} b>
        רוחב ערוץ ~20MHz, מרווח 5MHz
      </T>
      <T x={180} y={54} s={10.5} c={K.g}>
        רק 1, 6, 11 לא חופפים
      </T>
      <T x={180} y={214} s={10.5} c={K.dim}>
        מספר ערוץ (2.412 – 2.472 GHz)
      </T>
    </Svg>
  );
}

export function Ofdm() {
  const x0 = 30;
  const L = 300;
  const cols = [K.a, K.b, K.c, K.d, K.e];
  const sinc = (x: number) => (Math.abs(x) < 1e-6 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));
  return (
    <Svg h={210}>
      <line x1={x0} y1={150} x2={x0 + L} y2={150} stroke={K.line} />
      {cols.map((c, k) => (
        <g key={k}>
          <path d={plot(x0, 150, L, (u) => 100 * sinc((u * 8 - 1.5 - k * 1.25) / 1.25))} fill="none" stroke={c} strokeWidth={2} />
          <line x1={x0 + (L * (1.5 + k * 1.25)) / 8} y1={150} x2={x0 + (L * (1.5 + k * 1.25)) / 8} y2={50} stroke={c} strokeDasharray="3 3" opacity={0.6} />
        </g>
      ))}
      <T x={180} y={26} s={11} c={K.text} b>
        בשיא של כל תת-נשא — כל השכנים באפס
      </T>
      <T x={180} y={176} s={10.5} c={K.dim}>
        תדר ⟶
      </T>
      <T x={180} y={198} s={10} c={K.dim}>
        מאות תת-נשאים, כל אחד נושא סמל QAM משלו
      </T>
    </Svg>
  );
}

export function Csma() {
  const row = (y: number, label: string, items: { x: number; w: number; c: string; t: string }[]) => (
    <g>
      <T x={340} y={y + 14} s={10.5} c={K.text} b a="right">
        {label}
      </T>
      <line x1={20} y1={y + 24} x2={290} y2={y + 24} stroke={K.line} />
      {items.map((it, i) => (
        <g key={i}>
          <rect x={it.x} y={y} width={it.w} height={20} rx={3} fill={it.c} opacity={0.85} />
          <T x={it.x + it.w / 2} y={y + 14} s={9.5} c={K.dark} b>
            {it.t}
          </T>
        </g>
      ))}
    </g>
  );
  return (
    <Svg h={220}>
      {row(20, "מכשיר A", [
        { x: 40, w: 40, c: K.line, t: "המתנה" },
        { x: 82, w: 90, c: K.a, t: "שידור" },
      ])}
      {row(66, "נתב", [{ x: 176, w: 30, c: K.g, t: "ACK" }])}
      {row(112, "מכשיר B", [
        { x: 40, w: 66, c: K.line, t: "backoff" },
        { x: 210, w: 30, c: K.line, t: "…" },
        { x: 242, w: 46, c: K.b, t: "שידור" },
      ])}
      {row(158, "התנגשות", [
        { x: 40, w: 90, c: K.d, t: "A + B יחד" },
      ])}
      <T x={150} y={206} s={10.5} c={K.dim}>
        אותו חריץ הוגרל ⇒ אין ACK ⇒ מכפילים חלון ומנסים שוב
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- camera
export function PixelWell() {
  return (
    <Svg h={230}>
      {/* photons */}
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <path d={`M${120 + i * 34} 14 l6 10 l-8 0 l6 10 l-6 10`} fill="none" stroke={K.c} strokeWidth={2} />
          <Arrow x1={124 + i * 34} y1={44} x2={124 + i * 34} y2={66} c={K.c} w={1.6} head={6} />
        </g>
      ))}
      <T x={300} y={30} s={11} c={K.c} b>
        פוטונים
      </T>
      {/* well */}
      <path d="M100 70 V190 H240 V70" fill="none" stroke={K.text} strokeWidth={2.6} />
      <rect x={102} y={130} width={136} height={58} fill={tc("rgba(59,91,219,.3)")} />
      {Array.from({ length: 18 }, (_, i) => (
        <circle key={i} cx={112 + (i % 9) * 15} cy={145 + Math.floor(i / 9) * 22} r={4} fill={K.a} />
      ))}
      <line x1={96} y1={78} x2={244} y2={78} stroke={K.d} strokeDasharray="5 4" strokeWidth={1.6} />
      <T x={300} y={82} s={10.5} c={K.d} b>
        קיבולת (Full Well)
      </T>
      <T x={300} y={98} s={10} c={K.dim}>
        מעל זה — לבן שרוף
      </T>
      <T x={300} y={160} s={10.5} c={K.a} b>
        אלקטרונים N
      </T>
      <T x={300} y={176} s={10} c={K.dim}>
        רעש ≈ √N
      </T>
      <T x={170} y={212} s={10.5} c={K.dim}>
        QE: איזה חלק מהפוטונים הופך לאלקטרונים
      </T>
    </Svg>
  );
}

export function Bayer() {
  const pat = [
    ["R", "G"],
    ["G", "B"],
  ];
  const col: Record<string, string> = { R: tc("#e11d48"), G: tc("#16a34a"), B: tc("#3b5bdb") };
  const cells: ReactElement[] = [];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 6; c++) {
      const ch = pat[r % 2][c % 2];
      cells.push(
        <g key={`${r}${c}`}>
          <rect x={50 + c * 36} y={24 + r * 36} width={34} height={34} rx={4} fill={col[ch]} opacity={0.75} />
          <T x={67 + c * 36} y={46 + r * 36} s={12} c={K.dark} b>
            {ch}
          </T>
        </g>,
      );
    }
  return (
    <Svg h={220}>
      {cells}
      <rect x={48} y={22} width={74} height={74} rx={6} fill="none" stroke={K.text} strokeWidth={2.4} />
      <T x={310} y={56} s={11} c={K.text} b>
        תא 2×2: RGGB
      </T>
      <T x={310} y={76} s={10} c={K.dim}>
        חצי מהפיקסלים ירוקים
      </T>
      <T x={180} y={190} s={10.5} c={K.dim}>
        כל פיקסל רואה צבע אחד; השניים האחרים מוערכים מהשכנים
      </T>
    </Svg>
  );
}

export function RollingShutter() {
  const rows = 12;
  const out: ReactElement[] = [];
  for (let r = 0; r < rows; r++) {
    const y = 30 + r * 13;
    const ang = 0.25 * r; // blade has rotated by the time this row is read
    const cx = 250;
    const cy = 108;
    // blade: line from centre at angle (0.3 + ang); show the part crossing this row
    const th = 0.3 + ang;
    const xAtRow = cx + ((y - cy) / Math.tan(th === 0 ? 0.001 : th));
    out.push(<rect key={`r${r}`} x={180} y={y - 5} width={150} height={10} fill={r % 2 ? tc("rgba(15,23,42,.04)") : "none"} />);
    if (xAtRow > 180 && xAtRow < 330) out.push(<rect key={`b${r}`} x={xAtRow - 5} y={y - 5} width={10} height={10} fill={K.d} />);
  }
  return (
    <Svg h={220}>
      {/* real blade */}
      <circle cx={90} cy={108} r={4} fill={K.text} />
      <line x1={30} y1={88} x2={150} y2={128} stroke={K.a} strokeWidth={6} strokeLinecap="round" />
      <T x={90} y={170} s={11} c={K.a} b>
        המציאות
      </T>
      {out}
      <T x={255} y={210} s={11} c={K.d} b>
        מה שהחיישן רואה
      </T>
      <Arrow x1={176} y1={30} x2={176} y2={180} c={K.dim} w={1.4} head={6} />
      <T x={170} y={20} s={10} c={K.dim} a="right">
        זמן קריאה
      </T>
    </Svg>
  );
}

