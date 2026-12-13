import { Arrow, Box, K, Svg, T, Wire, plot } from "./kit";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------- modulation
export function AmSpectrum() {
  const msg = (u: number) => Math.sin(2 * Math.PI * 2 * u);
  return (
    <Svg h={250}>
      <T x={180} y={16} s={11} c={K.dim}>
        בזמן
      </T>
      <path d={plot(20, 74, 320, (u) => 40 * (1 + 0.6 * msg(u)) * Math.sin(2 * Math.PI * 34 * u), 900)} fill="none" stroke={K.a} strokeWidth={1.2} />
      <path d={plot(20, 74, 320, (u) => 40 * (1 + 0.6 * msg(u)))} fill="none" stroke={K.c} strokeWidth={2.2} strokeDasharray="5 3" />
      <path d={plot(20, 74, 320, (u) => -40 * (1 + 0.6 * msg(u)))} fill="none" stroke={K.c} strokeWidth={2.2} strokeDasharray="5 3" />
      <T x={340} y={30} s={10.5} c={K.c} a="right" b>
        מעטפת = המידע
      </T>
      {/* spectrum */}
      <line x1={20} y1={226} x2={340} y2={226} stroke={K.line} />
      <T x={180} y={150} s={11} c={K.dim}>
        בתדר
      </T>
      <line x1={180} y1={226} x2={180} y2={164} stroke={K.a} strokeWidth={3} />
      <path d="M120 226 L128 196 L136 192 L150 200 L160 214 L166 226 Z" fill={tc("rgba(13,148,136,.35)")} stroke={K.b} />
      <path d="M240 226 L234 196 L226 192 L212 200 L202 214 L196 226 Z" fill={tc("rgba(13,148,136,.35)")} stroke={K.b} />
      <T x={180} y={242} s={11} c={K.a} b>
        f_c
      </T>
      <T x={142} y={184} s={10.5} c={K.b} b>
        פס צד תחתון
      </T>
      <T x={222} y={184} s={10.5} c={K.b} b>
        פס צד עליון
      </T>
      <Arrow x1={124} y1={238} x2={238} y2={238} c={K.dim} w={1.2} head={5} both />
      <T x={290} y={242} s={10.5} c={K.dim}>
        רוחב = 2·f_m
      </T>
    </Svg>
  );
}

export function FmWave() {
  // phase = 2π(f_c u + β/(2π f_m)·sin(2π f_m u)) — frequency follows the message
  const fc = 16;
  const beta = 6;
  const fmm = 2;
  const ph = (u: number) => 2 * Math.PI * fc * u + beta * Math.sin(2 * Math.PI * fmm * u);
  return (
    <Svg h={200}>
      <path d={plot(20, 52, 320, (u) => 26 * Math.cos(2 * Math.PI * fmm * u))} fill="none" stroke={K.c} strokeWidth={2.2} />
      <T x={340} y={20} s={10.5} c={K.c} a="right" b>
        המידע
      </T>
      <path d={plot(20, 140, 320, (u) => 36 * Math.sin(ph(u)), 1200)} fill="none" stroke={K.a} strokeWidth={1.5} />
      <T x={340} y={194} s={10.5} c={K.a} a="right" b>
        גל FM: משרעת קבועה
      </T>
      <T x={20} y={194} s={10.5} c={K.dim} a="left">
        צפוף = תדר גבוה
      </T>
      <line x1={20} y1={100} x2={340} y2={100} stroke={K.line} strokeDasharray="2 4" />
    </Svg>
  );
}

