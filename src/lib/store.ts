import { useSyncExternalStore } from "react";

const KEY = "omek.progress.v1";

export interface TopicProgress {
  read?: boolean;
  sim?: boolean;
  quizBest?: number; // 0..1
  quizLast?: number; // 0..1
  quizAt?: number; // ms timestamp of the last quiz
  attempts?: number;
  wrong?: string[]; // question ids missed in the last attempt
  open?: Record<string, 0 | 1 | 2>; // self-rating per open question
  openAt?: Record<string, number>; // when each rating was set — the newest wins when devices merge
  touchedAt?: number;
  /** ISO days on which the topic quiz was passed (70%+) — "mastered" needs two of them a few days apart. */
  passDays?: string[];
  /** Last time the 60-second pitch drill was done. */
  pitchAt?: number;
  /** Best result of the block-order drill (0..1). */
  flowBest?: number;
}

/** Spaced repetition: one card per quiz question, in Leitner boxes 1..5. Key: "topicId:questionId". */
export interface Card {
  box: number;
  due: number; // ms timestamp
  at: number; // last answer, ms
}

export interface ExamResult {
  at: number;
  score: number;
  total: number;
}

export interface AppState {
  topics: Record<string, TopicProgress>;
  days: string[]; // ISO dates on which something was studied
  exams: ExamResult[];
  /** Set by "reset progress": anything older than this from another device is dropped on sync. */
  resetAt?: number;
  /** XP earned per day (ISO date → points). */
  xp?: Record<string, number>;
  cards?: Record<string, Card>;
  /** Screening date (ISO day) for the pace plan. */
  examDate?: string;
  examDateAt?: number;
}

const empty = (): AppState => ({ topics: {}, days: [], exams: [] });

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Keeps only well-formed entries, so a damaged or hand-edited file can't crash the app. */
function sanitize(raw: unknown): AppState | null {
  if (!isObj(raw) || !isObj(raw.topics)) return null;
  const topics: Record<string, TopicProgress> = {};
  for (const [id, v] of Object.entries(raw.topics)) if (isObj(v)) topics[id] = v as TopicProgress;
  const days = Array.isArray(raw.days) ? raw.days.filter((d): d is string => typeof d === "string") : [];
  const exams: ExamResult[] = [];
  if (Array.isArray(raw.exams)) {
    for (const e of raw.exams) {
      if (isObj(e) && typeof e.at === "number" && typeof e.score === "number" && typeof e.total === "number" && e.total > 0) {
        exams.push({ at: e.at, score: e.score, total: e.total });
      }
    }
  }
  const out: AppState = { topics, days, exams };
  if (typeof raw.resetAt === "number") out.resetAt = raw.resetAt;
  if (isObj(raw.xp)) {
    const xp: Record<string, number> = {};
    for (const [d, v] of Object.entries(raw.xp)) if (typeof v === "number" && v >= 0) xp[d] = v;
    out.xp = xp;
  }
  if (isObj(raw.cards)) {
    const cards: Record<string, Card> = {};
    for (const [k, v] of Object.entries(raw.cards)) {
      if (isObj(v) && typeof v.box === "number" && typeof v.due === "number" && typeof v.at === "number") cards[k] = { box: v.box, due: v.due, at: v.at };
    }
    out.cards = cards;
  }
  if (typeof raw.examDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.examDate)) {
    out.examDate = raw.examDate;
    if (typeof raw.examDateAt === "number") out.examDateAt = raw.examDateAt;
  }
  return out;
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return sanitize(JSON.parse(raw)) ?? empty();
  } catch {
    /* corrupted or unavailable storage — start clean */
  }
  return empty();
}

let state: AppState = load();
const listeners = new Set<() => void>();

function commit(next: AppState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked — keep working in memory */
  }
  listeners.forEach((l) => l());
}

