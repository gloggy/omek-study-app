import { STAGE_LABEL, type Topic } from "../data/types";
import { pathRank, stageOf } from "../data/curriculum";
import { TOPICS, topicById } from "../data";
import { isoDay, type AppState, type TopicProgress } from "./store";

export type Level = "new" | "learning" | "understood" | "mastered";

export const LEVEL_LABEL: Record<Level, string> = {
  new: "טרם התחלתי",
  learning: "בתהליך",
  understood: "הבנתי",
  mastered: "שולט",
};

const REVIEW_AFTER_DAYS = 7;
const PASS = 0.7;

export function openAvg(topic: Topic, p: TopicProgress | undefined): number {
  if (!topic.open.length) return 1;
  const sum = topic.open.reduce((acc, o) => acc + (p?.open?.[o.id] ?? 0) / 2, 0);
  return sum / topic.open.length;
}

export function openDone(topic: Topic, p: TopicProgress | undefined): number {
  return topic.open.filter((o) => p?.open?.[o.id] !== undefined).length;
}

/** 0..1 — weighted: explanation 20%, simulation 10%, quiz 50%, open questions 20%. */
export function score(topic: Topic, p: TopicProgress | undefined): number {
  if (!p) return 0;
  const parts: [number, number][] = [
    [0.2, p.read ? 1 : 0],
    [0.5, p.quizBest ?? 0],
    [0.2, openAvg(topic, p)],
  ];
  if (topic.sim) parts.push([0.1, p.sim ? 1 : 0]);
  const total = parts.reduce((a, [w]) => a + w, 0);
  return parts.reduce((a, [w, v]) => a + w * v, 0) / total;
}

/** Days on which the topic quiz was passed. Older progress only knows the last quiz day. */
function passDays(p: TopicProgress): string[] {
  if (p.passDays?.length) return p.passDays;
  return p.quizAt && (p.quizBest ?? 0) >= PASS ? [isoDay(new Date(p.quizAt))] : [];
}

const RETAIN_GAP_DAYS = 3;

/** Passed the quiz again at least a few days after the first pass — the knowledge stayed. */
export function retained(p: TopicProgress | undefined): boolean {
  if (!p) return false;
  const d = passDays(p);
  if (d.length < 2) return false;
  return (Date.parse(d[d.length - 1]) - Date.parse(d[0])) / 86400000 >= RETAIN_GAP_DAYS;
}

export function level(topic: Topic, p: TopicProgress | undefined): Level {
  if (!p || !p.touchedAt) return "new";
  const quiz = p.quizBest ?? 0;
  if (p.read && quiz >= 0.85 && openAvg(topic, p) >= 0.75 && (!topic.sim || p.sim) && retained(p)) return "mastered";
  if (p.read && quiz >= PASS) return "understood";
  return "learning";
}

export function needsReview(topic: Topic, p: TopicProgress | undefined): string | null {
  if (!p || !p.quizAt) return null;
  if (p.quizLast !== undefined && p.quizLast < PASS) return "המבחן האחרון היה מתחת ל-70%";
  const days = Math.floor((Date.now() - p.quizAt) / 86400000);
  if (days >= REVIEW_AFTER_DAYS) return `עברו ${days} ימים מאז המבחן — כדאי לרענן`;
  return null;
}

export function missing(topic: Topic, p: TopicProgress | undefined): string[] {
  const out: string[] = [];
  if (!p?.read) out.push("לקרוא את ההסבר");
  if (topic.sim && !p?.sim) out.push("להתנסות בסימולציה");
  if ((p?.quizBest ?? 0) < PASS) out.push("לעבור את המבחן (70%+)");
  if (openDone(topic, p) < topic.open.length) out.push("לענות על שאלות המיון");
  if (!out.length && !retained(p)) out.push(`לעבור את המבחן שוב אחרי ${RETAIN_GAP_DAYS} ימים לפחות (בדיקת זכירה)`);
  return out;
}

export interface Rec {
  topic: Topic;
  reason: string;
  rank: number;
}

/**
 * What to study next: topics already started first; then, stage by stage, the
 * topics whose foundations (prerequisites and the earlier stage of the same
 * domain) are already in place.
 */
export function recommend(state: AppState): Rec[] {
  const done = (t: Topic) => {
    const l = level(t, state.topics[t.id]);
    return l === "understood" || l === "mastered";
  };
  const recs: Rec[] = [];
  for (const topic of TOPICS) {
    const p = state.topics[topic.id];
    if (done(topic)) continue;
    const base = pathRank(topic.id, topic.category);
    if (level(topic, p) === "learning") {
      recs.push({
        topic,
        reason: `כבר התחלת — נשאר: ${missing(topic, p).join(" · ")}`,
        rank: base - 100000,
      });
      continue;
    }
    const unmet = topic.prereqs.map((id) => topicById(id)).filter((t): t is Topic => !!t && !done(t));
    const st = stageOf(topic.id);
    const earlier = TOPICS.filter((t) => t.category === topic.category && stageOf(t.id) < st && !done(t));
    if (unmet.length) {
      recs.push({
        topic,
        reason: `מומלץ קודם: ${unmet.map((t) => t.title).join(", ")}`,
        rank: base + 50000,
      });
    } else if (earlier.length) {
      recs.push({
        topic,
        reason: `כדאי לסיים קודם את ${STAGE_LABEL[stageOf(earlier[0].id)]} בתחום הזה`,
        rank: base + 40000,
      });
    } else {
      const reason = st === 1 ? "שלב 1 — יסודות שכל התחום נשען עליהם" : topic.prereqs.length ? "היסודות שהוא נשען עליהם כבר אצלך" : "השלב הקודם בתחום כבר אצלך";
      recs.push({ topic, reason, rank: base });
    }
  }
  return recs.sort((a, b) => a.rank - b.rank);
}

export function reviews(state: AppState): { topic: Topic; reason: string }[] {
  return TOPICS.flatMap((topic) => {
    const reason = needsReview(topic, state.topics[topic.id]);
    return reason ? [{ topic, reason }] : [];
  });
}

export function overall(state: AppState, topics: Topic[] = TOPICS): number {
  if (!topics.length) return 0;
  return topics.reduce((a, t) => a + score(t, state.topics[t.id]), 0) / topics.length;
}

export function countAtLeastUnderstood(state: AppState, topics: Topic[] = TOPICS): number {
  return topics.filter((t) => {
    const l = level(t, state.topics[t.id]);
    return l === "understood" || l === "mastered";
  }).length;
}

/** Consecutive study days ending today (or yesterday, so the streak survives until tonight). */
export function streak(days: string[]): number {
  const set = new Set(days);
  const d = new Date();
  if (!set.has(isoDay(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(isoDay(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
