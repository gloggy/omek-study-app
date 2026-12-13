import type { ReactElement } from "react";
import { Arrow, Box, K, Svg, T, Wire, plot, sine } from "./kit";
import { tc } from "../lib/theme";

const iso = (s: string) => `⁦${s}⁩`;

// ---------------------------------------------------------------- laser
function Levels({ x, title, kind }: { x: number; title: string; kind: "abs" | "spont" | "stim" }) {
  const up = 60;
  const lo = 150;
  const atomUp = kind !== "abs";
  return (
    <g>
      <line x1={x} y1={up} x2={x + 80} y2={up} stroke={K.text} strokeWidth={2} />
      <line x1={x} y1={lo} x2={x + 80} y2={lo} stroke={K.text} strokeWidth={2} />
      <circle cx={x + 40} cy={atomUp ? up : lo} r={6} fill={K.a} />
      <Arrow x1={x + 40} y1={atomUp ? up + 8 : lo - 8} x2={x + 40} y2={atomUp ? lo - 10 : up + 10} c={K.dim} w={1.4} head={6} dash="3 3" />
      {kind === "abs" && <path d={sine(x - 28, 100, 24, 6, 2)} fill="none" stroke={K.c} strokeWidth={2} />}
      {kind === "spont" && <path d={sine(x + 50, 120, 30, 6, 2.5)} fill="none" stroke={K.c} strokeWidth={2} transform={`rotate(35 ${x + 50} 120)`} />}
      {kind === "stim" && (
        <g>
          <path d={sine(x - 28, 100, 24, 6, 2)} fill="none" stroke={K.c} strokeWidth={2} />
          <path d={sine(x + 84, 92, 24, 6, 2)} fill="none" stroke={K.c} strokeWidth={2} />
          <path d={sine(x + 84, 110, 24, 6, 2)} fill="none" stroke={K.c} strokeWidth={2} />
        </g>
      )}
      <T x={x + 40} y={182} s={11} c={K.text} b>
        {title}
      </T>
    </g>
  );
}

export function EmissionTypes() {
  return (
    <Svg h={210}>
      <Levels x={34} title="בליעה" kind="abs" />
      <Levels x={140} title="פליטה ספונטנית" kind="spont" />
      <Levels x={234} title="פליטה מאולצת" kind="stim" />
      <T x={180} y={22} s={10.5} c={K.dim}>
        רמה עליונה (למעלה) ותחתונה (למטה)
      </T>
      <T x={276} y={202} s={10} c={K.c}>
        שני פוטונים זהים
      </T>
    </Svg>
  );
}

export function ThreeLevel() {
  return (
    <Svg h={230}>
      {[
        [30, "רמה 3 (שאיבה)", K.e],
        [80, "רמה 2 — ארוכת חיים", K.a],
        [160, "רמה 1", K.b],
        [200, "רמת יסוד", K.text],
      ].map(([y, t, c]) => (
        <g key={t as string}>
          <line x1={80} y1={y as number} x2={250} y2={y as number} stroke={c as string} strokeWidth={2.4} />
          <T x={258} y={(y as number) + 4} s={10.5} c={c as string} a="left" b>
            {t as string}
          </T>
        </g>
      ))}
      <Arrow x1={100} y1={196} x2={100} y2={36} c={K.e} w={2.4} />
      <T x={70} y={120} s={10.5} c={K.e} b>
        שאיבה
      </T>
      <Arrow x1={140} y1={34} x2={160} y2={76} c={K.dim} w={1.6} dash="3 3" />
      <T x={180} y={52} s={10} c={K.dim}>
        מהיר
      </T>
      <Arrow x1={200} y1={84} x2={200} y2={156} c={K.c} w={3} />
      <T x={186} y={124} s={11} c={K.c} b a="right">
        לייזר
      </T>
      <Arrow x1={230} y1={164} x2={230} y2={196} c={K.dim} w={1.6} dash="3 3" />
      <T x={180} y={222} s={10} c={K.dim}>
        רמה 1 מתרוקנת מהר ⇒ קל להשיג היפוך
      </T>
    </Svg>
  );
}

