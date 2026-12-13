import type { ReactElement } from "react";
import { Arrow, Box, K, Svg, T, Wire, plot } from "./kit";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------- filters
export function FirBlock() {
  const xs = [60, 140, 220, 300];
  return (
    <Svg h={220}>
      <T x={20} y={52} s={11} c={K.a} a="left" b>
        x[n]
      </T>
      <Wire d="M20 60 H330" />
      {xs.slice(0, 3).map((x, i) => (
        <Box key={i} x={x + 22} y={46} w={36} h={28} c={K.e} label="z⁻¹" s={11} />
      ))}
      {xs.map((x, i) => (
        <g key={i}>
          <Wire d={`M${x} 60 V100`} />
          <circle cx={x} cy={114} r={14} fill={K.panel} stroke={K.c} strokeWidth={1.6} />
          <T x={x} y={118} s={11} c={K.c} b>
            {`b${"₀₁₂₃"[i]}`}
          </T>
          <Arrow x1={x} y1={128} x2={x} y2={160} />
        </g>
      ))}
      <Wire d="M40 174 H320" c={K.g} w={2.4} />
      <rect x={40} y={162} width={280} height={24} rx={8} fill={tc("rgba(22,163,74,.1)")} stroke={K.g} />
      <T x={180} y={179} s={12} c={K.g} b>
        Σ
      </T>
      <Arrow x1={320} y1={174} x2={350} y2={174} c={K.g} />
      <T x={340} y={204} s={11} c={K.g} a="right" b>
        y[n]
      </T>
      <T x={180} y={22} s={10.5} c={K.dim}>
        שרשרת השהיות: כל תיבה = דגימה אחת אחורה
      </T>
    </Svg>
  );
}

