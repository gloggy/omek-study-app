import { Arrow, Box, K, Resistor, Svg, T, Wire, plot, sine } from "./kit";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------- RC
export function RcCircuit() {
  return (
    <Svg h={270}>
      {/* circuit */}
      <Wire d="M50 96 V34 H96" />
      <Wire d="M96 34 L120 22" c={K.text} />
      <circle cx={96} cy={34} r={3} fill={K.text} />
      <circle cx={124} cy={34} r={3} fill={K.text} />
      <Wire d="M124 34 H160" />
      <Resistor x={160} y={34} len={56} />
      <Wire d="M216 34 H300 V58" />
      <Wire d="M282 58 H318 M282 70 H318" c={K.w} w={3} />
      <Wire d="M300 70 V110 H50 V96" />
      <circle cx={50} cy={78} r={18} fill={K.panel} stroke={K.a} strokeWidth={2} />
      <T x={50} y={75} s={12} c={K.a} b>
        +
      </T>
      <T x={50} y={90} s={12} c={K.a} b>
        −
      </T>
      <T x={22} y={82} s={12} c={K.a} b>
        V_S
      </T>
      <T x={188} y={18} s={12} c={K.c} b>
        נגד R
      </T>
      <T x={334} y={68} s={12} c={K.w} a="left" b>
        C
      </T>
      <T x={110} y={54} s={10.5} c={K.dim}>
        מתג
      </T>
      <Arrow x1={232} y1={46} x2={262} y2={46} c={K.g} w={1.8} />
      <T x={247} y={60} s={10.5} c={K.g}>
        זרם
      </T>

      <line x1={20} y1={132} x2={340} y2={132} stroke={K.line} strokeDasharray="3 5" opacity={0.5} />
      <T x={180} y={150} s={11.5} c={K.dim}>
        אותו דבר, במים
      </T>

      {/* water analogy */}
      <rect x={34} y={166} width={66} height={84} fill={tc("rgba(2,132,199,.75)")} />
      <Wire d="M34 160 V250 H100 V160" c={K.text} />
      <rect x={100} y={238} width={128} height={8} fill={tc("rgba(2,132,199,.75)")} />
      <Wire d="M100 236 H228 M100 248 H228" c={K.c} w={1.6} />
      <rect x={228} y={212} width={84} height={38} fill={tc("rgba(2,132,199,.75)")} />
      <Wire d="M228 160 V250 H312 V160" c={K.text} />
      <Arrow x1={146} y1={228} x2={182} y2={228} c={K.g} w={1.8} />
      <T x={67} y={206} s={11} b>
        מקור
      </T>
      <T x={164} y={266} s={11} c={K.c} b>
        צינור דק = נגד
      </T>
      <T x={270} y={200} s={11} c={K.w} b>
        מיכל = קבל
      </T>
      <Arrow x1={326} y1={250} x2={326} y2={212} c={K.dim} w={1.4} both head={6} />
      <T x={332} y={234} s={10} c={K.dim} a="left">
        גובה
      </T>
    </Svg>
  );
}

export function RcFilter() {
  const row = (y: number, cycles: number, out: number, label: string, color: string) => (
    <g>
      <path d={sine(18, y, 104, 22, cycles)} fill="none" stroke={K.a} strokeWidth={2} />
      <Arrow x1={126} y1={y} x2={146} y2={y} />
      <Box x={148} y={y - 20} w={64} h={40} label="RC" c={K.c} />
      <Arrow x1={214} y1={y} x2={234} y2={y} />
      <path d={sine(238, y, 104, 22 * out, cycles, -Math.acos(out))} fill="none" stroke={color} strokeWidth={2.4} />
      <T x={180} y={y + 42} s={12} c={color} b>
        {label}
      </T>
    </g>
  );
  return (
    <Svg h={220}>
      <T x={70} y={16} s={11} c={K.dim}>
        כניסה
      </T>
      <T x={290} y={16} s={11} c={K.dim}>
        יציאה
      </T>
      {row(56, 1.5, 0.96, "תדר נמוך — עובר כמעט בלי שינוי", K.g)}
      {row(152, 9, 0.16, "תדר גבוה — נחסם", K.d)}
    </Svg>
  );
}

