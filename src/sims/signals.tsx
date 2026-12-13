import { useState } from "react";
import { C, curve, dot, frame, hline, mapX, mapY, text, useCanvas, vline, type Box, type Range } from "../lib/canvas";
import { Legend, Seg, Slider, Stat, num, si } from "./ui";
import { tc } from "../lib/theme";

/** Sampling & aliasing: a sine, its samples, and the lower-frequency sine the samples "really" describe. */
export function SamplingSim() {
  const [f, setF] = useState(3);
  const [fs, setFs] = useState(20);
  const k = Math.round(f / fs);
  const fa = f - k * fs; // signed alias frequency
  const aliased = f > fs / 2;
  const edge = f === fs / 2; // exactly Nyquist: the samples depend on phase (here they are all zero)

  const ref = useCanvas(
    (ctx, w, h) => {
      const b1: Box = { x: 36, y: 14, w: w - 52, h: h * 0.54 - 34 };
      const X: Range = [0, 1];
      const Y: Range = [-1.25, 1.25];
      frame(ctx, b1, X, Y, { xt: [0, 0.25, 0.5, 0.75, 1], yt: [-1, 0, 1], xl: "t [s]" });
      curve(ctx, b1, X, Y, (t) => Math.sin(2 * Math.PI * f * t), tc("rgba(59,91,219,.6)"), { w: 1.5, n: 900 });
      if (aliased) curve(ctx, b1, X, Y, (t) => Math.sin(2 * Math.PI * fa * t), C.d, { dash: [7, 4], w: 2.2 });
      const y0 = mapY(b1, Y, 0);
      for (let n = 0; n / fs <= 1.0001; n++) {
        const t = n / fs;
        const px = mapX(b1, X, t);
        const py = mapY(b1, Y, Math.sin(2 * Math.PI * f * t));
        ctx.strokeStyle = tc("rgba(13,148,136,.5)");
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, y0);
        ctx.lineTo(px, py);
        ctx.stroke();
        dot(ctx, px, py, C.b, 3.5);
      }

      // Spectrum: the original line and its images around every multiple of fs.
      const b2: Box = { x: 36, y: h * 0.54 + 24, w: w - 52, h: h * 0.46 - 58 };
      const FX: Range = [0, 60];
      const FY: Range = [0, 1.25];
      frame(ctx, b2, FX, FY, { xt: [0, 10, 20, 30, 40, 50, 60], xl: "f [Hz]" });
      const nyq = Math.min(60, fs / 2);
      ctx.fillStyle = tc("rgba(13,148,136,.10)");
      ctx.fillRect(b2.x, b2.y, mapX(b2, FX, nyq) - b2.x, b2.h);
      vline(ctx, b2, FX, fs / 2, C.b, "fs/2");
      vline(ctx, b2, FX, fs, C.text, "fs");
      const spike = (fr: number, hgt: number, color: string, wd: number) => {
        if (fr < 0 || fr > 60) return;
        const px = mapX(b2, FX, fr);
        ctx.strokeStyle = color;
        ctx.lineWidth = wd;
        ctx.beginPath();
        ctx.moveTo(px, b2.y + b2.h);
        ctx.lineTo(px, mapY(b2, FY, hgt));
        ctx.stroke();
        dot(ctx, px, mapY(b2, FY, hgt), color, 3.5);
      };
      const M = Math.ceil(60 / fs) + 1;
      for (let m = -M; m <= M; m++) {
        for (const s of [1, -1]) {
          if (m === 0 && s === 1) continue;
          spike(m * fs + s * f, 0.72, tc("rgba(225,29,72,.75)"), 2);
        }
      }
      spike(f, 1, C.a, 3);
    },
    [f, fs],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend
        items={[
          [tc("rgba(59,91,219,.8)"), "האות האמיתי"],
          [C.b, "דגימות"],
          [C.d, "מה שהדגימות ״מספרות״ (אליאס) / עותקי ספקטרום"],
        ]}
      />
      <Slider label="תדר האות `f`" value={f} min={1} max={30} step={0.5} onChange={setF} fmt={(x) => `${x} Hz`} />
      <Slider label="תדר הדגימה `fs`" value={fs} min={5} max={60} step={1} onChange={setFs} fmt={(x) => `${x} Hz`} />
      <div className="readouts">
        <Stat k="תדר נייקוויסט `fs/2`" v={`${fs / 2} Hz`} />
        <Stat k="מצב" v={aliased ? "אליאסינג!" : edge ? "גבולי — הדגימות תלויות בפאזה" : "דגימה תקינה"} tone={aliased ? "bad" : edge ? "warn" : "good"} />
        <Stat k="התדר שנראה אחרי הדגימה" v={`${num(Math.abs(fa), 1)} Hz`} tone={aliased ? "bad" : undefined} />
        <Stat k="דגימות למחזור" v={num(fs / f, 1)} />
      </div>
    </div>
  );
}