const pad = (n: number) => String(n).padStart(2, "0");
export function isoDay(d = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function withToday(days: string[]): string[] {
  const t = isoDay();
  return days.includes(t) ? days : [...days, t];
}

export function patchTopic(id: string, fn: (p: TopicProgress) => TopicProgress) {
  const cur = state.topics[id] ?? {};
  commit({
    ...state,
    topics: { ...state.topics, [id]: { ...fn(cur), touchedAt: Date.now() } },
    days: withToday(state.days),
  });
}

/** Days until a card in each box comes back. */
export const BOX_DAYS = [0, 1, 3, 7, 14, 30];

/** Record answers to quiz questions: right moves a card up a box, wrong sends it back to box 1. */
export function answerCards(results: { key: string; right: boolean }[]) {
  if (!results.length) return;
  const now = Date.now();
  const cards = { ...(state.cards ?? {}) };
  for (const { key, right } of results) {
    const cur = cards[key];
    const box = right ? Math.min(5, (cur?.box ?? 0) + 1) : 1;
    // a wrong answer comes back in the next session; a right one after the box's interval
    const due = right ? now + BOX_DAYS[box] * 86400000 - 3600000 : now + 10 * 60000;
    cards[key] = { box, due, at: now };
  }
  commit({ ...state, cards, days: withToday(state.days) });
}

export function setExamDate(day: string | undefined) {
  const next = { ...state, examDateAt: Date.now() };
  if (day) next.examDate = day;
  else delete next.examDate;
  commit(next);
}

export function addExam(result: ExamResult) {
  commit({
    ...state,
    exams: [...state.exams, result].slice(-30),
    days: withToday(state.days),
  });
}

export function resetAll() {
  commit({ ...empty(), resetAt: Date.now() });
}

export function exportJson(): string {
  return JSON.stringify(state, null, 2);
}

export function importJson(text: string): boolean {
  try {
    const next = sanitize(JSON.parse(text));
    if (!next) return false;
    commit(next);
    return true;
  } catch {
    return false;
  }
}

export function useStore(): AppState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}

// ---------------------------------------------------------------------------
// Sync support
// ---------------------------------------------------------------------------
export const getState = (): AppState => state;

