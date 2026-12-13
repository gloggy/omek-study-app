import { Arrow, Box, K, Svg, T, Wire, plot } from "./kit";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------- Drain
export function HouseDrain() {
  return (
    <Svg h={282}>
      {/* house */}
      <path d="M30 96 L180 30 L330 96" fill="none" stroke={K.line} strokeWidth={2.4} />
      <rect x={46} y={96} width={268} height={144} fill="none" stroke={K.line} strokeWidth={2} />
      <line x1={46} y1={168} x2={314} y2={168} stroke={K.line} strokeWidth={1.4} />
      <line x1={14} y1={240} x2={346} y2={240} stroke={K.line} strokeWidth={2} />
      {/* stack + vent */}
      <Wire d="M246 14 V262 H346" c={K.w} w={6} />
      <T x={254} y={22} s={11} c={K.g} a="left" b>
        אוורור לגג
      </T>
      <Arrow x1={236} y1={30} x2={236} y2={52} c={K.g} w={1.6} head={6} />
      <T x={300} y={278} s={11} c={K.w} b>
        לביוב ←
      </T>
      {/* upper floor: sink + trap */}
      <path d="M92 112 H134 L128 128 H98 Z" fill={K.panel} stroke={K.text} strokeWidth={1.6} />
      <Wire d="M113 128 V146 Q113 156 123 156 Q133 156 133 148 V142 H146 L243 154" c={K.w} w={4.5} />
      <T x={92} y={152} s={11} c={K.c} a="right" b>
        סיפון
      </T>
      <T x={113} y={108} s={10.5} c={K.dim}>
        כיור
      </T>
      <T x={196} y={140} s={10.5} c={K.dim}>
        שיפוע 1–2%
      </T>
      {/* lower floor: toilet */}
      <path d="M96 196 H126 V214 Q126 226 112 226 H104 Q96 226 96 214 Z" fill={K.panel} stroke={K.text} strokeWidth={1.6} />
      <rect x={88} y={182} width={14} height={30} rx={2} fill={K.panel} stroke={K.text} strokeWidth={1.6} />
      <Wire d="M118 226 V232 H150 L243 240" c={K.w} w={4.5} />
      <T x={110} y={178} s={10.5} c={K.dim}>
        אסלה
      </T>
      <T x={268} y={132} s={11} c={K.w} a="left" b>
        קולטן
      </T>
      <Arrow x1={262} y1={186} x2={262} y2={222} c={K.w} w={1.6} head={6} />
    </Svg>
  );
}