type Wave = "square" | "saw" | "tri";

function coef(wave: Wave, k: number): number {
  if (wave === "square") return k % 2 ? 4 / (Math.PI * k) : 0;
  if (wave === "saw") return ((k % 2 ? 1 : -1) * 2) / (Math.PI * k);
  return k % 2 ? (((k - 1) / 2) % 2 ? -1 : 1) * (8 / (Math.PI * Math.PI * k * k)) : 0;
}

function ideal(wave: Wave, x: number): number {
  const ph = ((x % 1) + 1) % 1; // 0..1 of a period
  if (wave === "square") return ph < 0.5 ? 1 : -1;
  if (wave === "saw") return ph < 0.5 ? 2 * ph : 2 * ph - 2;
  return ph < 0.25 ? 4 * ph : ph < 0.75 ? 2 - 4 * ph : 4 * ph - 4;
}

/** Fourier synthesis: build a waveform by adding harmonics one at a time. */
export function FourierSim() {
  const [wave, setWave] = useState<Wave>("square");
  const [N, setN] = useState(3);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b1: Box = { x: 36, y: 14, w: w - 52, h: h * 0.58 - 34 };
      const X: Range = [0, 2];
      const Y: Range = [-1.4, 1.4];
      frame(ctx, b1, X, Y, { xt: [0, 0.5, 1, 1.5, 2], yt: [-1, 0, 1], xl: "מחזורים" });
      curve(ctx, b1, X, Y, (x) => ideal(wave, x), tc("rgba(15,23,42,.28)"), { w: 1.4, n: 1200 });
      curve(
        ctx,
        b1,
        X,
        Y,
        (x) => {
          let s = 0;
          for (let k = 1; k <= N; k++) s += coef(wave, k) * Math.sin(2 * Math.PI * k * x);
          return s;
        },
        C.b,
        { w: 2.4, n: 1200 },
      );

      const b2: Box = { x: 36, y: h * 0.58 + 22, w: w - 52, h: h * 0.42 - 56 };
      const KX: Range = [0, 31];
      const KY: Range = [0, 1.35];
      frame(ctx, b2, KX, KY, { xt: [1, 5, 10, 15, 20, 25, 30], xl: "מספר ההרמוניה k" });
      for (let k = 1; k <= 30; k++) {
        const a = Math.abs(coef(wave, k));
        if (a === 0) continue;
        const px = mapX(b2, KX, k);
        const on = k <= N;
        ctx.strokeStyle = on ? C.a : tc("rgba(15,23,42,.16)");
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px, b2.y + b2.h);
        ctx.lineTo(px, mapY(b2, KY, a));
        ctx.stroke();
      }
      text(ctx, "משרעת כל הרמוניה (הספקטרום)", b2.x + b2.w - 4, b2.y + 14, C.text, "right");
    },
    [wave, N],
  );

  const used = Array.from({ length: N }, (_, i) => i + 1).filter((k) => coef(wave, k) !== 0).length;

  return (
    <div className="sim">
      <Seg value={wave} onChange={setWave} options={[["square", "גל ריבועי"], ["saw", "שן מסור"], ["tri", "גל משולש"]]} />
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend items={[[tc("rgba(15,23,42,.4)"), "הגל האידיאלי"], [C.b, "סכום ההרמוניות עד k"]]} />
      <Slider label="הרמוניות עד `k =`" value={N} min={1} max={30} step={1} onChange={setN} />
      <div className="readouts">
        <Stat k="סינוסים בסכום" v={used} />
        <Stat k="קצב דעיכת המשרעות" v={wave === "tri" ? "1/k² (אות רציף)" : "1/k (יש קפיצה)"} />
        <Stat k="הרמוניות קיימות" v={wave === "saw" ? "כולן" : "אי-זוגיות בלבד"} />
      </div>
    </div>
  );
}

