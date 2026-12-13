import { TOPICS } from "../data";
import type { Topic } from "../data/types";
import type { QuizItem } from "../components/Quiz";
import type { AppState } from "./store";

const MAX_DUE = 12;
const SESSION = 15;

/** Topics the student has started: read the lesson or took the quiz. */
export function studiedTopics(state: AppState): Topic[] {
  return TOPICS.filter((t) => state.topics[t.id]?.read || state.topics[t.id]?.quizAt);
}

/**
 * Questions for today's review: cards whose time has come (oldest first), then
 * questions not seen yet from topics already studied, up to one session.
 */
export function dailyPlan(state: AppState, now = Date.now()) {
  const topics = studiedTopics(state);
  const cards = state.cards ?? {};
  const all: QuizItem[] = TOPICS.flatMap((t) =>
    t.quiz.map((qq) => ({
      ...qq,
      id: `${t.id}:${qq.id}`,
      topicTitle: t.title,
    })),
  );
  const byId = new Map(all.map((q) => [q.id, q]));

  const dueKeys = Object.entries(cards)
    .filter(([k, c]) => c.due <= now && byId.has(k))
    .sort((a, b) => a[1].due - b[1].due)
    .map(([k]) => k);
  const dueAll = dueKeys.length;
  const picked = dueKeys.slice(0, MAX_DUE).map((k) => byId.get(k)!);

  // new questions: spread over the studied topics, the least-practised topic first
  const unseen = topics.map((t) => ({ t, qs: t.quiz.filter((qq) => !cards[`${t.id}:${qq.id}`]) })).filter((x) => x.qs.length);
  unseen.sort((a, b) => b.qs.length / b.t.quiz.length - a.qs.length / a.t.quiz.length);
  const fresh: QuizItem[] = [];
  for (let round = 0; picked.length + fresh.length < SESSION && unseen.some((x) => x.qs.length > round); round++) {
    for (const x of unseen) {
      if (picked.length + fresh.length >= SESSION) break;
      const qq = x.qs[round];
      if (qq) fresh.push(byId.get(`${x.t.id}:${qq.id}`)!);
    }
  }
  return {
    topics,
    questions: [...picked, ...fresh],
    due: picked.length,
    dueAll,
    fresh: fresh.length,
  };
}

/** How many questions are due now, for the home page. */
export function dueCount(state: AppState, now = Date.now()): number {
  const ids = new Set(TOPICS.flatMap((t) => t.quiz.map((qq) => `${t.id}:${qq.id}`)));
  return Object.entries(state.cards ?? {}).filter(([k, c]) => c.due <= now && ids.has(k)).length;
}
