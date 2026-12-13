import { useState } from "react";
import { C, curve, dot, frame, hline, mapX, mapY, text, useCanvas, vline, type Box, type Range } from "../lib/canvas";
import { Legend, Seg, Slider, Stat, num, si } from "./ui";
import { tc } from "../lib/theme";

// ---------------------------------------------------------------------------
// Dipole antenna: radiation pattern vs. electrical length
// ---------------------------------------------------------------------------
function pattern(theta: number, L: number): number {
  const s = Math.sin(theta);
  if (Math.abs(s) < 1e-4) return 0;
  const kl = Math.PI * L; // k·L/2 with L in wavelengths
  return Math.abs((Math.cos(kl * Math.cos(theta)) - Math.cos(kl)) / s);
}

const BANDS: [string, number][] = [
  ["רדיו FM", 100],
  ["GPS", 1575],
  ["WiFi", 2400],
  ["5G", 3500],
];

export function AntennaSim() {
  const [L, setL] = useState(0.5);
  const [f, setF] = useState(100); // MHz
  const lambda = 299.792458 / f; // m

  const ref = useCanvas(
    (ctx, w, h) => {
      const side = w > 480 ? 120 : 0;
      // current distribution along the wire
      if (side) {
        const cx = 60;
        const cy = h / 2;
        const half = ((h - 70) / 2) * (L / 2);
        ctx.strokeStyle = tc("#1e293b");
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy - half);
        ctx.lineTo(cx, cy + half);
        ctx.stroke();
        ctx.beginPath();
        for (let i = 0; i <= 120; i++) {
          const z = -L / 2 + (L * i) / 120;
          const cur = Math.sin(2 * Math.PI * (L / 2 - Math.abs(z)));
          const px = cx + cur * 34;
          const py = cy - (z / (L / 2)) * half;
          if (i) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        }
        ctx.strokeStyle = C.c;
        ctx.lineWidth = 2;
        ctx.stroke();
        dot(ctx, cx, cy, C.d, 4);
        text(ctx, "זרם לאורך החוט", cx, 16, C.c, "center");
        text(ctx, "הזנה", cx - 10, cy + 4, C.d, "right");
      }
      // polar pattern
      const cx = side + (w - side) / 2;
      const cy = h / 2;
      const Rm = Math.min((w - side) / 2 - 16, h / 2 - 18);
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      for (const r of [0.25, 0.5, 0.75, 1]) {
        ctx.beginPath();
        ctx.arc(cx, cy, Rm * r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - Rm, cy);
      ctx.lineTo(cx + Rm, cy);
      ctx.moveTo(cx, cy - Rm);
      ctx.lineTo(cx, cy + Rm);
      ctx.stroke();
      let max = 1e-9;
      for (let i = 0; i <= 720; i++) max = Math.max(max, pattern((i / 720) * Math.PI * 2, L));
      ctx.beginPath();
      for (let i = 0; i <= 720; i++) {
        const th = (i / 720) * Math.PI * 2;
        const r = (pattern(th, L) / max) * Rm;
        const px = cx + r * Math.sin(th);
        const py = cy - r * Math.cos(th);
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.fillStyle = tc("rgba(59,91,219,.22)");
      ctx.fill();
      ctx.strokeStyle = C.a;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      // the dipole itself, along the vertical axis
      ctx.strokeStyle = tc("#1e293b");
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 14);
      ctx.lineTo(cx, cy + 14);
      ctx.stroke();
      text(ctx, "ציר האנטנה", cx + 6, cy - Rm + 12, C.text);
      text(ctx, "בניצב לאנטנה", cx + Rm - 4, cy - 6, C.text, "right");
    },
    [L],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend items={[[C.a, "עוצמת הקרינה בכל כיוון (חתך אנכי)"], [C.c, "גל עומד של זרם"]]} />
      <Slider label="אורך האנטנה `L` (באורכי גל)" value={L} min={0.1} max={2} step={0.05} onChange={setL} fmt={(x) => `${x.toFixed(2)} λ`} />
      <div className="sim-row">
        {BANDS.map(([name, mhz]) => (
          <button key={name} type="button" className={"btn" + (f === mhz ? " primary" : "")} onClick={() => setF(mhz)}>
            {name}
          </button>
        ))}
      </div>
      <Slider label="תדר" value={f} min={1} max={6000} log onChange={(x) => setF(Number(x.toPrecision(3)))} fmt={(x) => si(x * 1e6, "Hz")} />
      <div className="readouts">
        <Stat k="אורך גל `λ = c/f`" v={si(lambda, "m")} />
        <Stat k="דיפול חצי-גל `(λ/2)`" v={si(lambda / 2, "m")} />
        <Stat k="מונופול רבע-גל `(λ/4)`" v={si(lambda / 4, "m")} />
        <Stat k="האורך הפיזי שבחרת" v={si(lambda * L, "m")} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// IR remote — NEC frame, 38 kHz carrier, ambient light
// ---------------------------------------------------------------------------
const CMDS: [string, number][] = [
  ["הפעלה", 0x45],
  ["ווליום +", 0x46],
  ["ווליום −", 0x15],
  ["ערוץ +", 0x47],
];
const lsb = (byte: number) => Array.from({ length: 8 }, (_, i) => (byte >> i) & 1);

export function RemoteSim() {
  const [cmd, setCmd] = useState(0x45);
  const [mod, setMod] = useState<"on" | "off">("on");
  const [amb, setAmb] = useState(0.2);

  const addr = 0x00;
  const bits = [...lsb(addr), ...lsb(~addr & 255), ...lsb(cmd), ...lsb(~cmd & 255)];
  const T = 0.5625; // ms
  const stuck = mod === "off" && amb > 0.3;

  const ref = useCanvas(
    (ctx, w, h) => {
      // --- A: whole frame envelope --------------------------------------
      const bA: Box = { x: 14, y: 24, w: w - 28, h: 54 };
      const XA: Range = [0, 69];
      text(ctx, "הפריים המלא (~68ms): פתיח, ואז 32 ביטים", bA.x + bA.w, 14, C.text, "right");
      ctx.strokeStyle = C.grid;
      ctx.strokeRect(bA.x, bA.y, bA.w, bA.h);
      const burst = (t0: number, dur: number, color: string) => {
        ctx.fillStyle = color;
        ctx.fillRect(mapX(bA, XA, t0), bA.y + 8, Math.max(1, (dur / 69) * bA.w), bA.h - 8);
      };
      burst(0, 9, C.e);
      let t = 13.5;
      const names = ["כתובת", "~כתובת", "פקודה", "~פקודה"];
      const cols = [C.a, tc("rgba(59,91,219,.5)"), C.b, tc("rgba(13,148,136,.5)")];
      bits.forEach((bit, i) => {
        const byte = Math.floor(i / 8);
        const len = bit ? 4 * T : 2 * T;
        if (i % 8 === 0) {
          let span = 0;
          for (let j = i; j < i + 8; j++) span += bits[j] ? 4 * T : 2 * T;
          text(ctx, names[byte], mapX(bA, XA, t + span / 2), bA.y + bA.h + 28, cols[byte], "center");
        }
        burst(t, T, cols[byte]);
        if (w > 520) text(ctx, String(bit), mapX(bA, XA, t + len / 2), bA.y + bA.h + 13, tc("#1e293b"), "center", 10);
        t += len;
      });
      burst(t, T, C.text);
      text(ctx, "פתיח 9ms", mapX(bA, XA, 4.5), bA.y + bA.h + 13, C.e, "center");

      // --- B: what the photodiode sees for a "0" then a "1" -------------
      const top = bA.y + bA.h + 52;
      const bB: Box = { x: 40, y: top, w: w - 56, h: h - top - 30 };
      const XB: Range = [0, 4.1];
      const YB: Range = [0, 1.5];
      frame(ctx, bB, XB, YB, { xt: [0, 1, 2, 3, 4], yt: [0, 0.5, 1], xl: "t [ms]", yl: "מה שהפוטודיודה רואה: ביט ״0״ ואחריו ביט ״1״" });
      const inBurst = (ms: number) => (ms >= 0 && ms < T) || (ms >= 2 * T && ms < 3 * T) || (ms >= 6 * T && ms < 7 * T);
      const A = 0.4;
      curve(
        ctx,
        bB,
        XB,
        YB,
        (ms) => {
          const ambient = amb * (1 + 0.04 * Math.sin(2 * Math.PI * 0.1 * ms));
          if (!inBurst(ms)) return ambient;
          if (mod === "off") return ambient + A;
          return ambient + (Math.floor(ms * 38 * 2) % 2 === 0 ? A : 0);
        },
        stuck ? C.d : C.c,
        { w: 1.4, n: Math.floor(bB.w * 3) },
      );
      hline(ctx, bB, YB, amb, tc("rgba(15,23,42,.35)"), "אור סביבה");
      if (mod === "off") hline(ctx, bB, YB, 0.3, C.d, "סף המקלט");
      text(ctx, "0", mapX(bB, XB, T), bB.y + bB.h - 6, tc("#1e293b"), "center", 13);
      text(ctx, "1", mapX(bB, XB, 4 * T), bB.y + bB.h - 6, tc("#1e293b"), "center", 13);
      vline(ctx, bB, XB, 2 * T, tc("rgba(15,23,42,.25)"));
      vline(ctx, bB, XB, 6 * T, tc("rgba(15,23,42,.25)"));
    },
    [cmd, mod, amb],
  );

  return (
    <div className="sim">
      <div className="sim-row">
        {CMDS.map(([name, code]) => (
          <button key={code} type="button" className={"btn" + (cmd === code ? " primary" : "")} onClick={() => setCmd(code)}>
            {name}
          </button>
        ))}
      </div>
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Seg value={mod} onChange={setMod} options={[["on", "עם גל נושא 38kHz"], ["off", "בלי אפנון (פולסים פשוטים)"]]} />
      <Slider label="עוצמת אור הסביבה" value={amb} min={0} max={1} step={0.02} onChange={setAmb} fmt={(x) => `${Math.round(x * 100)}%`} />
      <div className="readouts">
        <Stat k="קוד הפקודה (משודר מה-LSB)" v={`0x${cmd.toString(16).toUpperCase().padStart(2, "0")} = ${lsb(cmd).reverse().join("")}`} />
        <Stat k="מחזורי נושא בכל פרץ" v={`${Math.round(T * 38)}`} />
        <Stat
          k="המקלט"
          v={
            mod === "on"
              ? "מסנן 38kHz מעביר רק את הנושא — קליטה נקייה"
              : stuck
                ? "אור הסביבה מעל הסף — לא רואה פולסים"
                : "עובד, כל עוד חשוך מספיק"
          }
          tone={mod === "on" ? "good" : stuck ? "bad" : "warn"}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Battery: open-circuit voltage curve + internal resistance under load
// ---------------------------------------------------------------------------
const OCV: [number, number][] = [
  [0, 3.0],
  [0.05, 3.3],
  [0.1, 3.45],
  [0.3, 3.6],
  [0.5, 3.7],
  [0.7, 3.85],
  [0.9, 4.05],
  [1, 4.2],
];
function ocv(s: number): number {
  for (let i = 1; i < OCV.length; i++) {
    if (s <= OCV[i][0]) {
      const [x0, y0] = OCV[i - 1];
      const [x1, y1] = OCV[i];
      return y0 + ((s - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return 4.2;
}

export function BatterySim() {
  const [soc, setSoc] = useState(0.8);
  const [RL, setRL] = useState(2);
  const [temp, setTemp] = useState(25);

  const E = ocv(soc);
  const r = 0.08 * (temp < 25 ? 1 + 0.06 * (25 - temp) : 1 - 0.008 * (temp - 25));
  const I = E / (RL + r);
  const V = E - I * r;
  const P = V * I;
  const heat = I * I * r;
  const eff = RL / (RL + r);
  const hours = (3 * soc) / I;

  const ref = useCanvas(
    (ctx, w, h) => {
      const stacked = w < 560;
      const gap = 56;
      const bw = stacked ? w - 60 : (w - 60 - gap) / 2;
      const bh = stacked ? h / 2 - 52 : h - 52;
      const b1: Box = { x: 44, y: 18, w: bw, h: bh };
      const X: Range = [0, 1];
      const Y: Range = [2.4, 4.4];
      frame(ctx, b1, X, Y, { xt: [0, 0.25, 0.5, 0.75, 1], yt: [2.5, 3, 3.5, 4], fx: (v) => `${v * 100}%`, fy: (v) => `${v}V`, xl: "טעינה", yl: "מתח" });
      curve(ctx, b1, X, Y, ocv, C.a, { w: 2.4 });
      curve(ctx, b1, X, Y, (s) => ocv(s) - (ocv(s) / (RL + r)) * r, C.d, { w: 2, dash: [6, 4] });
      hline(ctx, b1, Y, 3.0, tc("rgba(225,29,72,.45)"), "ניתוק 3.0V");
      const px = mapX(b1, X, soc);
      dot(ctx, px, mapY(b1, Y, E), C.a, 5);
      dot(ctx, px, mapY(b1, Y, V), C.d, 6);

      const b2: Box = stacked ? { x: 44, y: h / 2 + 22, w: bw, h: bh } : { x: 44 + bw + gap, y: 18, w: bw, h: bh };
      const LX: Range = [-2, 1.4];
      const pmax = (E * E) / (4 * r);
      const PY: Range = [0, pmax * 1.15];
      frame(ctx, b2, LX, PY, {
        xt: [-2, -1, 0, 1],
        yt: [0, pmax / 2, pmax],
        fx: (lv) => `${10 ** lv}Ω`,
        fy: (v) => `${num(v, 0)}W`,
        xl: "התנגדות העומס",
        yl: "הספק",
      });
      curve(ctx, b2, LX, PY, (lv) => (E * E * 10 ** lv) / (10 ** lv + r) ** 2, C.b, { w: 2.4 });
      curve(ctx, b2, LX, PY, (lv) => (E * E * r) / (10 ** lv + r) ** 2, C.c, { w: 1.8, dash: [5, 4] });
      vline(ctx, b2, LX, Math.log10(r), C.text, "R = r");
      dot(ctx, mapX(b2, LX, Math.log10(RL)), mapY(b2, PY, P), C.b, 6);
    },
    [soc, RL, temp],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Legend
        items={[
          [C.a, "מתח בריקם E (בלי עומס)"],
          [C.d, "מתח בהדקים תחת העומס"],
          [C.b, "הספק לעומס"],
          [C.c, "חום שנשאר בסוללה"],
        ]}
      />
      <Slider label="מצב טעינה" value={soc} min={0} max={1} step={0.01} onChange={setSoc} fmt={(x) => `${Math.round(x * 100)}%`} />
      <Slider label="התנגדות העומס `R`" value={RL} min={0.02} max={20} log onChange={setRL} fmt={(x) => si(x, "Ω")} />
      <Slider label="טמפרטורה" value={temp} min={-15} max={45} step={1} onChange={setTemp} fmt={(x) => `${x}°C`} />
      <div className="readouts">
        <Stat k="התנגדות פנימית `r`" v={si(r, "Ω")} tone={temp < 5 ? "warn" : undefined} />
        <Stat k="זרם" v={si(I, "A")} />
        <Stat k="מתח בהדקים" v={`${num(V)} V`} tone={V < 3.0 ? "bad" : "good"} />
        <Stat k="נצילות `R/(R+r)`" v={`${Math.round(eff * 100)}%`} tone={eff < 0.7 ? "warn" : "good"} />
        <Stat k="חום בסוללה `I²r`" v={si(heat, "W")} tone={heat > 3 ? "bad" : undefined} />
        <Stat k="זמן עבודה `(3Ah)`" v={V < 3.0 ? "המכשיר נכבה" : hours > 1 ? `${num(hours, 1)} שעות` : `${num(hours * 60, 0)} דקות`} tone={V < 3.0 ? "bad" : undefined} />
      </div>
    </div>
  );
}
