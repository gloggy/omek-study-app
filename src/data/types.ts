import { tc } from "../lib/theme";
export type Track = "systems" | "foundations" | "lab";
/** 1 = basics everything else leans on, 2 = builds on them, 3 = advanced. */
export type Stage = 1 | 2 | 3;
export type Category = "general" | "electrical" | "circuits" | "signals" | "digital" | "cs" | "physics" | "control" | "optics" | "devices";

/** Lesson building blocks. Text supports **bold** and `ltr math`. */
export type Block =
  | { t: "h"; text: string }
  | { t: "p"; text: string }
  | { t: "analogy"; title: string; text: string }
  | { t: "formula"; text: string; note?: string }
  | { t: "key"; text: string }
  | { t: "list"; items: string[] }
  | { t: "interview"; text: string }
  | { t: "fig"; id: string; caption: string }
  | { t: "ex"; title: string; problem: string; steps: string[]; answer: string }
  | { t: "pitfall"; text: string };

export interface Question {
  id: string;
  kind: "theory" | "practice";
  q: string;
  options: string[];
  correct: number;
  explain: string;
}

export interface OpenQ {
  id: string;
  q: string;
  answer: string;
}

export interface Video {
  title: string;
  channel: string;
  /** YouTube search query — the link opens a search, so it never goes dead. */
  query: string;
  lang: "he" | "en";
  why: string;
}

export interface Topic {
  id: string;
  title: string;
  emoji: string;
  track: Track;
  category: Category;
  summary: string;
  /** University courses whose material this topic leans on. */
  courses: string[];
  /** Recommended (soft) prerequisites — ids of other topics. */
  prereqs: string[];
  minutes: number;
  /** Block diagram of the system, in signal-flow order. */
  flow?: string[];
  lesson: Block[];
  sim?: string;
  /** More simulations, shown after the main one in the simulation tab. */
  extraSims?: { id: string; title: string; intro?: string; tasks?: string[] }[];
  /** Illustrations shown in the simulation tab. */
  simFigs?: { id: string; caption: string }[];
  /** Good external simulators for the topic. */
  links?: { title: string; site: string; url: string; why: string }[];
  simIntro?: string;
  simTasks?: string[];
  videos: Video[];
  quiz: Question[];
  open: OpenQ[];
}

export interface Planned {
  id: string;
  title: string;
  emoji: string;
  track: Track;
  category: Category;
  summary: string;
}

// --- tiny builders so the content files stay readable -----------------------
export const h = (text: string): Block => ({ t: "h", text });
export const p = (text: string): Block => ({ t: "p", text });
export const an = (title: string, text: string): Block => ({ t: "analogy", title, text });
export const fm = (text: string, note?: string): Block => ({ t: "formula", text, note });
export const key = (text: string): Block => ({ t: "key", text });
export const li = (...items: string[]): Block => ({ t: "list", items });
export const iv = (text: string): Block => ({ t: "interview", text });
/** Illustration from src/figs, shown beside the section it is placed in. */
export const fig = (id: string, caption: string): Block => ({ t: "fig", id, caption });
/** Worked example: a problem, the steps, and the result. */
export const ex = (title: string, problem: string, steps: string[], answer: string): Block => ({ t: "ex", title, problem, steps, answer });
/** A common mistake worth warning about. */
export const pit = (text: string): Block => ({ t: "pitfall", text });

export const q = (
  id: string,
  kind: Question["kind"],
  question: string,
  options: string[],
  correct: number,
  explain: string,
): Question => ({ id, kind, q: question, options, correct, explain });

export const oq = (id: string, question: string, answer: string): OpenQ => ({ id, q: question, answer });

export const vid = (
  title: string,
  channel: string,
  query: string,
  why: string,
  lang: Video["lang"] = "en",
): Video => ({ title, channel, query, why, lang });

export const TRACK_LABEL: Record<Track, string> = {
  systems: "איך זה עובד",
  foundations: "יסודות מהקורסים",
  lab: "ניסויים בפיזיקה",
};

/** One colour per domain, used for tiles, topic headers and progress. */
export const CATEGORY_COLOR: Record<Category, string> = {
  circuits: tc("#ea580c"),
  signals: tc("#2563eb"),
  digital: tc("#0d9488"),
  cs: tc("#16a34a"),
  control: tc("#db2777"),
  optics: tc("#0891b2"),
  devices: tc("#7c3aed"),
  general: tc("#65a30d"),
  electrical: tc("#d97706"),
  physics: tc("#dc2626"),
};

export const STAGE_LABEL: Record<Stage, string> = {
  1: "שלב 1 · יסודות",
  2: "שלב 2 · בונים על הבסיס",
  3: "שלב 3 · מתקדם",
};

export const STAGE_HINT: Record<Stage, string> = {
  1: "הבסיס שכל השאר נשען עליו — כדאי להתחיל כאן",
  2: "נושאים שמשתמשים ישירות בשלב 1",
  3: "נושאים מורכבים שמחברים כמה רעיונות יחד",
};

export const CATEGORY_LABEL: Record<Category, string> = {
  general: "מערכות כלליות",
  electrical: "מערכות חשמליות",
  circuits: "מעגלים חשמליים",
  signals: "אותות ועיבוד אותות",
  digital: "ספרתי ותכן לוגי",
  cs: "מבני נתונים ואלגוריתמים",
  physics: "ניסויים מכוננים",
  control: "בקרה",
  optics: "אופטיקה ואלקטרואופטיקה",
  devices: "התקני מל״מ וננו",
};