export function LaserCavity() {
  return (
    <Svg h={200}>
      <rect x={40} y={60} width={14} height={80} fill={K.text} />
      <rect x={300} y={60} width={10} height={80} fill={tc("rgba(15,23,42,.45)")} />
      <rect x={90} y={76} width={180} height={48} rx={6} fill={tc("rgba(225,29,72,.18)")} stroke={K.d} strokeWidth={1.6} />
      <T x={180} y={104} s={11} c={K.d} b>
        תווך מגביר
      </T>
      <path d={sine(54, 100, 246, 28, 5)} fill="none" stroke={K.c} strokeWidth={2} opacity={0.8} />
      <path d={sine(54, 100, 246, -28, 5)} fill="none" stroke={K.c} strokeWidth={1.2} opacity={0.5} />
      <Arrow x1={312} y1={100} x2={350} y2={100} c={K.c} w={3} />
      <T x={47} y={52} s={10.5} c={K.text} b>
        R₁ ≈ 100%
      </T>
      <T x={305} y={52} s={10.5} c={K.text} b>
        R₂ (יציאה)
      </T>
      <Arrow x1={54} y1={170} x2={300} y2={170} c={K.dim} both w={1.4} head={6} />
      <T x={180} y={190} s={10.5} c={K.dim}>
        {"L — ובו מספר שלם של חצאי גל"}
      </T>
    </Svg>
  );
}

