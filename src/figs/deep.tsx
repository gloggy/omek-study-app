import { Arrow, K, Svg, T, Wire, plot } from "./kit";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------- RC
export function CapacitorPlates() {
  return (
    <Svg h={240}>
      <rect x={80} y={40} width={12} height={150} rx={2} fill={K.d} />
      <rect x={232} y={40} width={12} height={150} rx={2} fill={K.a} />
      {[52, 76, 100, 124, 148, 172].map((y) => (
        <g key={y}>
          <T x={70} y={y + 5} s={14} c={K.d} b>
            +
          </T>
          <T x={256} y={y + 5} s={14} c={K.a} b>
            −
          </T>
          <Arrow x1={98} y1={y} x2={226} y2={y} c={tc("rgba(217,119,6,.75)")} w={1.4} head={6} />
        </g>
      ))}
      <rect x={100} y={40} width={124} height={150} fill={tc("rgba(147,51,234,.08)")} />
      <T x={162} y={30} s={11.5} c={K.c} b>
        שדה חשמלי E
      </T>
      <T x={162} y={210} s={11} c={K.e}>
        בידוד (דיאלקטרי)
      </T>
      <Arrow x1={92} y1={226} x2={232} y2={226} c={K.dim} w={1.3} both head={5} />
      <T x={244} y={230} s={11} c={K.dim} a="left" b>
        d
      </T>
      <Wire d="M86 40 V14 H20 M238 40 V14 H340" c={K.line} />
      <T x={20} y={34} s={11} c={K.d} a="left" b>
        +Q
      </T>
      <T x={340} y={34} s={11} c={K.a} a="right" b>
        −Q
      </T>
      <T x={300} y={120} s={11.5} c={K.text} b>
        שטח A
      </T>
    </Svg>
  );
}

export function RcCurves() {
  const X0 = 40;
  const Y0 = 196;
  const W = 300;
  const H = 156;
  const tx = (tau: number) => X0 + (tau / 5) * W;
  const vy = (v: number) => Y0 - v * H;
  const charge = plot(X0, Y0, W, (u) => (1 - Math.exp(-u * 5)) * H);
  const discharge = plot(X0, Y0, W, (u) => Math.exp(-u * 5) * H);
  return (
    <Svg h={240}>
      <Wire d={`M${X0} 30 V${Y0} H${X0 + W}`} c={K.line} />
      <line x1={X0} y1={vy(1)} x2={X0 + W} y2={vy(1)} stroke={tc("rgba(22,163,74,.5)")} strokeDasharray="4 4" />
      <path d={charge} fill="none" stroke={K.a} strokeWidth={2.6} />
      <path d={discharge} fill="none" stroke={K.d} strokeWidth={2.2} />
      <line x1={X0} y1={vy(0)} x2={tx(1)} y2={vy(1)} stroke={K.c} strokeWidth={1.6} strokeDasharray="5 4" />
      {[1, 2, 3, 5].map((k) => (
        <g key={k}>
          <line x1={tx(k)} y1={Y0} x2={tx(k)} y2={vy(1 - Math.exp(-k))} stroke={tc("rgba(15,23,42,.14)")} strokeDasharray="2 3" />
          <circle cx={tx(k)} cy={vy(1 - Math.exp(-k))} r={3.5} fill={K.a} />
          <T x={tx(k)} y={Y0 + 15} s={10.5} c={K.dim}>
            {`${k}τ`}
          </T>
        </g>
      ))}
      <T x={tx(1) + 4} y={vy(0.63) + 14} s={10.5} c={K.a} a="left" b>
        63%
      </T>
      <T x={tx(2) + 4} y={vy(0.865) + 14} s={10.5} c={K.a} a="left" b>
        86%
      </T>
      <T x={tx(3)} y={vy(0.95) - 8} s={10.5} c={K.a} b>
        95%
      </T>
      <T x={tx(5) - 4} y={vy(0.993) - 8} s={10.5} c={K.a} a="right" b>
        99%
      </T>
      <T x={tx(1.3)} y={vy(0.25)} s={11} c={K.d} a="left" b>
        פריקה
      </T>
      <T x={X0 + 6} y={18} s={11} c={K.dim} a="left">
        v_C / V_S
      </T>
      <T x={tx(2.2)} y={vy(0.42)} s={10} c={K.c} a="left" b>
        קצב התחלתי ← מגיע ליעד ב-τ
      </T>
    </Svg>
  );
}