// ---------------------------------------------------------------- Fourier
export function FourierSum() {
  const rows: [number, number, string][] = [
    [34, 1, "k = 1"],
    [86, 3, "k = 3"],
    [130, 5, "k = 5"],
  ];
  const sum = (u: number) => {
    const x = 2 * Math.PI * 2 * u;
    return 24 * (4 / Math.PI) * (Math.sin(x) + Math.sin(3 * x) / 3 + Math.sin(5 * x) / 5);
  };
  return (
    <Svg h={260}>
      {rows.map(([y, k, label], i) => (
        <g key={k}>
          <path d={sine(70, y, 270, (24 * (4 / Math.PI)) / k, 2 * k, 0, 240)} fill="none" stroke={[K.a, K.e, K.c][i]} strokeWidth={2} />
          <T x={12} y={y + 4} s={12} a="left" c={[K.a, K.e, K.c][i]} b>
            {label}
          </T>
          {i > 0 && (
            <T x={56} y={y + 5} s={16} c={K.dim} b>
              +
            </T>
          )}
        </g>
      ))}
      <line x1={12} y1={158} x2={346} y2={158} stroke={K.line} strokeWidth={1.5} />
      <path d={plot(70, 206, 270, (u) => (Math.sin(2 * Math.PI * 2 * u) >= 0 ? 24 : -24), 400)} fill="none" stroke={tc("rgba(15,23,42,.3)")} strokeWidth={1.4} />
      <path d={plot(70, 206, 270, sum, 300)} fill="none" stroke={K.b} strokeWidth={2.6} />
      <T x={12} y={210} s={12} a="left" c={K.b} b>
        סכום
      </T>
      <T x={56} y={211} s={16} c={K.dim} b>
        =
      </T>
      <T x={205} y={252} s={11} c={K.dim}>
        שלושה סינוסים כבר מתחילים להיראות כמו גל ריבועי
      </T>
    </Svg>
  );
}

export function TimeFreq() {
  const gauss = (x0: number, y0: number, len: number, width: number, amp: number) => plot(x0, y0, len, (u) => amp * Math.exp(-(((u - 0.5) / width) ** 2)));
  return (
    <Svg h={220}>
      <T x={92} y={18} s={12} c={K.a} b>
        בזמן
      </T>
      <T x={268} y={18} s={12} c={K.c} b>
        בתדר
      </T>
      {[0, 1].map((r) => {
        const y = 92 + r * 100;
        const wide = r === 0;
        return (
          <g key={r}>
            <line x1={16} y1={y} x2={168} y2={y} stroke={K.line} />
            <line x1={192} y1={y} x2={344} y2={y} stroke={K.line} />
            <path d={gauss(16, y, 152, wide ? 0.24 : 0.05, 52)} fill={tc("rgba(59,91,219,.2)")} stroke={K.a} strokeWidth={2.2} />
            <path d={gauss(192, y, 152, wide ? 0.05 : 0.24, 52)} fill={tc("rgba(217,119,6,.18)")} stroke={K.c} strokeWidth={2.2} />
            <Arrow x1={172} y1={y - 24} x2={188} y2={y - 24} both head={6} c={K.dim} w={1.4} />
            <T x={92} y={y + 16} s={11} c={K.dim}>
              {wide ? "פולס ארוך" : "פולס קצר"}
            </T>
            <T x={268} y={y + 16} s={11} c={K.dim}>
              {wide ? "ספקטרום צר" : "ספקטרום רחב"}
            </T>
          </g>
        );
      })}
    </Svg>
  );
}

