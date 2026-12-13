import { Arrow, Box, K, Resistor, Svg, T, Wire, sine } from "./kit";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------- Battery
export function BatteryCell() {
  const ions = [
    [120, 132],
    [138, 168],
    [156, 148],
    [176, 178],
    [196, 136],
    [214, 172],
  ];
  return (
    <Svg h={262}>
      <T x={180} y={16} s={12} b>
        פריקה: האלקטרונים מבחוץ, היונים מבפנים
      </T>
      {/* external circuit */}
      <Wire d="M72 108 V50 H152 M208 50 H288 V108" c={K.c} />
      <circle cx={180} cy={50} r={16} fill={tc("rgba(217,119,6,.18)")} stroke={K.c} strokeWidth={2} />
      <path d="M172 42 L188 58 M188 42 L172 58" stroke={K.c} strokeWidth={1.8} />
      <T x={180} y={84} s={11} c={K.dim}>
        העומס
      </T>
      <Arrow x1={92} y1={38} x2={132} y2={38} c={K.c} w={1.8} />
      <Arrow x1={228} y1={38} x2={268} y2={38} c={K.c} w={1.8} />
      <T x={112} y={30} s={11} c={K.c} b>
        e⁻
      </T>
      <T x={248} y={30} s={11} c={K.c} b>
        e⁻
      </T>
      {/* cell */}
      <rect x={34} y={108} width={292} height={104} rx={10} fill={K.dark} stroke={K.line} strokeWidth={1.6} />
      <rect x={40} y={114} width={64} height={92} rx={6} fill={tc("rgba(100,116,139,.4)")} />
      {[126, 142, 158, 174, 190].map((y) => (
        <line key={y} x1={46} y1={y} x2={98} y2={y} stroke={K.dark} strokeWidth={2} />
      ))}
      <rect x={256} y={114} width={64} height={92} rx={6} fill={tc("rgba(59,91,219,.4)")} />
      <line x1={180} y1={112} x2={180} y2={208} stroke={K.text} strokeWidth={2} strokeDasharray="5 5" />
      {ions.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={7} fill={K.g} />
          <T x={x} y={y + 3.5} s={9} c={K.dark} b>
            +
          </T>
        </g>
      ))}
      <Arrow x1={112} y1={198} x2={248} y2={198} c={K.g} w={2} />
      <T x={72} y={232} s={11.5} b>
        אנודה (גרפיט)
      </T>
      <T x={288} y={232} s={11.5} c={K.a} b>
        קתודה
      </T>
      <T x={180} y={232} s={11} c={K.dim}>
        מפריד
      </T>
      <T x={180} y={252} s={11.5} c={K.g} b>
        יוני ליתיום חוצים את האלקטרוליט
      </T>
    </Svg>
  );
}

