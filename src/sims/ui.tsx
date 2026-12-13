import type { ReactNode } from "react";
import { Rich } from "../components/Rich";

export function Slider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  log?: boolean;
  onChange: (v: number) => void;
  fmt?: (v: number) => string;
}) {
  const { label, value, min, max, step = 1, log, onChange, fmt } = props;
  const to = (v: number) => (log ? Math.log10(v) : v);
  const from = (s: number) => (log ? Math.pow(10, s) : s);
  return (
    <label className="ctl">
      <span className="ctl-l">
        <Label text={label} />
      </span>
      <input
        dir="ltr"
        type="range"
        min={to(min)}
        max={to(max)}
        step={log ? (to(max) - to(min)) / 240 : step}
        value={to(value)}
        aria-valuetext={fmt ? fmt(value) : String(value)}
        onChange={(e) => onChange(from(Number(e.target.value)))}
      />
      <bdi dir="ltr" className="ctl-v">
        {fmt ? fmt(value) : value}
      </bdi>
    </label>
  );
}

/** Label text where `backticked` parts are isolated as left-to-right (formulas inside Hebrew). */
function Label({ text }: { text: string }) {
  return <Rich text={text} />;
}

export function Stat({ k, v, tone }: { k: string; v: ReactNode; tone?: "good" | "bad" | "warn" }) {
  return (
    <div className={"stat " + (tone ?? "")}>
      <span>
        <Label text={k} />
      </span>
      <bdi>{v}</bdi>
    </div>
  );
}

export function Seg<T extends string>(props: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="group">
      {props.options.map(([v, label]) => (
        <button key={v} type="button" aria-pressed={v === props.value} className={v === props.value ? "on" : ""} onClick={() => props.onChange(v)}>
          <Rich text={label} />
        </button>
      ))}
    </div>
  );
}

export function Legend({ items }: { items: [string, string][] }) {
  return (
    <div className="legend">
      {items.map(([color, label]) => (
        <span key={label}>
          <i style={{ background: color }} aria-hidden />
          <Rich text={label} />
        </span>
      ))}
    </div>
  );
}

/** Compact number formatting for readouts. */
export function num(v: number, digits = 2): string {
  const a = Math.abs(v);
  if (a >= 1000) return v.toFixed(0);
  if (a >= 100) return v.toFixed(0);
  if (a >= 10) return v.toFixed(1);
  return v.toFixed(digits);
}

/** Engineering notation with an SI prefix, e.g. 0.0125 → "12.5 m". */
export function si(v: number, unit: string): string {
  const a = Math.abs(v);
  if (a === 0) return `0 ${unit}`;
  const steps: [number, string][] = [
    [1e9, "G"],
    [1e6, "M"],
    [1e3, "k"],
    [1, ""],
    [1e-3, "m"],
    [1e-6, "µ"],
    [1e-9, "n"],
    [1e-12, "p"],
  ];
  for (const [m, pre] of steps) {
    if (a >= m) return `${num(v / m)} ${pre}${unit}`;
  }
  return `${v.toExponential(1)} ${unit}`;
}