export function LaserModes() {
  const x0 = 30;
  const L = 300;
  const gain = (u: number) => 130 * Math.exp(-(((u - 0.5) / 0.22) ** 2));
  const lines: ReactElement[] = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const g = gain(u);
    const on = g > 70;
    lines.push(<line key={i} x1={x0 + L * u} y1={180} x2={x0 + L * u} y2={180 - (on ? g : 14)} stroke={on ? K.d : K.line} strokeWidth={on ? 3 : 1.4} />);
  }
  return (
    <Svg h={220}>
      <line x1={x0} y1={180} x2={x0 + L} y2={180} stroke={K.line} />
      <path d={plot(x0, 180, L, gain)} fill="none" stroke={K.a} strokeWidth={2.2} />
      <line x1={x0} y1={110} x2={x0 + L} y2={110} stroke={K.c} strokeDasharray="5 4" />
      {lines}
      <T x={x0 + L} y={102} s={10.5} c={K.c} a="right">
        הפסדים
      </T>
      <T x={x0 + 50} y={60} s={11} c={K.a} b>
        עקומת ההגבר
      </T>
      <T x={180} y={204} s={10.5} c={K.dim}>
        {"אופני מהוד במרווח " + iso("c/2nL") + " — רק אלה שמעל ההפסדים מתנודדים"}
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- interferometry
export function MachZehnder() {
  return (
    <Svg h={220}>
      <Arrow x1={10} y1={160} x2={60} y2={160} c={K.c} w={2.6} />
      <rect x={60} y={145} width={30} height={30} fill={tc("rgba(59,91,219,.25)")} stroke={K.a} transform="rotate(45 75 160)" />
      <rect x={258} y={45} width={30} height={30} fill={tc("rgba(59,91,219,.25)")} stroke={K.a} transform="rotate(45 273 60)" />
      <line x1={58} y1={44} x2={92} y2={76} stroke={K.text} strokeWidth={4} />
      <line x1={256} y1={144} x2={290} y2={176} stroke={K.text} strokeWidth={4} />
      <Wire d="M75 160 H273 V60" c={K.c} w={2.2} />
      <Wire d="M75 160 V60 H273" c={K.c} w={2.2} />
      <rect x={150} y={46} width={50} height={28} rx={4} fill={tc("rgba(147,51,234,.25)")} stroke={K.e} />
      <T x={175} y={40} s={10.5} c={K.e} b>
        הדגימה / שינוי פאזה
      </T>
      <Arrow x1={273} y1={60} x2={340} y2={60} c={K.c} w={2.4} />
      <Arrow x1={273} y1={60} x2={273} y2={14} c={K.c} w={2.4} />
      <T x={338} y={80} s={10.5} c={K.text} b a="right">
        {iso("cos²(φ/2)")}
      </T>
      <T x={300} y={18} s={10.5} c={K.text} b a="left">
        {iso("sin²(φ/2)")}
      </T>
      <T x={75} y={200} s={10.5} c={K.a}>
        מפצל
      </T>
      <T x={180} y={200} s={10.5} c={K.dim}>
        שני מסלולים נפרדים, שתי יציאות משלימות
      </T>
    </Svg>
  );
}

export function FabryPerotFig() {
  const x0 = 30;
  const L = 300;
  const T1 = (u: number, R: number) => {
    const F = (4 * R) / (1 - R) ** 2;
    return 1 / (1 + F * Math.sin(Math.PI * 2.5 * u) ** 2);
  };
  return (
    <Svg h={220}>
      <line x1={x0} y1={180} x2={x0 + L} y2={180} stroke={K.line} />
      <path d={plot(x0, 180, L, (u) => 140 * T1(u, 0.5), 400)} fill="none" stroke={K.a} strokeWidth={2} />
      <path d={plot(x0, 180, L, (u) => 140 * T1(u, 0.95), 600)} fill="none" stroke={K.d} strokeWidth={2.2} />
      <T x={x0 + 8} y={22} s={11} c={K.a} b a="left">
        R = 0.5
      </T>
      <T x={x0 + 8} y={38} s={11} c={K.d} b a="left">
        R = 0.95
      </T>
      <T x={x0 + L} y={200} s={10.5} c={K.dim} a="right">
        פאזה / אורך גל
      </T>
      <T x={180} y={214} s={10} c={K.dim}>
        {"המרווח בין הפסים: " + iso("FSR = c/2nL")}
      </T>
    </Svg>
  );
}

export function Ligo() {
  return (
    <Svg h={240}>
      <Arrow x1={10} y1={190} x2={50} y2={190} c={K.d} w={2.6} />
      <T x={30} y={180} s={10} c={K.d}>
        לייזר
      </T>
      <rect x={56} y={180} width={6} height={20} fill={K.e} />
      <T x={58} y={216} s={9.5} c={K.e}>
        מיחזור הספק
      </T>
      <rect x={90} y={175} width={30} height={30} fill={tc("rgba(59,91,219,.25)")} stroke={K.a} transform="rotate(45 105 190)" />
      {/* arms */}
      <Wire d="M105 190 H330" c={K.d} w={2.2} />
      <Wire d="M105 190 V20" c={K.d} w={2.2} />
      <rect x={140} y={182} width={6} height={16} fill={K.text} />
      <rect x={330} y={182} width={6} height={16} fill={K.text} />
      <rect x={97} y={150} width={16} height={6} fill={K.text} />
      <rect x={97} y={14} width={16} height={6} fill={K.text} />
      <T x={240} y={176} s={10.5} c={K.text} b>
        זרוע 4km (פברי-פרו)
      </T>
      <T x={112} y={90} s={10.5} c={K.text} b a="left">
        זרוע 4km
      </T>
      <Arrow x1={105} y1={190} x2={105} y2={230} c={K.c} w={2} />
      <T x={150} y={232} s={10} c={K.c} a="left">
        גלאי — מכוון לחושך
      </T>
      <T x={250} y={60} s={11} c={K.dim}>
        {iso("ΔL = h·L ≈ 4·10⁻¹⁸ m")}
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- photodetector
export function PinStructure() {
  return (
    <Svg h={230}>
      <rect x={60} y={40} width={50} height={140} fill={tc("rgba(225,29,72,.25)")} stroke={K.d} />
      <rect x={110} y={40} width={140} height={140} fill={tc("rgba(15,23,42,.05)")} stroke={K.line} />
      <rect x={250} y={40} width={50} height={140} fill={tc("rgba(59,91,219,.25)")} stroke={K.a} />
      <T x={85} y={32} s={12} c={K.d} b>
        p
      </T>
      <T x={180} y={32} s={12} c={K.text} b>
        i (אזור מחסור)
      </T>
      <T x={275} y={32} s={12} c={K.a} b>
        n
      </T>
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${20} ${70 + i * 40} l40 0`} stroke={K.c} strokeWidth={2} />
      ))}
      <T x={30} y={196} s={10.5} c={K.c}>
        אור
      </T>
      <circle cx={170} cy={110} r={6} fill={K.a} />
      <circle cx={190} cy={110} r={6} fill="none" stroke={K.d} strokeWidth={2} />
      <Arrow x1={176} y1={124} x2={240} y2={124} c={K.a} w={1.8} head={6} />
      <Arrow x1={184} y1={96} x2={120} y2={96} c={K.d} w={1.8} head={6} />
      <T x={210} y={146} s={10} c={K.a}>
        e⁻
      </T>
      <T x={150} y={88} s={10} c={K.d}>
        h⁺
      </T>
      <T x={180} y={170} s={10.5} c={K.dim}>
        שדה חזק ⇒ סחיפה מהירה
      </T>
      <T x={180} y={214} s={10.5} c={K.text} b>
        {"הטיה אחורית ⇒ i רחב, " + iso("C = εA/W") + " קטן"}
      </T>
    </Svg>
  );
}

export function ResponsivityCurve() {
  const x0 = 40;
  const L = 290;
  const lam = (u: number) => 0.4 + u * 1.4; // µm
  const R = (l: number, cut: number, eta: number) => (l > cut ? 0 : (eta * l) / 1.24) * (1 - Math.exp(-((cut - l) / 0.06)));
  const sc = 120;
  return (
    <Svg h={230}>
      <line x1={x0} y1={190} x2={x0 + L} y2={190} stroke={K.line} />
      <line x1={x0} y1={190} x2={x0} y2={20} stroke={K.line} />
      <path d={plot(x0, 190, L, (u) => sc * (lam(u) / 1.24))} fill="none" stroke={K.line} strokeDasharray="4 4" />
      <path d={plot(x0, 190, L, (u) => sc * R(lam(u), 1.1, 0.85), 300)} fill="none" stroke={K.a} strokeWidth={2.6} />
      <path d={plot(x0, 190, L, (u) => sc * R(lam(u), 1.68, 0.8), 300)} fill="none" stroke={K.c} strokeWidth={2.6} />
      <T x={x0 + 120} y={110} s={11} c={K.a} b>
        Si
      </T>
      <T x={x0 + 250} y={50} s={11} c={K.c} b>
        InGaAs
      </T>
      <T x={x0 + 200} y={36} s={10} c={K.dim}>
        η = 100%
      </T>
      {[0.4, 0.8, 1.2, 1.6].map((l) => (
        <T key={l} x={x0 + ((l - 0.4) / 1.4) * L} y={206} s={10} c={K.dim}>
          {`${l}`}
        </T>
      ))}
      <T x={x0 + L} y={222} s={10.5} c={K.dim} a="right">
        λ [µm]
      </T>
      <T x={x0 + 6} y={18} s={10.5} c={K.dim} a="left">
        R [A/W]
      </T>
    </Svg>
  );
}

export function TiaCircuit() {
  return (
    <Svg h={220}>
      <path d="M160 70 L160 150 L230 110 Z" fill={K.panel} stroke={K.text} strokeWidth={2} />
      <T x={172} y={94} s={12} c={K.text} b>
        −
      </T>
      <T x={172} y={136} s={12} c={K.text} b>
        +
      </T>
      <Wire d="M160 90 H100" />
      <Wire d="M160 130 H140 V170" />
      <line x1={128} y1={170} x2={152} y2={170} stroke={K.text} strokeWidth={2} />
      {/* photodiode */}
      <path d="M100 90 L100 150" stroke={K.text} strokeWidth={2} />
      <path d="M90 135 L110 135 L100 120 Z" fill={K.panel} stroke={K.a} strokeWidth={2} transform="rotate(180 100 127)" />
      <line x1={90} y1={118} x2={110} y2={118} stroke={K.a} strokeWidth={2} />
      <Arrow x1={60} y1={100} x2={86} y2={116} c={K.c} w={1.6} head={6} />
      <Arrow x1={56} y1={114} x2={82} y2={130} c={K.c} w={1.6} head={6} />
      <T x={60} y={160} s={10.5} c={K.a} b>
        פוטודיודה
      </T>
      {/* feedback */}
      <Wire d="M130 90 V40 H180" />
      <Wire d="M224 40 H260 V110" />
      <path d="M180 40 l4 -7 l8 14 l8 -14 l8 14 l8 -14 l8 14 l4 -7" fill="none" stroke={K.c} strokeWidth={2.2} />
      <T x={202} y={26} s={11} c={K.c} b>
        R_f
      </T>
      <Wire d="M230 110 H300" />
      <T x={312} y={114} s={11} c={K.text} b a="left">
        V_out
      </T>
      <T x={180} y={200} s={11} c={K.text} b>
        {iso("V_out = −I·R_f")}
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- modulators
export function MzmFig() {
  const x0 = 200;
  const L = 140;
  return (
    <Svg h={220}>
      {/* device */}
      <Wire d="M10 70 H40 L60 40 H130 L150 70 H170" c={K.c} w={2.4} />
      <Wire d="M40 70 L60 100 H130 L150 70" c={K.c} w={2.4} />
      <rect x={66} y={30} width={58} height={6} fill={K.e} />
      <rect x={66} y={104} width={58} height={6} fill={K.e} />
      <T x={95} y={24} s={10} c={K.e} b>
        +V
      </T>
      <T x={95} y={124} s={10} c={K.e} b>
        −V
      </T>
      <T x={90} y={150} s={10.5} c={K.dim}>
        גביש אלקטרו-אופטי
      </T>
      {/* transfer curve */}
      <line x1={x0} y1={180} x2={x0 + L} y2={180} stroke={K.line} />
      <line x1={x0} y1={180} x2={x0} y2={40} stroke={K.line} />
      <path d={plot(x0, 180, L, (u) => 130 * Math.cos((Math.PI * u * 2) / 2) ** 2)} fill="none" stroke={K.a} strokeWidth={2.4} />
      <circle cx={x0 + L / 4} cy={180 - 65} r={5} fill={K.c} />
      <T x={x0 + L / 4 + 8} y={180 - 72} s={10} c={K.c} a="left" b>
        נקודת ריבוע
      </T>
      <T x={x0 + L / 2} y={196} s={10} c={K.dim}>
        V_π
      </T>
      <T x={x0 + L} y={210} s={10} c={K.dim} a="right">
        V
      </T>
      <T x={x0 + 70} y={30} s={11} c={K.text} b>
        {iso("T = cos²(πV/2V_π)")}
      </T>
    </Svg>
  );
}

export function EyeFig() {
  const r = (seed: number) => {
    let s = seed;
    return () => ((s = (s * 16807) % 2147483647) / 2147483647);
  };
  const eye = (x0: number, bw: number, noise: number, rr: () => number) => {
    const paths: ReactElement[] = [];
    for (let k = 0; k < 24; k++) {
      const a = rr() > 0.5 ? 1 : 0;
      const b = rr() > 0.5 ? 1 : 0;
      let d = "";
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        const tr = 1 / (1 + Math.exp(-(u - 0.5) * bw));
        const v = a + (b - a) * tr + (rr() - 0.5) * noise;
        d += `${i ? "L" : "M"}${(x0 + u * 140).toFixed(1)} ${(160 - v * 100).toFixed(1)} `;
      }
      paths.push(<path key={k} d={d} fill="none" stroke={K.a} strokeWidth={1} opacity={0.5} />);
    }
    return paths;
  };
  const rr = r(7);
  return (
    <Svg h={210}>
      {eye(20, 30, 0.06, rr)}
      {eye(200, 6, 0.25, rr)}
      <T x={90} y={196} s={11} c={K.g} b>
        עין פתוחה
      </T>
      <T x={270} y={196} s={11} c={K.d} b>
        עין סגורה
      </T>
      <T x={270} y={30} s={10} c={K.dim}>
        רוחב סרט קטן + רעש
      </T>
    </Svg>
  );
}

export function IqModulator() {
  return (
    <Svg h={220}>
      <Arrow x1={10} y1={110} x2={50} y2={110} c={K.c} w={2.4} />
      <Wire d="M50 110 L70 60 H110" c={K.c} w={2.2} />
      <Wire d="M50 110 L70 160 H110" c={K.c} w={2.2} />
      <Box x={110} y={42} w={90} h={36} label="MZM — I" c={K.a} s={12} />
      <Box x={110} y={142} w={90} h={36} label="MZM — Q" c={K.b} s={12} />
      <Box x={214} y={146} w={40} h={28} label="90°" c={K.e} s={11} />
      <Wire d="M200 60 H280 L300 110" c={K.c} w={2.2} />
      <Wire d="M254 160 H280 L300 110" c={K.c} w={2.2} />
      <Arrow x1={300} y1={110} x2={350} y2={110} c={K.c} w={2.4} />
      <T x={330} y={98} s={10.5} c={K.text} b>
        QAM
      </T>
      <T x={155} y={110} s={10.5} c={K.dim}>
        {iso("E = I + jQ")}
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- finfet
export function PlanarVsFin() {
  return (
    <Svg h={230}>
      {/* planar */}
      <rect x={20} y={130} width={140} height={60} fill={tc("rgba(15,23,42,.06)")} stroke={K.line} />
      <rect x={60} y={118} width={60} height={12} fill={tc("rgba(13,148,136,.4)")} stroke={K.b} />
      <rect x={60} y={96} width={60} height={22} fill={tc("rgba(217,119,6,.35)")} stroke={K.c} strokeWidth={1.6} />
      <rect x={66} y={130} width={48} height={12} fill={tc("rgba(225,29,72,.35)")} />
      <T x={90} y={88} s={10.5} c={K.c} b>
        שער
      </T>
      <T x={90} y={210} s={11.5} c={K.text} b>
        מישורי
      </T>
      <T x={90} y={170} s={10} c={K.dim}>
        תעלה רק בפני השטח
      </T>
      {/* finfet */}
      <rect x={200} y={160} width={140} height={30} fill={tc("rgba(15,23,42,.06)")} stroke={K.line} />
      <rect x={258} y={80} width={20} height={80} fill={tc("rgba(225,29,72,.35)")} stroke={K.d} />
      <path d="M244 160 V68 H292 V160" fill="none" stroke={K.c} strokeWidth={7} opacity={0.75} />
      <T x={268} y={58} s={10.5} c={K.c} b>
        שער עוטף
      </T>
      <T x={312} y={120} s={10} c={K.d} a="left">
        סנפיר
      </T>
      <T x={270} y={210} s={11.5} c={K.text} b>
        FinFET
      </T>
    </Svg>
  );
}

export function Dennard() {
  const x0 = 40;
  const L = 290;
  return (
    <Svg h={230}>
      <line x1={x0} y1={190} x2={x0 + L} y2={190} stroke={K.line} />
      <line x1={x0} y1={190} x2={x0} y2={20} stroke={K.line} />
      <path d={plot(x0, 190, L, (u) => 15 + 160 * u)} fill="none" stroke={K.a} strokeWidth={2.6} />
      <path d={plot(x0, 190, L, (u) => (u < 0.55 ? 20 + 210 * u : 135 + 6 * (u - 0.55)))} fill="none" stroke={K.d} strokeWidth={2.6} />
      <path d={plot(x0, 190, L, (u) => (u < 0.55 ? 100 - 105 * u : 42))} fill="none" stroke={K.c} strokeWidth={2.6} />
      <line x1={x0 + 0.55 * L} y1={20} x2={x0 + 0.55 * L} y2={190} stroke={K.line} strokeDasharray="4 4" />
      <T x={x0 + 0.55 * L} y={206} s={10} c={K.dim}>
        ~2005
      </T>
      <T x={x0 + 8} y={24} s={10.5} c={K.a} b a="left">
        טרנזיסטורים לשבב (לוג)
      </T>
      <T x={x0 + 8} y={40} s={10.5} c={K.d} b a="left">
        תדר שעון
      </T>
      <T x={x0 + 8} y={56} s={10.5} c={K.c} b a="left">
        מתח הזנה
      </T>
      <T x={x0 + 10} y={222} s={10} c={K.dim} a="left">
        1975
      </T>
      <T x={x0 + L} y={222} s={10} c={K.dim} a="right">
        2025
      </T>
    </Svg>
  );
}

export function FinWidth() {
  const fin = (x: number, n: number) => (
    <g>
      <rect x={x - 6} y={150} width={n * 26 + 12} height={20} fill={tc("rgba(15,23,42,.06)")} stroke={K.line} />
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={x + i * 26} y={80} width={10} height={70} fill={tc("rgba(225,29,72,.35)")} stroke={K.d} />
      ))}
      <path d={`M${x - 6} 150 V68 H${x + n * 26 - 10} V150`} fill="none" stroke={K.c} strokeWidth={5} opacity={0.7} />
      <T x={x + (n * 26 - 16) / 2} y={192} s={11} c={K.text} b>
        {`${n} × I`}
      </T>
    </g>
  );
  return (
    <Svg h={230}>
      {fin(40, 1)}
      {fin(120, 2)}
      {fin(230, 3)}
      <T x={180} y={30} s={11} c={K.text} b>
        {iso("W_eff = N·(2H + W_fin)")}
      </T>
      <T x={180} y={218} s={10.5} c={K.dim}>
        הזרם עולה במדרגות — רק מספר שלם של סנפירים
      </T>
    </Svg>
  );
}