export function Thevenin() {
  return (
    <Svg h={212}>
      <rect x={24} y={30} width={170} height={140} rx={12} fill="none" stroke={K.line} strokeDasharray="5 5" />
      <T x={109} y={22} s={11.5} c={K.dim}>
        בתוך הסוללה
      </T>
      <Wire d="M60 120 V58 H96" />
      <Resistor x={96} y={58} len={54} c={K.d} />
      <Wire d="M150 58 H292 V84 M292 128 V150 H60 V136" />
      <circle cx={60} cy={102} r={18} fill={K.panel} stroke={K.a} strokeWidth={2} />
      <T x={60} y={99} s={12} c={K.a} b>
        +
      </T>
      <T x={60} y={113} s={12} c={K.a} b>
        −
      </T>
      <T x={38} y={84} s={12.5} c={K.a} a="right" b>
        E
      </T>
      <T x={123} y={44} s={12} c={K.d} b>
        r — התנגדות פנימית
      </T>
      <rect x={278} y={84} width={28} height={44} rx={4} fill={K.panel} stroke={K.c} strokeWidth={2} />
      <T x={318} y={110} s={12.5} c={K.c} a="left" b>
        R
      </T>
      <T x={292} y={72} s={10.5} c={K.dim}>
        העומס
      </T>
      <circle cx={214} cy={58} r={4} fill={K.text} />
      <circle cx={214} cy={150} r={4} fill={K.text} />
      <Arrow x1={228} y1={140} x2={228} y2={68} c={K.b} w={1.5} both head={6} />
      <T x={236} y={108} s={11} c={K.b} a="left" b>
        V
      </T>
      <Arrow x1={236} y1={48} x2={270} y2={48} c={K.g} w={1.8} />
      <T x={253} y={40} s={11} c={K.g} b>
        I
      </T>
      <T x={180} y={198} s={13.5} c={K.b} b>
        V = E − I·r
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- IR remote
export function RemoteLink() {
  const bursts = [108, 132, 168, 192, 240];
  return (
    <Svg h={226}>
      {/* sun */}
      <circle cx={180} cy={34} r={15} fill={K.c} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
        const r = (a * Math.PI) / 180;
        return <line key={a} x1={180 + 20 * Math.cos(r)} y1={34 + 20 * Math.sin(r)} x2={180 + 27 * Math.cos(r)} y2={34 + 27 * Math.sin(r)} stroke={K.c} strokeWidth={2} />;
      })}
      <Arrow x1={204} y1={52} x2={282} y2={102} c={K.c} w={1.6} dash="5 4" />
      <T x={262} y={60} s={10.5} c={K.c} a="left">
        אור קבוע
      </T>
      {/* remote */}
      <rect x={18} y={98} width={62} height={34} rx={9} fill={K.panel} stroke={K.line} strokeWidth={1.8} />
      {[30, 42, 54].map((x) => (
        <circle key={x} cx={x} cy={115} r={3.4} fill={K.line} />
      ))}
      <circle cx={84} cy={115} r={5} fill={K.d} />
      <T x={49} y={150} s={11.5} b>
        שלט
      </T>
      {/* pulses */}
      {bursts.map((x) => (
        <g key={x}>
          {[0, 4, 8, 12].map((d) => (
            <line key={d} x1={x + d} y1={105} x2={x + d} y2={125} stroke={K.d} strokeWidth={2} />
          ))}
        </g>
      ))}
      <Arrow x1={96} y1={140} x2={266} y2={140} c={K.d} w={1.5} />
      <T x={180} y={156} s={11} c={K.d} b>
        פרצים של הבהוב ב-38kHz
      </T>
      {/* tv */}
      <rect x={284} y={84} width={60} height={46} rx={5} fill={K.panel} stroke={K.line} strokeWidth={1.8} />
      <line x1={302} y1={138} x2={326} y2={138} stroke={K.line} strokeWidth={3} />
      <circle cx={290} cy={124} r={4} fill={K.b} />
      <T x={314} y={156} s={11.5} b>
        טלוויזיה
      </T>
      <Box x={84} y={176} w={192} h={36} c={K.b} label="המקלט מקשיב רק לקצב 38kHz" s={11.5} />
    </Svg>
  );
}

