import type { ReactElement } from "react";
import { Arrow, Box, K, Svg, T, Wire, plot } from "./kit";
import { tc, tcRgb } from "../lib/theme";

// ---------------------------------------------------------------- charger
export function ChargerChain() {
  const blocks: [string, string, string][] = [
    ["יישור", "325V DC", K.a],
    ["מתג", "100kHz", K.c],
    ["שנאי", "בידוד", K.e],
    ["יישור", "5V DC", K.g],
  ];
  return (
    <Svg h={220}>
      <path d={plot(6, 80, 34, (u) => 14 * Math.sin(2 * Math.PI * 2 * u))} fill="none" stroke={K.a} strokeWidth={1.8} />
      <T x={22} y={110} s={10} c={K.dim}>
        230V AC
      </T>
      {blocks.map(([l, s, c], i) => (
        <g key={i}>
          <Box x={46 + i * 78} y={58} w={64} h={46} c={c} label={l} sub={s} s={12} />
          {i < 3 && <Arrow x1={110 + i * 78} y1={81} x2={124 + i * 78} y2={81} />}
        </g>
      ))}
      <Arrow x1={334} y1={81} x2={356} y2={81} c={K.g} />
      {/* switching waveform under the switch */}
      <path d="M128 140 h6 v-14 h6 v14 h6 v-14 h6 v14 h6 v-14 h6 v14 h6 v-14 h6 v14 h6" fill="none" stroke={K.c} strokeWidth={1.6} />
      {/* feedback */}
      <Wire d="M320 104 V176 H156 V104" c={K.d} dash="5 3" />
      <rect x={220} y={164} width={48} height={24} rx={5} fill={K.panel} stroke={K.d} />
      <T x={244} y={181} s={10} c={K.d} b>
        אופטו
      </T>
      <T x={244} y={206} s={10.5} c={K.d}>
        משוב: ״המתח קצת נמוך — הרחב פולסים״
      </T>
      <line x1={226} y1={40} x2={226} y2={130} stroke={K.dim} strokeDasharray="2 4" />
      <T x={190} y={34} s={10} c={K.dim}>
        צד הרשת
      </T>
      <T x={270} y={34} s={10} c={K.dim}>
        צד המשתמש
      </T>
    </Svg>
  );
}

export function BuckFig() {
  return (
    <Svg h={250}>
      <Wire d="M20 60 H70" />
      <T x={20} y={50} s={10.5} c={K.a} a="left" b>
        V_in
      </T>
      {/* switch */}
      <circle cx={74} cy={60} r={3} fill={K.c} />
      <line x1={74} y1={60} x2={104} y2={46} stroke={K.c} strokeWidth={2.4} />
      <circle cx={108} cy={60} r={3} fill={K.c} />
      <T x={90} y={36} s={10.5} c={K.c} b>
        מתג
      </T>
      <Wire d="M108 60 H140" />
      {/* inductor */}
      <path d="M140 60 q8 -14 16 0 q8 -14 16 0 q8 -14 16 0 q8 -14 16 0" fill="none" stroke={K.e} strokeWidth={2.4} />
      <T x={172} y={36} s={11} c={K.e} b>
        L
      </T>
      <Wire d="M204 60 H300" />
      {/* diode to ground */}
      <Wire d="M124 60 V82 M124 104 V130" />
      <path d="M114 104 L134 104 L124 86 Z" fill={K.b} />
      <line x1={114} y1={86} x2={134} y2={86} stroke={K.b} strokeWidth={2.4} />
      <T x={104} y={100} s={10.5} c={K.b} a="right" b>
        D
      </T>
      {/* capacitor */}
      <Wire d="M240 60 V84 M240 96 V130" />
      <Wire d="M228 84 H252 M228 96 H252" c={K.w} w={3} />
      <T x={262} y={94} s={11} c={K.w} a="left" b>
        C
      </T>
      {/* load */}
      <rect x={292} y={76} width={16} height={38} rx={3} fill={K.panel} stroke={K.c} />
      <Wire d="M300 60 V76 M300 114 V130 H20" />
      <T x={340} y={98} s={10.5} c={K.g} a="right" b>
        V_out
      </T>
      {/* waveforms */}
      <path d="M30 220 v-30 h40 v30 h60 v-30 h40 v30 h60 v-30 h40 v30 h20" fill="none" stroke={K.c} strokeWidth={1.4} />
      <path d="M30 186 L70 160 L130 182 L170 156 L230 178 L270 152 L290 160" fill="none" stroke={K.e} strokeWidth={2} />
      <line x1={30} y1={168} x2={290} y2={168} stroke={K.g} strokeDasharray="4 3" />
      <T x={300} y={164} s={10} c={K.e} a="left" b>
        i_L
      </T>
      <T x={300} y={212} s={10} c={K.c} a="left">
        מתג
      </T>
      <T x={140} y={244} s={10.5} c={K.dim}>
        ‎D = זמן סגור / מחזור
      </T>
    </Svg>
  );
}

