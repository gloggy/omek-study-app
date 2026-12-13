import type { ReactElement } from "react";
import { Arrow, K, Svg, T, Wire, plot } from "./kit";
import { tc, tcRgb } from "../lib/theme";

// ---------------------------------------------------------------- fridge
export function FridgeCycle() {
  return (
    <Svg h={240}>
      <rect x={40} y={20} width={280} height={190} rx={14} fill="none" stroke={K.line} strokeDasharray="5 4" />
      {/* condenser (hot, top) */}
      <path d="M90 40 h180 v10 h-180 v10 h180" fill="none" stroke={K.d} strokeWidth={3} />
      <T x={180} y={32} s={11} c={K.d} b>
        מעבה — חם (חום החוצה)
      </T>
      {/* evaporator (cold, bottom) */}
      <path d="M90 180 h180 v10 h-180 v10 h180" fill="none" stroke={K.w} strokeWidth={3} />
      <T x={180} y={226} s={11} c={K.w} b>
        מאייד — קר (חום מהאוכל)
      </T>
      {/* compressor right */}
      <circle cx={300} cy={120} r={22} fill={K.panel} stroke={K.c} strokeWidth={2.2} />
      <T x={300} y={125} s={11} c={K.c} b>
        מדחס
      </T>
      <Wire d="M270 200 H300 V142" c={K.w} w={2.6} />
      <Wire d="M300 98 V60 H270" c={K.d} w={2.6} />
      <Arrow x1={300} y1={170} x2={300} y2={146} c={K.w} w={2.4} head={7} />
      <Arrow x1={300} y1={92} x2={300} y2={66} c={K.d} w={2.4} head={7} />
      {/* expansion valve left */}
      <path d="M50 110 L70 120 L50 130 Z M90 110 L70 120 L90 130 Z" fill={K.panel} stroke={K.e} strokeWidth={1.8} />
      <T x={70} y={150} s={10.5} c={K.e} b>
        שסתום
      </T>
      <Wire d="M90 60 H70 V110" c={K.d} w={2.6} />
      <Wire d="M70 130 V200 H90" c={K.w} w={2.6} />
      <Arrow x1={70} y1={74} x2={70} y2={100} c={K.d} w={2.4} head={7} />
      <Arrow x1={70} y1={150} x2={70} y2={176} c={K.w} w={2.4} head={7} />
      <T x={180} y={105} s={10.5} c={K.dim}>
        לחץ גבוה למעלה
      </T>
      <T x={180} y={150} s={10.5} c={K.dim}>
        לחץ נמוך למטה
      </T>
    </Svg>
  );
}

export function BoilingPressure() {
  const X0 = 50;
  const Y0 = 196;
  return (
    <Svg h={230}>
      <line x1={X0} y1={Y0} x2={340} y2={Y0} stroke={K.line} />
      <line x1={X0} y1={20} x2={X0} y2={Y0} stroke={K.line} />
      <path d={plot(X0, Y0, 280, (u) => 10 + 150 * (Math.exp(2.4 * u) - 1) / (Math.exp(2.4) - 1))} fill="none" stroke={K.c} strokeWidth={2.6} />
      <circle cx={X0 + 50} cy={Y0 - 10 - 150 * ((Math.exp(2.4 * 0.18) - 1) / (Math.exp(2.4) - 1))} r={6} fill={K.w} />
      <T x={X0 + 60} y={Y0 - 34} s={10.5} c={K.w} a="left" b>
        מאייד: ~‎−20°C, לחץ נמוך
      </T>
      <circle cx={X0 + 230} cy={Y0 - 10 - 150 * ((Math.exp(2.4 * 0.82) - 1) / (Math.exp(2.4) - 1))} r={6} fill={K.d} />
      <T x={X0 + 222} y={Y0 - 140} s={10.5} c={K.d} a="right" b>
        מעבה: ~45°C, לחץ גבוה
      </T>
      <T x={334} y={Y0 + 18} s={10.5} c={K.dim} a="right">
        טמפרטורת רתיחה
      </T>
      <T x={X0 + 6} y={30} s={10.5} c={K.dim} a="left">
        לחץ
      </T>
    </Svg>
  );
}