export function QamConstellation() {
  const pts: { x: number; y: number; bits: string }[] = [];
  const gray = ["00", "01", "11", "10"];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) pts.push({ x: 120 + i * 44, y: 54 + j * 44, bits: gray[i] + gray[3 - j] });
  // deterministic scatter
  let s = 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280 - 0.5) * 2;
  return (
    <Svg h={250}>
      <line x1={186} y1={24} x2={186} y2={226} stroke={K.line} />
      <line x1={90} y1={120} x2={282} y2={120} stroke={K.line} />
      {[142, 230].map((x) => (
        <line key={x} x1={x} y1={30} x2={x} y2={210} stroke={K.dim} strokeDasharray="3 4" strokeWidth={0.8} />
      ))}
      {[76, 164].map((y) => (
        <line key={y} x1={98} y1={y} x2={276} y2={y} stroke={K.dim} strokeDasharray="3 4" strokeWidth={0.8} />
      ))}
      <line x1={186} y1={30} x2={186} y2={210} stroke={K.dim} strokeDasharray="3 4" strokeWidth={0.8} />
      {pts.map((p) =>
        Array.from({ length: 6 }, (_, k) => <circle key={`${p.bits}${k}`} cx={p.x + rnd() * 8} cy={p.y + rnd() * 8} r={1.8} fill={tc("rgba(13,148,136,.55)")} />),
      )}
      {pts.map((p) => (
        <g key={p.bits}>
          <circle cx={p.x} cy={p.y} r={4.5} fill={K.c} />
          <T x={p.x} y={p.y - 9} s={8.5} c={K.dim}>
            {p.bits}
          </T>
        </g>
      ))}
      <T x={290} y={116} s={11} c={K.dim} a="left">
        I
      </T>
      <T x={194} y={22} s={11} c={K.dim} a="left">
        Q
      </T>
      <T x={300} y={200} s={10.5} c={K.b} b>
        ענני רעש
      </T>
      <T x={60} y={200} s={10.5} c={K.dim}>
        קווי החלטה
      </T>
      <T x={186} y={244} s={11} c={K.text} b>
        16 נקודות ⇒ 4 ביטים לסמל
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- noise
export function NoiseSpectrum() {
  return (
    <Svg h={230}>
      <line x1={40} y1={190} x2={340} y2={190} stroke={K.line} />
      <line x1={40} y1={20} x2={40} y2={190} stroke={K.line} />
      <path d={plot(40, 190, 300, (u) => 60 + 110 / (1 + 30 * u))} fill="none" stroke={K.e} strokeWidth={2.2} strokeDasharray="5 3" />
      <path d={plot(40, 190, 300, () => 60)} fill="none" stroke={K.b} strokeWidth={2.4} />
      <T x={70} y={34} s={11} c={K.e} a="left" b>
        רעש 1/f
      </T>
      <T x={330} y={122} s={11} c={K.b} a="right" b>
        רעש לבן (תרמי, יריות)
      </T>
      <T x={150} y={84} s={10.5} c={K.dim}>
        תדר הפינה
      </T>
      <line x1={110} y1={92} x2={110} y2={190} stroke={K.dim} strokeDasharray="2 4" />
      <rect x={210} y={130} width={70} height={60} fill={tc("rgba(217,119,6,.14)")} stroke={K.c} strokeDasharray="4 3" />
      <T x={245} y={164} s={10.5} c={K.c} b>
        B
      </T>
      <T x={245} y={206} s={10} c={K.c}>
        רוחב הפס הנמדד
      </T>
      <T x={330} y={224} s={10.5} c={K.dim} a="right">
        תדר
      </T>
      <T x={46} y={14} s={10.5} c={K.dim} a="left">
        צפיפות הספק
      </T>
    </Svg>
  );
}

export function AveragingFig() {
  let s = 11;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280 - 0.5) * 2;
  const sig = (u: number) => 18 * Math.exp(-(((u - 0.5) / 0.06) ** 2));
  const noisy = Array.from({ length: 161 }, (_, i) => sig(i / 160) + 22 * rnd());
  const avg = Array.from({ length: 161 }, (_, i) => sig(i / 160) + 2.2 * rnd());
  const path = (arr: number[], y0: number) => arr.map((v, i) => `${i ? "L" : "M"}${(30 + i * 2).toFixed(1)} ${(y0 - v).toFixed(1)}`).join(" ");
  return (
    <Svg h={230}>
      <path d={path(noisy, 70)} fill="none" stroke={K.d} strokeWidth={1.1} />
      <T x={30} y={22} s={11} c={K.d} a="left" b>
        מדידה אחת
      </T>
      <path d={path(avg, 190)} fill="none" stroke={K.g} strokeWidth={1.6} />
      <path d={plot(30, 190, 320, sig)} fill="none" stroke={K.c} strokeWidth={1.2} strokeDasharray="4 3" />
      <T x={30} y={136} s={11} c={K.g} a="left" b>
        ממוצע של 100 מדידות
      </T>
      <T x={350} y={222} s={10.5} c={K.dim} a="right">
        הרעש קטן פי √100 = 10
      </T>
    </Svg>
  );
}

