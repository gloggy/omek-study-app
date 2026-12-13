import { Arrow, K, Svg, T, Wire } from "./kit";
import { tc } from "../lib/theme";

export function YoungSetup() {
  const fringes = Array.from({ length: 11 }, (_, i) => i - 5);
  return (
    <Svg h={250}>
      {/* laser */}
      <rect x={14} y={104} width={44} height={22} rx={4} fill={K.panel} stroke={K.line} strokeWidth={1.6} />
      <T x={36} y={146} s={11} b>
        לייזר
      </T>
      <line x1={58} y1={115} x2={118} y2={115} stroke={K.d} strokeWidth={3} />
      {/* slits */}
      <rect x={118} y={30} width={8} height={70} fill={K.line} />
      <rect x={118} y={108} width={8} height={14} fill={K.line} />
      <rect x={118} y={130} width={8} height={70} fill={K.line} />
      <Arrow x1={106} y1={104} x2={106} y2={126} c={K.c} w={1.3} both head={4} />
      <T x={100} y={94} s={11} c={K.c} a="right" b>
        d
      </T>
      {/* wavefronts */}
      {[18, 36, 54, 72, 90, 108].map((r, i) => (
        <g key={r} opacity={1 - i * 0.12}>
          <path d={`M${126 + r * Math.cos(-1)} ${104 + r * Math.sin(-1)} A ${r} ${r} 0 0 1 ${126 + r * Math.cos(1)} ${104 + r * Math.sin(1)}`} fill="none" stroke={tc("rgba(225,29,72,.6)")} strokeWidth={1.3} />
          <path d={`M${126 + r * Math.cos(-1)} ${126 + r * Math.sin(-1)} A ${r} ${r} 0 0 1 ${126 + r * Math.cos(1)} ${126 + r * Math.sin(1)}`} fill="none" stroke={tc("rgba(59,91,219,.6)")} strokeWidth={1.3} />
        </g>
      ))}
      {/* screen */}
      <rect x={300} y={20} width={12} height={190} fill={K.dark} stroke={K.line} />
      {fringes.map((k) => (
        <rect key={k} x={300} y={110 + k * 17} width={12} height={9} fill={tc("rgba(225,29,72,.9)")} opacity={1 - Math.abs(k) * 0.15} />
      ))}
      <T x={306} y={230} s={11} b>
        מסך
      </T>
      <Arrow x1={130} y1={222} x2={296} y2={222} c={K.dim} w={1.3} both head={5} />
      <T x={212} y={240} s={11.5} c={K.dim} b>
        L
      </T>
      <Arrow x1={326} y1={114} x2={326} y2={131} c={K.c} w={1.3} both head={4} />
      <T x={334} y={127} s={11} c={K.c} a="left" b>
        Δy
      </T>
    </Svg>
  );
}

export function PhotoSetup() {
  return (
    <Svg h={240}>
      <ellipse cx={180} cy={100} rx={150} ry={72} fill="none" stroke={K.line} strokeWidth={2} />
      <T x={180} y={20} s={11} c={K.dim}>
        שפופרת ריק
      </T>
      <rect x={60} y={58} width={12} height={84} fill={tc("#64748b")} />
      <T x={66} y={160} s={11} b>
        מתכת
      </T>
      <rect x={290} y={66} width={8} height={68} fill={K.c} />
      <T x={294} y={152} s={11} c={K.c} b>
        אנודה
      </T>
      {/* light */}
      {[60, 84, 108].map((y, i) => (
        <path key={y} d={`M${8} ${y - 34} q8 6 14 6 t14 6 t14 6 t14 6`} fill="none" stroke={K.e} strokeWidth={2} opacity={0.9 - i * 0.1} />
      ))}
      <T x={30} y={22} s={11} c={K.e} b>
        אור (hf)
      </T>
      {/* electrons */}
      {[76, 98, 120].map((y) => (
        <g key={y}>
          <circle cx={110 + (y % 30)} cy={y} r={4} fill={K.b} />
          <Arrow x1={118 + (y % 30)} y1={y} x2={170 + (y % 30)} y2={y} c={K.b} w={1.5} head={6} />
        </g>
      ))}
      <T x={150} y={64} s={11} c={K.b} b>
        e⁻
      </T>
      {/* circuit */}
      <Wire d="M66 142 V206 H140 M220 206 H294 V134" />
      <circle cx={180} cy={206} r={16} fill={K.panel} stroke={K.a} strokeWidth={2} />
      <T x={180} y={210.5} s={11} c={K.a} b>
        V
      </T>
      <T x={180} y={234} s={11} c={K.dim}>
        מתח עוצר: אנודה שלילית
      </T>
      <rect x={140} y={198} width={22} height={16} rx={3} fill={K.panel} stroke={K.g} />
      <T x={151} y={210} s={9.5} c={K.g} b>
        A
      </T>
    </Svg>
  );
}

