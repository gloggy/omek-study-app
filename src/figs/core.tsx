import { Arrow, Box, K, Resistor, Svg, T, Wire, plot } from "./kit";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------- Thevenin / KCL
export function KirchhoffJunction() {
  return (
    <Svg h={230}>
      {/* junction with pipes */}
      <Wire d="M40 115 H160" c={K.w} w={10} />
      <Wire d="M180 115 H320" c={K.w} w={6} />
      <Wire d="M170 125 V210" c={K.w} w={6} />
      <circle cx={170} cy={115} r={14} fill={K.panel} stroke={K.text} strokeWidth={2} />
      <Arrow x1={70} y1={92} x2={130} y2={92} c={K.g} w={2} />
      <T x={100} y={84} s={12} c={K.g} b>
        5A נכנס
      </T>
      <Arrow x1={210} y1={95} x2={280} y2={95} c={K.c} w={2} />
      <T x={245} y={86} s={12} c={K.c} b>
        3A
      </T>
      <Arrow x1={190} y1={150} x2={190} y2={200} c={K.c} w={2} />
      <T x={198} y={182} s={12} c={K.c} a="left" b>
        2A
      </T>
      <T x={180} y={30} s={13} b>
        KCL: מה שנכנס לצומת — יוצא ממנו
      </T>
      <T x={180} y={50} s={11.5} c={K.dim}>
        כמו מים בצינורות: מטען לא נעלם ולא נוצר
      </T>
    </Svg>
  );
}