export function HeatPump() {
  return (
    <Svg h={220}>
      <rect x={20} y={30} width={110} height={56} rx={10} fill={tc("rgba(225,29,72,.15)")} stroke={K.d} />
      <T x={75} y={64} s={12} c={K.d} b>
        חם (T_h)
      </T>
      <rect x={20} y={140} width={110} height={56} rx={10} fill={tc("rgba(2,132,199,.15)")} stroke={K.w} />
      <T x={75} y={174} s={12} c={K.w} b>
        קר (T_c)
      </T>
      <circle cx={210} cy={113} r={34} fill={K.panel} stroke={K.c} strokeWidth={2} />
      <T x={210} y={118} s={11} c={K.c} b>
        משאבה
      </T>
      <Arrow x1={130} y1={168} x2={186} y2={134} c={K.w} w={3} />
      <T x={150} y={180} s={11} c={K.w} a="left" b>
        Q_c
      </T>
      <Arrow x1={186} y1={92} x2={130} y2={58} c={K.d} w={4} />
      <T x={150} y={56} s={11} c={K.d} a="left" b>
        Q_h = Q_c + W
      </T>
      <Arrow x1={330} y1={113} x2={246} y2={113} c={K.c} w={3} />
      <T x={330} y={104} s={11} c={K.c} a="right" b>
        W (חשמל)
      </T>
      <T x={250} y={196} s={10.5} c={K.dim}>
        COP = Q_c/W או Q_h/W
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- radar
export function RadarPulse() {
  return (
    <Svg h={200}>
      <path d="M30 60 L30 120 M14 70 Q30 40 46 70" fill="none" stroke={K.text} strokeWidth={2} />
      <path d="M50 80 h20 v-20 h12 v20 h20" fill="none" stroke={K.c} strokeWidth={2.2} />
      <Arrow x1={110} y1={70} x2={250} y2={70} c={K.c} w={1.6} />
      <T x={180} y={60} s={10.5} c={K.c}>
        פולס יוצא
      </T>
      <path d="M290 60 l20 10 l-20 10 l6 -10 z" fill={K.dim} />
      <T x={300} y={50} s={10.5} c={K.dim}>
        מטרה
      </T>
      <Arrow x1={250} y1={110} x2={110} y2={110} c={K.b} w={1.2} dash="4 3" />
      <path d="M70 120 h8 v-8 h5 v8 h8" fill="none" stroke={K.b} strokeWidth={1.6} />
      <T x={180} y={128} s={10.5} c={K.b}>
        הד חלש חוזר
      </T>
      <line x1={50} y1={160} x2={330} y2={160} stroke={K.line} />
      <line x1={70} y1={154} x2={70} y2={166} stroke={K.c} strokeWidth={2} />
      <line x1={270} y1={154} x2={270} y2={166} stroke={K.b} strokeWidth={2} />
      <Arrow x1={74} y1={176} x2={266} y2={176} c={K.dim} w={1.2} head={5} both />
      <T x={170} y={194} s={11} c={K.text}>
        t ⇒ R = c·t/2
      </T>
    </Svg>
  );
}

export function RadarResolution() {
  const echo = (x0: number, y0: number, w: number, color: string, label: string) => (
    <g>
      <line x1={20} y1={y0} x2={340} y2={y0} stroke={K.line} />
      <path d={`M${x0} ${y0} v-30 h${w} v30`} fill={tc("rgba(13,148,136,.25)")} stroke={color} strokeWidth={1.8} />
      <path d={`M${x0 + 24} ${y0} v-30 h${w} v30`} fill={tc("rgba(147,51,234,.25)")} stroke={K.e} strokeWidth={1.8} />
      <T x={340} y={y0 - 36} s={10.5} c={K.text} a="right" b>
        {label}
      </T>
    </g>
  );
  return (
    <Svg h={200}>
      {echo(120, 80, 70, K.b, "פולס ארוך: ההדים חופפים")}
      {echo(120, 170, 16, K.b, "פולס קצר: שתי מטרות נפרדות")}
      <T x={60} y={190} s={10} c={K.dim}>
        ΔR = c·τ/2
      </T>
    </Svg>
  );
}

export function DopplerFig() {
  return (
    <Svg h={200}>
      <path d="M20 70 L20 130 M6 80 Q20 50 34 80" fill="none" stroke={K.text} strokeWidth={2} />
      <path d={plot(40, 70, 230, (u) => 14 * Math.sin(2 * Math.PI * 9 * u))} fill="none" stroke={K.c} strokeWidth={1.8} />
      <Arrow x1={180} y1={46} x2={260} y2={46} c={K.c} w={1.2} head={5} />
      <T x={150} y={40} s={10.5} c={K.c}>
        שידור f
      </T>
      <path d={plot(40, 140, 230, (u) => 14 * Math.sin(2 * Math.PI * 13 * u))} fill="none" stroke={K.b} strokeWidth={1.8} />
      <Arrow x1={260} y1={164} x2={180} y2={164} c={K.b} w={1.2} head={5} />
      <T x={150} y={182} s={10.5} c={K.b}>
        הד: f + f_D (דחוס)
      </T>
      <rect x={290} y={92} width={50} height={26} rx={6} fill={K.panel} stroke={K.d} />
      <T x={315} y={110} s={10} c={K.d} b>
        מטרה
      </T>
      <Arrow x1={290} y1={130} x2={260} y2={130} c={K.d} w={2} head={6} />
      <T x={290} y={146} s={10} c={K.d} a="left">
        v
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- microwave
export function WaterDipole() {
  const mol = (x: number, y: number, rot: number) => (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <circle cx={0} cy={0} r={13} fill={tc("rgba(225,29,72,.6)")} />
      <T x={0} y={4} s={10} c={K.text} b>
        O
      </T>
      <circle cx={-14} cy={12} r={7} fill={tc("rgba(59,91,219,.7)")} />
      <circle cx={14} cy={12} r={7} fill={tc("rgba(59,91,219,.7)")} />
    </g>
  );
  return (
    <Svg h={200}>
      <T x={90} y={22} s={11} c={K.c} b>
        השדה כלפי מעלה
      </T>
      <Arrow x1={90} y1={180} x2={90} y2={34} c={K.c} w={1.6} />
      {mol(90, 110, 180)}
      <T x={270} y={22} s={11} c={K.c} b>
        חצי מחזור אחר כך
      </T>
      <Arrow x1={270} y1={34} x2={270} y2={180} c={K.c} w={1.6} />
      {mol(270, 110, 20)}
      <T x={180} y={196} s={10.5} c={K.dim}>
        המולקולה ״מאחרת״ אחרי השדה ⇒ חיכוך ⇒ חום
      </T>
    </Svg>
  );
}

export function MagnetronFig() {
  const cx = 180;
  const cy = 110;
  return (
    <Svg h={220}>
      <circle cx={cx} cy={cy} r={86} fill={tc("rgba(217,119,6,.1)")} stroke={K.c} strokeWidth={2} />
      <circle cx={cx} cy={cy} r={58} fill={K.dark} stroke={K.c} strokeWidth={1.6} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return <circle key={i} cx={cx + 72 * Math.cos(a)} cy={cy + 72 * Math.sin(a)} r={10} fill={K.dark} stroke={K.c} strokeWidth={1.4} />;
      })}
      <circle cx={cx} cy={cy} r={12} fill={K.d} />
      <T x={cx} y={cy + 4} s={9} c={K.text} b>
        K
      </T>
      {Array.from({ length: 4 }, (_, i) => {
        const a = (i * Math.PI) / 2;
        const d = `M${cx + 14 * Math.cos(a)} ${cy + 14 * Math.sin(a)} Q${cx + 50 * Math.cos(a + 0.9)} ${cy + 50 * Math.sin(a + 0.9)} ${cx + 52 * Math.cos(a + 1.5)} ${cy + 52 * Math.sin(a + 1.5)}`;
        return <path key={i} d={d} fill="none" stroke={K.b} strokeWidth={1.8} />;
      })}
      <T x={cx} y={16} s={10.5} c={K.c} b>
        אנודה עם חללים מהודים
      </T>
      <T x={300} y={206} s={10.5} c={K.dim}>
        B ניצב לדף
      </T>
      <T x={60} y={206} s={10.5} c={K.b}>
        מסלולי אלקטרונים
      </T>
    </Svg>
  );
}

export function StandingWaveOven() {
  const cells: ReactElement[] = [];
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 14; j++) {
      const v = (Math.sin((Math.PI * (j + 0.5)) / 3.4) * Math.sin((Math.PI * (i + 0.5)) / 3.1)) ** 2;
      cells.push(<rect key={`${i}${j}`} x={40 + j * 20} y={20 + i * 20} width={19} height={19} fill={`rgba(${tcRgb("225,29,72")},${(0.05 + 0.85 * v).toFixed(2)})`} />);
    }
  return (
    <Svg h={230}>
      <rect x={38} y={18} width={284} height={184} fill="none" stroke={K.line} strokeWidth={2} />
      {cells}
      <Arrow x1={60} y1={214} x2={128} y2={214} c={K.c} w={1.2} head={5} both />
      <T x={94} y={228} s={10.5} c={K.c}>
        ‎~6 ס״מ = λ/2
      </T>
      <T x={270} y={226} s={10.5} c={K.dim}>
        אדום = חם
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- errors
export function BiasVsNoise() {
  const target = (cx: number, label: string, dx: number, spread: number) => {
    let s = Math.round(cx);
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280 - 0.5) * 2;
    return (
      <g>
        {[36, 24, 12].map((rr, i) => (
          <circle key={rr} cx={cx} cy={90} r={rr} fill="none" stroke={i === 2 ? K.d : K.line} strokeWidth={1.4} />
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={cx + dx + spread * r()} cy={90 - dx * 0.6 + spread * r()} r={3} fill={K.c} />
        ))}
        <T x={cx} y={150} s={10.5} c={K.text} b>
          {label}
        </T>
      </g>
    );
  };
  return (
    <Svg h={180}>
      {target(60, "מדויק ונכון", 0, 5)}
      {target(150, "מפוזר, נכון", 0, 22)}
      {target(240, "צפוף, מוטה", 18, 5)}
      {target(320, "מפוזר ומוטה", 16, 20)}
      <T x={150} y={170} s={10} c={K.dim}>
        מקרית
      </T>
      <T x={240} y={170} s={10} c={K.dim}>
        שיטתית
      </T>
    </Svg>
  );
}

export function GaussianFig() {
  const X0 = 30;
  const Y0 = 190;
  const W = 300;
  const g = (u: number) => 150 * Math.exp(-(((u - 0.5) * 6) ** 2) / 2);
  const band = (k: number, color: string) => {
    let d = `M${X0 + (0.5 - k / 6) * W} ${Y0}`;
    for (let i = 0; i <= 40; i++) {
      const u = 0.5 - k / 6 + ((2 * k) / 6) * (i / 40);
      d += ` L${X0 + u * W} ${Y0 - g(u)}`;
    }
    d += ` L${X0 + (0.5 + k / 6) * W} ${Y0} Z`;
    return <path d={d} fill={color} />;
  };
  return (
    <Svg h={230}>
      {band(2, tc("rgba(59,91,219,.18)"))}
      {band(1, tc("rgba(59,91,219,.35)"))}
      <path d={plot(X0, Y0, W, g)} fill="none" stroke={K.a} strokeWidth={2.4} />
      <line x1={X0} y1={Y0} x2={X0 + W} y2={Y0} stroke={K.line} />
      <line x1={X0 + W / 2} y1={Y0} x2={X0 + W / 2} y2={Y0 - 150} stroke={K.c} strokeDasharray="3 3" />
      {[-2, -1, 0, 1, 2].map((k) => (
        <T key={k} x={X0 + (0.5 + k / 6) * W} y={Y0 + 16} s={10} c={K.dim}>
          {k === 0 ? "x̄" : `${k > 0 ? "+" : "−"}${Math.abs(k)}σ`}
        </T>
      ))}
      <T x={X0 + W / 2} y={Y0 - 70} s={11} c={K.text} b>
        68%
      </T>
      <T x={X0 + W / 2 + 74} y={Y0 - 14} s={10} c={K.dim}>
        95%
      </T>
    </Svg>
  );
}

export function PropagationFig() {
  return (
    <Svg h={200}>
      <line x1={60} y1={160} x2={260} y2={160} stroke={K.a} strokeWidth={4} />
      <T x={160} y={180} s={11} c={K.a} b>
        Δx = 4
      </T>
      <line x1={260} y1={160} x2={260} y2={100} stroke={K.c} strokeWidth={4} />
      <T x={270} y={134} s={11} c={K.c} a="left" b>
        Δy = 3
      </T>
      <line x1={60} y1={160} x2={260} y2={100} stroke={K.g} strokeWidth={3} strokeDasharray="6 4" />
      <T x={150} y={116} s={11} c={K.g} b>
        Δf = √(4² + 3²) = 5
      </T>
      <T x={180} y={40} s={10.5} c={K.dim}>
        לא 7 — שגיאות בלתי תלויות מבטלות זו את זו חלקית
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- Michelson
export function MichelsonSetup() {
  return (
    <Svg h={240}>
      <rect x={14} y={104} width={40} height={20} rx={4} fill={K.panel} stroke={K.d} />
      <T x={34} y={98} s={10} c={K.d}>
        לייזר
      </T>
      <line x1={54} y1={114} x2={170} y2={114} stroke={K.d} strokeWidth={2} />
      <line x1={152} y1={96} x2={188} y2={132} stroke={K.b} strokeWidth={4} />
      <T x={196} y={150} s={10} c={K.b} a="left">
        מפצל
      </T>
      <line x1={170} y1={114} x2={318} y2={114} stroke={K.d} strokeWidth={2} />
      <rect x={318} y={96} width={8} height={36} fill={K.c} />
      <T x={322} y={88} s={10.5} c={K.c} b>
        M₁ (ניידת)
      </T>
      <Arrow x1={300} y1={150} x2={340} y2={150} c={K.c} w={1.4} head={5} both />
      <line x1={170} y1={114} x2={170} y2={26} stroke={K.d} strokeWidth={2} />
      <rect x={152} y={18} width={36} height={8} fill={K.c} />
      <T x={200} y={26} s={10.5} c={K.c} a="left" b>
        M₂ (קבועה)
      </T>
      <line x1={170} y1={114} x2={170} y2={200} stroke={K.e} strokeWidth={2.6} />
      <rect x={140} y={200} width={60} height={14} rx={3} fill={K.panel} stroke={K.e} />
      <T x={170} y={232} s={10.5} c={K.e} b>
        מסך / גלאי
      </T>
      <T x={250} y={106} s={10} c={K.dim}>
        d₁
      </T>
      <T x={160} y={70} s={10} c={K.dim} a="right">
        d₂
      </T>
    </Svg>
  );
}

export function FringesFig() {
  const rings: ReactElement[] = [];
  for (let r = 92; r > 2; r -= 2) {
    const v = 0.5 + 0.5 * Math.cos((r * r) / 260);
    rings.push(<circle key={r} cx={180} cy={110} r={r} fill={`rgba(${tcRgb("225,29,72")},${(0.08 + 0.85 * v).toFixed(2)})`} />);
  }
  return (
    <Svg h={230}>
      {rings}
      <T x={180} y={222} s={10.5} c={K.dim}>
        כל טבעת שנבלעת במרכז ⇒ המראה זזה λ/2
      </T>
    </Svg>
  );
}

export function LigoFig() {
  return (
    <Svg h={220}>
      <line x1={60} y1={170} x2={320} y2={170} stroke={K.a} strokeWidth={3} />
      <line x1={60} y1={170} x2={60} y2={20} stroke={K.a} strokeWidth={3} />
      <rect x={320} y={160} width={8} height={20} fill={K.c} />
      <rect x={50} y={14} width={20} height={8} fill={K.c} />
      <rect x={48} y={158} width={24} height={24} rx={4} fill={K.panel} stroke={K.b} />
      <T x={190} y={190} s={10.5} c={K.a} b>
        4 ק״מ
      </T>
      <T x={76} y={96} s={10.5} c={K.a} a="left" b>
        4 ק״מ
      </T>
      <Arrow x1={300} y1={150} x2={340} y2={150} c={K.d} w={1.6} head={5} />
      <Arrow x1={80} y1={30} x2={80} y2={50} c={K.d} w={1.6} head={5} />
      <T x={210} y={56} s={11} c={K.d} b>
        גל כבידה: זרוע אחת מתארכת,
      </T>
      <T x={210} y={74} s={11} c={K.d} b>
        השנייה מתקצרת
      </T>
      <T x={210} y={110} s={11} c={K.text}>
        ΔL ≈ 10⁻¹⁸ m
      </T>
    </Svg>
  );
}