export function BodePlot() {
  const X0 = 50;
  const W = 290;
  const lx = (dec: number) => X0 + ((dec + 2) / 4) * W; // log10(f/fc) from -2 to 2
  const magY = (db: number) => 30 + (-db / 45) * 100;
  const phY = (deg: number) => 160 + (-deg / 90) * 60;
  const mag = plot(X0, 0, W, (u) => {
    const r = 10 ** (u * 4 - 2);
    return -magY(-10 * Math.log10(1 + r * r));
  });
  const ph = plot(X0, 0, W, (u) => -phY((-Math.atan(10 ** (u * 4 - 2)) * 180) / Math.PI));
  return (
    <Svg h={240}>
      <Wire d={`M${X0} 22 V136 H${X0 + W}`} c={K.line} />
      <Wire d={`M${X0} 150 V226 H${X0 + W}`} c={K.line} />
      <path d={`M${X0} ${magY(0)} H${lx(0)} L${lx(2)} ${magY(-40)}`} fill="none" stroke={tc("rgba(15,23,42,.3)")} strokeDasharray="5 4" />
      <path d={mag} fill="none" stroke={K.a} strokeWidth={2.4} />
      <path d={ph} fill="none" stroke={K.e} strokeWidth={2.2} />
      <line x1={lx(0)} y1={22} x2={lx(0)} y2={226} stroke={K.c} strokeDasharray="4 4" />
      <circle cx={lx(0)} cy={magY(-3)} r={4} fill={K.c} />
      <circle cx={lx(0)} cy={phY(-45)} r={4} fill={K.c} />
      <T x={lx(0) + 6} y={magY(-3) - 6} s={10.5} c={K.c} a="left" b>
        −3dB
      </T>
      <T x={lx(0) + 6} y={phY(-45) - 6} s={10.5} c={K.c} a="left" b>
        −45°
      </T>
      <T x={lx(0)} y={14} s={11} c={K.c} b>
        f_c
      </T>
      <T x={lx(1.4) - 10} y={magY(-22)} s={10.5} c={K.dim} a="left">
        −20dB לכל פי 10
      </T>
      <T x={X0 - 6} y={magY(0) + 4} s={10} c={K.dim} a="right">
        0dB
      </T>
      <T x={X0 - 6} y={magY(-40) + 4} s={10} c={K.dim} a="right">
        −40
      </T>
      <T x={X0 - 6} y={phY(0) + 4} s={10} c={K.dim} a="right">
        0°
      </T>
      <T x={X0 - 6} y={phY(-90) + 4} s={10} c={K.dim} a="right">
        −90°
      </T>
      <T x={X0 + W} y={146} s={10.5} c={K.a} a="right" b>
        הגבר
      </T>
      <T x={X0 + W} y={238} s={10.5} c={K.e} a="right" b>
        פאזה
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- Fourier
export function PrismSpectrum() {
  const colors = [tc("#ff4d4d"), tc("#ff9f40"), tc("#ffe14d"), tc("#5ce65c"), tc("#4db8ff"), tc("#7a5cff")];
  return (
    <Svg h={240}>
      <line x1={10} y1={70} x2={120} y2={70} stroke={K.text} strokeWidth={4} />
      <T x={50} y={58} s={11} b>
        אור לבן
      </T>
      <path d="M120 30 L170 110 L80 110 Z" fill={tc("rgba(2,132,199,.18)")} stroke={K.w} strokeWidth={2} transform="translate(30 -20)" />
      {colors.map((c, i) => (
        <line key={c} x1={165} y1={62} x2={330} y2={40 + i * 13} stroke={c} strokeWidth={3} />
      ))}
      <T x={300} y={24} s={11} c={K.dim}>
        צבעים = תדרים
      </T>
      <line x1={10} y1={130} x2={350} y2={130} stroke={K.line} strokeDasharray="3 5" opacity={0.5} />
      <path d={plot(14, 186, 130, (u) => 22 * (Math.sin(2 * Math.PI * 3 * u) + 0.5 * Math.sin(2 * Math.PI * 7 * u) + 0.3 * Math.sin(2 * Math.PI * 12 * u)), 300)} fill="none" stroke={K.text} strokeWidth={2} />
      <T x={78} y={232} s={11} b>
        אות בזמן
      </T>
      <Arrow x1={152} y1={186} x2={196} y2={186} c={K.c} w={2} />
      <T x={174} y={176} s={10.5} c={K.c} b>
        פורייה
      </T>
      <line x1={206} y1={214} x2={350} y2={214} stroke={K.line} />
      {[
        [3, 1, colors[0]],
        [7, 0.5, colors[3]],
        [12, 0.3, colors[5]],
      ].map(([k, a, c]) => (
        <line key={String(k)} x1={206 + (k as number) * 11} y1={214} x2={206 + (k as number) * 11} y2={214 - (a as number) * 60} stroke={c as string} strokeWidth={5} strokeLinecap="round" />
      ))}
      <T x={278} y={232} s={11} b>
        ספקטרום
      </T>
    </Svg>
  );
}

export function Projection() {
  const row = (y: number, k: number, title: string, color: string) => {
    const prod = (u: number) => Math.sin(2 * Math.PI * 2 * u) * Math.sin(2 * Math.PI * k * u);
    let area = "";
    for (let i = 0; i <= 200; i++) {
      const u = i / 200;
      area += `${i ? "L" : "M"}${(110 + 230 * u).toFixed(1)} ${(y - 26 * prod(u)).toFixed(1)} `;
    }
    area += `L340 ${y} L110 ${y} Z`;
    return (
      <g>
        <T x={100} y={y - 34} s={11} c={color} a="right" b>
          {title}
        </T>
        <line x1={110} y1={y} x2={340} y2={y} stroke={K.line} />
        <path d={area} fill={k === 2 ? tc("rgba(22,163,74,.3)") : tc("rgba(225,29,72,.22)")} stroke={color} strokeWidth={1.8} />
        <T x={100} y={y + 4} s={10.5} c={K.dim} a="right">
          {k === 2 ? "ממוצע > 0" : "ממוצע = 0"}
        </T>
      </g>
    );
  };
  return (
    <Svg h={220}>
      {row(70, 2, "אותו תדר", K.g)}
      {row(170, 3, "תדר אחר", K.d)}
      <T x={225} y={214} s={11} c={K.dim}>
        ממוצע המכפלה ״מזהה״ איזה תדר קיים באות
      </T>
    </Svg>
  );
}

export function SpectrumLines() {
  const sig = (u: number) => 2 + 3 * Math.sin(2 * Math.PI * 50 * u * 0.04) + Math.sin(2 * Math.PI * 150 * u * 0.04);
  return (
    <Svg h={230}>
      <line x1={20} y1={150} x2={170} y2={150} stroke={K.line} />
      <line x1={20} y1={30} x2={20} y2={150} stroke={K.line} />
      <line x1={20} y1={150 - 2 * 18} x2={170} y2={150 - 2 * 18} stroke={tc("rgba(217,119,6,.5)")} strokeDasharray="4 4" />
      <path d={plot(20, 150, 150, (u) => sig(u) * 18, 400)} fill="none" stroke={K.b} strokeWidth={2} />
      <T x={95} y={176} s={11} b>
        בזמן (40ms)
      </T>
      <T x={164} y={140} s={10} c={K.c} a="right">
        ממוצע = 2
      </T>
      <line x1={200} y1={150} x2={345} y2={150} stroke={K.line} />
      {[
        [0, 2, "0Hz"],
        [50, 3, "50Hz"],
        [150, 1, "150Hz"],
      ].map(([f, a, label]) => {
        const x = 210 + (f as number) * 0.85;
        return (
          <g key={String(f)}>
            <line x1={x} y1={150} x2={x} y2={150 - (a as number) * 30} stroke={K.a} strokeWidth={5} strokeLinecap="round" />
            <T x={x} y={150 - (a as number) * 30 - 8} s={11} c={K.a} b>
              {String(a)}
            </T>
            <T x={x} y={166} s={10} c={K.dim}>
              {label as string}
            </T>
          </g>
        );
      })}
      <T x={272} y={192} s={11} b>
        בתדר
      </T>
      <T x={180} y={220} s={11} c={K.dim}>
        x(t) = 2 + 3·sin(2π·50t) + sin(2π·150t)
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- Antenna
export function KinkField() {
  // The charge sat at O, then was jerked to P a short while ago. Inside r1 the field already
  // points from P; outside r2 it still points from O; the news travels outward as the kink.
  const O = { x: 150, y: 108 };
  const P = { x: 168, y: 108 };
  const r1 = 50;
  const r2 = 74;
  const R = 112;
  const angles = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6 + Math.PI / 12);
  return (
    <Svg h={240}>
      <defs>
        <clipPath id="kink-clip">
          <rect x={0} y={0} width={360} height={214} />
        </clipPath>
      </defs>
      <g clipPath="url(#kink-clip)">
        <circle cx={O.x} cy={O.y} r={r1} fill="none" stroke={tc("rgba(217,119,6,.3)")} strokeDasharray="4 4" />
        <circle cx={O.x} cy={O.y} r={r2} fill="none" stroke={tc("rgba(217,119,6,.3)")} strokeDasharray="4 4" />
        {angles.map((t) => {
          const ix = P.x + r1 * Math.cos(t);
          const iy = P.y + r1 * Math.sin(t);
          const ox = O.x + r2 * Math.cos(t);
          const oy = O.y + r2 * Math.sin(t);
          return (
            <g key={t}>
              <line x1={P.x} y1={P.y} x2={ix} y2={iy} stroke={K.a} strokeWidth={1.6} />
              <line x1={ix} y1={iy} x2={ox} y2={oy} stroke={K.c} strokeWidth={2.6} />
              <line x1={ox} y1={oy} x2={O.x + R * Math.cos(t)} y2={O.y + R * Math.sin(t)} stroke={tc("rgba(59,91,219,.45)")} strokeWidth={1.6} />
            </g>
          );
        })}
        <circle cx={O.x} cy={O.y} r={5} fill={tc("rgba(225,29,72,.35)")} />
        <circle cx={P.x} cy={P.y} r={6} fill={K.d} />
      </g>
      <T x={292} y={40} s={11} c={K.a} b>
        קרוב: השדה ״יודע״
      </T>
      <T x={292} y={56} s={10.5} c={K.dim}>
        שהמטען זז
      </T>
      <T x={292} y={100} s={11} c={K.c} b>
        הקמט = הגל
      </T>
      <T x={292} y={116} s={10.5} c={K.dim}>
        רץ החוצה ב-c
      </T>
      <T x={292} y={160} s={11} c={tc("rgba(59,91,219,.95)")} b>
        רחוק: עוד ״חושב״
      </T>
      <T x={292} y={176} s={10.5} c={K.dim}>
        שהמטען במקום הישן
      </T>
      <T x={150} y={232} s={11} c={K.dim}>
        מטען שזז בפתאומיות (אדום) — והשדה שלו רגע אחרי
      </T>
    </Svg>
  );
}

export function OpenCap() {
  const stage = (x: number, gap: number, label: string, closed: boolean) => (
    <g>
      <line x1={x - 28} y1={110 - gap} x2={x + 28} y2={110 - gap} stroke={K.text} strokeWidth={4} />
      <line x1={x - 28} y1={110 + gap} x2={x + 28} y2={110 + gap} stroke={K.text} strokeWidth={4} />
      {closed &&
        [-16, 0, 16].map((d) => <Arrow key={d} x1={x + d} y1={110 - gap + 4} x2={x + d} y2={110 + gap - 4} c={K.c} w={1.4} head={5} />)}
      <T x={x} y={214} s={11} b>
        {label}
      </T>
    </g>
  );
  return (
    <Svg h={230}>
      {stage(50, 12, "קבל רגיל", true)}
      <Arrow x1={92} y1={110} x2={118} y2={110} c={K.dim} />
      {/* opened: plates bent outward */}
      <path d="M150 96 L178 96 M178 96 L178 60" stroke={K.text} strokeWidth={4} fill="none" />
      <path d="M150 124 L178 124 M178 124 L178 160" stroke={K.text} strokeWidth={4} fill="none" />
      <path d="M178 66 Q206 110 178 154" fill="none" stroke={K.c} strokeWidth={1.6} />
      <path d="M178 76 Q196 110 178 144" fill="none" stroke={K.c} strokeWidth={1.6} />
      <T x={172} y={214} s={11} b>
        פותחים
      </T>
      <Arrow x1={214} y1={110} x2={240} y2={110} c={K.dim} />
      {/* dipole */}
      <line x1={290} y1={20} x2={290} y2={102} stroke={K.text} strokeWidth={4} />
      <line x1={290} y1={118} x2={290} y2={200} stroke={K.text} strokeWidth={4} />
      <circle cx={290} cy={110} r={4.5} fill={K.d} />
      {[26, 44, 62].map((r) => (
        <path key={r} d={`M${290 + r * 0.35} ${110 - r * 1.3} Q${290 + r * 1.6} 110 ${290 + r * 0.35} ${110 + r * 1.3}`} fill="none" stroke={K.c} strokeWidth={1.6} opacity={1 - r / 110} />
      ))}
      <T x={290} y={214} s={11} b>
        דיפול — השדה בורח
      </T>
    </Svg>
  );
}

export function MonopoleImage() {
  return (
    <Svg h={230}>
      <rect x={60} y={118} width={240} height={10} fill={tc("rgba(100,116,139,.5)")} />
      <T x={180} y={146} s={11} c={K.dim}>
        מישור מוליך (גג הרכב)
      </T>
      <line x1={180} y1={30} x2={180} y2={118} stroke={K.text} strokeWidth={4} />
      <line x1={180} y1={128} x2={180} y2={212} stroke={K.text} strokeWidth={3} strokeDasharray="6 5" opacity={0.45} />
      <circle cx={180} cy={123} r={4.5} fill={K.d} />
      <T x={190} y={74} s={11.5} c={K.text} a="left" b>
        λ/4
      </T>
      <T x={190} y={180} s={11} c={K.dim} a="left">
        ״תמונת מראה״
      </T>
      {[30, 50, 70].map((r) => (
        <path key={r} d={`M${180 + r} ${118} A ${r} ${r} 0 0 0 ${180 - r} ${118}`} fill="none" stroke={tc("rgba(217,119,6,.6)")} strokeWidth={1.4} />
      ))}
      <T x={60} y={40} s={11} c={K.c} a="left" b>
        קרינה רק מעל המישור
      </T>
    </Svg>
  );
}
