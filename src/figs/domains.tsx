import { Arrow, Box, K, Svg, T, Wire } from "./kit";
import { tc } from "../lib/theme";

export function FeedbackLoop() {
  return (
    <Svg h={220}>
      <T x={22} y={56} s={11} c={K.g} a="left" b>
        יעד 90
      </T>
      <Arrow x1={28} y1={66} x2={64} y2={66} c={K.g} />
      <circle cx={78} cy={66} r={13} fill={K.panel} stroke={K.text} strokeWidth={1.8} />
      <T x={78} y={71} s={13} b>
        Σ
      </T>
      <T x={90} y={92} s={13} c={K.d} b>
        −
      </T>
      <Arrow x1={91} y1={66} x2={116} y2={66} />
      <T x={104} y={56} s={9.5} c={K.dim}>
        שגיאה
      </T>
      <Box x={116} y={46} w={62} h={40} label="בקר" sub="PI" c={K.a} s={12} />
      <Arrow x1={178} y1={66} x2={204} y2={66} />
      <Box x={204} y={46} w={60} h={40} label="מנוע" sub="דוושת גז" c={K.c} s={12} />
      <Arrow x1={264} y1={66} x2={290} y2={66} />
      <Box x={290} y={46} w={56} h={40} label="רכב" c={K.e} s={12} />
      <Arrow x1={318} y1={14} x2={318} y2={44} c={K.d} w={1.4} dash="4 3" head={6} />
      <T x={312} y={14} s={10} c={K.d} a="right">
        עלייה, רוח
      </T>
      <Wire d="M318 86 V150 H232" c={K.b} />
      <Box x={150} y={132} w={82} h={36} label="מד מהירות" c={K.b} s={11.5} />
      <Wire d="M150 150 H78 V79" c={K.b} />
      <Arrow x1={78} y1={100} x2={78} y2={80} c={K.b} />
      <T x={190} y={200} s={11.5} c={K.dim}>
        מודדים ← משווים ← מתקנים, עשרות פעמים בשנייה
      </T>
    </Svg>
  );
}

export function LensRays() {
  const ax = 110;
  const lx = 180;
  return (
    <Svg h={220}>
      <line x1={10} y1={ax} x2={350} y2={ax} stroke={K.line} />
      <ellipse cx={lx} cy={ax} rx={8} ry={74} fill={tc("rgba(2,132,199,.18)")} stroke={K.w} strokeWidth={2} />
      <circle cx={lx - 60} cy={ax} r={4} fill={K.c} />
      <circle cx={lx + 60} cy={ax} r={4} fill={K.c} />
      <T x={lx - 60} y={ax + 20} s={11} c={K.c} b>
        F
      </T>
      <T x={lx + 60} y={ax + 20} s={11} c={K.c} b>
        F′
      </T>
      {/* object at 2f-ish: x = lx-100, height 40 */}
      <Arrow x1={80} y1={ax} x2={80} y2={ax - 40} c={K.g} w={3} />
      {/* parallel ray */}
      <Wire d={`M80 ${ax - 40} H${lx} L${lx + 150} ${ax - 40 + (40 / 60) * 150}`} c={K.d} w={1.8} />
      {/* centre ray */}
      <Wire d={`M80 ${ax - 40} L${lx + 150} ${ax - 40 + (40 / 100) * 250}`} c={K.a} w={1.8} />
      {/* focal ray */}
      <Wire d={`M80 ${ax - 40} L${lx} ${ax + 40 * (60 / 40) - 0}`} c={K.e} w={1.8} />
      <Wire d={`M${lx} ${ax + 60} H${lx + 150}`} c={K.e} w={1.8} />
      {/* image at di = 1/(1/60 - 1/100) = 150 → x = lx + 150, height −60 */}
      <Arrow x1={lx + 150} y1={ax} x2={lx + 150} y2={ax + 60} c={K.b} w={3} />
      <T x={80} y={ax - 50} s={11} c={K.g} b>
        עצם
      </T>
      <T x={lx + 150} y={ax + 80} s={11} c={K.b} a="right" b>
        תמונה הפוכה
      </T>
    </Svg>
  );
}

export function BandCompare() {
  const col = (x: number, title: string, gap: number, overlap = false) => {
    const top = 40;
    const vTop = overlap ? 100 : 120 + gap / 2;
    const cBot = overlap ? 110 : 120 - gap / 2;
    return (
      <g>
        <rect x={x} y={top} width={80} height={cBot - top} rx={4} fill={tc("rgba(59,91,219,.25)")} stroke={K.a} />
        <rect x={x} y={vTop} width={80} height={190 - vTop} rx={4} fill={tc("rgba(225,29,72,.35)")} stroke={K.d} />
        {!overlap && (
          <>
            <Arrow x1={x + 92} y1={cBot} x2={x + 92} y2={vTop} c={K.c} w={1.3} both head={5} />
            <T x={x + 40} y={(cBot + vTop) / 2 + 4} s={10.5} c={K.c} b>
              E_g
            </T>
          </>
        )}
        <T x={x + 40} y={212} s={12} b>
          {title}
        </T>
      </g>
    );
  };
  return (
    <Svg h={230}>
      {col(10, "מתכת", 0, true)}
      {col(130, "מוליך למחצה", 26)}
      {col(250, "מבודד", 90)}
      <T x={180} y={24} s={11} c={K.dim}>
        כחול: פס ההולכה · אדום: פס הערכיות (מלא)
      </T>
    </Svg>
  );
}
