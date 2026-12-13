import { useMemo, useState } from "react";
import { TOPICS } from "../data";
import { Quiz, type QuizItem } from "../components/Quiz";
import { PageHead } from "../components/ui";
import { addExam, answerCards, award, useStore } from "../lib/store";

const SIZE = 10;

export function ExamView() {
  const state = useStore();
  const [scope, setScope] = useState<"studied" | "all" | null>(null);
  const [run, setRun] = useState(0);

  const studied = TOPICS.filter((t) => state.topics[t.id]?.read || state.topics[t.id]?.quizAt);

  const questions = useMemo<QuizItem[]>(() => {
    if (!scope) return [];
    const pool = (scope === "studied" ? studied : TOPICS).flatMap((t) =>
      t.quiz.map((qq) => ({
        ...qq,
        id: `${t.id}:${qq.id}`,
        topicTitle: t.title,
      })),
    );
    // Favour questions missed last time, then fill up at random.
    const missed = new Set(TOPICS.flatMap((t) => (state.topics[t.id]?.wrong ?? []).map((w) => `${t.id}:${w}`)));
    const scored = pool.map((qq) => ({
      qq,
      w: Math.random() + (missed.has(qq.id) ? 0.6 : 0),
    }));
    return scored
      .sort((a, b) => b.w - a.w)
      .slice(0, SIZE)
      .map((x) => x.qq);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, run]);

  return (
    <div>
      <PageHead title="מבחן מסכם" sub={`${SIZE} שאלות מעורבות מכמה נושאים — כמו במיון אמיתי, בלי לדעת מראש על מה ישאלו.`} />
      {!scope ? (
        <div className="exam-pick">
          <button type="button" className="pick" disabled={studied.length === 0} onClick={() => setScope("studied")}>
            <b>רק מה שלמדתי</b>
            <span>{studied.length ? `${studied.length} נושאים` : "עוד לא התחלת אף נושא"}</span>
          </button>
          <button type="button" className="pick" onClick={() => setScope("all")}>
            <b>כל הנושאים</b>
            <span>{TOPICS.length} נושאים — טוב לאבחון ראשוני</span>
          </button>
          {state.exams.length > 0 && (
            <div className="history">
              <h3>מבחנים קודמים</h3>
              {[...state.exams]
                .reverse()
                .slice(0, 6)
                .map((e) => (
                  <div key={e.at} className="history-row">
                    <span>{new Date(e.at).toLocaleDateString("he-IL")}</span>
                    <b>{Math.round((e.score / e.total) * 100)}%</b>
                    <span className="muted">
                      {e.score}/{e.total}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>
      ) : (
        <>
          <Quiz
            key={`${scope}-${run}`}
            questions={questions}
            doneLabel="סיום המבחן"
            onFinish={(correct, total, wrongIds) => {
              award(correct * 2);
              answerCards(
                questions.map((qq) => ({
                  key: qq.id,
                  right: !wrongIds.includes(qq.id),
                })),
              );
              addExam({ at: Date.now(), score: correct, total });
            }}
            onRestart={() => setRun((r) => r + 1)}
          />
          <div className="sim-row">
            <button
              type="button"
              className="btn"
              onClick={() => {
                setScope(null);
                setRun((r) => r + 1);
              }}
            >
              חזרה לבחירת היקף
            </button>
          </div>
        </>
      )}
    </div>
  );
}