export function NecBits() {
  const burst = (x: number, y: number) => (
    <g>
      <rect x={x} y={y - 26} width={44} height={26} fill={tc("rgba(225,29,72,.25)")} />
      {Array.from({ length: 11 }, (_, i) => (
        <line key={i} x1={x + 2 + i * 4} y1={y - 26} x2={x + 2 + i * 4} y2={y} stroke={K.d} strokeWidth={1.6} />
      ))}
    </g>
  );
  const dim = (x1: number, x2: number, y: number, label: string, c: string) => (
    <g>
      <Arrow x1={x1} y1={y} x2={x2} y2={y} c={c} w={1.3} both head={5} />
      <T x={(x1 + x2) / 2} y={y + 14} s={10.5} c={c}>
        {label}
      </T>
    </g>
  );
  return (
    <Svg h={226}>
      <T x={30} y={62} s={20} c={K.a} b>
        0
      </T>
      <line x1={60} y1={70} x2={340} y2={70} stroke={K.line} />
      {burst(64, 70)}
      {burst(152, 70)}
      {dim(64, 108, 80, "562µs", K.d)}
      {dim(108, 152, 80, "562µs", K.a)}
      <T x={130} y={38} s={11} c={K.a} b>
        שקט קצר
      </T>

      <T x={30} y={162} s={20} c={K.e} b>
        1
      </T>
      <line x1={60} y1={170} x2={340} y2={170} stroke={K.line} />
      {burst(64, 170)}
      {burst(240, 170)}
      {dim(64, 108, 180, "562µs", K.d)}
      {dim(108, 240, 180, "1.69ms", K.e)}
      <T x={174} y={138} s={11} c={K.e} b>
        שקט ארוך
      </T>
      <T x={180} y={218} s={11} c={K.dim}>
        הפרץ תמיד זהה — המידע נמצא באורך השקט
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- Antenna
export function DipoleStanding() {
  const cx = 180;
  const top = 44;
  const bot = 196;
  let cur = "";
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    const y = top + (bot - top) * u;
    const x = cx + 6 + 40 * Math.sin(Math.PI * u);
    cur += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return (
    <Svg h={246}>
      <ellipse cx={cx - 74} cy={120} rx={70} ry={44} fill={tc("rgba(59,91,219,.16)")} stroke={K.a} strokeWidth={1.8} />
      <ellipse cx={cx + 74} cy={120} rx={70} ry={44} fill={tc("rgba(59,91,219,.16)")} stroke={K.a} strokeWidth={1.8} />
      <line x1={cx} y1={top} x2={cx} y2={114} stroke={K.text} strokeWidth={4} strokeLinecap="round" />
      <line x1={cx} y1={126} x2={cx} y2={bot} stroke={K.text} strokeWidth={4} strokeLinecap="round" />
      <path d={cur} fill={tc("rgba(217,119,6,.14)")} stroke={K.c} strokeWidth={2.2} />
      <circle cx={cx} cy={120} r={4.5} fill={K.d} />
      <T x={cx - 10} y={142} s={10.5} c={K.d} a="right" b>
        הזנה
      </T>
      <Arrow x1={cx + 60} y1={120} x2={cx + 150} y2={120} c={K.a} w={2} />
      <Arrow x1={cx - 60} y1={120} x2={cx - 150} y2={120} c={K.a} w={2} />
      <T x={cx + 104} y={110} s={11} c={K.a} b>
        קרינה מקסימלית
      </T>
      <T x={cx} y={30} s={11} c={K.d} b>
        לאורך הציר: אפס קרינה
      </T>
      <T x={cx + 52} y={182} s={11} c={K.c} a="left" b>
        זרם: מקסימום במרכז
      </T>
      <Arrow x1={cx - 22} y1={top} x2={cx - 22} y2={bot} c={K.dim} w={1.3} both head={5} />
      <T x={cx - 30} y={60} s={11.5} c={K.dim} a="right" b>
        λ/2
      </T>
      <T x={cx} y={232} s={11} c={K.dim}>
        תבנית הקרינה: ״דונאט״ סביב החוט (כאן בחתך)
      </T>
    </Svg>
  );
}

export function GainFlashlight() {
  const rays = Array.from({ length: 12 }, (_, i) => (i * 30 * Math.PI) / 180);
  return (
    <Svg h={220}>
      <T x={90} y={20} s={12} b>
        נורה חשופה
      </T>
      {rays.map((r, i) => (
        <Arrow key={i} x1={90 + 20 * Math.cos(r)} y1={104 + 20 * Math.sin(r)} x2={90 + 58 * Math.cos(r)} y2={104 + 58 * Math.sin(r)} c={K.c} w={1.5} head={6} />
      ))}
      <circle cx={90} cy={104} r={13} fill={K.c} />
      <T x={90} y={188} s={11} c={K.dim}>
        חלש, לכל הכיוונים
      </T>

      <line x1={180} y1={34} x2={180} y2={196} stroke={K.line} strokeDasharray="3 5" opacity={0.5} />

      <T x={270} y={20} s={12} b>
        פנס
      </T>
      <path d="M214 104 L346 62 L346 146 Z" fill={tc("rgba(217,119,6,.22)")} />
      <path d="M200 86 Q226 104 200 122" fill="none" stroke={K.text} strokeWidth={3} />
      <circle cx={212} cy={104} r={8} fill={K.c} />
      {[-18, -6, 6, 18].map((dy) => (
        <Arrow key={dy} x1={228} y1={104 + dy * 0.3} x2={334} y2={104 + dy * 1.7} c={K.c} w={1.6} head={6} />
      ))}
      <T x={270} y={188} s={11} c={K.dim}>
        חזק, אבל רק קדימה
      </T>
      <T x={180} y={212} s={11.5} c={K.b} b>
        אותו הספק — ״הגבר״ הוא רק ריכוז
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- Headphones
export function SpeakerCross() {
  return (
    <Svg h={236}>
      {/* magnet */}
      <path d="M26 62 H96 V86 H56 V150 H96 V174 H26 Z" fill={tc("rgba(100,116,139,.4)")} stroke={K.line} strokeWidth={1.8} />
      <rect x={70} y={102} width={34} height={32} fill={tc("rgba(100,116,139,.4)")} stroke={K.line} strokeWidth={1.8} />
      <T x={40} y={122} s={11.5} b>
        מגנט
      </T>
      {/* coil */}
      {[108, 114, 120, 126, 132].map((x) => (
        <g key={x}>
          <line x1={x} y1={90} x2={x} y2={100} stroke={K.c} strokeWidth={3} />
          <line x1={x} y1={136} x2={x} y2={146} stroke={K.c} strokeWidth={3} />
        </g>
      ))}
      <T x={120} y={78} s={11.5} c={K.c} b>
        סליל
      </T>
      {/* cone */}
      <path d="M138 92 L206 40 M138 144 L206 196" stroke={K.b} strokeWidth={3.5} strokeLinecap="round" fill="none" />
      <path d="M138 92 Q150 118 138 144" stroke={K.b} strokeWidth={3} fill="none" />
      <T x={194} y={222} s={11.5} c={K.b} b>
        ממברנה
      </T>
      <Arrow x1={150} y1={118} x2={196} y2={118} c={K.e} w={2} both head={7} />
      <T x={174} y={108} s={10.5} c={K.e} b>
        תנועה
      </T>
      {/* sound waves */}
      {[232, 262, 292, 322].map((x, i) => (
        <path key={x} d={`M${x} 56 Q${x + 26} 118 ${x} 180`} fill="none" stroke={K.a} strokeWidth={2.4} opacity={1 - i * 0.2} />
      ))}
      <T x={292} y={206} s={11.5} c={K.a} b>
        גלי לחץ = קול
      </T>
      <T x={120} y={196} s={10.5} c={K.dim}>
        זרם ← כוח
      </T>
    </Svg>
  );
}

export function AncWaves() {
  return (
    <Svg h={246}>
      <path d={sine(84, 46, 256, 24, 3)} fill="none" stroke={K.d} strokeWidth={2.4} />
      <T x={74} y={50} s={12} c={K.d} a="right" b>
        רעש
      </T>
      <T x={212} y={84} s={18} c={K.dim} b>
        +
      </T>
      <path d={sine(84, 110, 256, 24, 3, Math.PI)} fill="none" stroke={K.a} strokeWidth={2.4} />
      <T x={74} y={114} s={12} c={K.a} a="right" b>
        אנטי-רעש
      </T>
      {[0, 1, 2].map((i) => (
        <line key={i} x1={84 + 256 * ((i + 0.25) / 3)} y1={24} x2={84 + 256 * ((i + 0.25) / 3)} y2={134} stroke={K.line} strokeDasharray="3 4" opacity={0.6} />
      ))}
      <line x1={14} y1={150} x2={346} y2={150} stroke={K.line} strokeWidth={1.5} />
      <T x={22} y={188} s={18} c={K.dim} b>
        =
      </T>
      <line x1={84} y1={182} x2={340} y2={182} stroke={K.g} strokeWidth={3} />
      <T x={74} y={186} s={12} c={K.g} a="right" b>
        שקט
      </T>
      <T x={180} y={226} s={11.5} c={K.dim}>
        כל שיא פוגש שפל בדיוק מולו — אבל רק אם התזמון מדויק
      </T>
    </Svg>
  );
}
