import { useRef, useState } from "react";
import { C, curve, dot, frame, hline, mapX, mapY, text, useCanvas, useTime, vline, type Box, type Range } from "../lib/canvas";
import { Legend, Seg, Slider, Stat, num, si } from "./ui";
import { tc } from "../lib/theme";

/** RC circuit: step response next to its water-tank analogy, and the same circuit as a low-pass filter. */
export function RcSim() {
  const [R, setR] = useState(5); // kΩ
  const [Cap, setCap] = useState(100); // µF
  const [mode, setMode] = useState<"time" | "freq">("time");
  const [charging, setCharging] = useState(true);
  const [f, setF] = useState(1); // Hz
  const t = useTime(mode === "time");

  const tau = (R * Cap) / 1000; // kΩ·µF = ms → s
  const fc = 1 / (2 * Math.PI * tau);

  // One exponential segment: where it started, from which voltage, towards which target.
  const seg = useRef({ t0: 0, v0: 0, target: 1, tau });
  const vAt = (tt: number) => {
    const s = seg.current;
    return s.target + (s.v0 - s.target) * Math.exp(-(tt - s.t0) / s.tau);
  };
  const restart = (patch: Partial<{ target: number; tau: number }>) => {
    seg.current = { ...seg.current, t0: t, v0: vAt(t), ...patch };
  };

  const v = vAt(t);
  const WIN = 5;

  const timeRef = useCanvas(
    (ctx, w, h) => {
      const s = seg.current;
      const showTank = w > 520;
      const tankW = 46 + ((Cap - 10) / 190) * 64;
      if (showTank) {
        const top = 34;
        const bottom = h - 34;
        const x0 = 62;
        // pipe — thicker when the resistance is small
        const pipe = 3 + 12 / R;
        ctx.fillStyle = C.wall;
        ctx.fillRect(8, bottom - pipe - 6, x0 - 8, pipe);
        ctx.fillStyle = C.water;
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(s.target - v);
        ctx.fillRect(8, bottom - pipe - 6, x0 - 8, pipe);
        ctx.globalAlpha = 1;
        // tank
        const th = bottom - top;
        ctx.fillStyle = tc("rgba(2,132,199,.75)");
        ctx.fillRect(x0, bottom - th * v, tankW, th * v);
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x0, top);
        ctx.lineTo(x0, bottom);
        ctx.lineTo(x0 + tankW, bottom);
        ctx.lineTo(x0 + tankW, top);
        ctx.stroke();
        text(ctx, `${Math.round(v * 100)}%`, x0 + tankW / 2, bottom - th * v - 6, tc("#1e293b"), "center", 12);
        text(ctx, "מיכל = קבל", x0 + tankW / 2, 20, C.text, "center");
        text(ctx, "צינור = נגד", 34, bottom + 14, C.text, "center");
      }
      const left = showTank ? 62 + 110 + 56 : 40;
      const b: Box = { x: left, y: 16, w: w - left - 16, h: h - 52 };
      const X: Range = [0, WIN];
      const Y: Range = [0, 1.08];
      frame(ctx, b, X, Y, { xt: [0, 1, 2, 3, 4, 5], yt: [0, 0.37, 0.63, 1], fy: (y) => `${Math.round(y * 100)}%`, xl: "t [s]" });
      vline(ctx, b, X, s.tau, C.c, "τ");
      vline(ctx, b, X, 5 * s.tau, C.e, "5τ");
      curve(ctx, b, X, Y, (x) => s.target + (s.v0 - s.target) * Math.exp(-x / s.tau), C.a, { w: 2.5 });
      const el = Math.min(t - s.t0, WIN);
      dot(ctx, mapX(b, X, el), mapY(b, Y, vAt(s.t0 + el)), C.b, 6);
    },
    [t, R, Cap, charging, mode],
  );

  const gain = 1 / Math.sqrt(1 + (f / fc) ** 2);
  const phase = -Math.atan(f / fc);

  const freqRef = useCanvas(
    (ctx, w, h) => {
      const b1: Box = { x: 40, y: 14, w: w - 56, h: h * 0.44 - 26 };
      const X: Range = [0, 2];
      const Y: Range = [-1.2, 1.2];
      frame(ctx, b1, X, Y, { xt: [0, 0.5, 1, 1.5, 2], yt: [-1, 0, 1], xl: "מחזורים" });
      curve(ctx, b1, X, Y, (x) => Math.sin(2 * Math.PI * x), tc("rgba(59,91,219,.6)"), { w: 1.6 });
      curve(ctx, b1, X, Y, (x) => gain * Math.sin(2 * Math.PI * x + phase), C.b, { w: 2.6 });

      // Bode magnitude
      const b2: Box = { x: 40, y: h * 0.44 + 22, w: w - 56, h: h * 0.56 - 56 };
      const LX: Range = [-2, 2];
      const DB: Range = [-45, 5];
      frame(ctx, b2, LX, DB, {
        xt: [-2, -1, 0, 1, 2],
        yt: [-40, -20, -3, 0],
        fx: (lv) => (lv < 0 ? String(10 ** lv) : String(10 ** lv)),
        fy: (d) => `${d}dB`,
        xl: "f [Hz]",
      });
      curve(ctx, b2, LX, DB, (lv) => -10 * Math.log10(1 + (10 ** lv / fc) ** 2), C.a, { w: 2.4 });
      vline(ctx, b2, LX, Math.log10(fc), C.c, "f_c");
      hline(ctx, b2, DB, -3, tc("rgba(217,119,6,.5)"));
      const lf = Math.log10(f);
      dot(ctx, mapX(b2, LX, lf), mapY(b2, DB, Math.max(-45, 20 * Math.log10(gain))), C.b, 6);
    },
    [f, R, Cap, mode],
  );

  return (
    <div className="sim">
      <Seg value={mode} onChange={setMode} options={[["time", "בזמן: טעינה ופריקה"], ["freq", "בתדר: מסנן מעביר נמוכים"]]} />
      {mode === "time" ? (
        <>
          <canvas ref={timeRef} className="cv" dir="ltr" />
          <div className="sim-row">
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                const next = !charging;
                restart({ target: next ? 1 : 0 });
                setCharging(next);
              }}
            >
              {charging ? "⚡ עבור לפריקה" : "🔋 עבור לטעינה"}
            </button>
            <button type="button" className="btn" onClick={() => restart({})}>
              התחל מחדש מהמצב הנוכחי
            </button>
          </div>
        </>
      ) : (
        <>
          <canvas ref={freqRef} className="cv tall" dir="ltr" />
          <Legend items={[[tc("rgba(59,91,219,.6)"), "כניסה"], [C.b, "יציאה (על הקבל)"]]} />
          <Slider label="תדר הכניסה" value={f} min={0.01} max={100} log onChange={setF} fmt={(x) => si(x, "Hz")} />
        </>
      )}
      <Slider
        label="התנגדות `R`"
        value={R}
        min={1}
        max={20}
        step={0.5}
        onChange={(x) => {
          restart({ tau: (x * Cap) / 1000 });
          setR(x);
        }}
        fmt={(x) => `${x} kΩ`}
      />
      <Slider
        label="קיבול `C`"
        value={Cap}
        min={10}
        max={200}
        step={10}
        onChange={(x) => {
          restart({ tau: (R * x) / 1000 });
          setCap(x);
        }}
        fmt={(x) => `${x} µF`}
      />
      <div className="readouts">
        <Stat k="קבוע זמן `τ = RC`" v={si(tau, "s")} />
        {mode === "time" ? (
          <>
            <Stat k="מתח על הקבל" v={`${Math.round(v * 100)}%`} />
            <Stat k="זמן ל-99% `(5τ)`" v={si(5 * tau, "s")} />
          </>
        ) : (
          <>
            <Stat k="תדר קטעון `f_c`" v={si(fc, "Hz")} />
            <Stat k="הגבר" v={`${num(gain)} (${num(20 * Math.log10(gain), 1)} dB)`} tone={gain < 0.707 ? "warn" : "good"} />
            <Stat k="פאזה" v={`${num((phase * 180) / Math.PI, 0)}°`} />
          </>
        )}
      </div>
    </div>
  );
}