export function SiphonTanks() {
  return (
    <Svg h={246}>
      {/* upper tank */}
      <rect x={32} y={78} width={96} height={72} fill={tc("rgba(2,132,199,.7)")} />
      <Wire d="M32 60 V150 H128 V60" c={K.text} />
      {/* lower tank */}
      <rect x={236} y={194} width={96} height={26} fill={tc("rgba(2,132,199,.7)")} />
      <Wire d="M236 150 V220 H332 V150" c={K.text} />
      {/* tube */}
      <Wire d="M104 132 V46 Q104 26 124 26 H250 Q270 26 270 46 V200" c={K.w} w={9} />
      <Wire d="M104 132 V46 Q104 26 124 26 H250 Q270 26 270 46 V200" c={tc("rgba(255,255,255,.55)")} w={3} />
      <Arrow x1={150} y1={14} x2={226} y2={14} c={K.g} w={1.8} />
      <Arrow x1={286} y1={84} x2={286} y2={138} c={K.g} w={1.8} />
      {/* atmospheric pressure */}
      {[52, 72].map((x) => (
        <Arrow key={x} x1={x} y1={50} x2={x} y2={74} c={K.c} w={1.6} head={6} />
      ))}
      <T x={62} y={42} s={10.5} c={K.c} b>
        לחץ האוויר דוחף
      </T>
      {/* h */}
      <line x1={136} y1={78} x2={352} y2={78} stroke={K.dim} strokeDasharray="3 4" />
      <line x1={300} y1={194} x2={352} y2={194} stroke={K.dim} strokeDasharray="3 4" />
      <Arrow x1={344} y1={78} x2={344} y2={194} c={K.e} w={1.5} both head={6} />
      <T x={336} y={140} s={13} c={K.e} a="right" b>
        h
      </T>
      <T x={180} y={238} s={11.5} c={K.dim}>
        העמודה הארוכה כבדה יותר, ולכן ״מושכת״ את כל המים אחריה
      </T>
      <T x={204} y={66} s={11} c={K.w} b>
        צינור מלא מים
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- Smoke detector
export function PhotoChamber() {
  const panel = (x: number, smoke: boolean) => {
    const cy = 96;
    const dots = [
      [x + 58, cy - 4],
      [x + 78, cy + 5],
      [x + 96, cy - 6],
      [x + 112, cy + 3],
      [x + 70, cy - 30],
      [x + 104, cy + 34],
      [x + 46, cy + 32],
    ];
    return (
      <g>
        <rect x={x} y={34} width={160} height={150} rx={12} fill={K.dark} stroke={K.line} strokeWidth={1.6} />
        <rect x={x + 30} y={cy - 9} width={104} height={18} fill={tc("rgba(225,29,72,.28)")} />
        <rect x={x + 12} y={cy - 11} width={18} height={22} rx={3} fill={K.d} />
        <rect x={x + 134} y={cy - 20} width={14} height={40} fill={tc("#cbd5e1")} />
        <rect x={x + 62} y={164} width={36} height={10} rx={2} fill={smoke ? K.b : tc("#94a3b8")} />
        {smoke &&
          dots.map(([px, py], i) => (
            <g key={i}>
              <circle cx={px} cy={py} r={i < 4 ? 4 : 3} fill={i < 4 ? tc("#e11d48") : tc("rgba(71,85,105,.5)")} />
              {i < 4 && <Arrow x1={px} y1={py + 5} x2={x + 68 + i * 8} y2={162} c={tc("rgba(225,29,72,.7)")} w={1.2} head={5} />}
            </g>
          ))}
        <T x={x + 80} y={22} s={12} c={smoke ? K.d : K.g} b>
          {smoke ? "עשן — האור מתפזר" : "אוויר נקי — חושך"}
        </T>
        <T x={x + 80} y={200} s={10.5} c={smoke ? K.b : K.dim}>
          {smoke ? "פוטודיודה: יש אות" : "פוטודיודה: אין אות"}
        </T>
      </g>
    );
  };
  return (
    <Svg h={226}>
      {panel(12, false)}
      {panel(188, true)}
      <T x={33} y={78} s={10} c={K.d}>
        LED
      </T>
      <T x={152} y={66} s={9.5} c={K.dim}>
        מלכודת
      </T>
      <T x={180} y={220} s={11} c={K.dim}>
        הפוטודיודה לא רואה את ה-LED ישירות — רק אור שהתפזר
      </T>
    </Svg>
  );
}

export function ThresholdTradeoff() {
  const f = (u: number) => 8 + 34 * Math.exp(-(((u - 0.28) / 0.07) ** 2)) + 120 / (1 + Math.exp(-(u - 0.72) * 22));
  return (
    <Svg h={246}>
      <Wire d="M40 20 V196 H346" c={K.line} />
      <T x={20} y={30} s={10.5} c={K.dim} a="left">
        אות
      </T>
      <T x={340} y={212} s={10.5} c={K.dim} a="right">
        זמן
      </T>
      <path d={plot(40, 196, 300, f, 200)} fill="none" stroke={K.text} strokeWidth={2.4} />
      <line x1={40} y1={166} x2={346} y2={166} stroke={K.c} strokeWidth={1.8} strokeDasharray="6 4" />
      <T x={342} y={160} s={10.5} c={K.c} a="right" b>
        סף נמוך
      </T>
      <line x1={40} y1={92} x2={346} y2={92} stroke={K.e} strokeWidth={1.8} strokeDasharray="6 4" />
      <T x={342} y={86} s={10.5} c={K.e} a="right" b>
        סף גבוה
      </T>
      <T x={124} y={148} s={11} c={K.dim}>
        טוסט שרוף
      </T>
      <circle cx={113} cy={166} r={5} fill={K.c} />
      <T x={113} y={212} s={10.5} c={K.c} b>
        אזעקת שווא
      </T>
      <T x={300} y={56} s={11} c={K.d} b>
        שריפה
      </T>
      <circle cx={245} cy={166} r={5} fill={K.c} />
      <circle cx={263} cy={92} r={5} fill={K.e} />
      <T x={252} y={84} s={10.5} c={K.e} a="right" b>
        גילוי מאוחר
      </T>
      <T x={180} y={236} s={11} c={K.dim}>
        סף נמוך תופס גם טוסט; סף גבוה מפספס זמן יקר
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- 3D printer
export function PrinterAnatomy() {
  return (
    <Svg h={266}>
      {/* frame */}
      <Wire d="M60 226 V40 H300 V226" c={K.line} w={6} />
      {/* spool + filament */}
      <circle cx={318} cy={34} r={18} fill="none" stroke={K.c} strokeWidth={5} />
      <circle cx={318} cy={34} r={4} fill={K.c} />
      <Wire d="M302 42 Q230 60 196 96" c={K.c} w={1.8} />
      <T x={340} y={70} s={10.5} c={K.c} a="right" b>
        פילמנט
      </T>
      {/* X gantry */}
      <rect x={60} y={104} width={240} height={10} rx={3} fill={K.a} />
      <T x={92} y={98} s={11} c={K.a} b>
        ציר X
      </T>
      <Arrow x1={120} y1={126} x2={160} y2={126} c={K.a} w={1.4} both head={5} />
      {/* carriage + hotend */}
      <rect x={176} y={92} width={40} height={34} rx={5} fill={K.panel} stroke={K.text} strokeWidth={1.8} />
      <rect x={188} y={126} width={16} height={18} fill={K.d} />
      <path d="M188 144 H204 L196 156 Z" fill={K.d} />
      <T x={228} y={140} s={10.5} c={K.d} a="left" b>
        ראש חם
      </T>
      <T x={228} y={98} s={10.5} c={K.dim} a="left">
        אקסטרודר
      </T>
      {/* Z */}
      <Arrow x1={42} y1={70} x2={42} y2={150} c={K.e} w={1.4} both head={5} />
      <T x={34} y={114} s={11} c={K.e} a="right" b>
        Z
      </T>
      {/* printed part */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={150 + i * 3} y={208 - i * 8} width={92 - i * 6} height={7} rx={2} fill={K.b} opacity={0.6 + i * 0.07} />
      ))}
      <T x={132} y={190} s={10.5} c={K.b} a="right" b>
        שכבות
      </T>
      {/* bed */}
      <rect x={84} y={216} width={192} height={10} rx={3} fill={K.c} opacity={0.85} />
      <T x={180} y={246} s={11} c={K.c} b>
        מצע מחומם (ציר Y)
      </T>
      <T x={180} y={262} s={10.5} c={K.dim}>
        ארבעה מנועי צעד: X, Y, Z ודחיפת הפילמנט
      </T>
    </Svg>
  );
}

export function PidLoop() {
  return (
    <Svg h={212}>
      <T x={22} y={54} s={11} c={K.g} a="left" b>
        יעד
      </T>
      <T x={22} y={68} s={10.5} c={K.g} a="left">
        200°C
      </T>
      <Arrow x1={54} y1={60} x2={78} y2={60} c={K.g} />
      <circle cx={92} cy={60} r={13} fill={K.panel} stroke={K.text} strokeWidth={1.8} />
      <T x={92} y={64.5} s={13} b>
        Σ
      </T>
      <T x={76} y={48} s={11} c={K.g} b>
        +
      </T>
      <T x={102} y={86} s={13} c={K.d} b>
        −
      </T>
      <Arrow x1={105} y1={60} x2={128} y2={60} />
      <T x={116} y={50} s={9.5} c={K.dim}>
        שגיאה
      </T>
      <Box x={128} y={40} w={56} h={40} label="PID" c={K.a} />
      <Arrow x1={184} y1={60} x2={208} y2={60} />
      <Box x={208} y={40} w={74} h={40} label="גוף חימום" c={K.d} s={11.5} />
      <Arrow x1={282} y1={60} x2={338} y2={60} c={K.c} />
      <T x={312} y={50} s={10} c={K.c} b>
        טמפרטורה
      </T>
      {/* feedback */}
      <circle cx={306} cy={60} r={3.2} fill={K.c} />
      <Wire d="M306 60 V140 H246" c={K.c} />
      <Box x={168} y={120} w={78} h={40} label="תרמיסטור" sub="מודד" c={K.c} s={11.5} />
      <Wire d="M168 140 H92 V86" c={K.c} />
      <Arrow x1={92} y1={96} x2={92} y2={73} c={K.c} />
      <T x={180} y={190} s={11.5} c={K.dim}>
        מודדים, משווים ליעד, ומתקנים — שוב ושוב
      </T>
      <Arrow x1={245} y1={10} x2={245} y2={38} c={K.e} w={1.4} dash="4 3" head={6} />
      <T x={236} y={20} s={10} c={K.e} a="right">
        הפרעות: מאוורר, פלסטיק קר
      </T>
    </Svg>
  );
}
