import { useMemo, useState } from "react";
import type { OpenQ, Topic } from "../data/types";
import { Quiz } from "../components/Quiz";
import { FlowDrill } from "../components/Drills";
import { PageHead } from "../components/ui";
import { answerCards, award, getState, useStore, type AppState } from "../lib/store";
import { dailyPlan } from "../lib/daily";
import { OpenCard } from "./TopicView";

type Step = "quiz" | "open" | "flow" | "done";

/** Today's ~20-minute session: due review questions, one interview question, one block-order drill. */
export function DailyView() {
  useStore();
  // The plan is fixed when the page opens, so answering doesn't reshuffle it.
  const plan = useMemo(() => buildSession(getState()), []);
  const steps: Step[] = [...(plan.questions.length ? (["quiz"] as Step[]) : []), ...(plan.open ? (["open"] as Step[]) : []), ...(plan.flow ? (["flow"] as Step[]) : []), "done"];
  const [k, setK] = useState(0);
  const step = steps[Math.min(k, steps.length - 1)];
  const next = () => setK((x) => x + 1);

  if (!plan.studied) {
    return (
      <div>
        <PageHead title="אימון היום" sub="חזרה מרווחת על מה שכבר למדת." />
        <div className="empty">
          <p>האימון היומי חוזר על נושאים שכבר התחלת. התחל נושא ראשון, ומחר יחכה לך כאן אימון.</p>
          <a className="btn primary" href="#/map">
            למפת הנושאים
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="daily">
      <PageHead title="אימון היום" sub={`כ-${plan.minutes} דקות: ${plan.summary}`} />
      <ol className="daily-steps">
        {steps
          .filter((s) => s !== "done")
          .map((s, i) => (
            <li key={s} className={steps.indexOf(step) > i ? "past" : s === step ? "on" : ""}>
              {s === "quiz" ? `${plan.questions.length} שאלות חזרה` : s === "open" ? "שאלת ראיון" : "סידור בלוקים"}
            </li>
          ))}
      </ol>

      {step === "quiz" && (
        <>
          <p className="muted small">
            {plan.due} שאלות שהגיע זמנן לחזור
            {plan.fresh ? ` ועוד ${plan.fresh} חדשות מנושאים שלמדת` : ""}. תשובה נכונה מרחיקה את השאלה (יום, 3, 7, 14, 30 ימים); טעות מחזירה אותה להתחלה.
          </p>
          <Quiz
            questions={plan.questions}
            doneLabel="סיום החזרה"
            onFinish={(correct, _total, wrongIds) => {
              award(correct * 2);
              answerCards(
                plan.questions.map((qq) => ({
                  key: qq.id,
                  right: !wrongIds.includes(qq.id),
                })),
              );
            }}
            onRestart={next}
          />
          <div className="sim-row">
            <button type="button" className="btn primary" onClick={next}>
              {steps[k + 1] === "done" ? "סיום" : "לשלב הבא ←"}
            </button>
          </div>
        </>
      )}

      {step === "open" && plan.open && (
        <>
          <p className="muted small">
            מתוך <a href={`#/topic/${plan.open.topic.id}/open`}>{plan.open.topic.title}</a>. ענה בקול או בכתב לפני שאתה חושף את התשובה, ואז דרג את עצמך.
          </p>
          <OpenCard topic={plan.open.topic} o={plan.open.o} i={0} rating={getState().topics[plan.open.topic.id]?.open?.[plan.open.o.id]} />
          <div className="sim-row">
            <button type="button" className="btn primary" onClick={next}>
              {steps[k + 1] === "done" ? "סיום" : "לשלב הבא ←"}
            </button>
          </div>
        </>
      )}

      {step === "flow" && plan.flow && (
        <>
          <p className="muted small">
            תרשים הבלוקים של <a href={`#/topic/${plan.flow.id}`}>{plan.flow.title}</a> — בלי להציץ.
          </p>
          <FlowDrill topic={plan.flow} />
          <div className="sim-row">
            <button type="button" className="btn primary" onClick={next}>
              סיום
            </button>
          </div>
        </>
      )}

      {step === "done" && (
        <div className="empty">
          <div className="done-mark">✓</div>
          <p>האימון של היום מאחוריך. מחר יחכו כאן השאלות שהגיע זמנן.</p>
          <div className="sim-row">
            <a className="btn primary" href="#/">
              לדף הבית
            </a>
            <a className="btn" href="#/cold">
              עוד אתגר: מערכת שלא למדת
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

function buildSession(state: AppState) {
  const plan = dailyPlan(state);
  const open = pickOpen(state, plan.topics);
  const flow = pickFlow(state, plan.topics);
  const parts = [plan.questions.length ? `${plan.questions.length} שאלות חזרה` : "", open ? "שאלת ראיון אחת" : "", flow ? "סידור תרשים בלוקים" : ""].filter(Boolean);
  return {
    ...plan,
    open,
    flow,
    studied: plan.topics.length > 0,
    minutes: Math.max(5, Math.round(plan.questions.length * 0.8 + (open ? 8 : 0) + (flow ? 3 : 0))),
    summary: parts.join(", "),
  };
}

/** The interview question rated lowest, then the one rated longest ago. */
function pickOpen(state: AppState, topics: Topic[]): { topic: Topic; o: OpenQ } | null {
  let best: { topic: Topic; o: OpenQ; w: number } | null = null;
  for (const topic of topics) {
    const p = state.topics[topic.id];
    for (const o of topic.open) {
      const r = p?.open?.[o.id];
      const at = p?.openAt?.[o.id] ?? 0;
      if (r === 2 && Date.now() - at < 10 * 86400000) continue;
      const w = (r === undefined ? 3 : 2 - r) * 1e13 - at + Math.random() * 1e9;
      if (!best || w > best.w) best = { topic, o, w };
    }
  }
  return best && { topic: best.topic, o: best.o };
}

function pickFlow(state: AppState, topics: Topic[]): Topic | null {
  const withFlow = topics.filter((t) => (t.flow?.length ?? 0) >= 3);
  if (!withFlow.length) return null;
  const sorted = withFlow
    .map((t) => ({
      t,
      w: (state.topics[t.id]?.flowBest ?? -1) + Math.random() * 0.5,
    }))
    .sort((a, b) => a.w - b.w);
  return sorted[0].t;
}
