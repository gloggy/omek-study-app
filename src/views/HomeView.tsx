import { useRef, useState } from "react";
import { TOPICS } from "../data";
import { CURRICULUM, TRACK_CATEGORIES } from "../data/curriculum";
import { CATEGORY_COLOR, CATEGORY_LABEL, STAGE_LABEL, type Category } from "../data/types";
import { stageOf } from "../data/curriculum";
import { Bar, Ring, ThemeToggle, TopicCard } from "../components/ui";
import { countAtLeastUnderstood, level, overall, recommend, reviews, score, streak } from "../lib/progress";
import { DAILY_GOAL, exportJson, importJson, isoDay, levelOf, resetAll, setExamDate, totalXp, useStore } from "../lib/store";
import { dueCount, studiedTopics } from "../lib/daily";

const DAY_NAMES = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "לילה טוב";
  if (h < 12) return "בוקר טוב";
  if (h < 17) return "צהריים טובים";
  if (h < 21) return "ערב טוב";
  return "לילה טוב";
}

export function HomeView() {
  const state = useStore();
  const recs = recommend(state);
  const revs = reviews(state);
  const done = countAtLeastUnderstood(state);
  const days = streak(state.days);
  const xpAll = totalXp(state);
  const lv = levelOf(xpAll);
  const today = state.xp?.[isoDay()] ?? 0;
  const quizzes = TOPICS.map((t) => state.topics[t.id]?.quizBest).filter((v): v is number => v !== undefined);
  const avg = quizzes.length ? quizzes.reduce((a, b) => a + b, 0) / quizzes.length : null;
  const next = recs[0];
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");

  // the last 7 days, oldest first
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return {
      iso: isoDay(d),
      name: DAY_NAMES[d.getDay()],
      xp: state.xp?.[isoDay(d)] ?? 0,
      today: i === 6,
    };
  });
  const weekMax = Math.max(DAILY_GOAL, ...week.map((w) => w.xp));

  const download = () => {
    const blob = new Blob([exportJson()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "omek-progress.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const nt = next?.topic;
  const due = dueCount(state);
  const studiedN = studiedTopics(state).length;
  return (
    <div className="home">
      <div className="home-theme">
        <ThemeToggle />
      </div>
      <section className="home-top">
        <div className="hero">
          <div className="eyebrow">{greeting()} 👋</div>
          <h1>להבין לעומק, לא לשנן</h1>
          <p>איך דברים עובדים במציאות, היסודות מהקורסים שמסבירים למה, והניסויים שהוכיחו את זה.</p>
          {nt ? (
            <a className="continue" href={`#/topic/${nt.id}`} style={{ ["--dc" as string]: CATEGORY_COLOR[nt.category] }}>
              <span className="continue-emoji" aria-hidden>
                {nt.emoji}
              </span>
              <span className="continue-body">
                <span className="continue-kicker">
                  {done === 0 && !state.days.length ? "מתחילים כאן" : "ממשיכים מכאן"} · {CATEGORY_LABEL[nt.category]} · {STAGE_LABEL[stageOf(nt.id)]}
                </span>
                <b>{nt.title}</b>
                <span className="continue-why">{next.reason}</span>
                <Bar value={score(nt, state.topics[nt.id])} />
              </span>
              <span className="continue-go">←</span>
            </a>
          ) : (
            <a className="btn primary big" href="#/exam">
              סיימת את כל הנושאים — למבחן מסכם ←
            </a>
          )}
        </div>

        <aside className="today">
          <div className="today-ring">
            <Ring value={Math.min(1, today / DAILY_GOAL)} size={124}>
              <b>{today}</b>
              <small>מתוך {DAILY_GOAL} XP</small>
            </Ring>
            <div>
              <h3>{today >= DAILY_GOAL ? "היעד היומי הושג 🎉" : "היעד של היום"}</h3>
              <p className="muted small">קריאת שיעור ‎+10 · סימולציה ‎+5 · כל תשובה נכונה ‎+2 · שאלת מיון ‎+3</p>
            </div>
          </div>
          <div className="today-row">
            <div className="pill-stat">
              <span className={"flame" + (days ? " on" : "")}>🔥</span>
              <b>{days}</b>
              <small>ימים ברצף</small>
            </div>
            <div className="pill-stat level">
              <span className="lv-badge">{lv.level}</span>
              <div>
                <small>רמה · {xpAll} XP</small>
                <Bar value={lv.into / lv.need} />
              </div>
            </div>
          </div>
          <div className="week">
            {week.map((w) => (
              <div key={w.iso} className={"week-col" + (w.today ? " is-today" : "") + (w.xp >= DAILY_GOAL ? " met" : "")} title={`${w.xp} XP`}>
                <div className="week-bar">
                  <span style={{ height: `${(w.xp / weekMax) * 100}%` }} />
                </div>
                <small>{w.name}</small>
              </div>
            ))}
          </div>
        </aside>
      </section>

      <section className="practice">
        <a className={"practice-card daily-card" + (due ? " hot" : "")} href="#/daily">
          <span className="practice-ico" aria-hidden>
            🔁
          </span>
          <span>
            <b>אימון היום</b>
            <small>{studiedN === 0 ? "יתחיל אחרי הנושא הראשון" : due ? `${due} שאלות שהגיע זמנן לחזור · כ-20 דקות` : "חזרה קצרה + שאלת ראיון + סידור בלוקים"}</small>
          </span>
          <span className="continue-go">←</span>
        </a>
        <PacePlan done={done} />
        <div className="practice-card tools">
          <a href="#/cold">🎲 מערכת שלא למדת</a>
          <a href="#/sheet">🌙 דף ללילה שלפני</a>
          <a href="#/search">🔎 חיפוש</a>
        </div>
      </section>

      <section className="stats">
        <div className="stat-card">
          <b>
            {done}/{TOPICS.length}
          </b>
          <span>נושאים שהבנתי</span>
        </div>
        <div className="stat-card">
          <b>{Math.round(overall(state) * 100)}%</b>
          <span>התקדמות כוללת</span>
        </div>
        <div className="stat-card">
          <b>{avg === null ? "—" : `${Math.round(avg * 100)}%`}</b>
          <span>ממוצע במבחנים</span>
        </div>
        <div className="stat-card">
          <b>{state.exams.length ? `${Math.round((state.exams[state.exams.length - 1].score / state.exams[state.exams.length - 1].total) * 100)}%` : "—"}</b>
          <span>מבחן מסכם אחרון</span>
        </div>
      </section>

      {revs.length > 0 && (
        <section>
          <h2 className="sec-title">🔁 כדאי לחזור על</h2>
          <div className="grid">
            {revs.map(({ topic, reason }) => (
              <TopicCard key={topic.id} topic={topic} progress={state.topics[topic.id]} note={reason} />
            ))}
          </div>
        </section>
      )}

      {recs.length > 1 && (
        <section>
          <h2 className="sec-title">🧭 הצעדים הבאים</h2>
          <div className="grid">
            {recs.slice(1, 4).map(({ topic, reason }) => (
              <TopicCard key={topic.id} topic={topic} progress={state.topics[topic.id]} note={reason} />
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="sec-head">
          <h2 className="sec-title">התחומים שלך</h2>
          <a className="link-more" href="#/map">
            לכל המפה ←
          </a>
        </div>
        <div className="domain-strip">
          {TRACK_CATEGORIES.flatMap(([, cats]) => cats).map((cat: Category) => {
            const list = TOPICS.filter((t) => t.category === cat);
            const ids = Object.values(CURRICULUM[cat]).flat();
            const doneN = list.filter((t) => ["understood", "mastered"].includes(level(t, state.topics[t.id]))).length;
            return (
              <a key={cat} className="domain-chip" href={`#/map/${cat}`} style={{ ["--dc" as string]: CATEGORY_COLOR[cat] }}>
                <Ring value={overall(state, list)} size={46}>
                  <small>{doneN}</small>
                </Ring>
                <span>
                  <b>{CATEGORY_LABEL[cat]}</b>
                  <small>{list.length} שיעורים</small>
                </span>
              </a>
            );
          })}
        </div>
      </section>

      <section className="method-teaser">
        <div>
          <h2>🎯 יש שיטה לענות על ״איך זה עובד?״</h2>
          <p>שישה צעדים קבועים שהופכים כל שאלה פתוחה לתשובה מסודרת — גם על מערכת שלא הכרת.</p>
        </div>
        <a className="btn" href="#/method">
          לשיטה ←
        </a>
      </section>

      <footer className="foot">
        <span>ההתקדמות נשמרת במכשיר. לסנכרון בין מכשירים — דף ״סנכרון״.</span>
        <button type="button" className="link-btn" onClick={download}>
          גיבוי לקובץ
        </button>
        <button type="button" className="link-btn" onClick={() => fileRef.current?.click()}>
          שחזור מקובץ
        </button>
        <button
          type="button"
          className="link-btn danger"
          onClick={() => {
            if (window.confirm("למחוק את כל ההתקדמות? אי אפשר לבטל.")) resetAll();
          }}
        >
          איפוס התקדמות
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setMsg(importJson(await file.text()) ? "ההתקדמות שוחזרה." : "הקובץ לא תקין.");
            e.target.value = "";
          }}
        />
        {msg && <span className="muted">{msg}</span>}
      </footer>
    </div>
  );
}

/** Screening date and the pace it asks for. */
function PacePlan({ done }: { done: number }) {
  const state = useStore();
  const [editing, setEditing] = useState(false);
  const date = state.examDate;
  const days = date ? Math.ceil((Date.parse(date + "T08:00:00") - Date.now()) / 86400000) : null;
  const left = TOPICS.length - done;

  if (!date || editing) {
    return (
      <div className="practice-card pace">
        <span className="practice-ico" aria-hidden>
          📅
        </span>
        <label>
          <b>מתי המיון?</b>
          <small>נחשב כמה נושאים צריך בשבוע</small>
          <input
            type="date"
            min={isoDay()}
            defaultValue={date}
            onChange={(e) => {
              if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) {
                setExamDate(e.target.value);
                setEditing(false);
              }
            }}
          />
        </label>
        {date && (
          <button type="button" className="btn small" onClick={() => (setExamDate(undefined), setEditing(false))}>
            מחק
          </button>
        )}
      </div>
    );
  }

  let plan: string;
  if (days !== null && days < 0) plan = "תאריך המיון עבר. אפשר לעדכן.";
  else if (days === 0) plan = "המיון היום — בהצלחה! עבור על הדף ללילה שלפני.";
  else if (days === 1) plan = "המיון מחר: דף ללילה שלפני, אימון קצר, ולישון מוקדם.";
  else if (left === 0) plan = "כל הנושאים אצלך. נשאר: אימון יומי ומערכות שלא למדת.";
  else {
    const study = Math.max(1, (days ?? 1) - 2); // the last two days are for review
    const perWeek = Math.ceil((left / study) * 7);
    plan = `נשארו ${left} נושאים: כ-${perWeek} בשבוע${perWeek > 14 ? " — קצב גבוה, כדאי להתמקד בתחומים שלך" : ""}. היומיים האחרונים — רק חזרה.`;
  }
  return (
    <div className="practice-card pace">
      <span className="practice-ico" aria-hidden>
        📅
      </span>
      <span>
        <b>{days !== null && days > 0 ? `עוד ${days} ימים למיון` : "המיון"}</b>
        <small>{plan}</small>
      </span>
      <button type="button" className="btn small" onClick={() => setEditing(true)}>
        שנה
      </button>
    </div>
  );
}