/** Runs `cb` after every change to the progress. Returns an unsubscribe function. */
export function onChange(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Validates a document that came from another device. */
export const parseState = (raw: unknown): AppState | null => sanitize(raw);

/** Replaces the progress (used after merging with another device). */
export function replaceState(next: AppState) {
  commit(next);
}

function mergeTopic(a: TopicProgress, b: TopicProgress): TopicProgress {
  // The newer quiz attempt decides "last" and "wrong"; everything else only grows.
  const newer = (b.quizAt ?? 0) > (a.quizAt ?? 0) ? b : a;
  // Open-question ratings: the most recent one wins, so lowering a rating sticks.
  const open: Record<string, 0 | 1 | 2> = { ...(a.open ?? {}) };
  const openAt: Record<string, number> = { ...(a.openAt ?? {}) };
  for (const [k, v] of Object.entries(b.open ?? {})) {
    const ta = a.openAt?.[k] ?? 0;
    const tb = b.openAt?.[k] ?? 0;
    if (open[k] === undefined || tb > ta || (tb === ta && v > open[k])) {
      open[k] = v;
      if (tb) openAt[k] = tb;
    }
  }
  const out: TopicProgress = {
    read: a.read || b.read || undefined,
    sim: a.sim || b.sim || undefined,
    quizBest: Math.max(a.quizBest ?? -1, b.quizBest ?? -1),
    quizLast: newer.quizLast,
    quizAt: newer.quizAt,
    wrong: newer.wrong,
    attempts: Math.max(a.attempts ?? 0, b.attempts ?? 0) || undefined,
    open: Object.keys(open).length ? open : undefined,
    openAt: Object.keys(openAt).length ? openAt : undefined,
    touchedAt: Math.max(a.touchedAt ?? 0, b.touchedAt ?? 0) || undefined,
    passDays: [...new Set([...(a.passDays ?? []), ...(b.passDays ?? [])])].sort(),
    pitchAt: Math.max(a.pitchAt ?? 0, b.pitchAt ?? 0) || undefined,
    flowBest: Math.max(a.flowBest ?? -1, b.flowBest ?? -1),
  };
  if (!out.passDays?.length) delete out.passDays;
  if ((out.flowBest ?? -1) < 0) delete out.flowBest;
  if ((out.quizBest ?? -1) < 0) delete out.quizBest;
  for (const k of Object.keys(out) as (keyof TopicProgress)[]) if (out[k] === undefined) delete out[k];
  return out;
}

/** Combines two devices' progress without losing anything either one learned. */
export function mergeStates(a: AppState, b: AppState): AppState {
  // A reset on either device wins over anything recorded before it.
  const resetAt = Math.max(a.resetAt ?? 0, b.resetAt ?? 0);
  const keep = (s: AppState): AppState => {
    if (!resetAt || (s.resetAt ?? 0) >= resetAt) return s;
    const day = isoDay(new Date(resetAt));
    return {
      topics: Object.fromEntries(Object.entries(s.topics).filter(([, t]) => (t.touchedAt ?? 0) > resetAt)),
      days: s.days.filter((d) => d >= day),
      exams: s.exams.filter((e) => e.at > resetAt),
      xp: Object.fromEntries(Object.entries(s.xp ?? {}).filter(([d]) => d >= day)),
      cards: Object.fromEntries(Object.entries(s.cards ?? {}).filter(([, c]) => c.at > resetAt)),
    };
  };
  const x = keep(a);
  const y = keep(b);
  const topics: Record<string, TopicProgress> = { ...x.topics };
  for (const [id, t] of Object.entries(y.topics)) topics[id] = topics[id] ? mergeTopic(topics[id], t) : t;
  const days = [...new Set([...x.days, ...y.days])].sort();
  const seen = new Set<number>();
  const exams = [...x.exams, ...y.exams]
    .filter((e) => (seen.has(e.at) ? false : (seen.add(e.at), true)))
    .sort((p, q) => p.at - q.at)
    .slice(-30);
  const out: AppState = { topics, days, exams };
  if (resetAt) out.resetAt = resetAt;
  const xp: Record<string, number> = { ...(x.xp ?? {}) };
  for (const [d, v] of Object.entries(y.xp ?? {})) xp[d] = Math.max(xp[d] ?? 0, v);
  if (Object.keys(xp).length) out.xp = xp;
  const cards: Record<string, Card> = { ...(x.cards ?? {}) };
  for (const [k, c] of Object.entries(y.cards ?? {})) if (!cards[k] || c.at > cards[k].at) cards[k] = c;
  if (Object.keys(cards).length) out.cards = cards;
  const dateFrom = (x.examDateAt ?? 0) >= (y.examDateAt ?? 0) ? x : y;
  if (dateFrom.examDate) out.examDate = dateFrom.examDate;
  if (dateFrom.examDateAt) out.examDateAt = dateFrom.examDateAt;
  return out;
}

// ---------------------------------------------------------------------------
// XP: small rewards for studying, counted per day (for the daily goal).
// ---------------------------------------------------------------------------
export const DAILY_GOAL = 40;

export function award(points: number) {
  if (points <= 0) return;
  const today = isoDay();
  const xp = { ...(state.xp ?? {}) };
  xp[today] = (xp[today] ?? 0) + points;
  commit({ ...state, xp, days: withToday(state.days) });
}

export const totalXp = (s: AppState) => Object.values(s.xp ?? {}).reduce((a, b) => a + b, 0);

/** Level n needs 100·n·(n+1)/2 XP in total: 100, 300, 600, … */
export function levelOf(xp: number): {
  level: number;
  into: number;
  need: number;
} {
  let level = 1;
  let base = 0;
  while (xp >= base + 100 * level) {
    base += 100 * level;
    level++;
  }
  return { level, into: xp - base, need: 100 * level };
}