export function CascadeFig() {
  const st = (x: number, label: string, sub: string, c: string) => <Box x={x} y={62} w={74} h={52} c={c} label={label} sub={sub} s={12} />;
  return (
    <Svg h={200}>
      <path d="M20 88 L34 60 L48 88 M34 60 V88" fill="none" stroke={K.w} strokeWidth={2} />
      <Wire d="M48 88 H58" />
      {st(58, "LNA", "NF 1dB, G 20dB", K.g)}
      <Arrow x1={132} y1={88} x2={150} y2={88} />
      {st(150, "מיקסר", "NF 10dB", K.c)}
      <Arrow x1={224} y1={88} x2={242} y2={88} />
      {st(242, "מגבר IF", "NF 15dB", K.d)}
      <T x={180} y={30} s={12} c={K.text} b>
        F = F₁ + (F₂−1)/G₁ + …
      </T>
      <T x={95} y={140} s={10.5} c={K.g} b>
        קובע כמעט הכול
      </T>
      <T x={240} y={140} s={10.5} c={K.dim}>
        מחולקים בהגבר שלפניהם
      </T>
      <T x={180} y={180} s={11} c={K.text}>
        סה״כ: NF ≈ 1.3dB
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- hash
export function HashChaining() {
  const keys = [
    ["dana", 1],
    ["omer", 3],
    ["noa", 1],
    ["yael", 4],
    ["ron", 3],
  ] as const;
  return (
    <Svg h={250}>
      {keys.map(([k], i) => (
        <g key={k}>
          <rect x={14} y={30 + i * 40} width={60} height={26} rx={6} fill={K.panel} stroke={K.a} />
          <T x={44} y={48 + i * 40} s={11.5} c={K.a} b>
            {k}
          </T>
        </g>
      ))}
      <T x={44} y={18} s={10.5} c={K.dim}>
        מפתחות
      </T>
      <Box x={92} y={110} w={60} h={34} c={K.c} label="h(key)" s={11} />
      {keys.map(([k], i) => (
        <Wire key={k} d={`M74 ${43 + i * 40} L92 127`} c={tc("rgba(59,91,219,.35)")} w={1.2} />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i}>
          <rect x={186} y={20 + i * 36} width={34} height={30} fill={K.panel} stroke={K.line} />
          <T x={176} y={40 + i * 36} s={10} c={K.dim} a="right">
            {String(i)}
          </T>
        </g>
      ))}
      <Wire d="M152 127 L186 127" c={K.c} />
      {[1, 3, 4].map((slot) => {
        const items = keys.filter(([, s]) => s === slot).map(([k]) => k);
        return items.map((k, j) => (
          <g key={k}>
            <Arrow x1={j ? 270 + (j - 1) * 64 : 220} y1={35 + slot * 36} x2={232 + j * 64} y2={35 + slot * 36} c={K.b} w={1.4} head={5} />
            <rect x={232 + j * 64} y={23 + slot * 36} width={46} height={24} rx={5} fill={tc("rgba(13,148,136,.12)")} stroke={K.b} />
            <T x={255 + j * 64} y={39 + slot * 36} s={10.5} c={K.b} b>
              {k}
            </T>
          </g>
        ));
      })}
      <T x={300} y={244} s={10.5} c={K.d} a="right">
        התנגשות ⇒ שרשרת בתא
      </T>
    </Svg>
  );
}

export function BirthdayFig() {
  const X0 = 40;
  const Y0 = 200;
  const p = (n: number) => 1 - Math.exp((-n * n) / (2 * 365));
  return (
    <Svg h={240}>
      <line x1={X0} y1={Y0} x2={340} y2={Y0} stroke={K.line} />
      <line x1={X0} y1={20} x2={X0} y2={Y0} stroke={K.line} />
      <path d={plot(X0, Y0, 300, (u) => 170 * p(u * 70))} fill="none" stroke={K.c} strokeWidth={2.6} />
      <line x1={X0} y1={Y0 - 85} x2={X0 + (23 / 70) * 300} y2={Y0 - 85} stroke={K.d} strokeDasharray="4 3" />
      <line x1={X0 + (23 / 70) * 300} y1={Y0 - 85} x2={X0 + (23 / 70) * 300} y2={Y0} stroke={K.d} strokeDasharray="4 3" />
      <T x={X0 + (23 / 70) * 300} y={Y0 + 16} s={11} c={K.d} b>
        23
      </T>
      <T x={X0 - 6} y={Y0 - 81} s={10} c={K.d} a="right">
        50%
      </T>
      <T x={X0 - 6} y={34} s={10} c={K.dim} a="right">
        100%
      </T>
      <T x={340} y={Y0 + 30} s={10.5} c={K.dim} a="right">
        מספר הפריטים (טבלה של 365)
      </T>
      <T x={250} y={60} s={11} c={K.c} b>
        P(התנגשות)
      </T>
    </Svg>
  );
}

export function ProbingFig() {
  const cells = ["", "ron", "dana", "noa", "eli", "", "", "yael"];
  return (
    <Svg h={190}>
      {cells.map((c, i) => (
        <g key={i}>
          <rect x={20 + i * 40} y={70} width={40} height={40} fill={c ? (i >= 2 && i <= 4 ? tc("rgba(225,29,72,.16)") : tc("rgba(13,148,136,.12)")) : K.panel} stroke={K.line} />
          <T x={40 + i * 40} y={95} s={10.5} c={c ? K.text : K.dim} b>
            {c || "—"}
          </T>
          <T x={40 + i * 40} y={126} s={9.5} c={K.dim}>
            {String(i)}
          </T>
        </g>
      ))}
      <T x={120} y={28} s={11} c={K.a} b>
        h(eli) = 2
      </T>
      <path d="M100 66 C 110 40, 130 40, 140 66" fill="none" stroke={K.c} strokeWidth={1.6} />
      <path d="M140 66 C 150 40, 170 40, 180 66" fill="none" stroke={K.c} strokeWidth={1.6} />
      <T x={200} y={52} s={10} c={K.c} a="left">
        2 תפוס, 3 תפוס, 4 פנוי
      </T>
      <T x={140} y={152} s={10.5} c={K.d} b>
        אשכול (cluster)
      </T>
      <Arrow x1={82} y1={146} x2={202} y2={146} c={K.d} w={1.2} head={5} both />
      <T x={180} y={180} s={10.5} c={K.dim}>
        כל התנגשות מאריכה את האשכול — והוא גדל מהר יותר
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- PID
export function PidTerms() {
  const X0 = 30;
  const Y0 = 120;
  const e = (u: number) => 70 * Math.exp(-3 * u) * Math.cos(7 * u);
  const u0 = 0.32;
  const ex0 = X0 + u0 * 300;
  const ey0 = Y0 - e(u0);
  const de = (e(u0 + 0.01) - e(u0 - 0.01)) / 0.02;
  // shaded area up to u0
  let area = `M${X0} ${Y0} `;
  for (let i = 0; i <= 40; i++) {
    const u = (u0 * i) / 40;
    area += `L${(X0 + u * 300).toFixed(1)} ${(Y0 - e(u)).toFixed(1)} `;
  }
  area += `L${ex0} ${Y0} Z`;
  return (
    <Svg h={230}>
      <line x1={X0} y1={Y0} x2={340} y2={Y0} stroke={K.line} />
      <path d={area} fill={tc("rgba(22,163,74,.2)")} />
      <path d={plot(X0, Y0, 300, e)} fill="none" stroke={K.a} strokeWidth={2.4} />
      <line x1={ex0} y1={Y0} x2={ex0} y2={ey0} stroke={K.c} strokeWidth={3} />
      <line x1={ex0 - 34} y1={ey0 + (de / 300) * 34} x2={ex0 + 34} y2={ey0 - (de / 300) * 34} stroke={K.d} strokeWidth={2.4} />
      <circle cx={ex0} cy={ey0} r={4} fill={K.text} />
      <T x={ex0 + 8} y={Y0 - 10} s={11} c={K.c} a="left" b>
        P: הגובה
      </T>
      <T x={X0 + 30} y={Y0 + 20} s={11} c={K.g} b>
        I: השטח
      </T>
      <T x={ex0 + 40} y={ey0 + 30} s={11} c={K.d} a="left" b>
        D: השיפוע
      </T>
      <T x={340} y={Y0 + 18} s={10.5} c={K.dim} a="right">
        זמן
      </T>
      <T x={X0 + 4} y={30} s={10.5} c={K.a} a="left">
        שגיאה e(t)
      </T>
      <T x={180} y={220} s={11} c={K.text}>
        u = Kp·e + Ki·∫e + Kd·de/dt
      </T>
    </Svg>
  );
}

export function PidBlock() {
  return (
    <Svg h={220}>
      <circle cx={46} cy={110} r={13} fill={K.panel} stroke={K.line} strokeWidth={1.6} />
      <T x={46} y={115} s={13} b>
        Σ
      </T>
      <Arrow x1={6} y1={110} x2={32} y2={110} />
      <T x={14} y={100} s={10} c={K.dim}>
        r
      </T>
      <Wire d="M59 110 H80 M80 50 V170 M80 50 H96 M80 110 H96 M80 170 H96" />
      <Box x={96} y={34} w={70} h={32} c={K.c} label="Kp·e" s={12} />
      <Box x={96} y={94} w={70} h={32} c={K.g} label="Ki·∫e" s={12} />
      <Box x={96} y={154} w={70} h={32} c={K.d} label="Kd·de/dt" s={11} />
      <Wire d="M166 50 H190 V96 M166 110 H176 M166 170 H190 V124" />
      <circle cx={190} cy={110} r={13} fill={K.panel} stroke={K.line} strokeWidth={1.6} />
      <T x={190} y={115} s={13} b>
        +
      </T>
      <Arrow x1={203} y1={110} x2={236} y2={110} />
      <T x={220} y={100} s={10} c={K.dim}>
        u
      </T>
      <Box x={236} y={90} w={70} h={40} c={K.a} label="מערכת" s={12} />
      <Arrow x1={306} y1={110} x2={350} y2={110} />
      <T x={340} y={100} s={10} c={K.dim}>
        y
      </T>
      <Wire d="M326 110 V206 H46 V123" c={K.dim} dash="5 3" />
      <T x={186} y={200} s={10.5} c={K.dim}>
        מדידה (משוב שלילי)
      </T>
      <T x={30} y={136} s={10} c={K.dim}>
        −
      </T>
      <T x={68} y={100} s={10} c={K.a}>
        e
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- motor
export function DcMotor() {
  return (
    <Svg h={240}>
      <rect x={14} y={50} width={60} height={110} rx={6} fill={tc("rgba(225,29,72,.25)")} stroke={K.d} />
      <T x={44} y={110} s={20} c={K.d} b>
        N
      </T>
      <rect x={286} y={50} width={60} height={110} rx={6} fill={tc("rgba(59,91,219,.25)")} stroke={K.a} />
      <T x={316} y={110} s={20} c={K.a} b>
        S
      </T>
      {[74, 98, 122, 146].map((y) => (
        <Arrow key={y} x1={80} y1={y - 10} x2={280} y2={y - 10} c={tc("rgba(71,85,105,.35)")} w={1} head={5} />
      ))}
      <T x={180} y={44} s={10.5} c={K.dim}>
        שדה B
      </T>
      {/* loop, seen in perspective */}
      <path d="M120 80 L240 70 L240 140 L120 150 Z" fill="none" stroke={K.c} strokeWidth={3} />
      <Arrow x1={240} y1={140} x2={240} y2={76} c={K.c} w={0} head={9} />
      <Arrow x1={120} y1={80} x2={120} y2={144} c={K.c} w={0} head={9} />
      <Arrow x1={240} y1={105} x2={240} y2={22} c={K.g} w={2.6} />
      <Arrow x1={120} y1={115} x2={120} y2={196} c={K.g} w={2.6} />
      <T x={250} y={30} s={11} c={K.g} a="left" b>
        F
      </T>
      <T x={110} y={196} s={11} c={K.g} a="right" b>
        F
      </T>
      <path d="M150 196 Q180 214 210 196" fill="none" stroke={K.e} strokeWidth={2} />
      <Arrow x1={204} y1={200} x2={212} y2={194} c={K.e} w={0} head={7} />
      <T x={180} y={230} s={11} c={K.e} b>
        מומנט: הלולאה מסתובבת
      </T>
      <T x={180} y={112} s={10.5} c={K.c} b>
        זרם I
      </T>
    </Svg>
  );
}

export function SpeedTorque() {
  const X0 = 44;
  const Y0 = 196;
  return (
    <Svg h={240}>
      <line x1={X0} y1={Y0} x2={340} y2={Y0} stroke={K.line} />
      <line x1={X0} y1={20} x2={X0} y2={Y0} stroke={K.line} />
      <path d={plot(X0, Y0, 280, (u) => 160 * (1 - u))} fill="none" stroke={K.a} strokeWidth={2.6} />
      <path d={plot(X0, Y0, 280, (u) => 4 * 120 * u * (1 - u))} fill="none" stroke={K.c} strokeWidth={2.4} strokeDasharray="6 3" />
      <path d={plot(X0, Y0, 280, (u) => 150 * u)} fill="none" stroke={K.d} strokeWidth={1.8} />
      <line x1={X0 + 140} y1={Y0 - 120} x2={X0 + 140} y2={Y0} stroke={K.dim} strokeDasharray="2 4" />
      <T x={X0 + 6} y={30} s={10.5} c={K.a} a="left" b>
        מהירות ω
      </T>
      <T x={X0 + 140} y={Y0 - 128} s={10.5} c={K.c} b>
        הספק מקסימלי
      </T>
      <T x={330} y={44} s={10.5} c={K.d} a="right" b>
        זרם I
      </T>
      <T x={X0 + 6} y={Y0 + 16} s={10} c={K.dim} a="left">
        בלי עומס
      </T>
      <T x={324} y={Y0 + 16} s={10} c={K.d} a="right" b>
        עצירה
      </T>
      <T x={190} y={Y0 + 36} s={10.5} c={K.dim}>
        מומנט העומס τ
      </T>
    </Svg>
  );
}

export function RotatingField() {
  const cx = 180;
  const cy = 112;
  const R = 74;
  const cols = [K.d, K.g, K.a];
  const th = 0.5; // a moment in the cycle
  const fields = [0, 1, 2].map((k) => {
    const ang = (k * 2 * Math.PI) / 3;
    const mag = Math.cos(th - ang);
    return { ang, mag, c: cols[k] };
  });
  const sx = fields.reduce((s, f) => s + f.mag * Math.cos(f.ang), 0);
  const sy = fields.reduce((s, f) => s + f.mag * Math.sin(f.ang), 0);
  return (
    <Svg h={240}>
      <circle cx={cx} cy={cy} r={R + 18} fill="none" stroke={K.line} strokeWidth={10} opacity={0.3} />
      {fields.map((f, k) => (
        <g key={k}>
          <rect x={cx + (R + 18) * Math.cos(f.ang) - 9} y={cy - (R + 18) * Math.sin(f.ang) - 9} width={18} height={18} rx={4} fill={f.c} />
          <Arrow x1={cx} y1={cy} x2={cx + 50 * f.mag * Math.cos(f.ang)} y2={cy - 50 * f.mag * Math.sin(f.ang)} c={f.c} w={2.2} head={7} />
        </g>
      ))}
      <Arrow x1={cx} y1={cy} x2={cx + 50 * sx} y2={cy - 50 * sy} c={K.text} w={3.4} head={10} />
      <path d={`M${cx + 92} ${cy - 30} A 96 96 0 0 0 ${cx + 30} ${cy - 92}`} fill="none" stroke={K.c} strokeWidth={1.6} strokeDasharray="4 3" />
      <T x={cx + 96} y={cy - 70} s={10.5} c={K.c} a="left">
        מסתובב
      </T>
      <T x={cx} y={232} s={10.5} c={K.dim}>
        ‎3 סלילים ב-120°, זרמים מוזזים ב-120° ⇒ סכום באורך קבוע
      </T>
    </Svg>
  );
}