// ---------------------------------------------------------------- Sampling
export function WagonWheel() {
  const wheel = (cx: number, deg: number, n: number) => {
    const rad = (deg * Math.PI) / 180;
    return (
      <g key={n}>
        <circle cx={cx} cy={74} r={34} fill="none" stroke={K.line} strokeWidth={3} />
        {[0, 60, 120, 180, 240, 300].map((a) => {
          const r = ((a + deg) * Math.PI) / 180;
          return <line key={a} x1={cx} y1={74} x2={cx + 32 * Math.sin(r)} y2={74 - 32 * Math.cos(r)} stroke={K.line} strokeWidth={1.3} opacity={0.55} />;
        })}
        <line x1={cx} y1={74} x2={cx + 32 * Math.sin(rad)} y2={74 - 32 * Math.cos(rad)} stroke={K.d} strokeWidth={3.4} strokeLinecap="round" />
        <circle cx={cx} cy={74} r={4} fill={K.text} />
        <T x={cx} y={128} s={11} c={K.dim}>
          {`פריים ${n}`}
        </T>
      </g>
    );
  };
  return (
    <Svg h={212}>
      <T x={180} y={20} s={12} b>
        המצלמה ״דוגמת״ את הגלגל פעם בפריים
      </T>
      {[0, 1, 2, 3].map((i) => wheel(52 + i * 86, -30 * i, i + 1))}
      <Arrow x1={30} y1={158} x2={330} y2={158} c={K.g} w={2} />
      <T x={180} y={152} s={11.5} c={K.g} b>
        באמת: כמעט סיבוב שלם קדימה בין פריים לפריים
      </T>
      <Arrow x1={330} y1={192} x2={30} y2={192} c={K.d} w={2} />
      <T x={180} y={186} s={11.5} c={K.d} b>
        מה שרואים: צעד קטן אחורה בכל פעם
      </T>
    </Svg>
  );
}

