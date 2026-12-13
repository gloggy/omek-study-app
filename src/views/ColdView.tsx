import { useEffect, useState } from "react";
import { COLD, type ColdSystem } from "../data/cold";
import { topicById } from "../data";
import { PageHead } from "../components/ui";
import { Rich } from "../components/Rich";
import { award } from "../lib/store";
import { navigate } from "../lib/router";

const SEEN_KEY = "omek.cold.seen";
function loadSeen(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function markSeen(id: string) {
  try {
    const s = loadSeen();
    if (!s.includes(id)) localStorage.setItem(SEEN_KEY, JSON.stringify([...s, id]));
  } catch {
    /* storage blocked: nothing to remember */
  }
}

const STEPS: [keyof ColdSystem, string][] = [
  ["goal", "מה המטרה?"],
  ["io", "מה נכנס ומה יוצא?"],
  ["blocks", "תרשים בלוקים"],
  ["physics", "הפיזיקה של בלוק מרכזי"],
  ["limits", "מגבלות ופשרות"],
  ["whatIf", "מה אם…?"],
];

/** Systems the lessons never covered: build an answer with the six steps, then compare with a skeleton. */
export function ColdView({ id }: { id?: string }) {
  const sys = COLD.find((c) => c.id === id);
  const [seen, setSeen] = useState(loadSeen);

  const random = () => {
    const pool = COLD.filter((c) => !seen.includes(c.id) && c.id !== id);
    const list = pool.length ? pool : COLD.filter((c) => c.id !== id);
    navigate(`/cold/${list[Math.floor(Math.random() * list.length)].id}`);
  };

  if (sys) return <ColdCard key={sys.id} sys={sys} onDone={() => (markSeen(sys.id), setSeen(loadSeen()))} onNext={random} />;

  return (
    <div className="cold">
      <PageHead title="מערכות שלא למדת" sub="במיון ישאלו גם על מערכת שלא הכנת. כאן מתרגלים בדיוק את זה: בונים תשובה לבד לפי ששת הצעדים, ורק אז משווים לשלד." />
      <div className="sim-row">
        <button type="button" className="btn primary big" onClick={random}>
          🎲 תן לי מערכת אקראית
        </button>
        <a className="btn" href="#/method">
          שיטת התשובה
        </a>
        <span className="muted small">
          תרגלת {seen.filter((s) => COLD.some((c) => c.id === s)).length} מתוך {COLD.length}
        </span>
      </div>
      <div className="cold-grid">
        {COLD.map((c) => (
          <a key={c.id} href={`#/cold/${c.id}`} className={"cold-tile" + (seen.includes(c.id) ? " seen" : "")}>
            <span aria-hidden>{c.emoji}</span>
            <b>{c.title}</b>
            {seen.includes(c.id) && <span className="cold-check">✓</span>}
          </a>
        ))}
      </div>
    </div>
  );
}

function ColdCard({ sys, onDone, onNext }: { sys: ColdSystem; onDone: () => void; onNext: () => void }) {
  const [shown, setShown] = useState(0);
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useState(180);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!running) return;
    const end = Date.now() + left * 1000;
    const t = window.setInterval(() => {
      const l = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(l);
      if (!l) setRunning(false);
    }, 500);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const reveal = (n: number) => {
    if (shown === 0 && n > 0) {
      onDone();
      award(5);
    }
    setRunning(false);
    setShown(n);
  };
  const related = sys.related.map(topicById).filter((t) => !!t);
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

  return (
    <div className="cold">
      <a className="back" href="#/cold">
        → כל המערכות
      </a>
      <header className="cold-head">
        <span className="topic-emoji" aria-hidden>
          {sys.emoji}
        </span>
        <div>
          <div className="crumbs">שאלת ראיון: ״איך זה עובד?״</div>
          <h1>{sys.title}</h1>
        </div>
      </header>
      <p className="lead">קח שלוש דקות. עבור על ששת הצעדים בקול או בכתב — מטרה, כניסה ויציאה, בלוקים, פיזיקה, מגבלות ו״מה אם״. אחר כך חשוף את השלד והשווה.</p>
      <div className="sim-row">
        <button type="button" className={"btn" + (running ? "" : " primary")} onClick={() => (left === 0 ? (setLeft(180), setRunning(true)) : setRunning(!running))}>
          {running ? "⏸ עצור" : left === 180 ? "⏱ שלוש דקות" : left === 0 ? "⏱ שוב" : "▶ המשך"}
        </button>
        <span className={"cold-clock" + (left <= 20 ? " low" : "")}>{mm}</span>
      </div>
      <textarea className="answer-box" rows={5} placeholder="ראשי פרקים של התשובה שלך (לא נשמר)…" value={notes} onChange={(e) => setNotes(e.target.value)} />

      <div className="cold-steps">
        {STEPS.map(([k, label], i) => {
          const open = shown > i;
          const v = sys[k];
          return (
            <div key={k} className={"cold-step" + (open ? " open" : "")}>
              <div className="cold-step-h">
                <span className="step-n">{i + 1}</span>
                <b>{label}</b>
                {!open && i === shown && (
                  <button type="button" className="btn small" onClick={() => reveal(i + 1)}>
                    חשוף
                  </button>
                )}
              </div>
              {open &&
                (Array.isArray(v) ? (
                  <p className="flow-line">
                    <Rich text={v.join(" ← ")} />
                  </p>
                ) : (
                  <p>
                    <Rich text={String(v)} />
                  </p>
                ))}
            </div>
          );
        })}
      </div>
      <div className="sim-row">
        {shown < STEPS.length && (
          <button type="button" className="btn" onClick={() => reveal(STEPS.length)}>
            חשוף את כל השלד
          </button>
        )}
        <button type="button" className="btn primary" onClick={onNext}>
          מערכת אחרת 🎲
        </button>
      </div>
      {shown === STEPS.length && related.length > 0 && (
        <p className="muted small">
          שיעורים שעוזרים כאן:{" "}
          {related.map((t, i) => (
            <span key={t!.id}>
              {i > 0 && " · "}
              <a href={`#/topic/${t!.id}`}>{t!.title}</a>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
