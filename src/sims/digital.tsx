import { useMemo, useState } from "react";
import { Stat } from "./ui";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------------------
// 4-bit ripple-carry adder
// ---------------------------------------------------------------------------
export function LogicSim() {
  // index = bit position (0 = LSB)
  const [A, setA] = useState([0, 1, 1, 0]);
  const [B, setB] = useState([1, 1, 1, 0]);
  const [sel, setSel] = useState(0);

  const carry = [0];
  const S: number[] = [];
  for (let i = 0; i < 4; i++) {
    const x = A[i] ^ B[i];
    S.push(x ^ carry[i]);
    carry.push((A[i] & B[i]) | (carry[i] & x));
  }
  const val = (bits: number[]) => bits.reduce((acc, b, i) => acc + (b << i), 0);
  const signed = (v: number) => (v >= 8 ? v - 16 : v);
  const a = val(A);
  const b = val(B);
  const s = val(S);
  const overflow = carry[4] !== carry[3];
  const flip = (arr: number[], set: (v: number[]) => void, i: number) => set(arr.map((v, j) => (j === i ? 1 - v : v)));

  const x = A[sel] ^ B[sel];
  const order = [3, 2, 1, 0];

  return (
    <div className="sim">
      <div className="adder" dir="ltr">
        <div className="adder-col label-col">
          <span>A</span>
          <span>B</span>
          <span className="fa-row">נשא</span>
          <span>S</span>
        </div>
        <div className="adder-col carry-col">
          <span />
          <span />
          <span className={"carry fa-row " + (carry[4] ? "on" : "")}>{carry[4]}</span>
          <span />
        </div>
        {order.map((i) => (
          <div key={i} className="adder-group">
            <div className={"adder-col " + (sel === i ? "sel" : "")}>
              <button type="button" className={"bit " + (A[i] ? "on" : "")} onClick={() => flip(A, setA, i)}>
                {A[i]}
              </button>
              <button type="button" className={"bit " + (B[i] ? "on" : "")} onClick={() => flip(B, setB, i)}>
                {B[i]}
              </button>
              <button type="button" className="fa fa-row" onClick={() => setSel(i)}>
                FA<sub>{i}</sub>
              </button>
              <span className={"bit out " + (S[i] ? "on" : "")}>{S[i]}</span>
            </div>
            <div className="adder-col carry-col">
              <span />
              <span />
              <span className={"carry fa-row " + (carry[i] ? "on" : "")}>←{carry[i]}</span>
              <span />
            </div>
          </div>
        ))}
      </div>
      <p className="sim-note">לחיצה על ביט הופכת אותו. לחיצה על FA מציגה את החישוב הפנימי של אותה דרגה. הנשא מתגלגל מימין (LSB) לשמאל.</p>

      <div className="fa-detail" dir="ltr">
        <b>
          FA<sub>{sel}</sub>
        </b>
        <span>A={A[sel]}</span>
        <span>B={B[sel]}</span>
        <span>Cin={carry[sel]}</span>
        <span className="sep">→</span>
        <span>A⊕B={x}</span>
        <span className="res">S = A⊕B⊕Cin = {S[sel]}</span>
        <span>A·B={A[sel] & B[sel]}</span>
        <span>Cin·(A⊕B)={carry[sel] & x}</span>
        <span className="res">Cout = {carry[sel + 1]}</span>
      </div>

      <div className="readouts">
        <Stat k="ללא סימן (unsigned)" v={`${a} + ${b} = ${s}${carry[4] ? " (+16 בנשא)" : ""}`} tone={carry[4] ? "warn" : undefined} />
        <Stat
          k="משלים ל-2 (signed)"
          v={`${signed(a)} + ${signed(b)} = ${signed(s)}`.replace(/-/g, "−")}
          tone={overflow ? "bad" : "good"}
        />
        <Stat k="גלישה (overflow)" v={overflow ? "כן — התוצאה שגויה" : "לא"} tone={overflow ? "bad" : "good"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Moore FSM — detects the sequence 1,0,1 (with overlap)
// ---------------------------------------------------------------------------
const NEXT: Record<number, [number, number]> = { 0: [0, 1], 1: [2, 1], 2: [0, 3], 3: [2, 1] };
const NODES = [
  { x: 70, y: 135, name: "S0", sub: "כלום" },
  { x: 210, y: 135, name: "S1", sub: "ראיתי 1" },
  { x: 350, y: 135, name: "S2", sub: "ראיתי 10" },
  { x: 490, y: 135, name: "S3", sub: "101 ✓" },
];
const EDGES: { from: number; inp: number; d: string; lx: number; ly: number }[] = [
  { from: 0, inp: 1, d: "M 102 135 L 172 135", lx: 137, ly: 126 },
  { from: 1, inp: 0, d: "M 242 135 L 312 135", lx: 277, ly: 126 },
  { from: 2, inp: 1, d: "M 381 124 L 453 124", lx: 417, ly: 115 },
  { from: 3, inp: 0, d: "M 462 150 Q 420 178 380 152", lx: 420, ly: 182 },
  { from: 0, inp: 0, d: "M 56 106 C 34 56, 106 56, 86 104", lx: 70, ly: 58 },
  { from: 1, inp: 1, d: "M 196 106 C 174 56, 246 56, 226 104", lx: 210, ly: 58 },
  { from: 2, inp: 0, d: "M 334 163 Q 210 246 88 164", lx: 210, ly: 222 },
  { from: 3, inp: 1, d: "M 474 107 Q 350 14 238 109", lx: 350, ly: 50 },
];

export function FsmSim() {
  const [state, setState] = useState(0);
  const [hist, setHist] = useState<{ inp: number; from: number; to: number }[]>([]);
  const [hits, setHits] = useState(0); // counted separately: the tape only keeps the last 24 inputs
  const last = hist[hist.length - 1];

  const step = (inp: number) => {
    const to = NEXT[state][inp];
    setHist((hh) => [...hh, { inp, from: state, to }].slice(-24));
    if (to === 3) setHits((n) => n + 1);
    setState(to);
  };
  const reset = () => {
    setState(0);
    setHist([]);
    setHits(0);
  };

  return (
    <div className="sim">
      <svg viewBox="0 0 560 260" className="fsm" style={{ direction: "ltr" }}>
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill={tc("#64748b")} />
          </marker>
        </defs>
        {EDGES.map((e) => {
          const active = !!last && last.from === e.from && last.inp === e.inp;
          return (
            <g key={`${e.from}-${e.inp}`} className={active ? "edge on" : "edge"}>
              <path d={e.d} fill="none" markerEnd="url(#arr)" />
              <text x={e.lx} y={e.ly} textAnchor="middle">
                {e.inp}
              </text>
            </g>
          );
        })}
        {NODES.map((n, i) => (
          <g key={n.name} className={"node" + (state === i ? " on" : "") + (i === 3 ? " accept" : "")}>
            <circle cx={n.x} cy={n.y} r={30} />
            <text x={n.x} y={n.y - 3} textAnchor="middle" className="nm">
              {n.name}
            </text>
            <text x={n.x} y={n.y + 13} textAnchor="middle" className="out">
              Z={i === 3 ? 1 : 0}
            </text>
            <text x={n.x} y={n.y + 50} textAnchor="middle" className="sub">
              {n.sub}
            </text>
          </g>
        ))}
      </svg>

      <div className="sim-row">
        <button type="button" className="btn primary" onClick={() => step(0)}>
          קלט 0 + שעון ⏱
        </button>
        <button type="button" className="btn primary" onClick={() => step(1)}>
          קלט 1 + שעון ⏱
        </button>
        <button type="button" className="btn" onClick={reset}>
          איפוס
        </button>
      </div>

      <div className="tape" dir="ltr">
        <div>
          <span className="tape-l">in</span>
          {hist.map((x, i) => (
            <b key={i}>{x.inp}</b>
          ))}
        </div>
        <div>
          <span className="tape-l">Z</span>
          {hist.map((x, i) => (
            <b key={i} className={x.to === 3 ? "hit" : ""}>
              {x.to === 3 ? 1 : 0}
            </b>
          ))}
        </div>
      </div>

      <div className="readouts">
        <Stat k="מצב נוכחי" v={`${NODES[state].name} (קידוד ${state.toString(2).padStart(2, "0")})`} />
        <Stat k="יציאה Z" v={state === 3 ? "1 — זוהה 101" : "0"} tone={state === 3 ? "good" : undefined} />
        <Stat k="פליפ-פלופים דרושים" v="⌈log₂4⌉ = 2" />
        <Stat k="זיהויים עד כה" v={hits} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Binary search tree
// ---------------------------------------------------------------------------
interface Node {
  v: number;
  l: Node | null;
  r: Node | null;
  x: number;
  depth: number;
}

function build(vals: number[]): { root: Node | null; nodes: Node[]; height: number } {
  let root: Node | null = null;
  for (const v of vals) {
    const node: Node = { v, l: null, r: null, x: 0, depth: 0 };
    if (!root) {
      root = node;
      continue;
    }
    let cur = root;
    for (;;) {
      node.depth++;
      if (v < cur.v) {
        if (!cur.l) {
          cur.l = node;
          break;
        }
        cur = cur.l;
      } else {
        if (!cur.r) {
          cur.r = node;
          break;
        }
        cur = cur.r;
      }
    }
  }
  const nodes: Node[] = [];
  const walk = (n: Node | null) => {
    if (!n) return;
    walk(n.l);
    n.x = nodes.length;
    nodes.push(n);
    walk(n.r);
  };
  walk(root);
  const height = nodes.reduce((m, n) => Math.max(m, n.depth + 1), 0);
  return { root, nodes, height };
}

export function BstSim() {
  const [vals, setVals] = useState<number[]>([50, 30, 70, 20, 40, 60, 80]);
  const [input, setInput] = useState("");
  const [target, setTarget] = useState<number | null>(null);
  const { root, nodes, height } = useMemo(() => build(vals), [vals]);

  const path: number[] = [];
  let found = false;
  if (target !== null) {
    let cur = root;
    while (cur) {
      path.push(cur.v);
      if (cur.v === target) {
        found = true;
        break;
      }
      cur = target < cur.v ? cur.l : cur.r;
    }
  }

  const parsed = Number(input);
  const valid = input.trim() !== "" && Number.isInteger(parsed) && parsed >= 0 && parsed <= 999;
  const add = () => {
    if (!valid || vals.includes(parsed) || vals.length >= 15) return;
    setVals([...vals, parsed]);
    setInput("");
    setTarget(null);
  };
  const preset = (list: number[]) => {
    setVals(list);
    setTarget(null);
  };
  const random = () => {
    const set = new Set<number>();
    while (set.size < 10) set.add(1 + Math.floor(Math.random() * 99));
    preset([...set]);
  };

  const DX = 44;
  const DY = 54;
  const W = Math.max(nodes.length, 7) * DX + 30;
  const H = Math.max(height, 3) * DY + 24;
  const px = (n: Node) => 15 + DX / 2 + n.x * DX;
  const py = (n: Node) => 30 + n.depth * DY;
  const n = vals.length;
  const idealH = n ? Math.floor(Math.log2(n)) + 1 : 0;

  return (
    <div className="sim">
      <div className="tree-wrap" dir="ltr">
        <svg viewBox={`0 0 ${W} ${H}`} className="tree" style={{ maxHeight: 400, direction: "ltr" }}>
          {nodes.map((nd) =>
            [nd.l, nd.r].map(
              (ch) =>
                ch && (
                  <line
                    key={`${nd.v}-${ch.v}`}
                    x1={px(nd)}
                    y1={py(nd)}
                    x2={px(ch)}
                    y2={py(ch)}
                    className={path.includes(nd.v) && path.includes(ch.v) ? "on" : ""}
                  />
                ),
            ),
          )}
          {nodes.map((nd) => (
            <g key={nd.v} className={"tn" + (path.includes(nd.v) ? " on" : "") + (found && nd.v === target ? " hit" : "")}>
              <circle cx={px(nd)} cy={py(nd)} r={17} />
              <text x={px(nd)} y={py(nd) + 4.5} textAnchor="middle">
                {nd.v}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="sim-row">
        <input
          className="num-in"
          inputMode="numeric"
          placeholder="מספר 0–999"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
        <button type="button" className="btn primary" disabled={!valid || vals.includes(parsed) || vals.length >= 15} onClick={add}>
          הכנס
        </button>
        <button type="button" className="btn" disabled={!valid} onClick={() => setTarget(parsed)}>
          חפש
        </button>
      </div>
      <div className="sim-row">
        <button type="button" className="btn" onClick={() => preset([1, 2, 3, 4, 5, 6, 7])}>
          הכנסה ממוינת 1…7
        </button>
        <button type="button" className="btn" onClick={() => preset([4, 2, 6, 1, 3, 5, 7])}>
          אותם מספרים, סדר ״טוב״
        </button>
        <button type="button" className="btn" onClick={random}>
          10 אקראיים
        </button>
        <button type="button" className="btn" onClick={() => preset([])}>
          נקה
        </button>
      </div>

      <div className="readouts">
        <Stat k="מספר איברים `n`" v={n} />
        <Stat k="גובה העץ" v={height} tone={height > idealH + 2 ? "bad" : "good"} />
        <Stat k="גובה מינימלי אפשרי `⌊log₂n⌋+1`" v={idealH} />
        <Stat
          k="חיפוש אחרון"
          v={target === null ? "—" : `${path.length} השוואות · ${found ? "נמצא" : "לא קיים"}`}
          tone={target === null ? undefined : found ? "good" : "warn"}
        />
      </div>
    </div>
  );
}