export function TheveninBlackBox() {
  return (
    <Svg h={220}>
      <rect x={16} y={40} width={150} height={120} rx={12} fill={tc("rgba(100,116,139,.12)")} stroke={K.line} strokeDasharray="5 5" />
      <T x={91} y={30} s={11.5} c={K.dim}>
        כל רשת לינארית, מסובכת ככל שתהיה
      </T>
      {[0, 1, 2].map((i) => (
        <Resistor key={i} x={34} y={70 + i * 30} len={60} c={K.line} />
      ))}
      <Wire d="M94 70 V130 M34 70 V130" c={K.line} w={1.4} />
      <circle cx={124} cy={100} r={13} fill={K.panel} stroke={K.line} />
      <T x={124} y={104} s={10} c={K.dim} b>
        V
      </T>
      <Arrow x1={176} y1={100} x2={210} y2={100} c={K.b} w={2.4} />
      <T x={193} y={90} s={16} c={K.b} b>
        ≡
      </T>
      <Wire d="M240 160 V60 H262" />
      <Resistor x={262} y={60} len={44} />
      <Wire d="M306 60 H336 M240 160 H336" />
      <circle cx={240} cy={110} r={14} fill={K.panel} stroke={K.a} strokeWidth={2} />
      <T x={240} y={114} s={10.5} c={K.a} b>
        V_th
      </T>
      <T x={284} y={46} s={11.5} c={K.c} b>
        R_th
      </T>
      <circle cx={336} cy={60} r={4} fill={K.text} />
      <circle cx={336} cy={160} r={4} fill={K.text} />
      <T x={180} y={200} s={11.5} c={K.dim}>
        מבחוץ אי אפשר להבדיל ביניהם
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- Op-amp
export function InvertingAmp() {
  return (
    <Svg h={230}>
      <path d="M180 70 L180 170 L260 120 Z" fill={K.panel} stroke={K.text} strokeWidth={2} />
      <T x={192} y={98} s={14} c={K.text} b>
        −
      </T>
      <T x={192} y={152} s={14} c={K.text} b>
        +
      </T>
      <Wire d="M20 95 H60" />
      <Resistor x={60} y={95} len={50} />
      <Wire d="M110 95 H180" />
      <Wire d="M140 95 V40 H170" />
      <Resistor x={170} y={40} len={56} c={K.e} />
      <Wire d="M226 40 H290 V120 M260 120 H330" />
      <Wire d="M180 145 H150 V185" />
      <path d="M138 185 H162 M143 191 H157 M148 197 H152" stroke={K.line} strokeWidth={2} />
      <circle cx={140} cy={95} r={4} fill={K.c} />
      <T x={85} y={82} s={12} c={K.c} b>
        R_in
      </T>
      <T x={198} y={28} s={12} c={K.e} b>
        R_f
      </T>
      <T x={22} y={84} s={12} c={K.a} a="left" b>
        V_in
      </T>
      <T x={330} y={110} s={12} c={K.b} a="right" b>
        V_out
      </T>
      <T x={128} y={118} s={10.5} c={K.c} a="right" b>
        ≈ 0V
      </T>
      <T x={180} y={220} s={11.5} c={K.dim}>
        המשוב מחזיק את כניסת המינוס על ״אדמה וירטואלית״
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- Convolution
export function ConvSteps() {
  const rect = (x0: number, y0: number, w: number, c: string, flip = false) => (
    <path d={`M${x0} ${y0} V${y0 - 30} ${flip ? `L${x0 + w} ${y0 - 6}` : `H${x0 + w}`} V${y0}`} fill="none" stroke={c} strokeWidth={2.2} />
  );
  const expo = (x0: number, y0: number, flip: boolean, c: string) => (
    <path d={plot(x0, y0, 60, (u) => 30 * Math.exp(-(flip ? 1 - u : u) * 3))} fill="none" stroke={c} strokeWidth={2.2} />
  );
  const steps: [string, JSX.Element][] = [
    ["1. הופכים את h", expo(30, 70, true, K.d)],
    ["2. מזיזים ב-t", <g key="s">{rect(160, 70, 40, K.a)}{expo(180, 70, true, K.d)}</g>],
    ["3. כופלים — שטח", <g key="m"><path d="M290 70 V48 L330 64 V70 Z" fill={tc("rgba(217,119,6,.4)")} />{rect(270, 70, 60, K.a)}</g>],
  ];
  return (
    <Svg h={200}>
      {steps.map(([label, g], i) => (
        <g key={i}>
          <line x1={20 + i * 120} y1={70} x2={110 + i * 120} y2={70} stroke={K.line} />
          {g}
          <T x={65 + i * 120} y={96} s={10.5} b>
            {label}
          </T>
        </g>
      ))}
      <Arrow x1={30} y1={130} x2={330} y2={130} c={K.b} w={1.8} />
      <T x={180} y={124} s={11.5} c={K.b} b>
        4. חוזרים לכל t — ומקבלים את y(t)
      </T>
      <path d={plot(40, 180, 280, (u) => 32 * (u < 0.3 ? u / 0.3 : Math.exp(-(u - 0.3) * 6)))} fill="none" stroke={K.b} strokeWidth={2.4} />
      <line x1={40} y1={180} x2={320} y2={180} stroke={K.line} />
    </Svg>
  );
}

// ---------------------------------------------------------------- Numbers
export function TwosWheel() {
  const cx = 180;
  const cy = 118;
  const R = 86;
  const items = Array.from({ length: 16 }, (_, i) => i);
  return (
    <Svg h={240}>
      <circle cx={cx} cy={cy} r={R} fill="none" stroke={K.line} strokeWidth={1.4} />
      {items.map((i) => {
        const ang = (i / 16) * Math.PI * 2 - Math.PI / 2;
        const x = cx + R * Math.cos(ang);
        const y = cy + R * Math.sin(ang);
        const signed = i >= 8 ? i - 16 : i;
        const neg = signed < 0;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={15} fill={K.panel} stroke={neg ? K.d : K.a} strokeWidth={1.8} />
            <T x={x} y={y + 4} s={11} c={neg ? K.d : K.a} b>
              {String(signed)}
            </T>
            <T x={cx + (R + 28) * Math.cos(ang)} y={Math.max(12, cy + (R + 28) * Math.sin(ang) + 4)} s={9} c={K.dim}>
              {i.toString(2).padStart(4, "0")}
            </T>
          </g>
        );
      })}
      <T x={cx} y={cy - 6} s={12} b>
        4 ביט במשלים ל-2
      </T>
      <T x={cx} y={cy + 12} s={10.5} c={K.dim}>
        +1 = צעד עם כיוון השעון
      </T>
      <T x={cx} y={cy + 28} s={10.5} c={K.c} b>
        7 + 1 = −8
      </T>
      <T x={cx} y={cy + 42} s={10} c={K.c}>
        (גלישה)
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- Sorting
export function MergeTree() {
  const rows: [number, string[]][] = [
    [26, ["5 2 7 1 6 3 8 4"]],
    [66, ["5 2 7 1", "6 3 8 4"]],
    [106, ["5 2", "7 1", "6 3", "8 4"]],
    [146, ["2 5", "1 7", "3 6", "4 8"]],
    [186, ["1 2 5 7", "3 4 6 8"]],
    [226, ["1 2 3 4 5 6 7 8"]],
  ];
  return (
    <Svg h={250}>
      {rows.map(([y, cells], r) => {
        const w = 330 / cells.length;
        return cells.map((c, i) => (
          <Box key={`${r}-${i}`} x={15 + i * w + 4} y={y - 16} w={w - 8} h={24} label={c.split(" ").join(" · ")} s={11} c={r < 3 ? K.a : K.b} />
        ));
      })}
    </Svg>
  );
}
