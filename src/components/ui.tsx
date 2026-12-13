import type { ReactNode } from "react";
import { CATEGORY_COLOR, CATEGORY_LABEL, type Topic } from "../data/types";
import { LEVEL_LABEL, level, score, type Level } from "../lib/progress";
import type { TopicProgress } from "../lib/store";
import { THEME, setTheme } from "../lib/theme";

export function LevelChip({ lvl }: { lvl: Level }) {
  return <span className={"chip lvl-" + lvl}>{LEVEL_LABEL[lvl]}</span>;
}

export function Bar({ value, tone }: { value: number; tone?: string }) {
  return (
    <div className="bar" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className={"bar-fill " + (tone ?? "")} style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  );
}

export function Ring({ value, size = 120, children }: { value: number; size?: number; children?: ReactNode }) {
  const r = size / 2 - 9;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-bg" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          className="ring-fg"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, Math.max(0, value)))}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  );
}

export function TopicCard({ topic, progress, note }: { topic: Topic; progress: TopicProgress | undefined; note?: string }) {
  const lvl = level(topic, progress);
  const sc = score(topic, progress);
  return (
    <a className={"tcard lvl-" + lvl} href={`#/topic/${topic.id}`} style={{ ["--dc" as string]: CATEGORY_COLOR[topic.category] }}>
      <div className="tcard-top">
        <span className="tcard-emoji" aria-hidden>
          {topic.emoji}
        </span>
        <span className="tcard-cat">{CATEGORY_LABEL[topic.category]}</span>
        <LevelChip lvl={lvl} />
      </div>
      <h3>{topic.title}</h3>
      <p>{note ?? topic.summary}</p>
      <div className="tcard-foot">
        <Bar value={sc} />
        <span>{Math.round(sc * 100)}%</span>
      </div>
    </a>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children}
    </header>
  );
}

/** Switches between the dark (default) and light theme. Reloads the page. */
export function ThemeToggle() {
  const dark = THEME === "dark";
  return (
    <button type="button" className="theme-toggle" onClick={() => setTheme(dark ? "light" : "dark")} aria-label={dark ? "מעבר למצב בהיר" : "מעבר למצב כהה"}>
      <span aria-hidden>{dark ? "☀️" : "🌙"}</span>
      <span>{dark ? "מצב בהיר" : "מצב כהה"}</span>
    </button>
  );
}