export function PwmFig() {
  const row = (y: number, duty: number, c: string, label: string) => {
    let d = `M20 ${y}`;
    for (let k = 0; k < 4; k++) {
      const x = 20 + k * 70;
      d += ` L${x} ${y - 34} L${x + 70 * duty} ${y - 34} L${x + 70 * duty} ${y} L${x + 70} ${y}`;
    }
    return (
      <g>
        <path d={d} fill="none" stroke={c} strokeWidth={2} />
        <line x1={20} y1={y - 34 * duty} x2={300} y2={y - 34 * duty} stroke={K.g} strokeDasharray="5 3" strokeWidth={1.6} />
        <T x={310} y={y - 12} s={11} c={c} a="left" b>
          {label}
        </T>
      </g>
    );
  };
  return (
    <Svg h={190}>
      {row(70, 0.25, K.a, "D = 25%")}
      {row(160, 0.75, K.c, "D = 75%")}
      <T x={160} y={186} s={10.5} c={K.g}>
        הקו המקווקו: המתח הממוצע
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- GPS
export function GpsSpheres() {
  const rx = 190;
  const ry = 150;
  const sats: [number, number, string][] = [
    [70, 40, K.a],
    [300, 50, K.c],
    [210, 26, K.e],
  ];
  return (
    <Svg h={240}>
      <path d="M0 210 Q180 170 360 210" fill={tc("rgba(22,163,74,.08)")} stroke={K.g} strokeWidth={1.4} />
      {sats.map(([x, y, c]) => {
        const r = Math.hypot(rx - x, ry - y);
        return (
          <g key={x}>
            <circle cx={x} cy={y} r={r} fill="none" stroke={c} strokeWidth={1.6} strokeDasharray="5 4" />
            <rect x={x - 8} y={y - 5} width={16} height={10} rx={2} fill={c} />
            <line x1={x - 16} y1={y} x2={x + 16} y2={y} stroke={c} strokeWidth={2} />
          </g>
        );
      })}
      <circle cx={rx} cy={ry} r={6} fill={K.text} />
      <T x={rx + 10} y={ry + 22} s={11} c={K.text} a="left" b>
        אתה כאן
      </T>
      <T x={180} y={234} s={10.5} c={K.dim}>
        כל מרחק ⇒ מעגל. החיתוך המשותף ⇒ המיקום.
      </T>
    </Svg>
  );
}

export function GpsTiming() {
  const rx = 180;
  const ry = 150;
  const sats: [number, number, string][] = [
    [60, 50, K.a],
    [300, 40, K.c],
    [190, 20, K.e],
  ];
  return (
    <Svg h={240}>
      {sats.map(([x, y, c]) => {
        const r = Math.hypot(rx - x, ry - y);
        return (
          <g key={x}>
            <circle cx={x} cy={y} r={r} fill="none" stroke={c} strokeWidth={1} opacity={0.45} />
            <circle cx={x} cy={y} r={r + 22} fill="none" stroke={c} strokeWidth={2} strokeDasharray="5 4" />
            <rect x={x - 8} y={y - 5} width={16} height={10} rx={2} fill={c} />
          </g>
        );
      })}
      <circle cx={rx} cy={ry} r={5} fill={K.text} />
      <T x={180} y={214} s={11} c={K.d} b>
        שגיאת שעון ⇒ כל המעגלים גדלים ב-c·b
      </T>
      <T x={180} y={232} s={10.5} c={K.dim}>
        אין נקודה משותפת — עד שפותרים גם עבור b
      </T>
    </Svg>
  );
}

export function GpsCorrelation() {
  let s = 5;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280 - 0.5) * 2;
  const pts = Array.from({ length: 161 }, (_, i) => {
    const d = i - 96;
    const peak = Math.abs(d) < 6 ? 90 * (1 - Math.abs(d) / 6) : 0;
    return peak + 8 * rnd() + 6;
  });
  const path = pts.map((v, i) => `${i ? "L" : "M"}${(30 + i * 1.9).toFixed(1)} ${(200 - v).toFixed(1)}`).join(" ");
  return (
    <Svg h={240}>
      <line x1={30} y1={200} x2={340} y2={200} stroke={K.line} />
      <path d={path} fill="none" stroke={K.b} strokeWidth={1.6} />
      <line x1={30 + 96 * 1.9} y1={100} x2={30 + 96 * 1.9} y2={210} stroke={K.c} strokeDasharray="4 3" />
      <T x={30 + 96 * 1.9} y={92} s={11} c={K.c} b>
        זמן ההגעה
      </T>
      <T x={340} y={220} s={10.5} c={K.dim} a="right">
        הזזת הקוד המקומי (צ׳יפים)
      </T>
      <T x={30} y={30} s={10.5} c={K.dim} a="left">
        קורלציה
      </T>
      <T x={100} y={170} s={10.5} c={K.dim}>
        רעש (קוד לא מיושר)
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- touch
export function TouchCap() {
  const field = (dx: number, steal: boolean) => (
    <g>
      {[0, 1, 2, 3].map((k) => {
        const hgt = 22 + k * 14;
        const swallowed = steal && k >= 2;
        return (
          <path
            key={k}
            d={`M${dx + 40} 150 C ${dx + 40} ${150 - hgt}, ${dx + 120} ${150 - hgt}, ${dx + 120} 150`}
            fill="none"
            stroke={swallowed ? K.d : K.a}
            strokeWidth={1.4}
            strokeDasharray={swallowed ? "3 3" : undefined}
            opacity={swallowed ? 0.6 : 1}
          />
        );
      })}
      <rect x={dx + 26} y={150} width={28} height={8} fill={K.c} />
      <rect x={dx + 106} y={150} width={28} height={8} fill={K.b} />
      <rect x={dx + 10} y={112} width={140} height={6} fill={tc("rgba(71,85,105,.25)")} />
    </g>
  );
  return (
    <Svg h={230}>
      {field(0, false)}
      {field(180, true)}
      <ellipse cx={260} cy={80} rx={26} ry={34} fill={tc("rgba(251,191,170,.35)")} stroke={K.d} />
      <T x={260} y={40} s={10.5} c={K.d} b>
        אצבע
      </T>
      <T x={80} y={186} s={10.5} c={K.c}>
        שורה (משדר)
      </T>
      <T x={80} y={202} s={10.5} c={K.b}>
        עמודה (קולט)
      </T>
      <T x={80} y={30} s={11} c={K.text} b>
        בלי מגע
      </T>
      <T x={260} y={196} s={11} c={K.d} b>
        חלק מהשדה נבלע ⇒ C יורד
      </T>
      <T x={80} y={108} s={9.5} c={K.dim}>
        זכוכית
      </T>
    </Svg>
  );
}

export function TouchGrid() {
  return (
    <Svg h={230}>
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={`r${i}`} x={40} y={30 + i * 30} width={260} height={8} rx={3} fill={i === 2 ? K.c : tc("rgba(217,119,6,.3)")} />
      ))}
      {Array.from({ length: 8 }, (_, j) => (
        <rect key={`c${j}`} x={56 + j * 32} y={20} width={8} height={176} rx={3} fill={tc("rgba(13,148,136,.35)")} />
      ))}
      {Array.from({ length: 8 }, (_, j) => (
        <circle key={`n${j}`} cx={60 + j * 32} cy={94} r={5} fill={K.b} />
      ))}
      <T x={30} y={98} s={10.5} c={K.c} a="right" b>
        מעורר
      </T>
      <T x={180} y={214} s={10.5} c={K.b}>
        כל העמודות נמדדות במקביל
      </T>
      <ellipse cx={188} cy={124} rx={22} ry={18} fill={tc("rgba(225,29,72,.3)")} stroke={K.d} />
      <T x={330} y={128} s={10.5} c={K.d} a="right">
        אצבע
      </T>
    </Svg>
  );
}

