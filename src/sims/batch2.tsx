import { useMemo, useState } from "react";
import { C, curve, dot, frame, hline, mapX, mapY, text, useCanvas, useTime, vline, type Box, type Range } from "../lib/canvas";
import { Legend, Seg, Slider, Stat, num, si } from "./ui";
import { tc } from "../lib/theme";

// --- small helpers -----------------------------------------------------------
/** Deterministic PRNG (mulberry32), so a figure does not flicker on every render. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function gauss(r: () => number) {
  const u = Math.max(1e-12, r());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}
/** Bessel function of the first kind, J_n(x), by numerical integration of Bessel's integral. */
function besselJ(n: number, x: number) {
  const N = 400;
  let s = 0;
  for (let i = 0; i <= N; i++) {
    const t = (Math.PI * i) / N;
    const w = i === 0 || i === N ? 0.5 : 1;
    s += w * Math.cos(n * t - x * Math.sin(t));
  }
  return s / N;
}

// ---------------------------------------------------------------------------
// AM / FM: time domain + spectrum
// ---------------------------------------------------------------------------
export function AmFmSim() {
  const [mode, setMode] = useState<"am" | "fm">("am");
  const [fc, setFc] = useState(100); // kHz
  const [fmod, setFmod] = useState(5); // kHz
  const [m, setM] = useState(0.6);
  const [beta, setBeta] = useState(2);

  const lines = useMemo(() => {
    if (mode === "am") return [{ f: fc, a: 1 }, { f: fc - fmod, a: m / 2 }, { f: fc + fmod, a: m / 2 }];
    const out: { f: number; a: number }[] = [];
    const K = Math.ceil(beta + 6);
    for (let n = -K; n <= K; n++) out.push({ f: fc + n * fmod, a: besselJ(Math.abs(n), beta) * (n < 0 && n % 2 ? -1 : 1) });
    return out;
  }, [mode, fc, fmod, m, beta]);

  const carson = 2 * (beta * fmod + fmod);
  const power99 = useMemo(() => {
    if (mode === "am") return 2 * fmod;
    // narrowest symmetric band that holds 98% of the power
    const tot = lines.reduce((s, l) => s + l.a * l.a, 0);
    for (let k = 0; k < 40; k++) {
      const p = lines.filter((l) => Math.abs(l.f - fc) <= k * fmod + 1e-9).reduce((s, l) => s + l.a * l.a, 0);
      if (p >= 0.98 * tot) return 2 * k * fmod;
    }
    return carson;
  }, [lines, mode, fc, fmod, carson]);

  const ref = useCanvas(
    (ctx, w, h) => {
      const top: Box = { x: 40, y: 12, w: w - 56, h: h * 0.42 };
      const T = 2 / fmod; // two message periods [ms]
      const X: Range = [0, T];
      const Y: Range = [-2.6, 2.6];
      frame(ctx, top, X, Y, { xt: [0, T / 2, T].map((v) => Number(v.toFixed(2))), yt: [-2, 0, 2], xl: "t [ms]" });
      const msg = (t: number) => Math.cos(2 * Math.PI * fmod * t);
      const sig = (t: number) =>
        mode === "am" ? (1 + m * msg(t)) * Math.cos(2 * Math.PI * fc * t) : Math.cos(2 * Math.PI * fc * t + beta * Math.sin(2 * Math.PI * fmod * t));
      curve(ctx, top, X, Y, sig, C.a, { w: 1.2, n: 3000 });
      if (mode === "am") {
        curve(ctx, top, X, Y, (t) => 1 + m * msg(t), C.c, { w: 2, dash: [6, 4] });
        curve(ctx, top, X, Y, (t) => -(1 + m * msg(t)), C.c, { w: 2, dash: [6, 4] });
      } else curve(ctx, top, X, Y, (t) => 2.2 * msg(t), C.c, { w: 1.6, dash: [6, 4] });

      const bot: Box = { x: 40, y: top.y + top.h + 38, w: w - 56, h: h - top.h - 80 };
      const W = mode === "am" ? 4 * fmod : Math.max(5 * fmod, (beta + 3) * fmod);
      const XF: Range = [fc - W, fc + W];
      const YF: Range = [0, 1.05];
      frame(ctx, bot, XF, YF, {
        xt: [fc - W, fc - W / 2, fc, fc + W / 2, fc + W].map((v) => Math.round(v)),
        yt: [0, 0.5, 1],
        xl: "תדר [kHz]",
      });
      const y0 = mapY(bot, YF, 0);
      ctx.save();
      ctx.lineWidth = 3;
      for (const l of lines) {
        if (l.f < XF[0] || l.f > XF[1] || Math.abs(l.a) < 0.005) continue;
        const px = mapX(bot, XF, l.f);
        ctx.strokeStyle = l.f === fc ? C.a : C.b;
        ctx.beginPath();
        ctx.moveTo(px, y0);
        ctx.lineTo(px, mapY(bot, YF, Math.abs(l.a)));
        ctx.stroke();
      }
      ctx.restore();
      if (mode === "fm") {
        const half = carson / 2;
        ctx.save();
        ctx.fillStyle = tc("rgba(217,119,6,.08)");
        ctx.fillRect(mapX(bot, XF, Math.max(XF[0], fc - half)), bot.y, mapX(bot, XF, Math.min(XF[1], fc + half)) - mapX(bot, XF, Math.max(XF[0], fc - half)), bot.h);
        ctx.restore();
        text(ctx, "תחום קרסון", mapX(bot, XF, fc), bot.y + 12, C.c, "center");
      }
    },
    [mode, fc, fmod, m, beta, lines],
  );

  return (
    <div className="sim">
      <Seg value={mode} onChange={setMode} options={[["am", "AM — משרעת"], ["fm", "FM — תדר"]]} />
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend items={[[C.a, "הגל המשודר / הנושא"], [C.c, mode === "am" ? "מעטפת" : "המידע (מוקטן)"], [C.b, "פסי צד בספקטרום"]]} />
      <Slider label="תדר הנושא `f_c`" value={fc} min={40} max={200} step={5} onChange={setFc} fmt={(x) => `${x} kHz`} />
      <Slider label="תדר המידע `f_m`" value={fmod} min={2} max={20} step={1} onChange={setFmod} fmt={(x) => `${x} kHz`} />
      {mode === "am" ? (
        <Slider label="מקדם אפנון `m`" value={m} min={0} max={1.5} step={0.05} onChange={setM} fmt={(x) => x.toFixed(2)} />
      ) : (
        <Slider label="מקדם אפנון `β = Δf/f_m`" value={beta} min={0} max={10} step={0.1} onChange={setBeta} fmt={(x) => x.toFixed(1)} />
      )}
      <div className="readouts">
        {mode === "am" ? (
          <>
            <Stat k="רוחב פס" v={`${2 * fmod} kHz`} />
            <Stat k="הספק בנושא" v={`${num(100 / (1 + (m * m) / 2), 0)}%`} tone={m < 0.5 ? "warn" : undefined} />
            <Stat k="מעטפת" v={m > 1 ? "אפנון יתר — מתעוותת" : "תקינה"} tone={m > 1 ? "bad" : "good"} />
          </>
        ) : (
          <>
            <Stat k="סטיית תדר `Δf`" v={`${num(beta * fmod, 1)} kHz`} />
            <Stat k="רוחב לפי קרסון" v={`${num(carson, 0)} kHz`} />
            <Stat k="98% מההספק בתוך" v={`${num(power99, 0)} kHz`} />
            <Stat k="הספק בנושא `J₀²`" v={`${num(100 * besselJ(0, beta) ** 2, 0)}%`} />
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// QAM constellation with noise
// ---------------------------------------------------------------------------
export function QamSim() {
  const [M, setM] = useState<"4" | "16" | "64">("16");
  const [snrDb, setSnr] = useState(18);
  const [seed, setSeed] = useState(1);
  const Mn = Number(M);
  const L = Math.sqrt(Mn);
  const norm = Math.sqrt((2 * (Mn - 1)) / 3);
  const levels = Array.from({ length: L }, (_, i) => (2 * i - (L - 1)) / norm);

  const res = useMemo(() => {
    const r = rng(seed * 7919 + Mn);
    const snr = 10 ** (snrDb / 10);
    const sigma = Math.sqrt(1 / (2 * snr));
    const N = 900;
    const pts: { x: number; y: number; ok: boolean }[] = [];
    let err = 0;
    const decide = (v: number) => Math.min(L - 1, Math.max(0, Math.round((v * norm + (L - 1)) / 2)));
    for (let k = 0; k < N; k++) {
      const i = Math.floor(r() * L);
      const j = Math.floor(r() * L);
      const x = levels[i] + sigma * gauss(r);
      const y = levels[j] + sigma * gauss(r);
      const ok = decide(x) === i && decide(y) === j;
      if (!ok) err++;
      pts.push({ x, y, ok });
    }
    return { pts, ser: err / N };
  }, [M, snrDb, seed]);

  const ref = useCanvas(
    (ctx, w, h) => {
      const side = Math.min(w - 40, h - 30);
      const b: Box = { x: (w - side) / 2, y: 10, w: side, h: side };
      const R: Range = [-1.75, 1.75];
      frame(ctx, b, R, R, {});
      // decision boundaries
      ctx.save();
      ctx.strokeStyle = tc("rgba(15,23,42,.18)");
      ctx.setLineDash([3, 4]);
      for (let i = 1; i < L; i++) {
        const v = (levels[i] + levels[i - 1]) / 2;
        ctx.beginPath();
        ctx.moveTo(mapX(b, R, v), b.y);
        ctx.lineTo(mapX(b, R, v), b.y + b.h);
        ctx.moveTo(b.x, mapY(b, R, v));
        ctx.lineTo(b.x + b.w, mapY(b, R, v));
        ctx.stroke();
      }
      ctx.restore();
      for (const p of res.pts) {
        ctx.fillStyle = p.ok ? tc("rgba(13,148,136,.55)") : tc("rgba(225,29,72,.95)");
        ctx.fillRect(mapX(b, R, p.x) - 1.5, mapY(b, R, p.y) - 1.5, 3, 3);
      }
      for (const a of levels) for (const c of levels) dot(ctx, mapX(b, R, a), mapY(b, R, c), C.c, Mn > 16 ? 3 : 4.5);
      text(ctx, "I", b.x + b.w - 10, mapY(b, R, 0) - 6, C.text, "center");
      text(ctx, "Q", mapX(b, R, 0) + 8, b.y + 14, C.text, "left");
    },
    [res, M],
  );

  const bits = Math.log2(Mn);
  return (
    <div className="sim">
      <Seg value={M} onChange={setM} options={[["4", "QPSK (2 ביט)"], ["16", "16-QAM (4 ביט)"], ["64", "64-QAM (6 ביט)"]]} />
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend items={[[C.c, "נקודות הקונסטלציה"], [C.b, "סמל שפוענח נכון"], [C.d, "שגיאה"]]} />
      <Slider label="יחס אות לרעש `SNR`" value={snrDb} min={0} max={36} step={0.5} onChange={setSnr} fmt={(x) => `${x.toFixed(1)} dB`} />
      <div className="sim-row">
        <button type="button" className="btn" onClick={() => setSeed((s) => s + 1)}>
          שלח 900 סמלים חדשים
        </button>
      </div>
      <div className="readouts">
        <Stat k="ביטים לסמל" v={String(bits)} />
        <Stat k="שיעור שגיאות בסמלים" v={`${num(100 * res.ser, 1)}%`} tone={res.ser > 0.05 ? "bad" : res.ser > 0.01 ? "warn" : "good"} />
        <Stat k="ביטים טובים לסמל (בערך)" v={num(bits * (1 - res.ser), 2)} />
        <Stat k="גבול שאנון `log₂(1+SNR)`" v={num(Math.log2(1 + 10 ** (snrDb / 10)), 1)} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Averaging and filtering a signal buried in noise
// ---------------------------------------------------------------------------
function lowpass(x: number[], bw: number) {
  if (bw >= 0.999) return x.slice();
  const a = 1 - Math.exp(-Math.PI * bw);
  const fwd = x.slice();
  for (let i = 1; i < fwd.length; i++) fwd[i] = fwd[i - 1] + a * (x[i] - fwd[i - 1]);
  const out = fwd.slice();
  for (let i = out.length - 2; i >= 0; i--) out[i] = out[i + 1] + a * (fwd[i] - out[i + 1]);
  return out;
}
const rms = (x: number[]) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);

export function AveragingSim() {
  const [kind, setKind] = useState<"pulse" | "sine">("pulse");
  const [N, setN] = useState(1);
  const [bw, setBw] = useState(1);
  const [seed, setSeed] = useState(3);
  const n = 500;
  const A = 0.5;
  const sig = useMemo(
    () => Array.from({ length: n }, (_, i) => (kind === "pulse" ? (i > 220 && i < 260 ? A : 0) : A * Math.sin((2 * Math.PI * 4 * i) / n))),
    [kind],
  );
  const base = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: n }, () => gauss(r));
  }, [seed]);
  const res = useMemo(() => {
    const noise = base.map((v) => v / Math.sqrt(N));
    const fn = lowpass(noise, bw);
    const fs = lowpass(sig, bw);
    return { out: fs.map((v, i) => v + fn[i]), fs, noiseRms: rms(fn), keep: Math.max(...fs.map(Math.abs)) / A };
  }, [base, sig, N, bw]);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 40, y: 12, w: w - 56, h: h - 46 };
      const X: Range = [0, n - 1];
      const Y: Range = [-3.2, 3.2];
      frame(ctx, b, X, Y, { yt: [-3, -1.5, 0, 1.5, 3], xl: "זמן" });
      curve(ctx, b, X, Y, (x) => res.out[Math.round(x)], C.d, { w: 1.2, n: n - 1 });
      curve(ctx, b, X, Y, (x) => sig[Math.round(x)], C.c, { w: 2, dash: [6, 4], n: n - 1 });
      if (bw < 0.999) curve(ctx, b, X, Y, (x) => res.fs[Math.round(x)], C.good, { w: 2, n: n - 1 });
    },
    [res, sig, bw],
  );

  const snr = 20 * Math.log10(A / res.noiseRms);
  return (
    <div className="sim">
      <Seg value={kind} onChange={setKind} options={[["pulse", "פולס קצר"], ["sine", "סינוס איטי"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.d, "מה שנמדד"], [C.c, "האות האמיתי (0.5)"], [C.good, "האות אחרי המסנן"]]} />
      <Slider label="מספר מדידות לממוצע `N`" value={N} min={1} max={1024} log onChange={(v) => setN(Math.max(1, Math.round(v)))} fmt={(x) => String(Math.round(x))} />
      <Slider label="רוחב פס של המסנן (מתוך המקסימום)" value={bw} min={0.005} max={1} log onChange={setBw} fmt={(x) => (x >= 0.999 ? "ללא מסנן" : `${num(100 * x, 1)}%`)} />
      <div className="sim-row">
        <button type="button" className="btn" onClick={() => setSeed((s) => s + 1)}>
          מדידה חדשה
        </button>
      </div>
      <div className="readouts">
        <Stat k="רעש שנשאר (RMS)" v={num(res.noiseRms, 3)} />
        <Stat k="צפוי מהממוצע `1/√N`" v={num(1 / Math.sqrt(N), 3)} />
        <Stat k="SNR" v={`${num(snr, 1)} dB`} tone={snr > 20 ? "good" : snr > 6 ? "warn" : "bad"} />
        <Stat k="גובה האות שנשמר" v={`${num(100 * res.keep, 0)}%`} tone={res.keep < 0.8 ? "bad" : res.keep < 0.95 ? "warn" : "good"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Hash table: chaining vs linear probing, good vs bad hash
// ---------------------------------------------------------------------------
const WORDS = (
  "apple river stone cloud tiger lemon piano rocket garden mirror candle forest silver bridge planet window " +
  "orange shadow castle dragon pencil marble island rabbit violin anchor butter copper desert engine falcon " +
  "guitar harbor jungle kettle ladder magnet needle oyster parrot quartz saddle tunnel velvet walnut yogurt zebra " +
  "basket camera dollar ember fabric glacier hammer igloo jacket koala lantern meadow"
).split(" ");

type HashFn = "poly" | "sum";
const hashOf = (s: string, fn: HashFn, m: number) => {
  let h = 0;
  for (const ch of s) h = fn === "poly" ? (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0 : h + ch.charCodeAt(0);
  return h % m;
};

export function HashTableSim() {
  const [m, setM] = useState(13);
  const [fn, setFn] = useState<HashFn>("poly");
  const [mode, setMode] = useState<"chain" | "probe">("chain");
  const [keys, setKeys] = useState<string[]>(["apple", "river", "stone", "tiger", "lemon"]);
  const [input, setInput] = useState("");
  const [last, setLast] = useState<string | null>(null);

  const add = (ws: string[]) => {
    const fresh = ws.map((w) => w.trim().toLowerCase()).filter((w) => w && !keys.includes(w));
    if (!fresh.length) return;
    setKeys((k) => [...k, ...fresh]);
    setLast(fresh[fresh.length - 1]);
  };
  const randomWords = (k: number) => {
    const pool = WORDS.filter((w) => !keys.includes(w));
    const out: string[] = [];
    for (let i = 0; i < k && pool.length; i++) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return out;
  };

  const table = useMemo(() => {
    if (mode === "chain") {
      const slots: string[][] = Array.from({ length: m }, () => []);
      for (const k of keys) slots[hashOf(k, fn, m)].push(k);
      let probes = 0;
      slots.forEach((s) => s.forEach((_, i) => (probes += i + 1)));
      const collisions = slots.reduce((c, s) => c + Math.max(0, s.length - 1), 0);
      const longest = Math.max(0, ...slots.map((s) => s.length));
      return { kind: "chain" as const, slots, stored: keys.length, dropped: 0, avg: keys.length ? probes / keys.length : 0, collisions, longest };
    }
    const cells: ({ k: string; home: number; probes: number } | null)[] = Array(m).fill(null);
    let stored = 0;
    let dropped = 0;
    for (const k of keys) {
      if (stored >= m) {
        dropped++;
        continue;
      }
      const home = hashOf(k, fn, m);
      let i = home;
      let p = 1;
      while (cells[i]) {
        i = (i + 1) % m;
        p++;
      }
      cells[i] = { k, home, probes: p };
      stored++;
    }
    const filled = cells.filter(Boolean) as { k: string; home: number; probes: number }[];
    // longest run of occupied cells (cluster), wrapping around
    let longest = 0;
    let run = 0;
    for (let i = 0; i < 2 * m; i++) {
      run = cells[i % m] ? run + 1 : 0;
      longest = Math.max(longest, Math.min(run, m));
    }
    return {
      kind: "probe" as const,
      cells,
      stored,
      dropped,
      avg: filled.length ? filled.reduce((s, c) => s + c.probes, 0) / filled.length : 0,
      collisions: filled.filter((c) => c.probes > 1).length,
      longest,
    };
  }, [keys, fn, m, mode]);

  const alpha = table.stored / m;
  const tagStyle = (k: string, bad: boolean) => ({
    display: "inline-block",
    padding: "2px 8px",
    margin: "2px 3px",
    borderRadius: 7,
    fontSize: 13,
    fontWeight: 700,
    direction: "ltr" as const,
    background: k === last ? tc("rgba(217,119,6,.25)") : bad ? tc("rgba(225,29,72,.16)") : tc("rgba(13,148,136,.12)"),
    border: `1px solid ${k === last ? C.c : bad ? C.d : C.b}`,
    color: tc("#1e293b"),
  });

  return (
    <div className="sim">
      <Seg value={fn} onChange={setFn} options={[["poly", "גיבוב פולינומי (×31)"], ["sum", "סכום האותיות"]]} />
      <Seg value={mode} onChange={setMode} options={[["chain", "שרשור"], ["probe", "Linear probing"]]} />
      <div style={{ display: "grid", gap: 3, margin: "10px 0", direction: "ltr", maxHeight: 420, overflowY: "auto" }}>
        {Array.from({ length: m }, (_, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, minHeight: 28, borderBottom: "1px solid rgba(15,23,42,.06)" }}>
            <span style={{ width: 26, textAlign: "right", color: tc("#475569"), fontSize: 12, fontVariantNumeric: "tabular-nums" }}>{i}</span>
            <span style={{ flex: 1, display: "flex", flexWrap: "wrap", alignItems: "center" }}>
              {table.kind === "chain"
                ? table.slots[i].map((k, j) => (
                    <span key={k} style={{ display: "inline-flex", alignItems: "center" }}>
                      {j > 0 && <span style={{ color: C.d, margin: "0 2px" }}>→</span>}
                      <span style={tagStyle(k, j > 0)}>{k}</span>
                    </span>
                  ))
                : table.cells[i] && (
                    <span style={tagStyle(table.cells[i]!.k, table.cells[i]!.probes > 1)}>
                      {table.cells[i]!.k}
                      {table.cells[i]!.probes > 1 ? `  (בית ${table.cells[i]!.home}, ${table.cells[i]!.probes} בדיקות)` : ""}
                    </span>
                  )}
            </span>
          </div>
        ))}
      </div>
      <Slider label="מספר התאים `m`" value={m} min={5} max={31} step={1} onChange={setM} />
      <div className="sim-row" style={{ flexWrap: "wrap", gap: 8 }}>
        <button type="button" className="btn primary" onClick={() => add(randomWords(1))}>
          + מילה אקראית
        </button>
        <button type="button" className="btn" onClick={() => add(randomWords(5))}>
          + 5 מילים
        </button>
        <button type="button" className="btn" onClick={() => add(["listen", "silent", "enlist", "tinsel", "inlets"])}>
          אנגרמות
        </button>
        <button type="button" className="btn" onClick={() => (setKeys([]), setLast(null))}>
          נקה
        </button>
        <form
          style={{ display: "inline-flex", gap: 6 }}
          onSubmit={(e) => {
            e.preventDefault();
            add([input]);
            setInput("");
          }}
        >
          <input dir="ltr" value={input} onChange={(e) => setInput(e.target.value)} placeholder="מפתח משלך" style={{ width: 130 }} className="num-in" />
          <button type="submit" className="btn">
            הכנס
          </button>
        </form>
      </div>
      <div className="readouts">
        <Stat k="פריטים / מקדם עומס `α`" v={`${table.stored} / ${num(alpha, 2)}`} tone={alpha > 0.9 ? "bad" : alpha > 0.75 ? "warn" : "good"} />
        <Stat k="התנגשויות" v={String(table.collisions)} />
        <Stat k="בדיקות לחיפוש (ממוצע)" v={num(table.avg, 2)} tone={table.avg > 2.5 ? "bad" : table.avg > 1.5 ? "warn" : "good"} />
        <Stat k={mode === "chain" ? "השרשרת הארוכה" : "האשכול הארוך"} v={String(table.longest)} />
        {table.dropped > 0 && <Stat k="לא נכנסו (טבלה מלאה)" v={String(table.dropped)} tone="bad" />}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Birthday paradox
// ---------------------------------------------------------------------------
const pCollide = (n: number, m: number) => {
  let q = 1;
  for (let k = 1; k < n; k++) q *= 1 - k / m;
  return 1 - Math.max(0, q);
};

export function BirthdaySim() {
  const [m, setM] = useState(365);
  const [n, setN] = useState(23);
  const [trial, setTrial] = useState<{ n: number; m: number; p: number } | null>(null);
  const nMax = Math.max(10, Math.ceil(4 * Math.sqrt(m)));
  const nn = Math.min(n, nMax);
  const n50 = useMemo(() => {
    for (let k = 1; k < 10 * m; k++) if (pCollide(k, m) >= 0.5) return k;
    return NaN;
  }, [m]);
  const P = pCollide(nn, m);

  const run = () => {
    const T = 2000;
    let hit = 0;
    const seen = new Uint32Array(m);
    for (let t = 1; t <= T; t++) {
      for (let k = 0; k < nn; k++) {
        const s = Math.floor(Math.random() * m);
        if (seen[s] === t) {
          hit++;
          break;
        }
        seen[s] = t;
      }
    }
    setTrial({ n: nn, m, p: hit / T });
  };

  const ref = useCanvas(
    (ctx, w, h) => {
      const b: Box = { x: 44, y: 12, w: w - 60, h: h - 46 };
      const X: Range = [0, nMax];
      const Y: Range = [0, 1];
      frame(ctx, b, X, Y, {
        xt: [0, Math.round(nMax / 4), Math.round(nMax / 2), Math.round((3 * nMax) / 4), nMax],
        yt: [0, 0.25, 0.5, 0.75, 1],
        fy: (v) => `${Math.round(v * 100)}%`,
        xl: "מספר פריטים n",
      });
      curve(ctx, b, X, Y, (x) => pCollide(Math.round(x), m), C.c, { w: 2.6 });
      curve(ctx, b, X, Y, (x) => 1 - Math.exp((-x * x) / (2 * m)), tc("rgba(59,91,219,.8)"), { w: 1.4, dash: [5, 4] });
      hline(ctx, b, Y, 0.5, tc("rgba(15,23,42,.25)"));
      vline(ctx, b, X, n50, C.d, `n = ${n50}`);
      dot(ctx, mapX(b, X, nn), mapY(b, Y, P), C.c, 6);
      if (trial && trial.m === m) dot(ctx, mapX(b, X, trial.n), mapY(b, Y, trial.p), C.good, 6);
    },
    [m, nn, P, n50, trial, nMax],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.c, "חישוב מדויק"], [tc("rgba(59,91,219,.8)"), "קירוב 1 − e^(−n²/2m)"], [C.good, "ניסוי (2000 חזרות)"]]} />
      <Slider label="מספר התאים `m`" value={m} min={20} max={5000} log onChange={(v) => setM(Math.round(v))} fmt={(x) => String(Math.round(x))} />
      <Slider label="מספר הפריטים `n`" value={nn} min={1} max={nMax} step={1} onChange={setN} />
      <div className="sim-row">
        <button type="button" className="btn primary" onClick={run}>
          הרץ ניסוי
        </button>
      </div>
      <div className="readouts">
        <Stat k="סיכוי להתנגשות" v={`${num(100 * P, 1)}%`} />
        <Stat k="n שנותן 50%" v={String(n50)} />
        <Stat k="קירוב `1.18·√m`" v={num(1.1774 * Math.sqrt(m), 1)} />
        {trial && trial.m === m && <Stat k={`ניסוי ב-n = ${trial.n}`} v={`${num(100 * trial.p, 1)}%`} tone="good" />}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// PID altitude hold for a drone, with a gust and optional sensor noise
// ---------------------------------------------------------------------------
export function PidDroneSim() {
  const [kp, setKp] = useState(4);
  const [ki, setKi] = useState(0);
  const [kd, setKd] = useState(0);
  const [noise, setNoise] = useState<"off" | "on">("off");
  const [aw, setAw] = useState<"on" | "off">("on");
  const Tend = 15;
  const sim = useMemo(() => {
    const r = rng(42);
    const mass = 1;
    const g = 9.81;
    const umax = 25;
    const dt = 0.002;
    const ctrlEvery = 5; // control at 100 Hz
    let y = 0;
    let v = 0;
    let I = 0;
    let yPrevMeas = 0;
    let dFilt = 0;
    let u = 0;
    const ts: number[] = [];
    const ys: number[] = [];
    const us: number[] = [];
    const steps = Math.round(Tend / dt);
    for (let k = 0; k <= steps; k++) {
      const t = k * dt;
      const ref = t >= 0.5 ? 10 : 0;
      if (k % ctrlEvery === 0) {
        const Tc = dt * ctrlEvery;
        const meas = y + (noise === "on" ? 0.05 * gauss(r) : 0);
        const e = ref - meas;
        const dRaw = -(meas - yPrevMeas) / Tc; // derivative on measurement: no kick on set-point steps
        yPrevMeas = meas;
        dFilt += (Tc / (0.03 + Tc)) * (dRaw - dFilt);
        const uUnsat = kp * e + ki * I + kd * dFilt;
        u = Math.min(umax, Math.max(0, uUnsat));
        const saturated = u !== uUnsat;
        if (!(aw === "on" && saturated && Math.sign(e) === Math.sign(uUnsat))) I += e * Tc;
      }
      const gust = t >= 6 && t < 9 ? -6 : 0;
      const a = (u - mass * g - 0.4 * v + gust) / mass;
      v += a * dt;
      y += v * dt;
      if (y < 0) {
        y = 0;
        v = Math.max(0, v);
      }
      if (k % 10 === 0) {
        ts.push(t);
        ys.push(y);
        us.push(u);
      }
    }
    const at = (t: number) => ys[Math.min(ys.length - 1, Math.round(t / 0.02))];
    let peak = 0;
    for (let i = 0; i < ts.length && ts[i] < 6; i++) peak = Math.max(peak, ys[i]);
    let settle = NaN;
    for (let i = 0; i < ts.length && ts[i] < 6; i++) if (Math.abs(ys[i] - 10) > 0.2) settle = ts[i];
    let gustDev = 0;
    for (let i = 0; i < ts.length; i++) if (ts[i] >= 6 && ts[i] < 11) gustDev = Math.max(gustDev, Math.abs(ys[i] - 10));
    return { ts, ys, us, at, overshoot: Math.max(0, peak - 10), sse: 10 - at(5.9), settle, gustDev, uMax: umax };
  }, [kp, ki, kd, noise, aw]);

  const clock = useTime(true);
  const tCyc = (clock * 1.5) % (Tend + 1.5);
  const tNow = Math.min(Tend, tCyc);

  const ref = useCanvas(
    (ctx, w, h) => {
      // drone column
      const colW = 70;
      const yTop = 16;
      const yBot = h - 30;
      const Ymap = (alt: number) => yBot - (Math.min(16, Math.max(0, alt)) / 16) * (yBot - yTop);
      ctx.save();
      ctx.fillStyle = tc("rgba(15,23,42,.03)");
      ctx.fillRect(8, yTop, colW - 8, yBot - yTop);
      ctx.strokeStyle = tc("rgba(217,119,6,.6)");
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(8, Ymap(10));
      ctx.lineTo(colW, Ymap(10));
      ctx.stroke();
      ctx.setLineDash([]);
      const dy = Ymap(sim.at(tNow));
      const cx = 8 + (colW - 8) / 2;
      ctx.fillStyle = tc("#1e293b");
      ctx.fillRect(cx - 12, dy - 3, 24, 6);
      ctx.fillStyle = C.a;
      const spin = Math.abs(Math.sin(clock * 40)) * 9 + 3;
      ctx.fillRect(cx - 20 - spin / 2, dy - 7, spin, 2);
      ctx.fillRect(cx + 20 - spin / 2, dy - 7, spin, 2);
      ctx.fillStyle = tc("#1e293b");
      ctx.fillRect(cx - 21, dy - 6, 2, 4);
      ctx.fillRect(cx + 19, dy - 6, 2, 4);
      if (tNow >= 6 && tNow < 9) {
        ctx.strokeStyle = C.water;
        ctx.lineWidth = 1.6;
        for (let k = 0; k < 3; k++) {
          const yy = dy - 30 + ((clock * 60 + k * 10) % 26);
          ctx.beginPath();
          ctx.moveTo(cx - 8 + k * 8, yy - 8);
          ctx.lineTo(cx - 8 + k * 8, yy);
          ctx.stroke();
        }
      }
      ctx.restore();
      text(ctx, `${num(sim.at(tNow), 1)} m`, cx, yBot + 16, C.text, "center");

      // plots
      const bx = colW + 46;
      const top: Box = { x: bx, y: 12, w: w - bx - 12, h: (h - 70) * 0.62 };
      const X: Range = [0, Tend];
      const Y: Range = [0, 16];
      frame(ctx, top, X, Y, { xt: [0, 3, 6, 9, 12, 15], yt: [0, 5, 10, 15], yl: "גובה [m]" });
      ctx.save();
      ctx.fillStyle = tc("rgba(2,132,199,.08)");
      ctx.fillRect(mapX(top, X, 6), top.y, mapX(top, X, 9) - mapX(top, X, 6), top.h);
      ctx.restore();
      text(ctx, "משב רוח", mapX(top, X, 7.5), top.y + 12, C.water, "center");
      curve(ctx, top, X, Y, (t) => (t >= 0.5 ? 10 : 0), C.c, { w: 1.4, dash: [6, 4] });
      curve(ctx, top, X, Y, (t) => sim.at(t), C.b, { w: 2.4 });
      const bot: Box = { x: bx, y: top.y + top.h + 26, w: top.w, h: h - top.h - 70 };
      const YU: Range = [0, 26];
      frame(ctx, bot, X, YU, { xt: [0, 3, 6, 9, 12, 15], yt: [0, 9.81, 25].map((v) => Number(v.toFixed(1))), xl: "t [s]", yl: "דחף [N]" });
      curve(ctx, bot, X, YU, (t) => sim.us[Math.min(sim.us.length - 1, Math.round(t / 0.02))], C.e, { w: 1.4, n: 750 });
      for (const b of [top, bot]) {
        ctx.save();
        ctx.strokeStyle = tc("rgba(15,23,42,.4)");
        ctx.beginPath();
        ctx.moveTo(mapX(b, X, tNow), b.y);
        ctx.lineTo(mapX(b, X, tNow), b.y + b.h);
        ctx.stroke();
        ctx.restore();
      }
    },
    [sim, tNow, clock],
  );

  const sse = sim.sse;
  return (
    <div className="sim">
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend items={[[C.c, "גובה רצוי"], [C.b, "גובה הרחפן"], [C.e, "פקודת דחף (מוגבלת ל-0–25N)"]]} />
      <Slider label="`K_p` — יחסי" value={kp} min={0} max={20} step={0.1} onChange={setKp} fmt={(x) => x.toFixed(1)} />
      <Slider label="`K_i` — אינטגרלי" value={ki} min={0} max={15} step={0.1} onChange={setKi} fmt={(x) => x.toFixed(1)} />
      <Slider label="`K_d` — נגזרת" value={kd} min={0} max={8} step={0.05} onChange={setKd} fmt={(x) => x.toFixed(2)} />
      <div className="sim-row" style={{ flexWrap: "wrap", gap: 8 }}>
        <Seg value={noise} onChange={setNoise} options={[["off", "חיישן נקי"], ["on", "חיישן רועש (±5 ס״מ)"]]} />
        <Seg value={aw} onChange={setAw} options={[["on", "anti-windup פעיל"], ["off", "בלי anti-windup"]]} />
      </div>
      <div className="readouts">
        <Stat k="חריגה מעל 10 מטר" v={`${num(sim.overshoot, 2)} m`} tone={sim.overshoot > 2 ? "bad" : sim.overshoot > 0.5 ? "warn" : "good"} />
        <Stat k="שגיאה לפני המשב" v={`${num(sse, 2)} m`} tone={Math.abs(sse) > 0.3 ? "bad" : Math.abs(sse) > 0.05 ? "warn" : "good"} />
        <Stat k="זמן התייצבות (±20 ס״מ)" v={Number.isNaN(sim.settle) ? "—" : sim.settle > 5.8 ? "לא התייצב" : `${num(sim.settle - 0.5, 1)} s`} />
        <Stat k="סטייה במשב הרוח" v={`${num(sim.gustDev, 2)} m`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// DC motor: speed–torque line and operating point
// ---------------------------------------------------------------------------
export function DcMotorSim() {
  const [V, setV] = useState(12);
  const [load, setLoad] = useState(0.15);
  const R = 1;
  const k = 0.05;
  const tauStall = (k * V) / R;
  const w0 = V / k;
  const stalled = load >= tauStall;
  const I = stalled ? V / R : load / k;
  const w = stalled ? 0 : (V - I * R) / k;
  const Pin = V * I;
  const Pheat = I * I * R;
  const Pmech = load * w;
  const eff = Pin > 0 ? Pmech / Pin : 0;
  const rpm = (w * 60) / (2 * Math.PI);

  const clock = useTime(true);
  const ang = clock * (w / 240) * 2 * Math.PI * 1.5;

  const ref = useCanvas(
    (ctx, wd, h) => {
      // rotor
      const cx = 70;
      const cy = h / 2 - 8;
      const r = 46;
      ctx.save();
      ctx.fillStyle = tc("rgba(225,29,72,.3)");
      ctx.fillRect(cx - r - 20, cy - 40, 14, 80);
      ctx.fillStyle = tc("rgba(59,91,219,.3)");
      ctx.fillRect(cx + r + 6, cy - 40, 14, 80);
      const heat = Math.min(1, Pheat / 150);
      ctx.fillStyle = `rgba(${Math.round(60 + 195 * heat)},${Math.round(70 - 30 * heat)},${Math.round(110 - 70 * heat)},.9)`;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = tc("#1e293b");
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const a = ang + (i * 2 * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + r * 0.9 * Math.cos(a), cy + r * 0.9 * Math.sin(a));
        ctx.stroke();
      }
      ctx.restore();
      text(ctx, stalled ? "נתקע!" : `${Math.round(rpm)} סל״ד`, cx, cy + r + 22, stalled ? C.d : C.text, "center", 12);
      if (heat > 0.5) text(ctx, "חם", cx, cy - r - 10, C.d, "center", 12);

      // characteristic
      const b: Box = { x: 190, y: 14, w: wd - 206, h: h - 50 };
      const X: Range = [0, 1.25];
      const Y: Range = [0, 500];
      frame(ctx, b, X, Y, { xt: [0, 0.25, 0.5, 0.75, 1, 1.25], yt: [0, 250, 500], xl: "מומנט העומס [N·m]", yl: "ω [rad/s]" });
      curve(ctx, b, X, Y, (t) => Math.max(0, (V - (t / k) * R) / k), C.a, { w: 2.6 });
      curve(ctx, b, X, Y, (t) => (t < tauStall ? (t * (V - (t / k) * R)) / k : 0) * 1.5, C.c, { w: 1.8, dash: [6, 4] });
      curve(ctx, b, X, Y, (t) => Math.min(t, tauStall) / k * 10, C.d, { w: 1.6 });
      vline(ctx, b, X, Math.min(load, 1.25), tc("rgba(15,23,42,.3)"));
      dot(ctx, mapX(b, X, Math.min(load, 1.25)), mapY(b, Y, w), C.good, 7);
      if (tauStall / 2 <= 1.25) dot(ctx, mapX(b, X, tauStall / 2), mapY(b, Y, ((tauStall / 2) * (w0 / 2)) * 1.5), C.c, 4);
    },
    [V, load, ang, w, Pheat, stalled],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend items={[[C.a, "מהירות (קו מהירות–מומנט)"], [C.c, "הספק מכני (×1.5 W)"], [C.d, "זרם (×10 A)"], [C.good, "נקודת העבודה"]]} />
      <Slider label="מתח הזנה `V`" value={V} min={0} max={24} step={0.5} onChange={setV} fmt={(x) => `${x.toFixed(1)} V`} />
      <Slider label="מומנט העומס `τ`" value={load} min={0} max={1.2} step={0.01} onChange={setLoad} fmt={(x) => `${x.toFixed(2)} N·m`} />
      <div className="readouts">
        <Stat k="מהירות" v={`${Math.round(rpm)} סל״ד`} tone={stalled ? "bad" : undefined} />
        <Stat k="זרם" v={`${num(I, 2)} A`} tone={I > 0.6 * (V / R) ? "bad" : undefined} />
        <Stat k="מתח נגדי `kω`" v={`${num(k * w, 2)} V`} />
        <Stat k="הספק מכני" v={`${num(Pmech, 1)} W`} />
        <Stat k="חום בליפוף `I²R`" v={`${num(Pheat, 1)} W`} tone={Pheat > 60 ? "bad" : Pheat > 20 ? "warn" : "good"} />
        <Stat k="נצילות" v={`${num(100 * eff, 0)}%`} />
      </div>
      <p className="muted" style={{ fontSize: 13 }}>
        המנוע כאן: ‎R = 1Ω, k = 0.05 V·s/rad. מומנט העצירה ב-{V.toFixed(1)}V הוא {num(tauStall, 2)} N·m.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Three-phase rotating field
// ---------------------------------------------------------------------------
export function RotatingFieldSim() {
  const [mode, setMode] = useState<"normal" | "swap" | "open">("normal");
  const [speed, setSpeed] = useState(0.4);
  const t = useTime(true);
  const th = 2 * Math.PI * speed * t;
  const cols = [C.d, C.good, C.a];
  const currents = (theta: number) => {
    if (mode === "open") {
      const i = (Math.sqrt(3) / 2) * Math.cos(theta - Math.PI / 6);
      return [i, -i, 0];
    }
    const ph = mode === "swap" ? [0, 2, 1] : [0, 1, 2];
    return ph.map((p) => Math.cos(theta - (p * 2 * Math.PI) / 3));
  };
  const sumOf = (theta: number) => {
    const i = currents(theta);
    let x = 0;
    let y = 0;
    i.forEach((v, k) => {
      const a = (k * 2 * Math.PI) / 3;
      x += v * Math.cos(a);
      y += v * Math.sin(a);
    });
    return { x, y };
  };
  const now = sumOf(th);
  const mag = Math.hypot(now.x, now.y);

  const ref = useCanvas(
    (ctx, w, h) => {
      const cx = Math.min(150, w * 0.3);
      const cy = h / 2;
      const R = Math.min(cx - 20, h / 2 - 24);
      const s = R * 0.5;
      ctx.save();
      ctx.strokeStyle = tc("rgba(15,23,42,.1)");
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.stroke();
      // trace of the tip over a cycle
      ctx.strokeStyle = tc("rgba(217,119,6,.35)");
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const p = sumOf((i / 120) * 2 * Math.PI);
        const px = cx + s * p.x;
        const py = cy - s * p.y;
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      const cur = currents(th);
      const arrow = (x2: number, y2: number, color: string, lw: number) => {
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        const a = Math.atan2(y2 - cy, x2 - cx);
        const L = Math.hypot(x2 - cx, y2 - cy);
        if (L < 6) return;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - 10 * Math.cos(a - 0.4), y2 - 10 * Math.sin(a - 0.4));
        ctx.lineTo(x2 - 10 * Math.cos(a + 0.4), y2 - 10 * Math.sin(a + 0.4));
        ctx.closePath();
        ctx.fill();
      };
      for (let k = 0; k < 3; k++) {
        const a = (k * 2 * Math.PI) / 3;
        ctx.fillStyle = cols[k];
        ctx.globalAlpha = mode === "open" && k === 2 ? 0.25 : 0.9;
        ctx.fillRect(cx + R * Math.cos(a) - 9, cy - R * Math.sin(a) - 9, 18, 18);
        ctx.globalAlpha = 1;
        arrow(cx + s * cur[k] * Math.cos(a), cy - s * cur[k] * Math.sin(a), cols[k], 2.2);
      }
      arrow(cx + s * now.x, cy - s * now.y, tc("#1e293b"), 4);
      ctx.restore();
      ["A", "B", "C"].forEach((nm, k) => {
        const a = (k * 2 * Math.PI) / 3;
        text(ctx, nm, cx + (R + 20) * Math.cos(a), cy - (R + 20) * Math.sin(a) + 4, cols[k], "center", 12);
      });

      // phase currents vs time
      const b: Box = { x: cx * 2 + 30, y: 16, w: w - cx * 2 - 44, h: h - 50 };
      if (b.w < 80) return;
      const X: Range = [0, 2 * Math.PI];
      const Y: Range = [-1.2, 1.2];
      frame(ctx, b, X, Y, { yt: [-1, 0, 1], xl: "פאזה במחזור" });
      for (let k = 0; k < 3; k++) curve(ctx, b, X, Y, (x) => currents(x)[k], cols[k], { w: 2 });
      vline(ctx, b, X, th % (2 * Math.PI), tc("rgba(15,23,42,.5)"));
    },
    [th, mode],
  );

  return (
    <div className="sim">
      <Seg value={mode} onChange={setMode} options={[["normal", "סדר רגיל A-B-C"], ["swap", "B ו-C מוחלפות"], ["open", "פאזה C מנותקת"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.d, "סליל A"], [C.good, "סליל B"], [C.a, "סליל C"], [tc("#1e293b"), "השדה הכולל"]]} />
      <Slider label="מהירות ההצגה" value={speed} min={0.05} max={1.5} step={0.05} onChange={setSpeed} fmt={(x) => `${x.toFixed(2)} סיבובים/שנייה`} />
      <div className="readouts">
        <Stat k="גודל השדה הכולל" v={num(mag, 2)} />
        <Stat k="כיוון הסיבוב" v={mode === "open" ? "אין — השדה רק פועם" : mode === "swap" ? "עם השעון" : "נגד השעון"} tone={mode === "open" ? "bad" : undefined} />
        <Stat k="תיאוריה" v={mode === "open" ? "שדה פועם על ציר אחד" : "קבוע: 1.5 × שדה של סליל"} />
      </div>
    </div>
  );
}
