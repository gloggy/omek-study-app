import type { ReactElement } from "react";
import { Arrow, Box, K, Svg, T, Wire, plot, sine } from "./kit";
import { tc } from "../lib/theme";

const iso = (s: string) => `⁦${s}⁩`;

// ---------------------------------------------------------------- nano
export function ParticleBox() {
  const x0 = 90;
  const L = 180;
  const lv = [
    [1, 190, K.a],
    [2, 130, K.b],
    [3, 40, K.c],
  ] as const;
  return (
    <Svg h={230}>
      <line x1={x0} y1={20} x2={x0} y2={210} stroke={K.text} strokeWidth={3} />
      <line x1={x0 + L} y1={20} x2={x0 + L} y2={210} stroke={K.text} strokeWidth={3} />
      {lv.map(([n, y, c]) => (
        <g key={n}>
          <line x1={x0} y1={y} x2={x0 + L} y2={y} stroke={c} strokeDasharray="4 3" opacity={0.6} />
          <path d={plot(x0, y, L, (u) => 22 * Math.sin(Math.PI * n * u))} fill="none" stroke={c} strokeWidth={2.4} />
          <T x={x0 - 10} y={y + 4} s={11} c={c} b a="right">
            {`n = ${n}`}
          </T>
          <T x={x0 + L + 10} y={y + 4} s={10.5} c={c} a="left">
            {`E = ${n * n}E₁`}
          </T>
        </g>
      ))}
      <Arrow x1={x0} y1={222} x2={x0 + L} y2={222} c={K.dim} both w={1.2} head={6} />
      <T x={x0 + L / 2} y={216} s={10.5} c={K.dim}>
        L
      </T>
    </Svg>
  );
}

export function TunnelBarrier() {
  const decay = (u: number) => 40 * Math.exp(-5 * u);
  return (
    <Svg h={220}>
      <rect x={150} y={40} width={60} height={150} fill={tc("rgba(147,51,234,.18)")} stroke={K.e} />
      <T x={180} y={32} s={11} c={K.e} b>
        מחסום V₀
      </T>
      <path d={sine(20, 120, 130, 40, 3.2, 0.1 * Math.PI)} fill="none" stroke={K.a} strokeWidth={2.4} />
      <path d={plot(150, 120, 60, decay, 40)} fill="none" stroke={K.a} strokeWidth={2.4} />
      <path d={sine(210, 120, 130, 40 * Math.exp(-5), 3.2, 0)} fill="none" stroke={K.a} strokeWidth={2.4} />
      <path d={sine(210, 120, 130, 4, 3.2, 0)} fill="none" stroke={K.a} strokeWidth={2.4} />
      <line x1={20} y1={120} x2={340} y2={120} stroke={K.line} strokeDasharray="3 3" />
      <T x={70} y={190} s={10.5} c={K.text}>
        גל נכנס + מוחזר
      </T>
      <T x={180} y={215} s={10.5} c={K.e}>
        {"דעיכה " + iso("e^(−κx)")}
      </T>
      <T x={280} y={190} s={10.5} c={K.text}>
        גל שעבר (חלש)
      </T>
      <Arrow x1={150} y1={196} x2={210} y2={196} c={K.dim} both w={1.2} head={5} />
      <T x={180} y={190} s={10} c={K.dim}>
        d
      </T>
    </Svg>
  );
}