export function PhotoGraph() {
  const X0 = 46;
  const Y0 = 190;
  const W = 290;
  const H = 160;
  const fx = (f: number) => X0 + ((f - 3) / 12) * W; // f in 10^14 Hz, 3..15
  const vy = (v: number) => Y0 - (v / 3.5) * H;
  const line = (phi: number, c: string, label: string) => {
    const f0 = (phi / 4.1357) * 10; // threshold in 10^14 Hz (h/e = 4.1357e-15 V·s)
    const f1 = 15;
    return (
      <g>
        <line x1={fx(f0)} y1={vy(0)} x2={fx(f1)} y2={vy(((f1 - f0) * 4.1357) / 10)} stroke={c} strokeWidth={2.4} />
        <circle cx={fx(f0)} cy={vy(0)} r={4} fill={c} />
        <T x={fx(f0)} y={Y0 + (label === "Na" ? 28 : 16)} s={10.5} c={c} b>
          {label}
        </T>
      </g>
    );
  };
  return (
    <Svg h={236}>
      <Wire d={`M${X0} 20 V${Y0} H${X0 + W}`} c={K.line} />
      <T x={X0 + 4} y={18} s={11} c={K.dim} a="left">
        V_stop [V]
      </T>
      <T x={X0 + W} y={Y0 + 34} s={11} c={K.dim} a="right">
        f [10¹⁴ Hz]
      </T>
      {line(2.1, K.d, "Cs")}
      {line(2.28, K.c, "Na")}
      {line(4.3, K.a, "Zn")}
      <T x={200} y={46} s={12} c={K.b} b>
        אותו שיפוע: h/e
      </T>
      <T x={200} y={Y0 + 34} s={10.5} c={K.dim}>
        ← תדרי הסף
      </T>
    </Svg>
  );
}

export function MillikanSetup() {
  return (
    <Svg h={250}>
      {/* atomizer */}
      <path d="M18 34 h40 l12 10 h-52 z" fill={K.panel} stroke={K.line} />
      <T x={40} y={22} s={11} b>
        מרסס
      </T>
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={80 + i * 9} cy={46 + (i % 2) * 5} r={2.4} fill={tc("#f59e0b")} opacity={0.8} />
      ))}
      {/* plates */}
      <rect x={110} y={66} width={170} height={8} fill={K.c} />
      <rect x={110} y={196} width={170} height={8} fill={K.c} />
      <T x={290} y={74} s={14} c={K.c} a="left" b>
        +
      </T>
      <T x={290} y={204} s={14} c={K.c} a="left" b>
        −
      </T>
      <rect x={186} y={62} width={18} height={4} fill={K.dark} />
      {/* drop + forces */}
      <circle cx={195} cy={134} r={8} fill={tc("#f59e0b")} />
      <T x={195} y={138} s={10} c={K.dark} b>
        q
      </T>
      <Arrow x1={195} y1={124} x2={195} y2={88} c={K.b} w={2.2} />
      <T x={204} y={98} s={11.5} c={K.b} a="left" b>
        qE = qV/d
      </T>
      <Arrow x1={195} y1={144} x2={195} y2={180} c={K.d} w={2.2} />
      <T x={204} y={176} s={11.5} c={K.d} a="left" b>
        mg
      </T>
      <Arrow x1={96} y1={74} x2={96} y2={196} c={K.dim} w={1.3} both head={5} />
      <T x={88} y={140} s={11.5} c={K.dim} a="right" b>
        d
      </T>
      {/* microscope */}
      <rect x={300} y={120} width={44} height={18} rx={4} fill={K.panel} stroke={K.line} />
      <line x1={300} y1={129} x2={212} y2={132} stroke={K.line} strokeDasharray="3 4" />
      <T x={322} y={156} s={11} b>
        מיקרוסקופ
      </T>
      <T x={195} y={232} s={11.5} c={K.g} b>
        ריחוף: qV/d = mg
      </T>
    </Svg>
  );
}

export function HallSetup() {
  return (
    <Svg h={250}>
      <path d="M70 90 L250 90 L300 60 L120 60 Z" fill={tc("rgba(100,116,139,.3)")} stroke={K.line} strokeWidth={1.6} />
      <path d="M70 90 L70 150 L250 150 L250 90" fill={tc("rgba(100,116,139,.18)")} stroke={K.line} strokeWidth={1.6} />
      <path d="M250 150 L300 120 L300 60" fill={tc("rgba(100,116,139,.1)")} stroke={K.line} strokeWidth={1.6} />
      {/* current */}
      <Arrow x1={20} y1={120} x2={68} y2={120} c={K.c} w={2.4} />
      <T x={30} y={110} s={12} c={K.c} b>
        I
      </T>
      {/* B */}
      {[110, 160, 210].map((x) => (
        <Arrow key={x} x1={x} y1={222} x2={x + 28} y2={168} c={K.e} w={1.8} />
      ))}
      <T x={250} y={214} s={12} c={K.e} a="left" b>
        B
      </T>
      {/* charges */}
      {[95, 135, 175, 215].map((x) => (
        <g key={x}>
          <T x={x + 18} y={76} s={14} c={K.b} b>
            −
          </T>
          <T x={x} y={146} s={14} c={K.d} b>
            +
          </T>
        </g>
      ))}
      {/* voltmeter */}
      <Wire d="M160 60 V30 H312 V136 H250" c={K.g} w={1.6} dash="4 3" />
      <circle cx={312} cy={84} r={15} fill={K.panel} stroke={K.g} strokeWidth={2} />
      <T x={312} y={88.5} s={10.5} c={K.g} b>
        V_H
      </T>
      <Arrow x1={70} y1={168} x2={70} y2={152} c={K.dim} w={1.2} head={4} />
      <T x={64} y={182} s={11} c={K.dim} a="right" b>
        t
      </T>
      <T x={170} y={244} s={11} c={K.dim}>
        הנשאים נדחקים לדופן אחת — ונוצר מתח בין הדפנות
      </T>
    </Svg>
  );
}
