import { useEffect, useMemo, useState } from "react";
import { setFocus } from "../lib/tutor";
import type { Question } from "../data/types";
import { Rich } from "./Rich";
import { tc } from "../lib/theme";

export interface QuizItem extends Question {
  topicTitle?: string;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const KIND_LABEL = { theory: "תיאוריה", practice: "חיבור לפרקטיקה" } as const;

/**
 * One question at a time with immediate feedback. Question order and option
 * order are shuffled on every run so positions can't be memorised.
 */
export function Quiz({
  questions,
  onFinish,
  onRestart,
  doneLabel = "סיום",
}: {
  questions: QuizItem[];
  onFinish: (correct: number, total: number, wrongIds: string[]) => void;
  /** When given, "try again" calls this instead of re-running the same questions. */
  onRestart?: () => void;
  doneLabel?: string;
}) {
  const [run, setRun] = useState(0);
  const deck = useMemo(
    () =>
      shuffle(questions).map((qq) => {
        const order = shuffle(qq.options.map((_, i) => i));
        return { ...qq, options: order.map((i) => qq.options[i]), correct: order.indexOf(qq.correct) };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [questions, run],
  );
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const [done, setDone] = useState(false);

  // Let the tutor see the current question (never the answer key).
  useEffect(() => {
    const q = deck[idx];
    if (!q) return;
    if (done) {
      setFocus("סיים את המבחן ורואה את התוצאה ואת השאלות שטעה בהן");
      return;
    }
    setFocus(`שאלה במבחן אמריקאי: ${q.q} | אפשרויות: ${q.options.join(" / ")}${picked !== null ? " | התלמיד כבר ענה" : ""}`);
  }, [deck, idx, done, picked]);

  if (!deck.length) return <p className="muted">אין עדיין שאלות לנושא הזה.</p>;

  const restart = () => {
    if (onRestart) return onRestart();
    setRun((r) => r + 1);
    setIdx(0);
    setPicked(null);
    setWrong([]);
    setDone(false);
  };

  if (done) {
    const correct = deck.length - wrong.length;
    const pct = Math.round((correct / deck.length) * 100);
    const missed = deck.filter((d) => wrong.includes(d.id));
    return (
      <div className="quiz-done">
        {pct >= 85 && <Confetti />}
        <div className={"score-big " + (pct >= 85 ? "good" : pct >= 70 ? "ok" : "bad")}>
          {pct}%
          <small>
            {correct} מתוך {deck.length}
          </small>
        </div>
        <p className="lead">
          {pct >= 85
            ? "מצוין. החומר יושב טוב — עבור לשאלות המיון הפתוחות."
            : pct >= 70
              ? "עברת. כדאי לעבור על מה שפספסת לפני שממשיכים."
              : "עוד לא שם. חזור להסבר ולסימולציה, ונסה שוב."}
        </p>
        {missed.length > 0 && (
          <div className="missed">
            <h4>מה שכדאי לחזור עליו</h4>
            {missed.map((m) => (
              <div key={m.id} className="missed-item">
                <b>
                  <Rich text={m.q} />
                </b>
                <p>
                  <span className="ok-mark">✓</span> <Rich text={m.options[m.correct]} />
                </p>
                <p className="muted">
                  <Rich text={m.explain} />
                </p>
              </div>
            ))}
          </div>
        )}
        <div className="sim-row">
          <button type="button" className="btn primary" onClick={restart}>
            {onRestart ? "מבחן חדש" : "נסה שוב"}
          </button>
        </div>
      </div>
    );
  }

  const cur = deck[idx];
  const answered = picked !== null;
  const last = idx === deck.length - 1;

  const next = () => {
    if (last) {
      setDone(true);
      onFinish(deck.length - wrong.length, deck.length, wrong);
      return;
    }
    setIdx(idx + 1);
    setPicked(null);
  };

  return (
    <div className="quiz">
      <div className="quiz-meta">
        <span>
          שאלה {idx + 1} מתוך {deck.length}
        </span>
        <span className={"chip kind-" + cur.kind}>{KIND_LABEL[cur.kind]}</span>
        {cur.topicTitle && <span className="chip">{cur.topicTitle}</span>}
      </div>
      <div className="bar thin">
        <div className="bar-fill" style={{ width: `${((idx + (answered ? 1 : 0)) / deck.length) * 100}%` }} />
      </div>
      <h3 className="quiz-q">
        <Rich text={cur.q} />
      </h3>
      <div className="options">
        {cur.options.map((opt, i) => {
          let cls = "option";
          if (answered) {
            if (i === cur.correct) cls += " right";
            else if (i === picked) cls += " wrong";
            else cls += " dim";
          }
          return (
            <button
              key={i}
              type="button"
              className={cls}
              disabled={answered}
              onClick={() => {
                setPicked(i);
                if (i !== cur.correct) setWrong((w) => [...w, cur.id]);
              }}
            >
              <Rich text={opt} />
              {answered && i === cur.correct && <span className="opt-mark" aria-label="התשובה הנכונה">✓</span>}
              {answered && i === picked && i !== cur.correct && <span className="opt-mark" aria-label="הבחירה שלך — שגויה">✗</span>}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {answered && (
          <div className={"explain " + (picked === cur.correct ? "right" : "wrong")}>
            <b>{picked === cur.correct ? "נכון." : "לא מדויק."}</b> <Rich text={cur.explain} />
          </div>
        )}
      </div>
      {answered && (
        <div className="sim-row end">
          <button type="button" className="btn primary" onClick={next}>
            {last ? doneLabel : "לשאלה הבאה ←"}
          </button>
        </div>
      )}
    </div>
  );
}

const CONFETTI_COLORS = [tc("#3b5bdb"), tc("#0d9488"), tc("#d97706"), tc("#e11d48"), tc("#9333ea"), tc("#16a34a")];
/** A short burst of confetti for a great score. */
function Confetti() {
  const bits = Array.from({ length: 40 }, (_, i) => ({
    left: (i * 37) % 100,
    delay: ((i * 13) % 10) / 20,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  }));
  return (
    <div className="confetti" aria-hidden>
      {bits.map((b, i) => (
        <i key={i} style={{ left: `${b.left}%`, background: b.color, animationDelay: `${b.delay}s` }} />
      ))}
    </div>
  );
}