export function SpectrumCopies() {
  const tri = (cx: number, base: number, half: number, color: string, fill: string) => (
    <path d={`M${cx - half} ${base} L${cx} ${base - 46} L${cx + half} ${base} Z`} fill={fill} stroke={color} strokeWidth={2} />
  );
  return (
    <Svg h={248}>
      <T x={180} y={18} s={12} c={K.g} b>
        דגימה מהירה מספיק — העותקים לא נוגעים
      </T>
      <line x1={14} y1={92} x2={346} y2={92} stroke={K.line} />
      {tri(60, 92, 36, K.a, tc("rgba(59,91,219,.35)"))}
      {tri(180, 92, 36, K.line, tc("rgba(100,116,139,.18)"))}
      {tri(300, 92, 36, K.line, tc("rgba(100,116,139,.18)"))}
      <T x={60} y={108} s={11} c={K.a} b>
        המקורי
      </T>
      <T x={180} y={108} s={11} c={K.dim}>
        f_s
      </T>
      <T x={300} y={108} s={11} c={K.dim}>
        2·f_s
      </T>

      <T x={180} y={142} s={12} c={K.d} b>
        דגימה איטית מדי — העותקים חופפים
      </T>
      <line x1={14} y1={214} x2={346} y2={214} stroke={K.line} />
      {tri(60, 214, 46, K.a, tc("rgba(59,91,219,.35)"))}
      {tri(128, 214, 46, K.line, tc("rgba(100,116,139,.18)"))}
      {tri(196, 214, 46, K.line, tc("rgba(100,116,139,.18)"))}
      {tri(264, 214, 46, K.line, tc("rgba(100,116,139,.18)"))}
      <path d="M82 214 L94 189.5 L106 214 Z" fill={tc("rgba(225,29,72,.75)")} />
      <path d="M150 214 L162 189.5 L174 214 Z" fill={tc("rgba(225,29,72,.45)")} />
      <path d="M218 214 L230 189.5 L242 214 Z" fill={tc("rgba(225,29,72,.45)")} />
      <T x={128} y={230} s={11} c={K.dim}>
        f_s
      </T>
      <T x={94} y={242} s={11} c={K.d} b>
        אליאסינג
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- Logic
function Bulb({ x, y, on }: { x: number; y: number; on: boolean }) {
  return (
    <g>
      {on && <circle cx={x} cy={y} r={22} fill={tc("rgba(217,119,6,.22)")} />}
      <circle cx={x} cy={y} r={13} fill={on ? K.c : K.panel} stroke={on ? K.c : K.line} strokeWidth={2} />
      <path d={`M${x - 7} ${y - 7} L${x + 7} ${y + 7} M${x + 7} ${y - 7} L${x - 7} ${y + 7}`} stroke={on ? K.dark : K.line} strokeWidth={1.6} />
    </g>
  );
}

function Switch({ x, y, closed, label }: { x: number; y: number; closed: boolean; label: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={3} fill={K.text} />
      <circle cx={x + 30} cy={y} r={3} fill={K.text} />
      <line x1={x} y1={y} x2={x + (closed ? 30 : 26)} y2={y - (closed ? 0 : 14)} stroke={K.text} strokeWidth={2.4} strokeLinecap="round" />
      <T x={x + 15} y={y - 18} s={12} c={closed ? K.g : K.d} b>
        {label}
      </T>
    </g>
  );
}

export function SwitchGates() {
  return (
    <Svg h={250}>
      <T x={180} y={18} s={12.5} c={K.a} b>
        AND — מתגים בטור: צריך את שניהם
      </T>
      <Wire d="M40 70 H96 M126 70 H176 M206 70 H262" />
      <Switch x={96} y={70} closed label="A" />
      <Switch x={176} y={70} closed={false} label="B" />
      <Bulb x={276} y={70} on={false} />
      <Wire d="M290 70 H320 V104 H40 V70" />
      <T x={180} y={130} s={12.5} c={K.e} b>
        OR — מתגים במקביל: מספיק אחד
      </T>
      <Wire d="M40 196 H80 V170 H126 M156 170 H202 V196 H262 M80 196 V222 H126 M156 222 H202 V196" />
      <Switch x={126} y={170} closed label="A" />
      <Switch x={126} y={222} closed={false} label="B" />
      <Bulb x={276} y={196} on />
      <Wire d="M290 196 H320 V240 H40 V196" />
    </Svg>
  );
}

export function FullAdder() {
  return (
    <Svg h={250}>
      <T x={16} y={38} s={13} a="left" b>
        A
      </T>
      <T x={16} y={62} s={13} a="left" b>
        B
      </T>
      <T x={16} y={112} s={13} a="left" b>
        Cin
      </T>
      {/* XOR1 */}
      <Wire d="M32 34 H92 M32 58 H92" />
      <Box x={92} y={24} w={58} h={44} label="XOR" c={K.a} />
      {/* XOR2 */}
      <Wire d="M150 46 H232 M46 108 H200 V66 H232" />
      <Box x={232} y={34} w={58} h={44} label="XOR" c={K.a} />
      <Arrow x1={290} y1={56} x2={330} y2={56} c={K.b} />
      <T x={344} y={61} s={14} c={K.b} b>
        S
      </T>
      {/* AND2: Cin · (A xor B) */}
      <circle cx={170} cy={46} r={3} fill={K.line} />
      <circle cx={70} cy={108} r={3} fill={K.line} />
      <Wire d="M170 46 V138 H184 M70 108 V158 H184" />
      <Box x={184} y={126} w={54} h={44} label="AND" c={K.e} />
      {/* AND1: A · B */}
      <circle cx={52} cy={34} r={3} fill={K.line} />
      <circle cx={62} cy={58} r={3} fill={K.line} />
      <Wire d="M52 34 V198 H110 M62 58 V222 H110" />
      <Box x={110} y={188} w={54} h={44} label="AND" c={K.e} />
      {/* OR */}
      <Wire d="M238 148 H256 V176 H268 M164 210 H256 V196 H268" />
      <Box x={268} y={164} w={48} h={44} label="OR" c={K.c} />
      <Arrow x1={316} y1={186} x2={336} y2={186} c={K.c} />
      <T x={338} y={222} s={12.5} c={K.c} a="right" b>
        Cout
      </T>
      <T x={120} y={86} s={10} c={K.dim}>
        A⊕B
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- FSM
export function FsmBlock() {
  return (
    <Svg h={236}>
      <Box x={14} y={56} w={104} h={62} label="לוגיקת המצב הבא" sub="צירופית" s={11.5} c={K.a} />
      <Box x={148} y={56} w={84} h={62} label="רגיסטר מצב" sub="פליפ-פלופים" s={11.5} c={K.c} />
      <Box x={262} y={56} w={84} h={62} label="לוגיקת יציאה" sub="צירופית" s={11.5} c={K.e} />
      <Arrow x1={118} y1={87} x2={148} y2={87} />
      <Arrow x1={232} y1={87} x2={262} y2={87} />
      <Arrow x1={304} y1={56} x2={304} y2={24} c={K.b} />
      <T x={304} y={16} s={12} c={K.b} b>
        יציאה
      </T>
      <Arrow x1={40} y1={24} x2={40} y2={56} c={K.g} />
      <T x={40} y={16} s={12} c={K.g} b>
        קלט
      </T>
      {/* feedback */}
      <Wire d="M246 87 V160 H66 V118" c={K.c} />
      <Arrow x1={66} y1={134} x2={66} y2={118} c={K.c} />
      <circle cx={246} cy={87} r={3.2} fill={K.c} />
      <T x={174} y={178} s={11.5} c={K.c} a="right" b>
        המצב הנוכחי חוזר ללוגיקה
      </T>
      {/* clock */}
      <path d="M176 118 l8 -9 l8 9" fill="none" stroke={K.text} strokeWidth={1.8} />
      <Wire d="M184 118 V204" c={K.text} w={1.6} />
      <path d={"M150 216 h14 v-12 h14 v12 h14 v-12 h14 v12 h12"} fill="none" stroke={K.text} strokeWidth={1.8} />
      <T x={250} y={218} s={11} c={K.dim} a="left">
        שעון
      </T>
    </Svg>
  );
}

export function ClockTiming() {
  const E = 190; // x of the active clock edge
  return (
    <Svg h={236}>
      <rect x={E - 34} y={22} width={34} height={150} fill={tc("rgba(217,119,6,.14)")} />
      <rect x={E} y={22} width={20} height={150} fill={tc("rgba(147,51,234,.16)")} />
      <line x1={E} y1={18} x2={E} y2={208} stroke={K.text} strokeDasharray="4 4" strokeWidth={1.3} />
      <T x={14} y={52} s={12} a="left" b>
        CLK
      </T>
      <path d={`M56 62 H${E - 90} V34 H${E - 45} V62 H${E} V34 H${E + 60} V62 H${E + 120} V34 H346`} fill="none" stroke={K.text} strokeWidth={2} />
      <T x={14} y={106} s={12} a="left" c={K.a} b>
        D
      </T>
      <path d={`M56 116 H${E - 62} L${E - 54} 90 H${E + 96} L${E + 104} 116 H346`} fill="none" stroke={K.a} strokeWidth={2.2} />
      <T x={14} y={158} s={12} a="left" c={K.b} b>
        Q
      </T>
      <path d={`M56 168 H${E + 26} L${E + 34} 142 H346`} fill="none" stroke={K.b} strokeWidth={2.2} />
      <T x={E - 17} y={190} s={10.5} c={K.c} b>
        setup
      </T>
      <T x={E + 12} y={190} s={10.5} c={K.e} b>
        hold
      </T>
      <Arrow x1={E} y1={204} x2={E + 30} y2={204} c={K.b} w={1.5} both head={5} />
      <T x={E + 62} y={208} s={10.5} c={K.b}>
        t_clk→q
      </T>
      <T x={180} y={228} s={11} c={K.dim}>
        D חייב להיות יציב בכל האזור הצבוע שסביב עליית השעון
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- BST
export function GuessNumber() {
  const rows: [number, number, string][] = [
    [0, 1, "1,000 אפשרויות"],
    [0.5, 0.5, "500"],
    [0.5, 0.25, "250"],
    [0.625, 0.125, "125"],
    [0.625, 0.0625, "63"],
  ];
  return (
    <Svg h={236}>
      <T x={180} y={18} s={12} b>
        כל שאלה חוצה את הטווח לשניים
      </T>
      {rows.map(([start, width, label], i) => {
        const y = 34 + i * 34;
        return (
          <g key={i}>
            <rect x={96} y={y} width={250} height={20} rx={5} fill={K.panel} stroke={K.line} strokeWidth={1} opacity={0.6} />
            <rect x={96 + 250 * start} y={y} width={Math.max(3, 250 * width)} height={20} rx={5} fill={K.a} opacity={1 - i * 0.12} />
            <T x={88} y={y + 14.5} s={11} a="right" c={K.dim}>
              {i === 0 ? "התחלה" : `שאלה ${i}`}
            </T>
            <T x={96 + 250 * start + Math.max(3, 250 * width) / 2} y={y + 14.5} s={10.5} c={i < 3 ? K.dark : K.text} b>
              {i < 3 ? label : ""}
            </T>
          </g>
        );
      })}
      <T x={180} y={222} s={12} c={K.b} b>
        אחרי 10 שאלות נשארת אפשרות אחת: log₂(1000) ≈ 10
      </T>
    </Svg>
  );
}

function TreeNode({ x, y, v, c = K.a }: { x: number; y: number; v: number; c?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={13} fill={K.panel} stroke={c} strokeWidth={2} />
      <T x={x} y={y + 4.5} s={12} b>
        {String(v)}
      </T>
    </g>
  );
}

export function BalancedVsChain() {
  const bal: [number, number, number][] = [
    [90, 52, 4],
    [50, 102, 2],
    [130, 102, 6],
    [28, 152, 1],
    [72, 152, 3],
    [108, 152, 5],
    [152, 152, 7],
  ];
  const edges = [
    [0, 1],
    [0, 2],
    [1, 3],
    [1, 4],
    [2, 5],
    [2, 6],
  ];
  const chain: [number, number, number][] = [1, 2, 3, 4, 5, 6, 7].map((v, i) => [208 + i * 21, 40 + i * 25, v]);
  return (
    <Svg h={236}>
      <T x={90} y={20} s={12} c={K.g} b>
        מאוזן
      </T>
      <T x={272} y={20} s={12} c={K.d} b>
        הכנסה ממוינת
      </T>
      {edges.map(([a, b]) => (
        <line key={`${a}${b}`} x1={bal[a][0]} y1={bal[a][1]} x2={bal[b][0]} y2={bal[b][1]} stroke={K.line} strokeWidth={2} />
      ))}
      {bal.map(([x, y, v]) => (
        <TreeNode key={v} x={x} y={y} v={v} c={K.g} />
      ))}
      {chain.slice(1).map(([x, y], i) => (
        <line key={i} x1={chain[i][0]} y1={chain[i][1]} x2={x} y2={y} stroke={K.line} strokeWidth={2} />
      ))}
      {chain.map(([x, y, v]) => (
        <TreeNode key={v} x={x} y={y} v={v} c={K.d} />
      ))}
      <T x={90} y={196} s={11.5} c={K.g} b>
        גובה 3 — עד 3 השוואות
      </T>
      <T x={258} y={224} s={11.5} c={K.d} b>
        גובה 7 — עד 7 השוואות
      </T>
      <T x={90} y={214} s={10.5} c={K.dim}>
        אותם שבעה מספרים
      </T>
    </Svg>
  );
}
