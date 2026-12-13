import { useEffect, useMemo, useState } from "react";
import { C, text, useCanvas, useTime } from "../lib/canvas";
import { Seg, Slider, Stat, num, si } from "./ui";
import { tc } from "../lib/theme";

// Deterministic pseudo-random so particles don't jump between renders.
function seeded(n: number): number[] {
  const out: number[] = [];
  let s = 1234567;
  for (let i = 0; i < n; i++) {
    s = (s * 16807) % 2147483647;
    out.push(s / 2147483647);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Smoke detector: photoelectric (scattering) vs. ionisation (current drop)
// ---------------------------------------------------------------------------
export function SmokeSim() {
  const [kind, setKind] = useState<"photo" | "ion">("photo");
  const [density, setDensity] = useState(0.1);
  const [thr, setThr] = useState(0.4);
  const t = useTime(true);
  const rnd = useMemo(() => seeded(400), []);

  const signal = kind === "photo" ? density : 1 - 0.7 * density; // normalised sensor output
  const level = density; // "how much smoke the electronics think there is"
  const alarm = level > thr;

  const ref = useCanvas(
    (ctx, w, h) => {
      const m = 14;
      ctx.fillStyle = tc("#f1f5f9");
      ctx.strokeStyle = C.wall;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(m, m, w - 2 * m, h - 2 * m, 16);
      else ctx.rect(m, m, w - 2 * m, h - 2 * m);
      ctx.fill();
      ctx.stroke();
      const cy = h / 2;
      const N = Math.round(density * 90);

      if (kind === "photo") {
        const ledX = m + 34;
        const beamEnd = w - m - 40;
        const half = 16;
        // beam
        const g = ctx.createLinearGradient(ledX, 0, beamEnd, 0);
        g.addColorStop(0, tc("rgba(225,29,72,.42)"));
        g.addColorStop(1, tc("rgba(225,29,72,.10)"));
        ctx.fillStyle = g;
        ctx.fillRect(ledX, cy - half, beamEnd - ledX, half * 2);
        // LED, light trap, photodiode + baffle
        ctx.fillStyle = C.d;
        ctx.fillRect(ledX - 16, cy - 12, 16, 24);
        text(ctx, "LED", ledX - 8, cy - 18, C.d, "center");
        ctx.fillStyle = tc("#334155");
        ctx.fillRect(beamEnd, cy - 30, 22, 60);
        text(ctx, "מלכודת אור", beamEnd + 10, cy - 36, C.text, "center");
        const pdx = w / 2;
        const pdy = h - m - 20;
        ctx.fillStyle = C.b;
        ctx.fillRect(pdx - 18, pdy, 36, 10);
        text(ctx, "פוטודיודה", pdx, pdy + 24 > h - 4 ? pdy - 6 : pdy + 24, C.b, "center");
        ctx.fillStyle = C.wall;
        ctx.fillRect(pdx - 60, pdy - 22, 34, 6);
        ctx.fillRect(pdx + 26, pdy - 22, 34, 6);
        // particles
        for (let i = 0; i < N; i++) {
          const x = m + 10 + ((rnd[i] * (w - 2 * m - 20) + t * (8 + rnd[i + 100] * 14)) % (w - 2 * m - 20));
          const y = m + 10 + ((rnd[i + 200] * (h - 2 * m - 20) + Math.sin(t * 0.7 + i) * 6 + (h - 2 * m - 20)) % (h - 2 * m - 20));
          const lit = Math.abs(y - cy) < half && x > ledX && x < beamEnd;
          if (lit && i % 3 === 0) {
            ctx.strokeStyle = tc("rgba(225,29,72,.30)");
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(pdx + (rnd[i + 300] - 0.5) * 30, pdy);
            ctx.stroke();
          }
          ctx.fillStyle = lit ? tc("#e11d48") : tc("rgba(71,85,105,.45)");
          ctx.beginPath();
          ctx.arc(x, y, lit ? 3 : 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // plates
        const px0 = m + 60;
        const px1 = w - m - 60;
        ctx.fillStyle = C.c;
        ctx.fillRect(px0, m + 22, px1 - px0, 7);
        ctx.fillRect(px0, h - m - 29, px1 - px0, 7);
        text(ctx, "+", px0 - 12, m + 31, C.c, "center", 14);
        text(ctx, "−", px0 - 12, h - m - 20, C.c, "center", 14);
        ctx.fillStyle = C.e;
        ctx.beginPath();
        ctx.arc(m + 30, cy, 9, 0, Math.PI * 2);
        ctx.fill();
        text(ctx, "Am-241 (α)", m + 30, cy + 26, C.e, "center");
        const top = m + 34;
        const span = h - 2 * m - 68;
        const speed = 40 * (1 - 0.75 * density);
        for (let i = 0; i < 40; i++) {
          const x = px0 + rnd[i] * (px1 - px0);
          const dir = i % 2 ? 1 : -1;
          const raw = (rnd[i + 100] * span + dir * t * speed) % span;
          const y = top + (raw < 0 ? raw + span : raw);
          ctx.fillStyle = dir > 0 ? C.b : C.d;
          ctx.beginPath();
          ctx.arc(x, y, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < N; i++) {
          const x = px0 + ((rnd[i + 150] * (px1 - px0) + t * (5 + rnd[i] * 8)) % (px1 - px0));
          const y = top + rnd[i + 250] * span;
          ctx.fillStyle = tc("rgba(71,85,105,.5)");
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (alarm && Math.floor(t * 4) % 2 === 0) {
        ctx.strokeStyle = C.d;
        ctx.lineWidth = 5;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(m, m, w - 2 * m, h - 2 * m, 16);
      else ctx.rect(m, m, w - 2 * m, h - 2 * m);
        ctx.stroke();
      }
    },
    [t, kind, density, thr],
  );

  return (
    <div className="sim">
      <Seg value={kind} onChange={setKind} options={[["photo", "פוטואלקטרי (פיזור אור)"], ["ion", "יינון (זרם יונים)"]]} />
      <canvas ref={ref} className="cv" dir="ltr" />
      <div className="sim-row">
        <button type="button" className="btn" onClick={() => setDensity(0.02)}>
          אוויר נקי
        </button>
        <button type="button" className="btn" onClick={() => setDensity(0.3)}>
          טוסט שרוף 🍞
        </button>
        <button type="button" className="btn" onClick={() => setDensity(0.85)}>
          שריפה 🔥
        </button>
      </div>
      <Slider label="צפיפות העשן" value={density} min={0} max={1} step={0.01} onChange={setDensity} fmt={(x) => `${Math.round(x * 100)}%`} />
      <Slider label="סף האזעקה" value={thr} min={0.05} max={0.95} step={0.01} onChange={setThr} fmt={(x) => `${Math.round(x * 100)}%`} />
      <div className="meter" dir="ltr">
        <div className="meter-fill" style={{ width: `${level * 100}%`, background: alarm ? C.d : C.b }} />
        <div className="meter-thr" style={{ left: `${thr * 100}%` }} />
      </div>
      <div className="readouts">
        <Stat
          k={kind === "photo" ? "אור שמגיע לפוטודיודה" : "זרם היונים"}
          v={`${Math.round(signal * 100)}%${kind === "ion" ? " מהרגיל" : ""}`}
        />
        <Stat k="מצב" v={alarm ? "🚨 אזעקה" : "שקט"} tone={alarm ? "bad" : "good"} />
        <Stat
          k="משמעות הסף"
          v={thr < 0.25 ? "רגיש — הרבה אזעקות שווא" : thr > 0.6 ? "אטום — גילוי מאוחר" : "פשרה סבירה"}
          tone={thr < 0.25 || thr > 0.6 ? "warn" : "good"}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Drain trap: a water seal behaves like a U-tube manometer
// ---------------------------------------------------------------------------
export function DrainSim() {
  const [dp, setDp] = useState(0); // Pa in the drain line, relative to the room
  const [seal, setSeal] = useState(50); // mm
  const [vent, setVent] = useState<"off" | "on">("off");

  const eff = vent === "on" ? dp * 0.08 : dp;
  const dh = eff / 9.81; // mm of water (ρ = 1000 kg/m³ → 1 Pa ≈ 0.102 mm)
  const hold = 9.81 * seal; // Pa the seal withstands under suction
  const suction = -dh >= seal;
  const [dry, setDry] = useState(false); // the water was sucked out and has not been replaced
  useEffect(() => {
    if (suction) setDry(true);
  }, [suction]);
  const brokenSuction = suction || dry;
  const brokenPush = !dry && dh >= 2 * seal;
  const broken = brokenSuction || brokenPush;

  const ref = useCanvas(
    (ctx, w, h) => {
      const s = 1.15; // px per mm
      const pw = 42;
      const yB = h - 22;
      const yDip = yB - pw;
      const yW = yDip - seal * s;
      const xL = Math.max(70, w / 2 - 110);
      const xR = xL + 150;
      const top = 16;

      // water levels
      let yLeft = yW;
      let yRight = yW;
      if (dh < 0) yLeft = Math.min(yDip, yW + -dh * s); // suction: room side is pulled down, outlet spills over the weir
      else {
        const d = Math.min(seal, dh / 2) * s;
        yRight = yW + d;
        yLeft = yW - d;
      }

      ctx.fillStyle = tc("rgba(2,132,199,.8)");
      if (!brokenSuction) {
        ctx.fillRect(xL - pw / 2, yLeft, pw, yB - yLeft);
        ctx.fillRect(xL - pw / 2, yDip, xR - xL + pw, pw);
        ctx.fillRect(xR - pw / 2, yRight, pw, yB - yRight);
      } else {
        ctx.fillRect(xL - pw / 2, yDip + pw * 0.45, xR - xL + pw, pw * 0.55);
      }

      // walls
      ctx.strokeStyle = C.wall;
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.beginPath();
      // outer wall
      ctx.moveTo(xL - pw / 2, top);
      ctx.lineTo(xL - pw / 2, yB);
      ctx.lineTo(xR + pw / 2, yB);
      ctx.lineTo(xR + pw / 2, yW);
      ctx.lineTo(w - 12, yW);
      ctx.stroke();
      ctx.beginPath();
      // inner wall between the two arms
      ctx.moveTo(xL + pw / 2, top);
      ctx.lineTo(xL + pw / 2, yDip);
      ctx.lineTo(xR - pw / 2, yDip);
      ctx.lineTo(xR - pw / 2, yW - pw);
      ctx.lineTo(w - 12, yW - pw);
      ctx.stroke();

      // seal depth marker
      ctx.strokeStyle = C.c;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(xR + pw / 2 + 8, yW);
      ctx.lineTo(xR + pw / 2 + 60, yW);
      ctx.moveTo(xR + pw / 2 + 8, yDip);
      ctx.lineTo(xR + pw / 2 + 60, yDip);
      ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, `מחסום ${seal} מ״מ`, xR + pw / 2 + 64, (yW + yDip) / 2 + 4, C.c);

      text(ctx, "מהכיור ↓", xL, top + 12, C.text, "center");
      text(ctx, "אוויר החדר", xL - pw / 2 - 8, top + 30, C.text, "right");
      text(ctx, "→ לביוב", w - 16, yW - pw - 8, C.text, "right");
      text(ctx, vent === "on" ? "צינור אוורור פתוח לגג ↑" : "אין אוורור", w - 16, top + 12, vent === "on" ? C.good : C.d, "right");

      if (broken) {
        ctx.fillStyle = tc("rgba(202,138,4,.85)");
        const bx = brokenSuction ? xL : xL;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc(bx + (i % 2 ? 8 : -8), yDip - 14 - i * 26, 5 + (i % 3), 0, Math.PI * 2);
          ctx.fill();
        }
        text(ctx, brokenSuction ? (suction ? "המים נשאבו — גזי ביוב עולים" : "הסיפון נשאר ריק — גזים עולים") : "גז מבעבע דרך המים", xL + pw / 2 + 10, top + 52, C.d);
      }
    },
    [dp, seal, vent, dry],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Seg value={vent} onChange={setVent} options={[["off", "בלי צינור אוורור"], ["on", "עם צינור אוורור"]]} />
      <div className="sim-row">
        <button type="button" className="btn" onClick={() => setDp(0)}>
          מצב מנוחה
        </button>
        <button
          type="button"
          className={"btn" + (dry ? " primary" : "")}
          onClick={() => {
            setDp(0);
            setDry(false);
          }}
        >
          הזרם מים בכיור 💧
        </button>
        <button type="button" className="btn" onClick={() => setDp(-700)}>
          שטיפת אסלה בקומה מעל 🚽
        </button>
        <button type="button" className="btn" onClick={() => setDp(600)}>
          לחץ חוזר מהביוב
        </button>
      </div>
      <Slider label="לחץ בצנרת (יחסית לחדר)" value={dp} min={-1200} max={1200} step={20} onChange={setDp} fmt={(x) => `${x} Pa`} />
      <Slider label="עומק מחסום המים" value={seal} min={25} max={100} step={5} onChange={setSeal} fmt={(x) => `${x} mm`} />
      <div className="readouts">
        <Stat k="הלחץ שמגיע לסיפון" v={`${num(eff, 0)} Pa`} />
        <Stat k="הזזת עמודת המים `Δh = ΔP/ρg`" v={`${num(Math.abs(dh), 0)} mm`} />
        <Stat k="תת-לחץ שהמחסום מחזיק `(ρ·g·h)`" v={`${num(hold, 0)} Pa`} />
        <Stat k="מחסום המים" v={dry && !suction ? "ריק — צריך להזרים מים" : broken ? "נשבר — ריח בבית" : "שלם"} tone={broken ? "bad" : "good"} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// FDM 3D printer: layer height vs. quality, time and flow; stepper resolution
// ---------------------------------------------------------------------------
export function PrinterSim() {
  const [lh, setLh] = useState(0.2); // mm
  const [speed, setSpeed] = useState(60); // mm/s
  const [micro, setMicro] = useState<"1" | "4" | "16" | "32">("16");
  const t = useTime(true);

  const Rmm = 10;
  const layers = Math.ceil(Rmm / lh);
  const pathPerLayer = 420; // mm, average for this part
  const minutes = (layers * pathPerLayer) / speed / 60;
  const flow = 0.45 * lh * speed; // mm³/s
  const stepMm = 40 / (200 * Number(micro)); // GT2 belt, 20-tooth pulley → 40 mm per revolution

  const ref = useCanvas(
    (ctx, w, h) => {
      const s = Math.min((w - 60) / (2 * Rmm + 2), (h - 56) / (Rmm + 1));
      const cx = w / 2;
      const bed = h - 26;
      ctx.fillStyle = C.wall;
      ctx.fillRect(cx - (Rmm + 1) * s, bed, (2 * Rmm + 2) * s, 6);
      text(ctx, "מצע מחומם", cx, bed + 20, C.text, "center");
      // ideal outline
      ctx.strokeStyle = tc("rgba(15,23,42,.3)");
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, bed, Rmm * s, Math.PI, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      // layers, built up over time
      const shown = Math.floor((t * speed * 0.12) % (layers + Math.max(6, layers * 0.25)));
      const n = Math.min(layers, shown);
      for (let i = 0; i < n; i++) {
        const z = (i + 0.5) * lh;
        if (z >= Rmm) break;
        const half = Math.sqrt(Rmm * Rmm - z * z) * s;
        const y = bed - (i + 1) * lh * s;
        ctx.fillStyle = i % 2 ? tc("rgba(13,148,136,.85)") : tc("rgba(13,148,136,.62)");
        ctx.fillRect(cx - half, y, half * 2, Math.max(1, lh * s - 0.6));
      }
      // nozzle
      if (n < layers) {
        const z = (n + 0.5) * lh;
        const half = Math.sqrt(Math.max(0, Rmm * Rmm - z * z)) * s;
        const y = bed - (n + 1) * lh * s;
        const nx = cx + half * Math.sin(t * 3);
        ctx.fillStyle = C.c;
        ctx.beginPath();
        ctx.moveTo(nx, y);
        ctx.lineTo(nx - 8, y - 14);
        ctx.lineTo(nx + 8, y - 14);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(nx - 10, y - 30, 20, 16);
      }
      text(ctx, `שכבה ${n} מתוך ${layers}`, 16, 20, C.text, "left", 12);
    },
    [t, lh, speed],
  );

  return (
    <div className="sim">
      <canvas ref={ref} className="cv" dir="ltr" />
      <Slider label="גובה שכבה" value={lh} min={0.08} max={0.6} step={0.02} onChange={setLh} fmt={(x) => `${x.toFixed(2)} mm`} />
      <Slider label="מהירות הדפסה" value={speed} min={20} max={200} step={5} onChange={setSpeed} fmt={(x) => `${x} mm/s`} />
      <div className="sim-row">
        <span className="ctl-l">מיקרו-צעדים במנוע:</span>
        <Seg value={micro} onChange={setMicro} options={[["1", "צעד מלא"], ["4", "1/4"], ["16", "1/16"], ["32", "1/32"]]} />
      </div>
      <div className="readouts">
        <Stat k="מספר שכבות (גובה 10 מ״מ)" v={layers} />
        <Stat k="זמן הדפסה משוער" v={`${num(minutes, 0)} דקות`} tone={minutes > 60 ? "warn" : undefined} />
        <Stat k="״מדרגה״ מקסימלית במשטח" v={si(lh / 1000, "m")} tone={lh > 0.3 ? "warn" : "good"} />
        <Stat
          k="ספיקת פלסטיק (רוחב×גובה×מהירות)"
          v={`${num(flow, 1)} mm³/s`}
          tone={flow > 12 ? "bad" : "good"}
        />
        <Stat k="גבול ההתכה של הראש" v={flow > 12 ? "חרגת (~12) — תת-שיחול" : "בתוך הגבול (~12)"} tone={flow > 12 ? "bad" : "good"} />
        <Stat k="רזולוציית XY (צעד אחד)" v={si(stepMm / 1000, "m")} />
      </div>
    </div>
  );
}