export function StmTip() {
  const atoms: ReactElement[] = [];
  for (let i = 0; i < 10; i++) atoms.push(<circle key={i} cx={30 + i * 33} cy={180} r={15} fill={tc("rgba(217,119,6,.35)")} stroke={K.c} />);
  return (
    <Svg h={230}>
      {atoms}
      <path d="M150 20 L210 20 L184 120 L176 120 Z" fill={K.panel} stroke={K.text} strokeWidth={2} />
      <circle cx={180} cy={124} r={5} fill={K.text} />
      <line x1={180} y1={130} x2={180} y2={162} stroke={K.a} strokeWidth={3} strokeDasharray="3 3" />
      <T x={196} y={150} s={10.5} c={K.a} b a="left">
        זרם מנהור
      </T>
      <T x={244} y={60} s={10.5} c={K.text} a="left">
        מחט (אטום אחד בקצה)
      </T>
      <path d={plot(20, 110, 320, (u) => 12 * Math.abs(Math.cos(Math.PI * (u * 9.7 - 0.3))))} fill="none" stroke={K.g} strokeWidth={1.6} strokeDasharray="5 3" />
      <T x={40} y={86} s={10.5} c={K.g} a="left">
        מסלול המחט (זרם קבוע)
      </T>
      <T x={180} y={220} s={10.5} c={K.dim}>
        {"שינוי של 1Å במרחק ⇒ " + iso("×10") + " בזרם"}
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- thomson
export function ThomsonTube() {
  let d = "M50 110 L150 110";
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    d += ` L${(150 + 150 * u).toFixed(1)} ${(110 - 50 * u * u).toFixed(1)}`;
  }
  return (
    <Svg h={220}>
      <ellipse cx={190} cy={110} rx={170} ry={80} fill="none" stroke={K.line} strokeWidth={1.6} />
      <rect x={30} y={98} width={30} height={24} rx={4} fill={K.panel} stroke={K.d} />
      <T x={45} y={140} s={10} c={K.d} b>
        קתודה
      </T>
      <rect x={80} y={96} width={6} height={28} fill={K.text} />
      <T x={83} y={88} s={10} c={K.text}>
        אנודה
      </T>
      <rect x={150} y={70} width={110} height={6} fill={K.a} />
      <rect x={150} y={144} width={110} height={6} fill={K.a} />
      <T x={205} y={64} s={10} c={K.a} b>
        לוחות (E)
      </T>
      <circle cx={205} cy={110} r={58} fill="none" stroke={K.e} strokeWidth={2} strokeDasharray="6 4" />
      <T x={300} y={190} s={10.5} c={K.e} b>
        סלילי הלמהולץ (B)
      </T>
      <path d={d} fill="none" stroke={K.c} strokeWidth={2.6} />
      <T x={110} y={186} s={10.5} c={K.dim}>
        {"מתח מאיץ V ⇒ " + iso("v = √(2eV/m)")}
      </T>
    </Svg>
  );
}

export function CrossedFields() {
  return (
    <Svg h={220}>
      <rect x={90} y={40} width={180} height={8} fill={K.d} />
      <rect x={90} y={172} width={180} height={8} fill={K.a} />
      <T x={80} y={48} s={11} c={K.d} b a="right">
        +
      </T>
      <T x={80} y={180} s={11} c={K.a} b a="right">
        −
      </T>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i}>
          <circle cx={110 + i * 30} cy={80} r={6} fill="none" stroke={K.e} />
          <line x1={106 + i * 30} y1={76} x2={114 + i * 30} y2={84} stroke={K.e} />
          <line x1={114 + i * 30} y1={76} x2={106 + i * 30} y2={84} stroke={K.e} />
        </g>
      ))}
      <T x={300} y={84} s={10.5} c={K.e} a="left">
        B (לתוך הדף)
      </T>
      <Arrow x1={20} y1={120} x2={340} y2={120} c={K.c} w={2.6} />
      <T x={40} y={110} s={10.5} c={K.c} b a="left">
        e⁻
      </T>
      <Arrow x1={180} y1={116} x2={180} y2={86} c={K.d} w={2} head={7} />
      <Arrow x1={200} y1={124} x2={200} y2={156} c={K.e} w={2} head={7} />
      <T x={168} y={98} s={10.5} c={K.d} b a="right">
        eE
      </T>
      <T x={212} y={154} s={10.5} c={K.e} b a="left">
        evB
      </T>
      <T x={180} y={206} s={11} c={K.text} b>
        {"איזון: " + iso("eE = evB ⇒ v = E/B")}
      </T>
    </Svg>
  );
}