export function TouchScan() {
  const cells: ReactElement[] = [];
  const fx = 4.3;
  const fy = 2.6;
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 9; j++) {
      const v = Math.exp(-((j - fx) ** 2 + (i - fy) ** 2) / 1.3);
      cells.push(
        <rect key={`${i}${j}`} x={40 + j * 32} y={20 + i * 30} width={30} height={28} rx={4} fill={`rgba(${tcRgb("225,29,72")},${(0.06 + 0.9 * v).toFixed(2)})`} />,
      );
    }
  return (
    <Svg h={230}>
      {cells}
      <circle cx={40 + fx * 32 + 15} cy={20 + fy * 30 + 14} r={6} fill="none" stroke={K.text} strokeWidth={2} />
      <line x1={40 + fx * 32 + 5} y1={20 + fy * 30 + 14} x2={40 + fx * 32 + 25} y2={20 + fy * 30 + 14} stroke={K.text} />
      <line x1={40 + fx * 32 + 15} y1={20 + fy * 30 + 4} x2={40 + fx * 32 + 15} y2={20 + fy * 30 + 24} stroke={K.text} />
      <T x={180} y={216} s={10.5} c={K.dim}>
        מרכז הכובד נופל בין הצמתים — דיוק תת-פיקסלי
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- pendulum
export function PendulumSetup() {
  const th = 0.38;
  const L = 150;
  const x = 180 + L * Math.sin(th);
  const y = 30 + L * Math.cos(th);
  return (
    <Svg h={230}>
      <rect x={120} y={20} width={120} height={10} fill={K.line} />
      <line x1={180} y1={30} x2={180} y2={196} stroke={K.dim} strokeDasharray="4 4" />
      <line x1={180} y1={30} x2={x} y2={y} stroke={K.text} strokeWidth={1.6} />
      <circle cx={x} cy={y} r={13} fill={K.a} />
      <path d={`M180 80 A 50 50 0 0 0 ${180 + 50 * Math.sin(th)} ${30 + 50 * Math.cos(th)}`} fill="none" stroke={K.c} strokeWidth={1.6} />
      <T x={192} y={96} s={11} c={K.c} b>
        θ
      </T>
      <T x={(180 + x) / 2 + 14} y={(30 + y) / 2} s={11} c={K.text} a="left" b>
        L
      </T>
      <Arrow x1={x} y1={y} x2={x} y2={y + 46} c={K.d} w={2} />
      <T x={x + 8} y={y + 46} s={10.5} c={K.d} a="left">
        mg
      </T>
      <Arrow x1={x} y1={y} x2={x - 30 * Math.cos(th)} y2={y + 30 * Math.sin(th) - 0} c={K.g} w={2} />
      <T x={x - 40} y={y + 30} s={10.5} c={K.g} a="right">
        mg·sinθ
      </T>
      <path d={`M${180 - 60} ${30 + 150 * Math.cos(0.38) + 4} Q180 ${196} ${x} ${y + 4}`} fill="none" stroke={K.dim} strokeDasharray="2 4" />
      <T x={70} y={220} s={10.5} c={K.dim}>
        L עד מרכז המשקולת
      </T>
    </Svg>
  );
}

export function PendulumLinear() {
  const X0 = 44;
  const Y0 = 196;
  const sx = 180; // px per metre
  const sy = 26; // px per s²
  const g = 9.81;
  const Ls = [0.3, 0.5, 0.7, 0.9, 1.1, 1.3];
  const off = [0.05, -0.08, 0.06, -0.04, 0.09, -0.06];
  return (
    <Svg h={240}>
      <line x1={X0} y1={Y0} x2={340} y2={Y0} stroke={K.line} />
      <line x1={X0} y1={20} x2={X0} y2={Y0} stroke={K.line} />
      <line x1={X0} y1={Y0} x2={X0 + 1.5 * sx} y2={Y0 - ((4 * Math.PI ** 2) / g) * 1.5 * sy} stroke={K.c} strokeWidth={2} />
      {Ls.map((L, i) => {
        const T2 = (4 * Math.PI ** 2 * L) / g + off[i];
        return <circle key={L} cx={X0 + L * sx} cy={Y0 - T2 * sy} r={4.5} fill={K.b} />;
      })}
      <T x={X0 + 6} y={30} s={10.5} c={K.dim} a="left">
        ‏T² [s²]
      </T>
      <T x={334} y={Y0 + 18} s={10.5} c={K.dim} a="right">
        L [m]
      </T>
      <T x={250} y={70} s={11} c={K.c} b>
        שיפוע = 4π²/g
      </T>
      <T x={180} y={232} s={10.5} c={K.dim}>
        ‎g = 4π² / שיפוע
      </T>
    </Svg>
  );
}

export function PendulumAmplitude() {
  const X0 = 44;
  const Y0 = 196;
  // exact ratio T/T0 = 2K(sin(θ/2))/π
  const ratio = (deg: number) => {
    const k = Math.sin((deg * Math.PI) / 360);
    let a = 1;
    let b = Math.sqrt(1 - k * k);
    for (let i = 0; i < 8; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
    return 1 / a;
  };
  return (
    <Svg h={240}>
      <line x1={X0} y1={Y0} x2={340} y2={Y0} stroke={K.line} />
      <line x1={X0} y1={20} x2={X0} y2={Y0} stroke={K.line} />
      <path d={plot(X0, Y0, 280, (u) => (ratio(u * 90) - 1) * 900)} fill="none" stroke={K.d} strokeWidth={2.6} />
      {[
        [10, "0.2%"],
        [30, "1.7%"],
        [60, "7.3%"],
        [90, "18%"],
      ].map(([d, l]) => {
        const deg = d as number;
        const px = X0 + (deg / 90) * 280;
        const py = Y0 - (ratio(deg) - 1) * 900;
        return (
          <g key={deg}>
            <circle cx={px} cy={py} r={4} fill={K.c} />
            <T x={px - 6} y={py - 8} s={10} c={K.c} a="right">
              {l as string}
            </T>
            <T x={px} y={Y0 + 16} s={10} c={K.dim}>
              {`${deg}°`}
            </T>
          </g>
        );
      })}
      <T x={X0 + 6} y={30} s={10.5} c={K.dim} a="left">
        עלייה ב-T
      </T>
      <T x={334} y={Y0 + 34} s={10.5} c={K.dim} a="right">
        משרעת
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- Franck–Hertz
export function FhSetup() {
  return (
    <Svg h={220}>
      <rect x={30} y={40} width={300} height={100} rx={46} fill={tc("rgba(59,91,219,.08)")} stroke={K.line} strokeWidth={1.6} />
      {Array.from({ length: 22 }, (_, i) => (
        <circle key={i} cx={70 + ((i * 53) % 230)} cy={62 + ((i * 29) % 58)} r={2.6} fill={tc("rgba(147,51,234,.6)")} />
      ))}
      <rect x={52} y={64} width={8} height={52} fill={K.d} />
      <T x={56} y={56} s={10.5} c={K.d} b>
        K
      </T>
      <line x1={250} y1={60} x2={250} y2={120} stroke={K.c} strokeWidth={2} strokeDasharray="3 3" />
      <T x={250} y={56} s={10.5} c={K.c} b>
        G
      </T>
      <rect x={292} y={64} width={8} height={52} fill={K.g} />
      <T x={296} y={56} s={10.5} c={K.g} b>
        A
      </T>
      <Arrow x1={70} y1={150} x2={244} y2={150} c={K.c} w={1.6} head={6} />
      <T x={156} y={168} s={10.5} c={K.c} b>
        מאיץ U (0–30V)
      </T>
      <Arrow x1={290} y1={150} x2={256} y2={150} c={K.d} w={1.6} head={6} />
      <T x={290} y={182} s={10.5} c={K.d} b>
        מעכב ~1.5V
      </T>
      <T x={160} y={30} s={10.5} c={K.e}>
        אדי כספית (~180°C)
      </T>
      <T x={180} y={210} s={10.5} c={K.dim}>
        K קתודה חמה · G רשת · A אנודה (מד-זרם)
      </T>
    </Svg>
  );
}

export function FhCurve() {
  const X0 = 40;
  const Y0 = 196;
  const I = (u: number) => {
    const U = u * 30;
    const ph = ((U - 2.3) % 4.9 + 4.9) % 4.9;
    const base = 0.25 + 0.75 * Math.min(1, U / 26);
    const env = U < 2.3 ? 0 : (U - 2.3) ** 1.15;
    const shape = ph < 4.1 ? 0.35 + 0.65 * (ph / 4.1) : 1 - 0.9 * ((ph - 4.1) / 0.8);
    return 4.2 * env * shape * base;
  };
  return (
    <Svg h={240}>
      <line x1={X0} y1={Y0} x2={340} y2={Y0} stroke={K.line} />
      <line x1={X0} y1={20} x2={X0} y2={Y0} stroke={K.line} />
      <path d={plot(X0, Y0, 300, (u) => Math.min(170, I(u)), 400)} fill="none" stroke={K.b} strokeWidth={2.4} />
      {[1, 2, 3, 4].map((k) => {
        const U = 2.3 + 4.1 + (k - 1) * 4.9;
        return <line key={k} x1={X0 + (U / 30) * 300} y1={30} x2={X0 + (U / 30) * 300} y2={Y0} stroke={K.c} strokeDasharray="3 4" opacity={0.6} />;
      })}
      <Arrow x1={X0 + (6.4 / 30) * 300} y1={40} x2={X0 + (11.3 / 30) * 300} y2={40} c={K.c} w={1.4} head={5} both />
      <T x={X0 + (8.85 / 30) * 300} y={32} s={11} c={K.c} b>
        4.9V
      </T>
      <T x={334} y={Y0 + 18} s={10.5} c={K.dim} a="right">
        מתח מאיץ U [V]
      </T>
      <T x={X0 + 6} y={30} s={10.5} c={K.dim} a="left">
        זרם אנודה
      </T>
    </Svg>
  );
}

export function FhLevels() {
  const lvl = (y: number, label: string, c: string, e: string) => (
    <g>
      <line x1={90} y1={y} x2={250} y2={y} stroke={c} strokeWidth={2.6} />
      <T x={84} y={y + 4} s={10.5} c={c} a="right" b>
        {e}
      </T>
      <T x={258} y={y + 4} s={10.5} c={K.dim} a="left">
        {label}
      </T>
    </g>
  );
  return (
    <Svg h={230}>
      {lvl(200, "מצב יסוד", K.text, "0 eV")}
      {lvl(98, "עירור ראשון", K.c, "4.9 eV")}
      {lvl(66, "", K.dim, "5.5 eV")}
      {lvl(40, "יינון: 10.4 eV", K.d, "")}
      <Arrow x1={130} y1={196} x2={130} y2={102} c={K.b} w={2.2} />
      <T x={124} y={150} s={10} c={K.b} a="right">
        התנגשות
      </T>
      <path d="M200 102 l-6 12 l12 10 l-12 10 l12 10 l-12 10 l12 10 l-12 10 l12 10 l-6 12" fill="none" stroke={K.e} strokeWidth={1.8} />
      <Arrow x1={200} y1={190} x2={200} y2={198} c={K.e} w={0} head={7} />
      <T x={214} y={150} s={10.5} c={K.e} a="left" b>
        λ = 254nm
      </T>
    </Svg>
  );
}