/** Active noise cancelling: noise + delayed, scaled anti-noise. Shows why timing error kills high frequencies. */
export function AncSim() {
  const [f, setF] = useState(200);
  const [dt, setDt] = useState(50); // µs
  const [a, setA] = useState(1);

  const phiOf = (freq: number) => 2 * Math.PI * freq * dt * 1e-6;
  const resOf = (freq: number) => Math.sqrt(Math.max(0, 1 + a * a - 2 * a * Math.cos(phiOf(freq))));
  const phi = phiOf(f);
  const res = resOf(f);
  const db = 20 * Math.log10(Math.max(res, 1e-4));

  const ref = useCanvas(
    (ctx, w, h) => {
      const b1: Box = { x: 40, y: 14, w: w - 56, h: h * 0.5 - 32 };
      const X: Range = [0, 3];
      const Y: Range = [-2.7, 2.7];
      frame(ctx, b1, X, Y, { xt: [0, 1, 2, 3], yt: [-2, -1, 0, 1, 2], xl: "מחזורים" });
      curve(ctx, b1, X, Y, (x) => Math.sin(2 * Math.PI * x), tc("rgba(225,29,72,.7)"), { w: 1.6 });
      curve(ctx, b1, X, Y, (x) => -a * Math.sin(2 * Math.PI * x - phi), tc("rgba(59,91,219,.7)"), { w: 1.6 });
      curve(ctx, b1, X, Y, (x) => Math.sin(2 * Math.PI * x) - a * Math.sin(2 * Math.PI * x - phi), C.good, { w: 2.8 });

      const b2: Box = { x: 40, y: h * 0.5 + 22, w: w - 56, h: h * 0.5 - 56 };
      const LX: Range = [Math.log10(50), Math.log10(5000)];
      const DB: Range = [-40, 8];
      frame(ctx, b2, LX, DB, {
        xt: [100, 200, 500, 1000, 2000, 5000].map((v) => Math.log10(v)),
        yt: [-40, -20, 0, 6],
        fx: (lv) => (10 ** lv >= 1000 ? `${Math.round(10 ** lv / 1000)}k` : String(Math.round(10 ** lv))),
        fy: (d) => `${d}dB`,
        xl: "תדר הרעש [Hz]",
      });
      ctx.fillStyle = tc("rgba(225,29,72,.09)");
      ctx.fillRect(b2.x, b2.y, b2.w, mapY(b2, DB, 0) - b2.y);
      hline(ctx, b2, DB, 0, tc("rgba(15,23,42,.4)"), "0dB = בלי ביטול");
      curve(ctx, b2, LX, DB, (lv) => Math.max(-40, 20 * Math.log10(Math.max(resOf(10 ** lv), 1e-4))), C.good, { w: 2.4, n: 500 });
      dot(ctx, mapX(b2, LX, Math.log10(f)), mapY(b2, DB, Math.max(-40, Math.min(8, db))), C.c, 6);
    },
    [f, dt, a],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv tall" dir="ltr" />
      <Legend items={[[tc("rgba(225,29,72,.8)"), "רעש"], [tc("rgba(59,91,219,.8)"), "אנטי-רעש מהרמקול"], [C.good, "מה שהאוזן שומעת"]]} />
      <Slider label="תדר הרעש" value={f} min={50} max={5000} log onChange={(x) => setF(Math.round(x))} fmt={(x) => si(x, "Hz")} />
      <Slider label="שגיאת תזמון `Δt`" value={dt} min={0} max={500} step={5} onChange={setDt} fmt={(x) => `${x} µs`} />
      <Slider label="יחס המשרעות `a`" value={a} min={0} max={1.5} step={0.01} onChange={setA} fmt={(x) => x.toFixed(2)} />
      <div className="readouts">
        <Stat k="שגיאת פאזה `φ = 360°·f·Δt`" v={`${num((phi * 180) / Math.PI, 1)}°`} />
        <Stat k="משרעת השארית" v={num(res)} />
        <Stat
          k={db <= 0 ? "הנחתת הרעש" : "הרעש התגבר!"}
          v={res < 1e-3 ? "ביטול מלא" : `${num(db, 1)} dB`}
          tone={db < -10 ? "good" : db <= 0 ? "warn" : "bad"}
        />
      </div>
    </div>
  );
}