export function Helmholtz() {
  return (
    <Svg h={220}>
      <ellipse cx={140} cy={110} rx={18} ry={80} fill="none" stroke={K.c} strokeWidth={5} />
      <ellipse cx={220} cy={110} rx={18} ry={80} fill="none" stroke={K.c} strokeWidth={5} />
      {[-40, -20, 0, 20, 40].map((o) => (
        <line key={o} x1={80} y1={110 + o} x2={280} y2={110 + o} stroke={K.e} strokeWidth={1.4} opacity={1 - Math.abs(o) / 70} />
      ))}
      <Arrow x1={270} y1={110} x2={320} y2={110} c={K.e} w={2} />
      <T x={330} y={100} s={11} c={K.e} b>
        B
      </T>
      <Arrow x1={140} y1={204} x2={220} y2={204} c={K.dim} both w={1.2} head={6} />
      <T x={180} y={198} s={10.5} c={K.dim}>
        מרחק = R
      </T>
      <T x={180} y={22} s={11} c={K.text} b>
        {iso("B = (4/5)^(3/2)·μ₀NI/R")}
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- cavendish
export function TorsionBalance() {
  const ang = -10;
  return (
    <Svg h={230}>
      <g transform={`rotate(${ang} 180 115)`}>
        <line x1={80} y1={115} x2={280} y2={115} stroke={K.text} strokeWidth={3} />
        <circle cx={80} cy={115} r={10} fill={K.a} />
        <circle cx={280} cy={115} r={10} fill={K.a} />
      </g>
      <circle cx={180} cy={115} r={4} fill={K.e} />
      <T x={180} y={140} s={10} c={K.e}>
        חוט (מלמעלה)
      </T>
      <circle cx={92} cy={160} r={26} fill={tc("rgba(100,116,139,.4)")} stroke={K.line} strokeWidth={2} />
      <circle cx={268} cy={70} r={26} fill={tc("rgba(100,116,139,.4)")} stroke={K.line} strokeWidth={2} />
      <T x={92} y={164} s={11} c={K.text} b>
        M
      </T>
      <T x={268} y={74} s={11} c={K.text} b>
        M
      </T>
      <T x={60} y={100} s={11} c={K.a} b>
        m
      </T>
      <Arrow x1={84} y1={125} x2={88} y2={140} c={K.d} w={2} head={6} />
      <Arrow x1={276} y1={98} x2={272} y2={86} c={K.d} w={2} head={6} />
      <path d="M220 118 A40 40 0 0 0 216 100" fill="none" stroke={K.c} strokeWidth={1.8} />
      <T x={236} y={112} s={11} c={K.c} b a="left">
        θ
      </T>
      <T x={180} y={218} s={10.5} c={K.dim}>
        {"מומנט כבידה " + iso("GMmL/r²") + " = מומנט פיתול " + iso("κθ")}
      </T>
    </Svg>
  );
}

export function LightLever() {
  return (
    <Svg h={220}>
      <line x1={40} y1={90} x2={40} y2={150} stroke={K.text} strokeWidth={4} transform="rotate(8 40 120)" />
      <T x={40} y={176} s={10.5} c={K.text}>
        מראה
      </T>
      <Arrow x1={330} y1={120} x2={46} y2={120} c={K.d} w={1.8} />
      <T x={300} y={112} s={10} c={K.d}>
        לייזר
      </T>
      <line x1={46} y1={120} x2={330} y2={40} stroke={K.c} strokeWidth={1.8} strokeDasharray="5 3" />
      <rect x={330} y={20} width={8} height={180} fill={K.panel} stroke={K.line} />
      <circle cx={334} cy={40} r={4} fill={K.c} />
      <circle cx={334} cy={120} r={4} fill={K.d} />
      <Arrow x1={346} y1={116} x2={346} y2={44} c={K.c} w={1.6} head={6} both />
      <T x={300} y={70} s={11} c={K.c} b>
        s = 2θD
      </T>
      <Arrow x1={46} y1={200} x2={330} y2={200} c={K.dim} both w={1.2} head={6} />
      <T x={190} y={194} s={10.5} c={K.dim}>
        D
      </T>
      <T x={100} y={60} s={10.5} c={K.text}>
        {"המראה מסתובבת θ ⇒ הקרן " + iso("2θ")}
      </T>
    </Svg>
  );
}

export function CavendishSignal() {
  const x0 = 30;
  const L = 300;
  const f = (u: number) => {
    if (u < 0.15) return 40;
    const t = (u - 0.15) / 0.85;
    return -40 + 80 * Math.exp(-t * 3) * Math.cos(2 * Math.PI * 3.2 * t);
  };
  return (
    <Svg h={220}>
      <line x1={x0} y1={110} x2={x0 + L} y2={110} stroke={K.line} />
      <line x1={x0} y1={70} x2={x0 + L} y2={70} stroke={K.a} strokeDasharray="4 3" opacity={0.6} />
      <line x1={x0} y1={150} x2={x0 + L} y2={150} stroke={K.d} strokeDasharray="4 3" opacity={0.6} />
      <path d={plot(x0, 110, L, f, 400)} fill="none" stroke={K.c} strokeWidth={2.4} />
      <line x1={x0 + 0.15 * L} y1={20} x2={x0 + 0.15 * L} y2={190} stroke={K.line} strokeDasharray="3 3" />
      <T x={x0 + 0.15 * L + 4} y={30} s={10} c={K.dim} a="left">
        הזזת הכדורים
      </T>
      <T x={x0 + L} y={64} s={10.5} c={K.a} a="right">
        שיווי משקל 1
      </T>
      <T x={x0 + L} y={168} s={10.5} c={K.d} a="right">
        שיווי משקל 2
      </T>
      <T x={x0 + L} y={204} s={10.5} c={K.dim} a="right">
        זמן (דקות)
      </T>
      <T x={x0 + 4} y={204} s={10.5} c={K.dim} a="left">
        מחזור T ⇒ κ
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- rutherford
export function RutherfordSetup() {
  return (
    <Svg h={230}>
      <rect x={10} y={95} width={40} height={30} rx={4} fill={tc("rgba(225,29,72,.25)")} stroke={K.d} />
      <T x={30} y={144} s={10} c={K.d} b>
        מקור α
      </T>
      <rect x={66} y={88} width={8} height={18} fill={K.text} />
      <rect x={66} y={114} width={8} height={18} fill={K.text} />
      <Arrow x1={50} y1={110} x2={176} y2={110} c={K.d} w={2.4} />
      <rect x={178} y={60} width={4} height={100} fill={K.c} />
      <T x={180} y={52} s={10.5} c={K.c} b>
        רדיד זהב
      </T>
      <circle cx={180} cy={110} r={110} fill="none" stroke={K.line} strokeDasharray="4 4" />
      <Arrow x1={182} y1={110} x2={290} y2={110} c={K.d} w={1.6} />
      <Arrow x1={182} y1={110} x2={270} y2={70} c={K.d} w={1.2} />
      <Arrow x1={182} y1={110} x2={110} y2={40} c={K.d} w={1.2} />
      <rect x={256} y={186} width={30} height={20} rx={3} fill={K.panel} stroke={K.a} strokeWidth={2} transform="rotate(-35 271 196)" />
      <T x={300} y={214} s={10.5} c={K.a} b>
        גלאי מסתובב
      </T>
      <T x={120} y={30} s={10} c={K.d}>
        נדיר: חזרה לאחור
      </T>
    </Svg>
  );
}

export function HyperbolaOrbit() {
  const paths: ReactElement[] = [];
  const cx = 230;
  const cy = 120;
  const bs = [2, 6, 12, 22, 40, 70];
  bs.forEach((b, k) => {
    let x = 10;
    let y = cy - b;
    let vx = 1;
    let vy = 0;
    let d = `M${x} ${y}`;
    for (let i = 0; i < 1400; i++) {
      const rx = x - cx;
      const ry = y - cy;
      const r = Math.max(4, Math.hypot(rx, ry));
      const a = 3 / (r * r);
      vx += (a * rx) / r;
      vy += (a * ry) / r;
      const sp = Math.hypot(vx, vy);
      x += (vx / sp) * 0.5;
      y += (vy / sp) * 0.5;
      if (i % 4 === 0) d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
      if (x < 0 || x > 360 || y < 0 || y > 240) break;
    }
    paths.push(<path key={k} d={d} fill="none" stroke={[K.d, K.c, K.e, K.a, K.b, K.g][k]} strokeWidth={1.8} />);
  });
  return (
    <Svg h={240}>
      {paths}
      <circle cx={cx} cy={cy} r={6} fill={K.text} />
      <T x={cx} y={cy + 22} s={10.5} c={K.text} b>
        גרעין
      </T>
      <Arrow x1={30} y1={cy - 6} x2={30} y2={cy} c={K.dim} w={1} head={4} />
      <T x={40} y={cy + 18} s={10} c={K.dim} a="left">
        b קטן ⇒ סטייה גדולה
      </T>
    </Svg>
  );
}

export function RutherfordCounts() {
  const x0 = 50;
  const L = 280;
  const lgR = (u: number) => {
    const th = (10 + 170 * u) * (Math.PI / 180);
    return Math.log10(1 / Math.sin(th / 2) ** 4);
  };
  const top = lgR(0);
  return (
    <Svg h={230}>
      <line x1={x0} y1={190} x2={x0 + L} y2={190} stroke={K.line} />
      <line x1={x0} y1={190} x2={x0} y2={20} stroke={K.line} />
      <path d={plot(x0, 190, L, (u) => (165 * lgR(u)) / top)} fill="none" stroke={K.a} strokeWidth={2.6} />
      <path d={plot(x0, 190, L, (u) => Math.max(0, 165 - 165 * (u * 6)))} fill="none" stroke={K.d} strokeWidth={2.2} strokeDasharray="6 4" />
      <T x={x0 + 150} y={130} s={11} c={K.a} b>
        {"רתרפורד " + iso("∝ 1/sin⁴(θ/2)")}
      </T>
      <T x={x0 + 70} y={70} s={11} c={K.d} b a="left">
        עוגת צימוקים
      </T>
      <T x={x0 + L} y={208} s={10.5} c={K.dim} a="right">
        זווית פיזור θ (10°–180°)
      </T>
      <T x={x0 + 6} y={16} s={10.5} c={K.dim} a="left">
        ספירות (לוג)
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- stern–gerlach
export function SgSetup() {
  return (
    <Svg h={220}>
      <rect x={10} y={95} width={40} height={30} rx={4} fill={tc("rgba(217,119,6,.25)")} stroke={K.c} />
      <T x={30} y={144} s={10} c={K.c} b>
        תנור Ag
      </T>
      <Arrow x1={50} y1={110} x2={130} y2={110} c={K.c} w={2.2} />
      <path d="M140 60 L240 60 L240 90 L200 100 L180 100 L140 90 Z" fill={tc("rgba(225,29,72,.3)")} stroke={K.d} strokeWidth={1.6} />
      <rect x={140} y={128} width={100} height={30} fill={tc("rgba(59,91,219,.3)")} stroke={K.a} strokeWidth={1.6} />
      <T x={190} y={52} s={10.5} c={K.d} b>
        N (קוטב חד)
      </T>
      <T x={190} y={176} s={10.5} c={K.a} b>
        S (קוטב שטוח)
      </T>
      <Wire d="M240 110 L320 80" c={K.c} w={2} />
      <Wire d="M240 110 L320 140" c={K.c} w={2} />
      <rect x={320} y={40} width={8} height={140} fill={K.panel} stroke={K.line} />
      <circle cx={324} cy={80} r={6} fill={K.c} />
      <circle cx={324} cy={140} r={6} fill={K.c} />
      <T x={300} y={204} s={10.5} c={K.text} b>
        שני כתמים
      </T>
      <T x={90} y={204} s={10.5} c={K.dim}>
        {"כוח " + iso("F = μ_z·∂B/∂z")}
      </T>
    </Svg>
  );
}

export function SgPattern() {
  const r = (() => {
    let s = 3;
    return () => ((s = (s * 16807) % 2147483647) / 2147483647);
  })();
  const dots: ReactElement[] = [];
  for (let i = 0; i < 140; i++) {
    const x = 90 + (r() - 0.5) * 40;
    const y = 30 + r() * 150;
    dots.push(<circle key={`c${i}`} cx={x} cy={y} r={1.8} fill={K.a} opacity={0.7} />);
  }
  for (let i = 0; i < 140; i++) {
    const up = r() < 0.5;
    const x = 270 + (r() - 0.5) * 40;
    const y = (up ? 55 : 155) + (r() - 0.5) * 18;
    dots.push(<circle key={`q${i}`} cx={x} cy={y} r={1.8} fill={K.c} opacity={0.8} />);
  }
  return (
    <Svg h={220}>
      <rect x={50} y={20} width={80} height={170} fill="none" stroke={K.line} />
      <rect x={230} y={20} width={80} height={170} fill="none" stroke={K.line} />
      {dots}
      <T x={90} y={208} s={11} c={K.a} b>
        צפי קלאסי: מריחה
      </T>
      <T x={270} y={208} s={11} c={K.c} b>
        בפועל: שני כתמים
      </T>
    </Svg>
  );
}

export function SgSequential() {
  const mag = (x: number, axis: string, c: string) => <Box x={x} y={88} w={56} h={44} label={`SG-${axis}`} c={c} s={12} />;
  return (
    <Svg h={220}>
      <Arrow x1={6} y1={110} x2={30} y2={110} c={K.c} />
      {mag(30, "z", K.a)}
      <Wire d="M86 100 L116 84" c={K.c} />
      <Wire d="M86 120 L104 132" c={K.c} />
      <rect x={104} y={128} width={10} height={14} fill={K.text} />
      <T x={110} y={158} s={9.5} c={K.dim}>
        חסום
      </T>
      <Arrow x1={116} y1={84} x2={146} y2={100} c={K.c} />
      {mag(146, "x", K.e)}
      <Wire d="M202 100 L232 84" c={K.c} />
      <Wire d="M202 120 L220 132" c={K.c} />
      <rect x={220} y={128} width={10} height={14} fill={K.text} />
      <Arrow x1={232} y1={84} x2={262} y2={100} c={K.c} />
      {mag(262, "z", K.a)}
      <Wire d="M318 100 L350 80" c={K.c} />
      <Wire d="M318 120 L350 140" c={K.c} />
      <T x={340} y={72} s={10.5} c={K.g} b>
        50%
      </T>
      <T x={340} y={158} s={10.5} c={K.d} b>
        50%
      </T>
      <T x={180} y={40} s={11} c={K.text} b>
        ⁦↑z → ↑x⁩ ואז שוב גם ⁦↓z⁩!
      </T>
      <T x={180} y={196} s={10.5} c={K.dim}>
        המדידה ב-x ״מוחקת״ את המידע על z
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- compton
export function ComptonCollision() {
  return (
    <Svg h={220}>
      <path d={sine(20, 110, 130, 10, 5)} fill="none" stroke={K.a} strokeWidth={2.2} />
      <T x={70} y={92} s={10.5} c={K.a} b>
        {iso("λ, p = h/λ")}
      </T>
      <circle cx={160} cy={110} r={9} fill={K.d} />
      <T x={160} y={136} s={10.5} c={K.d} b>
        e⁻
      </T>
      <path d={sine(166, 104, 140, 10, 3.2)} fill="none" stroke={K.e} strokeWidth={2.2} transform="rotate(-38 166 104)" />
      <T x={300} y={36} s={10.5} c={K.e} b>
        {iso("λ' > λ")}
      </T>
      <Arrow x1={168} y1={116} x2={270} y2={190} c={K.d} w={2.2} />
      <T x={292} y={196} s={10.5} c={K.d} b>
        אלקטרון רתע
      </T>
      <line x1={160} y1={110} x2={300} y2={110} stroke={K.line} strokeDasharray="4 3" />
      <path d="M210 110 A50 50 0 0 0 200 80" fill="none" stroke={K.c} strokeWidth={1.8} />
      <T x={222} y={98} s={11} c={K.c} b a="left">
        θ
      </T>
    </Svg>
  );
}

export function ComptonSpectrum() {
  const x0 = 40;
  const L = 290;
  const g = (u: number, c: number, w: number) => Math.exp(-(((u - c) / w) ** 2));
  return (
    <Svg h={220}>
      <line x1={x0} y1={180} x2={x0 + L} y2={180} stroke={K.line} />
      <path d={plot(x0, 180, L, (u) => 120 * g(u, 0.35, 0.04) + 150 * g(u, 0.62, 0.05), 400)} fill="none" stroke={K.a} strokeWidth={2.4} />
      <T x={x0 + 0.35 * L} y={48} s={10.5} c={K.text} b>
        λ (לא מוזז)
      </T>
      <T x={x0 + 0.62 * L} y={20} s={10.5} c={K.c} b>
        λ' (מוזז)
      </T>
      <Arrow x1={x0 + 0.35 * L} y1={196} x2={x0 + 0.62 * L} y2={196} c={K.c} both w={1.4} head={6} />
      <T x={x0 + 0.49 * L} y={214} s={10.5} c={K.c} b>
        Δλ
      </T>
      <T x={x0 + L} y={196} s={10} c={K.dim} a="right">
        אורך גל
      </T>
    </Svg>
  );
}

export function BraggSpectrometer() {
  const planes: ReactElement[] = [];
  for (let i = 0; i < 5; i++) planes.push(<line key={i} x1={130} y1={120 + i * 14} x2={250} y2={120 + i * 14} stroke={K.line} strokeWidth={2} />);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) planes.push(<circle key={`a${i}${j}`} cx={134 + j * 14} cy={120 + i * 14} r={2.5} fill={K.text} />);
  return (
    <Svg h={230}>
      {planes}
      <Arrow x1={40} y1={50} x2={188} y2={118} c={K.a} w={2.2} />
      <Arrow x1={192} y1={118} x2={330} y2={50} c={K.c} w={2.2} />
      <Arrow x1={60} y1={66} x2={176} y2={132} c={K.a} w={1.4} dash="4 3" />
      <Arrow x1={204} y1={132} x2={320} y2={66} c={K.c} w={1.4} dash="4 3" />
      <T x={70} y={40} s={10.5} c={K.a} b>
        רנטגן נכנס
      </T>
      <T x={300} y={40} s={10.5} c={K.c} b>
        לגלאי
      </T>
      <T x={290} y={150} s={10} c={K.dim}>
        d (מרווח מישורים)
      </T>
      <T x={190} y={214} s={11} c={K.text} b>
        {iso("2d·sinθ = nλ")}
      </T>
    </Svg>
  );
}