export function ZPlane() {
  const cx = 110;
  const cy = 115;
  const R = 80;
  const ang = 0.6;
  const pr = 0.85;
  const H = (w: number) => {
    const zr = Math.cos(w);
    const zi = Math.sin(w);
    const num = Math.hypot(zr - Math.cos(2.3), zi - Math.sin(2.3)) * Math.hypot(zr - Math.cos(2.3), zi + Math.sin(2.3));
    const den = Math.hypot(zr - pr * Math.cos(ang), zi - pr * Math.sin(ang)) * Math.hypot(zr - pr * Math.cos(ang), zi + pr * Math.sin(ang));
    return num / den;
  };
  return (
    <Svg h={240}>
      <line x1={cx - R - 16} y1={cy} x2={cx + R + 16} y2={cy} stroke={K.line} />
      <line x1={cx} y1={cy - R - 16} x2={cx} y2={cy + R + 16} stroke={K.line} />
      <circle cx={cx} cy={cy} r={R} fill="none" stroke={K.a} strokeWidth={1.8} />
      {[1, -1].map((s) => (
        <g key={s}>
          <g transform={`translate(${cx + pr * R * Math.cos(ang)} ${cy - s * pr * R * Math.sin(ang)})`}>
            <line x1={-6} y1={-6} x2={6} y2={6} stroke={K.d} strokeWidth={2.6} />
            <line x1={6} y1={-6} x2={-6} y2={6} stroke={K.d} strokeWidth={2.6} />
          </g>
          <circle cx={cx + R * Math.cos(2.3)} cy={cy - s * R * Math.sin(2.3)} r={6} fill="none" stroke={K.b} strokeWidth={2.4} />
        </g>
      ))}
      <T x={cx + R + 4} y={cy + 16} s={10} c={K.dim} a="left">
        ω = 0
      </T>
      <T x={cx - R - 4} y={cy + 16} s={10} c={K.dim} a="right">
        ω = π
      </T>
      <T x={cx + 70} y={cy - 70} s={10.5} c={K.d} a="left" b>
        קוטב
      </T>
      <T x={cx - 76} y={cy - 64} s={10.5} c={K.b} a="right" b>
        אפס
      </T>
      {/* magnitude response */}
      <line x1={220} y1={200} x2={350} y2={200} stroke={K.line} />
      <line x1={220} y1={60} x2={220} y2={200} stroke={K.line} />
      <path d={plot(220, 200, 130, (u) => Math.min(130, 18 * H(u * Math.PI)))} fill="none" stroke={K.c} strokeWidth={2.2} />
      <T x={285} y={50} s={10.5} c={K.c} b>
        |H| לאורך המעגל
      </T>
      <T x={222} y={216} s={10} c={K.dim} a="left">
        0
      </T>
      <T x={350} y={216} s={10} c={K.dim} a="right">
        π (נייקוויסט)
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- graphs
const GN: [string, number, number][] = [
  ["A", 40, 60],
  ["B", 120, 30],
  ["C", 110, 120],
  ["D", 190, 80],
];
const GE: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [1, 2],
];
export function GraphRep() {
  const M = [
    [0, 1, 1, 0],
    [1, 0, 1, 1],
    [1, 1, 0, 1],
    [0, 1, 1, 0],
  ];
  return (
    <Svg h={230}>
      {GE.map(([a, b], i) => (
        <line key={i} x1={GN[a][1]} y1={GN[a][2]} x2={GN[b][1]} y2={GN[b][2]} stroke={K.line} strokeWidth={2} />
      ))}
      {GN.map(([n, x, y]) => (
        <g key={n}>
          <circle cx={x} cy={y} r={14} fill={K.panel} stroke={K.a} strokeWidth={2} />
          <T x={x} y={y + 5} s={13} c={K.a} b>
            {n}
          </T>
        </g>
      ))}
      {/* matrix */}
      {M.map((row, i) =>
        row.map((v, j) => (
          <g key={`${i}${j}`}>
            <rect x={240 + j * 26} y={30 + i * 26} width={24} height={24} rx={4} fill={v ? tc("rgba(59,91,219,.3)") : K.panel} />
            <T x={252 + j * 26} y={47 + i * 26} s={11} c={v ? K.text : K.dim}>
              {String(v)}
            </T>
          </g>
        )),
      )}
      {"ABCD".split("").map((n, i) => (
        <g key={n}>
          <T x={252 + i * 26} y={22} s={10} c={K.dim}>
            {n}
          </T>
          <T x={232} y={47 + i * 26} s={10} c={K.dim} a="right">
            {n}
          </T>
        </g>
      ))}
      {/* lists */}
      {["A: B, C", "B: A, C, D", "C: A, B, D", "D: B, C"].map((l, i) => (
        <T key={l} x={30} y={160 + i * 18} s={11} c={K.b} a="left">
          {l}
        </T>
      ))}
      <T x={280} y={150} s={10.5} c={K.a} b>
        מטריצה: V²
      </T>
      <T x={180} y={206} s={10.5} c={K.b} b>
        רשימות: V + E
      </T>
    </Svg>
  );
}

export function BfsLayers() {
  const layers = [[180], [110, 250], [60, 150, 210, 300], [40, 100, 180, 260, 330]];
  const ys = [36, 90, 146, 202];
  const cols = [K.c, K.a, K.b, K.e];
  const out: ReactElement[] = [];
  layers.forEach((xs, l) => {
    if (l > 0)
      xs.forEach((x, i) => {
        const parent = layers[l - 1][Math.min(layers[l - 1].length - 1, Math.floor((i * layers[l - 1].length) / xs.length))];
        out.push(<line key={`e${l}${i}`} x1={parent} y1={ys[l - 1]} x2={x} y2={ys[l]} stroke={K.line} strokeWidth={1.6} />);
      });
  });
  layers.forEach((xs, l) =>
    xs.forEach((x, i) =>
      out.push(
        <g key={`n${l}${i}`}>
          <circle cx={x} cy={ys[l]} r={12} fill={K.panel} stroke={cols[l]} strokeWidth={2.2} />
          <T x={x} y={ys[l] + 4} s={11} c={cols[l]} b>
            {String(l)}
          </T>
        </g>,
      ),
    ),
  );
  return (
    <Svg h={230}>
      {ys.map((y, l) => (
        <rect key={l} x={8} y={y - 18} width={344} height={36} rx={10} fill={l % 2 ? tc("rgba(15,23,42,.025)") : "none"} />
      ))}
      {out}
      <T x={350} y={40} s={10} c={K.dim} a="right">
        מקור
      </T>
      <T x={14} y={228} s={10} c={K.dim} a="left">
        המספר = המרחק בקשתות
      </T>
    </Svg>
  );
}

export function DijkstraFig() {
  const N: [string, number, number, string, boolean][] = [
    ["A", 40, 110, "0", true],
    ["C", 150, 180, "1", true],
    ["B", 150, 40, "3", true],
    ["D", 280, 110, "4", false],
  ];
  const E: [number, number, number, boolean][] = [
    [0, 2, 4, false],
    [0, 1, 1, true],
    [1, 2, 2, true],
    [2, 3, 1, true],
    [1, 3, 5, false],
  ];
  return (
    <Svg h={230}>
      {E.map(([a, b, w, on], i) => {
        const [, x1, y1] = N[a];
        const [, x2, y2] = N[b];
        return (
          <g key={i}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={on ? K.c : K.line} strokeWidth={on ? 3 : 1.6} />
            <rect x={(x1 + x2) / 2 - 10} y={(y1 + y2) / 2 - 10} width={20} height={18} rx={4} fill={K.dark} />
            <T x={(x1 + x2) / 2} y={(y1 + y2) / 2 + 4} s={11} c={on ? K.c : K.dim} b>
              {String(w)}
            </T>
          </g>
        );
      })}
      {N.map(([n, x, y, d, done]) => (
        <g key={n}>
          <circle cx={x} cy={y} r={18} fill={done ? tc("rgba(22,163,74,.2)") : K.panel} stroke={done ? K.g : K.a} strokeWidth={2.2} />
          <T x={x} y={y + 5} s={13} b>
            {n}
          </T>
          <T x={x} y={y - 24} s={11} c={K.g} b>
            {`d = ${d}`}
          </T>
        </g>
      ))}
      <T x={180} y={222} s={10.5} c={K.dim}>
        המסלול המודגש: 3 קשתות, אורך 4 — קצר מ-A→B→D (‏5)
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- DP
export function FibTree() {
  const cols: Record<number, string> = { 5: K.text, 4: K.a, 3: K.c, 2: K.b, 1: K.dim, 0: K.dim };
  const nodes: ReactElement[] = [];
  const edges: ReactElement[] = [];
  let k = 0;
  const walk = (n: number, x: number, y: number, span: number) => {
    const id = k++;
    if (n >= 2 && y < 200) {
      const kids: [number, number][] = [
        [n - 1, x - span],
        [n - 2, x + span],
      ];
      kids.forEach(([m, cx]) => {
        edges.push(<line key={`e${id}${m}${cx}`} x1={x} y1={y} x2={cx} y2={y + 46} stroke={K.line} strokeWidth={1.2} />);
        walk(m, cx, y + 46, span / 2);
      });
    }
    nodes.push(
      <g key={`n${id}`}>
        <rect x={x - 15} y={y - 11} width={30} height={20} rx={6} fill={K.panel} stroke={cols[n]} strokeWidth={n === 3 || n === 2 ? 2.2 : 1.3} />
        <T x={x} y={y + 4} s={10} c={cols[n]} b>
          {`F${n}`}
        </T>
      </g>,
    );
  };
  walk(5, 180, 20, 84);
  return (
    <Svg h={240}>
      {edges}
      {nodes}
      <T x={350} y={234} s={10.5} c={K.c} a="right">
        F3 מחושב פעמיים, F2 שלוש פעמים
      </T>
    </Svg>
  );
}

export function DpTable() {
  const W = 5;
  const items: [number, number][] = [
    [2, 3],
    [3, 4],
    [4, 5],
  ];
  const V: number[][] = [Array(W + 1).fill(0)];
  items.forEach(([w, v], i) => {
    V.push(Array.from({ length: W + 1 }, (_, c) => Math.max(V[i][c], c >= w ? V[i][c - w] + v : 0)));
  });
  const x0 = 80;
  const y0 = 40;
  const cw = 40;
  const ch = 32;
  return (
    <Svg h={230}>
      {Array.from({ length: W + 1 }, (_, c) => (
        <T key={c} x={x0 + c * cw + cw / 2} y={y0 - 10} s={10.5} c={K.dim}>
          {String(c)}
        </T>
      ))}
      {V.map((row, r) => (
        <g key={r}>
          <T x={x0 - 8} y={y0 + r * ch + 21} s={10} c={K.dim} a="right">
            {r === 0 ? "—" : `(${items[r - 1][0]},${items[r - 1][1]})`}
          </T>
          {row.map((v, c) => {
            const hot = r === 2 && c === 5;
            const src = (r === 1 && c === 5) || (r === 1 && c === 2);
            return (
              <g key={c}>
                <rect
                  x={x0 + c * cw}
                  y={y0 + r * ch}
                  width={cw - 3}
                  height={ch - 3}
                  rx={5}
                  fill={hot ? tc("rgba(217,119,6,.3)") : src ? tc("rgba(59,91,219,.25)") : K.panel}
                  stroke={hot ? K.c : src ? K.a : "none"}
                />
                <T x={x0 + c * cw + cw / 2 - 1} y={y0 + r * ch + 20} s={12} c={hot ? K.c : K.text} b={hot}>
                  {String(v)}
                </T>
              </g>
            );
          })}
        </g>
      ))}
      <T x={x0 + 3 * cw} y={y0 - 26} s={10.5} c={K.dim}>
        קיבולת w
      </T>
      <T x={180} y={y0 + 4 * ch + 22} s={10.5} c={K.c}>
        V[2][5] = max(V[1][5], V[1][2] + 4) = max(3, 7) = 7
      </T>
    </Svg>
  );
}

// ---------------------------------------------------------------- CPU
export function Datapath() {
  return (
    <Svg h={220}>
      <Box x={10} y={80} w={46} h={40} c={K.c} label="PC" s={12} />
      <Arrow x1={56} y1={100} x2={74} y2={100} />
      <Box x={74} y={70} w={66} h={60} c={K.a} label="זיכרון" sub="פקודות" s={12} />
      <Arrow x1={140} y1={100} x2={158} y2={100} />
      <Box x={158} y={80} w={50} h={40} c={K.e} label="פענוח" s={11} />
      <Arrow x1={208} y1={100} x2={224} y2={100} />
      <Box x={224} y={70} w={54} h={60} c={K.b} label="אוגרים" s={11} />
      <Arrow x1={278} y1={100} x2={294} y2={100} />
      <path d="M294 70 L340 86 L340 114 L294 130 L294 108 L302 100 L294 92 Z" fill={K.panel} stroke={K.g} strokeWidth={1.6} />
      <T x={320} y={104} s={11} c={K.g} b>
        ALU
      </T>
      <Wire d="M340 100 H352 V170 H251 V130" c={K.g} dash="5 3" />
      <T x={300} y={186} s={10} c={K.g}>
        כתיבה חזרה
      </T>
      <Wire d="M33 80 V40 H120 V54" c={K.c} dash="4 3" />
      <T x={78} y={34} s={10} c={K.c}>
        PC ← PC + 4
      </T>
      <T x={180} y={214} s={10.5} c={K.dim}>
        Fetch → Decode → Execute → Write-back
      </T>
    </Svg>
  );
}

export function PipelineFig() {
  const st = ["IF", "ID", "EX", "MEM", "WB"];
  const cols = [K.c, K.e, K.g, K.b, K.a];
  return (
    <Svg h={220}>
      {Array.from({ length: 9 }, (_, c) => (
        <T key={c} x={86 + c * 30} y={20} s={10} c={K.dim}>
          {String(c + 1)}
        </T>
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <g key={i}>
          <T x={60} y={46 + i * 34} s={10.5} c={K.dim} a="right">
            {`פקודה ${i + 1}`}
          </T>
          {st.map((s, k) => (
            <g key={s}>
              <rect x={72 + (i + k) * 30} y={30 + i * 34} width={28} height={24} rx={5} fill={cols[k]} opacity={0.3} stroke={cols[k]} />
              <T x={86 + (i + k) * 30} y={46 + i * 34} s={9} c={K.text} b>
                {s}
              </T>
            </g>
          ))}
        </g>
      ))}
      <rect x={70 + 4 * 30} y={26} width={32} height={176} rx={6} fill="none" stroke={K.text} strokeDasharray="4 3" />
      <T x={206} y={216} s={10.5} c={K.text}>
        במחזור 5: כל השלבים עסוקים
      </T>
    </Svg>
  );
}

export function CacheHierarchy() {
  const lv: [string, string, string, string][] = [
    ["אוגרים", "~0.3ns", "~1KB", K.g],
    ["L1", "~1ns", "64KB", K.b],
    ["L2", "~4ns", "1MB", K.a],
    ["L3", "~15ns", "32MB", K.e],
    ["DRAM", "~80ns", "16GB", K.c],
    ["SSD", "~50µs", "1TB", K.d],
  ];
  return (
    <Svg h={240}>
      {lv.map(([n, t, s, c], i) => {
        const w = 70 + i * 46;
        const x = 180 - w / 2;
        return (
          <g key={n}>
            <rect x={x} y={12 + i * 36} width={w} height={30} rx={6} fill={c} opacity={0.22} stroke={c} />
            <T x={180} y={32 + i * 36} s={11.5} c={K.text} b>
              {n}
            </T>
            <T x={x - 8} y={32 + i * 36} s={10} c={K.dim} a="right">
              {t}
            </T>
            <T x={x + w + 8} y={32 + i * 36} s={10} c={K.dim} a="left">
              {s}
            </T>
          </g>
        );
      })}
    </Svg>
  );
}

// ---------------------------------------------------------------- memory
function Inv({ x, y, flip }: { x: number; y: number; flip?: boolean }) {
  const d = flip ? -1 : 1;
  return (
    <g>
      <path d={`M${x} ${y - 14} L${x + 26 * d} ${y} L${x} ${y + 14} Z`} fill={K.panel} stroke={K.a} strokeWidth={1.8} />
      <circle cx={x + 30 * d} cy={y} r={4} fill={K.panel} stroke={K.a} strokeWidth={1.8} />
    </g>
  );
}
export function SramCell() {
  return (
    <Svg h={220}>
      <Inv x={150} y={80} />
      <Inv x={210} y={140} flip />
      <Wire d="M184 80 H230 V140 H214" />
      <Wire d="M176 140 H130 V80 H150" />
      <Wire d="M40 20 V200 M320 20 V200" c={K.b} w={2.4} />
      <T x={40} y={214} s={10.5} c={K.b} b>
        BL
      </T>
      <T x={320} y={214} s={10.5} c={K.b} b>
        BL̄
      </T>
      <Wire d="M20 40 H340" c={K.c} w={2.4} />
      <T x={340} y={32} s={10.5} c={K.c} a="right" b>
        קו מילה (WL)
      </T>
      {[
        [80, 80, "M40 80 H70 M90 80 H130"],
        [280, 140, "M230 140 H270 M290 140 H320"],
      ].map(([x, y, d]) => (
        <g key={x as number}>
          <Wire d={d as string} />
          <rect x={(x as number) - 10} y={(y as number) - 10} width={20} height={20} rx={3} fill={K.panel} stroke={K.c} />
          <Wire d={`M${x} 40 V${(y as number) - 10}`} c={K.c} dash="3 3" />
        </g>
      ))}
      <T x={180} y={186} s={10.5} c={K.a}>
        שני מהפכים נועלים זה את זה ⇒ 4 טרנזיסטורים
      </T>
      <T x={180} y={202} s={10.5} c={K.c}>
        + 2 טרנזיסטורי גישה = 6T
      </T>
    </Svg>
  );
}

export function DramCell() {
  return (
    <Svg h={220}>
      <Wire d="M60 20 V200" c={K.b} w={2.4} />
      <T x={60} y={214} s={10.5} c={K.b} b>
        קו ביט
      </T>
      <Wire d="M20 60 H260" c={K.c} w={2.4} />
      <T x={260} y={52} s={10.5} c={K.c} a="right" b>
        קו מילה
      </T>
      <Wire d="M60 110 H110" />
      <rect x={110} y={98} width={40} height={24} rx={4} fill={K.panel} stroke={K.c} />
      <Wire d="M130 60 V98" c={K.c} dash="3 3" />
      <Wire d="M150 110 H200 V128" />
      <Wire d="M182 128 H218 M182 140 H218" c={K.w} w={3.2} />
      <Wire d="M200 140 V170 M188 170 H212" />
      {Array.from({ length: 6 }, (_, i) => (
        <circle key={i} cx={188 + (i % 3) * 12} cy={122 - Math.floor(i / 3) * 6} r={2.5} fill={K.g} />
      ))}
      <path d="M226 136 q12 6 8 20" fill="none" stroke={K.d} strokeWidth={1.6} strokeDasharray="3 3" />
      <T x={246} y={164} s={10.5} c={K.d} a="left">
        זליגה
      </T>
      <T x={230} y={126} s={10.5} c={K.w} a="left" b>
        C ≈ 20fF
      </T>
      <T x={200} y={204} s={10.5} c={K.dim}>
        טרנזיסטור אחד + קבל אחד
      </T>
    </Svg>
  );
}

export function FlashCell() {
  return (
    <Svg h={220}>
      <rect x={40} y={150} width={280} height={50} fill={tc("rgba(225,29,72,.12)")} stroke={K.d} />
      <rect x={60} y={140} width={60} height={30} fill={tc("rgba(59,91,219,.35)")} />
      <rect x={240} y={140} width={60} height={30} fill={tc("rgba(59,91,219,.35)")} />
      <rect x={120} y={124} width={120} height={16} fill={tc("rgba(71,85,105,.18)")} />
      <rect x={128} y={96} width={104} height={22} rx={3} fill={tc("rgba(22,163,74,.25)")} stroke={K.g} />
      <rect x={120} y={80} width={120} height={14} fill={tc("rgba(71,85,105,.18)")} />
      <rect x={128} y={52} width={104} height={24} rx={3} fill={tc("rgba(217,119,6,.35)")} stroke={K.c} />
      {Array.from({ length: 8 }, (_, i) => (
        <circle key={i} cx={140 + i * 12} cy={107} r={3} fill={K.g} />
      ))}
      <T x={180} y={70} s={11} c={K.c} b>
        שער בקרה
      </T>
      <T x={250} y={112} s={10.5} c={K.g} a="left" b>
        שער צף (כלוא)
      </T>
      <T x={90} y={160} s={10.5} c={K.text} b>
        S
      </T>
      <T x={270} y={160} s={10.5} c={K.text} b>
        D
      </T>
      <Arrow x1={160} y1={150} x2={160} y2={120} c={K.w} w={1.6} head={6} />
      <T x={152} y={186} s={10} c={K.w} a="right">
        מנהור (~20V)
      </T>
      <T x={180} y={216} s={10.5} c={K.dim}>
        המטען הכלוא מזיז את מתח הסף ⇒ 0 או 1
      </T>
    </Svg>
  );
}
