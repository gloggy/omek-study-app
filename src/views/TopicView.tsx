import { useEffect, useState } from "react";
import { topicById, usedBy } from "../data";
import {
  CATEGORY_COLOR,
  CATEGORY_LABEL,
  STAGE_LABEL,
  TRACK_LABEL,
  type Block,
  type OpenQ,
  type Topic,
} from "../data/types";
import { stageOf } from "../data/curriculum";
import { DisplayMath } from "../lib/math";
import { Quiz } from "../components/Quiz";
import { FlowDrill, PitchDrill } from "../components/Drills";
import { LevelChip } from "../components/ui";
import { Rich } from "../components/Rich";
import { level, openDone, recommend, score } from "../lib/progress";
import { navigate } from "../lib/router";
import {
  answerCards,
  award,
  isoDay,
  patchTopic,
  useStore,
  type TopicProgress,
} from "../lib/store";
import { FIGS } from "../figs";
import { SIMS } from "../sims";
import { Md, TutorPanel } from "../components/TutorPanel";
import {
  ERROR_TEXT,
  TutorError,
  externalPrompt,
  grade,
  loadDraft,
  openExternal,
  saveDraft,
  setFocus,
  useEngine,
  type Grade,
} from "../lib/tutor";

type Tab = "learn" | "sim" | "videos" | "quiz" | "open" | "drill";

function LessonBlock({ b }: { b: Block }) {
  switch (b.t) {
    case "h":
      return (
        <h2 id={slug(b.text)}>
          <Rich text={b.text} />
        </h2>
      );
    case "p":
      return (
        <p>
          <Rich text={b.text} />
        </p>
      );
    case "analogy":
      return (
        <aside className="callout analogy">
          <div className="callout-tag">💡 בשפה של יום-יום</div>
          <h4>
            <Rich text={b.title} />
          </h4>
          <p>
            <Rich text={b.text} />
          </p>
        </aside>
      );
    case "formula":
      return (
        <div className="formula">
          <DisplayMath src={b.text} />
          {b.note && (
            <small>
              <Rich text={b.note} />
            </small>
          )}
        </div>
      );
    case "key":
      return (
        <aside className="callout key">
          <div className="callout-tag">🔑 נקודת מפתח</div>
          <p>
            <Rich text={b.text} />
          </p>
        </aside>
      );
    case "list":
      return (
        <ul>
          {b.items.map((it, i) => (
            <li key={i}>
              <Rich text={it} />
            </li>
          ))}
        </ul>
      );
    case "fig":
      // Narrow screens show the illustration right here, under its heading.
      // Wide screens hide this copy and show the one in the side column instead.
      return (
        <div className="fig-inline">
          <Figure id={b.id} caption={b.caption} />
        </div>
      );
    case "ex":
      return (
        <div className="worked">
          <div className="callout-tag">✏️ דוגמה פתורה</div>
          <h4>
            <Rich text={b.title} />
          </h4>
          <p className="worked-q">
            <Rich text={b.problem} />
          </p>
          <ol>
            {b.steps.map((st, i) => (
              <li key={i}>
                <Rich text={st} />
              </li>
            ))}
          </ol>
          <div className="worked-a">
            <b>תשובה:</b> <Rich text={b.answer} />
          </div>
        </div>
      );
    case "pitfall":
      return (
        <aside className="callout pitfall">
          <div className="callout-tag">⚠️ טעות נפוצה</div>
          <p>
            <Rich text={b.text} />
          </p>
        </aside>
      );
    case "interview":
      return (
        <aside className="callout interview">
          <div className="callout-tag">🎯 איך להגיד את זה במיון</div>
          <p>
            <Rich text={b.text} />
          </p>
        </aside>
      );
  }
}

function Figure({ id, caption }: { id: string; caption: string }) {
  const Fig = FIGS[id];
  if (!Fig) return null;
  return (
    <figure className="fig">
      <Fig />
      <figcaption>
        <Rich text={caption} />
      </figcaption>
    </figure>
  );
}

/**
 * Lays the lesson out in rows. A row starts at every heading that carries an
 * illustration and runs until the next such heading, so on wide screens the
 * illustration sits beside (and scrolls along with) all the text it explains.
 */
function LessonSections({ blocks }: { blocks: Block[] }) {
  type FigBlock = Extract<Block, { t: "fig" }>;
  const sections: Block[][] = [];
  for (const b of blocks) {
    if (b.t === "h" || sections.length === 0) sections.push([]);
    sections[sections.length - 1].push(b);
  }
  const rows: { text: Block[]; figs: FigBlock[] }[] = [];
  for (const sec of sections) {
    const figs = sec.filter((b): b is FigBlock => b.t === "fig");
    if (figs.length || rows.length === 0) rows.push({ text: [], figs: [] });
    const row = rows[rows.length - 1];
    row.text.push(...sec);
    row.figs.push(...figs);
  }
  return (
    <>
      {rows.map((row, i) => (
        <div key={i} className={"lsec" + (row.figs.length ? " has-figs" : "")}>
          <div className="lsec-text">
            {row.text.map((b, j) => (
              <LessonBlock key={j} b={b} />
            ))}
          </div>
          {row.figs.length > 0 && (
            <aside className="lsec-figs">
              {row.figs.map((g) => (
                <Figure key={g.id} id={g.id} caption={g.caption} />
              ))}
            </aside>
          )}
        </div>
      ))}
    </>
  );
}

const slug = (t: string) => "s-" + t.replace(/[^\p{L}\p{N}]+/gu, "-");

/** Thin bar at the top that fills as you read. */
function ReadingProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setP(max > 0 ? Math.min(1, h.scrollTop / max) : 0);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);
  return (
    <div className="read-progress" style={{ transform: `scaleX(${p})` }} />
  );
}

/** "In this lesson": the section headings, each a jump link. */
function Outline({ blocks, minutes }: { blocks: Block[]; minutes: number }) {
  const heads = blocks.filter(
    (b): b is Extract<Block, { t: "h" }> => b.t === "h",
  );
  const examples = blocks.filter((b) => b.t === "ex").length;
  const figs = blocks.filter((b) => b.t === "fig").length;
  if (heads.length < 3) return null;
  return (
    <nav className="outline" aria-label="בשיעור הזה">
      <div className="outline-head">
        <b>בשיעור הזה</b>
        <span>
          {heads.length} חלקים · {figs} איורים
          {examples ? ` · ${examples} דוגמאות פתורות` : ""} · כ-{minutes} דק׳
        </span>
      </div>
      <ol>
        {heads.map((h) => (
          <li key={h.text}>
            <a
              href={`#${slug(h.text)}`}
              onClick={(e) => {
                e.preventDefault();
                document
                  .getElementById(slug(h.text))
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              <Rich text={h.text} />
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function SimTasks({ tasks }: { tasks: string[] }) {
  return (
    <div className="tasks">
      <h3>🧪 נסה בעצמך</h3>
      <ol>
        {tasks.map((t, i) => (
          <li key={i}>
            <Rich text={t} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function Flow({ steps, lab }: { steps: string[]; lab?: boolean }) {
  return (
    <div className="flow">
      <div className="callout-tag">
        {lab ? "🔬 מהלך הניסוי — צעד אחר צעד" : "🧩 תרשים בלוקים — מקצה לקצה"}
      </div>
      <ol>
        {steps.map((s, i) => (
          <li key={i}>
            <span className="flow-n">{i + 1}</span>
            <Rich text={s} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function GradeCard({ g }: { g: Grade }) {
  const tone = g.score >= 8 ? "good" : g.score >= 5 ? "ok" : "bad";
  return (
    <div className={"grade-card " + tone}>
      <div className="grade-top">
        <span className="grade-score">
          {g.score}
          <small>/10</small>
        </span>
        <p>
          <Rich text={g.verdict} />
        </p>
      </div>
      {g.strengths.length > 0 && (
        <div>
          <h5>✓ מה היה טוב</h5>
          <ul>
            {g.strengths.map((s, i) => (
              <li key={i}>
                <Rich text={s} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {g.gaps.length > 0 && (
        <div>
          <h5>✗ מה חסר או לא מדויק</h5>
          <ul>
            {g.gaps.map((s, i) => (
              <li key={i}>
                <Rich text={s} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {g.improved && (
        <div className="grade-improved">
          <h5>תשובה מחוזקת</h5>
          <Md text={g.improved} />
        </div>
      )}
    </div>
  );
}

export function OpenCard({
  topic,
  o,
  i,
  rating,
}: {
  topic: Topic;
  o: OpenQ;
  i: number;
  rating: 0 | 1 | 2 | undefined;
}) {
  const [shown, setShown] = useState(false);
  const [answer, setAnswer] = useState(() => loadDraft(`${topic.id}:${o.id}`));
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Grade | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const { engine } = useEngine();
  const rate = (v: 0 | 1 | 2) => {
    if (rating === undefined) award(3);
    patchTopic(topic.id, (p) => ({
      ...p,
      open: { ...(p.open ?? {}), [o.id]: v },
      openAt: { ...(p.openAt ?? {}), [o.id]: Date.now() },
    }));
  };

  const check = async () => {
    setBusy(true);
    setError("");
    try {
      const g = await grade(topic, o.id, answer);
      setResult(g);
      setShown(true);
      rate(g.score >= 8 ? 2 : g.score >= 5 ? 1 : 0);
    } catch (e) {
      const kind = e instanceof TutorError ? e.kind : "network";
      setError(ERROR_TEXT[kind] ?? "הבדיקה נכשלה. נסה שוב.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="open-card">
      <div className="open-q">
        <span className="open-n">{i + 1}</span>
        <h3>
          <Rich text={o.q} />
        </h3>
      </div>
      <textarea
        className="answer-box"
        rows={5}
        placeholder="כתוב כאן תשובה מלאה, כמו שהיית אומר בראיון…"
        value={answer}
        onChange={(e) => {
          setAnswer(e.target.value);
          saveDraft(`${topic.id}:${o.id}`, e.target.value);
        }}
      />
      <div className="sim-row">
        {engine === "builtin" ? (
          <button
            type="button"
            className="btn primary"
            disabled={busy || answer.trim().length < 15}
            onClick={() => void check()}
          >
            {busy ? "בודק…" : "🤖 בדוק את התשובה שלי"}
          </button>
        ) : (
          (["claude", "chatgpt"] as const).map((site) => (
            <button
              key={site}
              type="button"
              className={"btn" + (site === "claude" ? " primary" : "")}
              disabled={answer.trim().length < 15}
              onClick={async () => {
                const ok = await openExternal(
                  externalPrompt(topic, "grade", {
                    question: o.q,
                    modelAnswer: o.answer,
                    answer,
                  }),
                  site,
                );
                setNote(
                  ok
                    ? "הועתק ✓ — הדבק בצ׳אט שנפתח ושלח. אחרי שתקבל ציון, סמן למטה איך הלך."
                    : "הדפדפן חסם העתקה — נסה שוב, או השתמש בכפתור השני.",
                );
                setShown(true);
              }}
            >
              📋 בדיקה ב-{site === "claude" ? "Claude" : "ChatGPT"}
            </button>
          ))
        )}
        {!shown && (
          <button type="button" className="btn" onClick={() => setShown(true)}>
            הצג תשובה לדוגמה
          </button>
        )}
      </div>
      {error && <div className="tutor-error">{error}</div>}
      {note && <div className="ext-note">{note}</div>}
      {result && <GradeCard g={result} />}
      {shown && (
        <>
          <div className="open-a">
            <div className="callout-tag">תשובה לדוגמה</div>
            <Rich text={o.answer} />
          </div>
          <div className="rate">
            <span>
              {result ? "הדירוג עודכן לפי הבדיקה. אפשר לשנות:" : "איך הלך?"}
            </span>
            {(
              [
                [0, "לא ידעתי"],
                [1, "חלקית"],
                [2, "ידעתי היטב"],
              ] as [0 | 1 | 2, string][]
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                className={"btn rate-" + v + (rating === v ? " on" : "")}
                onClick={() => rate(v)}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
      {!shown && rating !== undefined && (
        <span className="muted small">
          דורג בעבר: {["לא ידעתי", "חלקית", "ידעתי היטב"][rating]}
        </span>
      )}
    </div>
  );
}

function OpenQuestions({
  topic,
  progress,
}: {
  topic: Topic;
  progress: TopicProgress | undefined;
}) {
  return (
    <div className="open-list">
      <p className="lead">
        שאלות בסגנון ראיון טכני. כתוב תשובה מלאה ולחץ <b>בדוק</b> — העוזר ייתן
        ציון, יגיד מה חסר ויציע תשובה מחוזקת. אפשר גם לענות בקול ולחשוף את
        התשובה לדוגמה.
      </p>
      {topic.open.map((o, i) => (
        <OpenCard
          key={o.id}
          topic={topic}
          o={o}
          i={i}
          rating={progress?.open?.[o.id]}
        />
      ))}
      <NextTopic current={topic.id} />
    </div>
  );
}

function NextTopic({ current }: { current: string }) {
  const state = useStore();
  const next = recommend(state).find((r) => r.topic.id !== current);
  if (!next) return null;
  return (
    <div className="sim-row">
      <a className="btn primary" href={`#/topic/${next.topic.id}`}>
        לנושא הבא: {next.topic.title} ←
      </a>
    </div>
  );
}

export function TopicView({
  id,
  tab,
}: {
  id: string | undefined;
  tab: string | undefined;
}) {
  const state = useStore();
  const topic = topicById(id);
  const [tutorOpen, setTutorOpen] = useState(false);

  // Tell the tutor what is on screen. The quiz refines this per question.
  useEffect(() => {
    // The quiz reports its own current question (child effects run first, so don't overwrite it).
    if (!topic || tab === "quiz") return;
    const where: Record<string, string> = {
      learn: "קורא את ההסבר",
      sim: `בסימולציה. ${topic.simIntro ?? ""}`,
      videos: "ברשימת הסרטונים",
      quiz: "במבחן האמריקאי",
      open: "בשאלות המיון הפתוחות",
      drill: "בתרגול שליפה (סידור בלוקים / הסבר בדקה)",
    };
    setFocus(`${topic.title} — ${where[tab ?? "learn"] ?? where.learn}`);
  }, [topic, tab]);

  // On a phone the tab strip scrolls sideways: keep the active tab in view.
  useEffect(() => {
    const strip = document.querySelector<HTMLElement>(".tabs");
    const on = strip?.querySelector<HTMLElement>(".on");
    if (strip && on && strip.scrollWidth > strip.clientWidth) {
      const s = strip.getBoundingClientRect();
      const r = on.getBoundingClientRect();
      if (r.left < s.left || r.right > s.right) strip.scrollBy({ left: r.left - s.left - (s.width - r.width) / 2 });
    }
  }, [tab, id]);

  if (!topic) {
    return (
      <div className="empty">
        <p>הנושא לא נמצא.</p>
        <a className="btn primary" href="#/map">
          למפת הנושאים
        </a>
      </div>
    );
  }
  const p = state.topics[topic.id];
  const lvl = level(topic, p);
  const active: Tab = (
    ["learn", "sim", "videos", "quiz", "open", "drill"] as Tab[]
  ).includes(tab as Tab)
    ? (tab as Tab)
    : "learn";
  const Sim = topic.sim ? SIMS[topic.sim] : undefined;
  const hasSims = !!Sim || !!topic.extraSims?.length || !!topic.links?.length;
  const go = (t: Tab) => navigate(`/topic/${topic.id}/${t}`);

  const tabs: [Tab, string, string][] = [
    ["learn", "הסבר", p?.read ? "✓" : ""],
    ...(hasSims
      ? ([
          [
            "sim",
            (topic.extraSims?.length ?? 0) > 0 ? "סימולציות" : "סימולציה",
            p?.sim ? "✓" : "",
          ],
        ] as [Tab, string, string][])
      : []),
    ["videos", "סרטונים", ""],
    [
      "quiz",
      "מבחן",
      p?.quizBest !== undefined ? `${Math.round(p.quizBest * 100)}%` : "",
    ],
    ["open", "שאלות מיון", `${openDone(topic, p)}/${topic.open.length}`],
    ["drill", "שליפה", p?.pitchAt || p?.flowBest !== undefined ? "✓" : ""],
  ];

  const prereqs = topic.prereqs.map(topicById).filter((t): t is Topic => !!t);
  const dependents = usedBy(topic.id);

  return (
    <article
      className={"topic" + (active === "learn" ? " wide" : "")}
      style={{ ["--dc" as string]: CATEGORY_COLOR[topic.category] }}
    >
      {active === "learn" && <ReadingProgress />}
      <a className="back" href={`#/map/${topic.category}`}>
        → {CATEGORY_LABEL[topic.category]}
      </a>
      <header className="topic-head topic-hero">
        <span className="topic-emoji" aria-hidden>
          {topic.emoji}
        </span>
        <div>
          <div className="crumbs">
            {TRACK_LABEL[topic.track]} · {CATEGORY_LABEL[topic.category]} · כ-
            {topic.minutes} דקות
          </div>
          <h1>{topic.title}</h1>
          <p>{topic.summary}</p>
          <div className="chips">
            <LevelChip lvl={lvl} />
            <span className="chip stage-chip">
              {STAGE_LABEL[stageOf(topic.id)]}
            </span>
            <span className="chip">
              {Math.round(score(topic, p) * 100)}% הושלם
            </span>
          </div>
        </div>
      </header>

      <div className="links-row">
        <div>
          <span className="links-l">נשען על הקורסים:</span>
          {topic.courses.map((c) => (
            <span key={c} className="chip course">
              {c}
            </span>
          ))}
        </div>
        {prereqs.length > 0 && (
          <div>
            <span className="links-l">יסודות מומלצים קודם:</span>
            {prereqs.map((t) => (
              <a
                key={t.id}
                className={"chip link lvl-" + level(t, state.topics[t.id])}
                href={`#/topic/${t.id}`}
              >
                {t.emoji} {t.title}
              </a>
            ))}
          </div>
        )}
        {dependents.length > 0 && (
          <div>
            <span className="links-l">היסוד הזה משמש ב:</span>
            {dependents.map((t) => (
              <a key={t.id} className="chip link" href={`#/topic/${t.id}`}>
                {t.emoji} {t.title}
              </a>
            ))}
          </div>
        )}
      </div>

      <div className="tabs" role="tablist" aria-label="חלקי הנושא">
        {tabs.map(([t, label, badge]) => (
          <button
            key={t}
            id={`tab-${t}`}
            type="button"
            role="tab"
            aria-selected={active === t}
            aria-controls="topic-panel"
            className={active === t ? "on" : ""}
            onClick={() => go(t)}
          >
            {label}
            {badge && <span className="tab-badge">{badge}</span>}
          </button>
        ))}
      </div>

      <div id="topic-panel" role="tabpanel" aria-labelledby={`tab-${active}`}>
        {active === "learn" && (
          <section className="lesson">
            <Outline blocks={topic.lesson} minutes={topic.minutes} />
            {topic.flow && (
              <Flow steps={topic.flow} lab={topic.track === "lab"} />
            )}
            <LessonSections blocks={topic.lesson} />
            <div className="lesson-end">
              <button
                type="button"
                className="btn primary big"
                onClick={() => {
                  if (!p?.read) award(10);
                  patchTopic(topic.id, (x) => ({ ...x, read: true }));
                  go(hasSims ? "sim" : "quiz");
                }}
              >
                {p?.read ? "✓ קראתי" : "קראתי והבנתי · ‎+10 XP"} —{" "}
                {hasSims ? "לסימולציה" : "למבחן"} ←
              </button>
            </div>
          </section>
        )}

        {active === "sim" && hasSims && (
          <section
            className="sim-tab"
            onPointerDownCapture={() => {
              if (!p?.sim) {
                patchTopic(topic.id, (x) => ({ ...x, sim: true }));
                award(5);
              }
            }}
            onKeyDownCapture={() => {
              if (!p?.sim) {
                patchTopic(topic.id, (x) => ({ ...x, sim: true }));
                award(5);
              }
            }}
          >
            {Sim && (
              <div className="sim-block">
                {topic.simIntro && (
                  <p className="lead">
                    <Rich text={topic.simIntro} />
                  </p>
                )}
                <Sim />
                {topic.simTasks && <SimTasks tasks={topic.simTasks} />}
              </div>
            )}
            {topic.simFigs && topic.simFigs.length > 0 && (
              <div className="sim-figs">
                {topic.simFigs.map((g) => (
                  <Figure key={g.id} id={g.id} caption={g.caption} />
                ))}
              </div>
            )}
            {(topic.extraSims ?? []).map((x, i) => {
              const X = SIMS[x.id];
              if (!X) return null;
              return (
                <div key={x.id} className="sim-block">
                  <h2 className="sim-title">
                    <span className="sim-num">{i + 2}</span>
                    <Rich text={x.title} />
                  </h2>
                  {x.intro && (
                    <p className="lead">
                      <Rich text={x.intro} />
                    </p>
                  )}
                  <X />
                  {x.tasks && <SimTasks tasks={x.tasks} />}
                </div>
              );
            })}
            {topic.links && topic.links.length > 0 && (
              <div className="ext-links">
                <h2>🌐 סימולציות מומלצות ברשת</h2>
                <div className="ext-grid">
                  {topic.links.map((l) => (
                    <a
                      key={l.url}
                      className="ext-link"
                      href={l.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="ext-site">{l.site}</span>
                      <b>
                        <Rich text={l.title} />
                      </b>
                      <span>
                        <Rich text={l.why} />
                      </span>
                      <span className="ext-go">פתח ↗</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
            <div className="lesson-end">
              <button
                type="button"
                className="btn primary big"
                onClick={() => go("quiz")}
              >
                למבחן ←
              </button>
            </div>
          </section>
        )}

        {active === "videos" && (
          <section className="videos">
            <p className="lead">
              סרטונים שמשלימים את ההסבר. כל קישור פותח חיפוש ביוטיוב לפי שם
              הסרטון והערוץ, כך שהוא לא ״נשבר״ אם הסרטון זז.
            </p>
            {topic.videos.map((v) => (
              <a
                key={v.query}
                className="video"
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(v.query)}`}
                target="_blank"
                rel="noreferrer"
              >
                <span className="video-play">▶</span>
                <div>
                  <h3 dir="auto">{v.title}</h3>
                  <div className="video-ch">
                    {v.channel} · {v.lang === "he" ? "עברית" : "אנגלית"}
                  </div>
                  <p>{v.why}</p>
                </div>
              </a>
            ))}
          </section>
        )}

        {active === "quiz" && (
          <section>
            {p?.attempts ? (
              <p className="muted small">
                ניסיונות: {p.attempts} · הטוב ביותר:{" "}
                {Math.round((p.quizBest ?? 0) * 100)}% · האחרון:{" "}
                {Math.round((p.quizLast ?? 0) * 100)}%
              </p>
            ) : (
              <p className="lead">
                שאלות תיאוריה ושאלות שמחברות את התיאוריה למצב מעשי. 70% ומעלה
                נחשב ״הבנתי״, 85% — בדרך ל״שולט״.
              </p>
            )}
            <Quiz
              key={topic.id}
              questions={topic.quiz}
              doneLabel="סיום המבחן"
              onFinish={(correct, total, wrongIds) => {
                award(correct * 2);
                answerCards(
                  topic.quiz.map((qq) => ({
                    key: `${topic.id}:${qq.id}`,
                    right: !wrongIds.includes(qq.id),
                  })),
                );
                const today = isoDay();
                patchTopic(topic.id, (x) => {
                  // older progress only knows the day of the last quiz
                  const prev =
                    x.passDays ??
                    (x.quizAt && (x.quizBest ?? 0) >= 0.7
                      ? [isoDay(new Date(x.quizAt))]
                      : []);
                  const passDays =
                    correct / total >= 0.7 && !prev.includes(today)
                      ? [...prev, today]
                      : prev;
                  return {
                    ...x,
                    passDays: passDays.length ? passDays : undefined,
                    quizLast: correct / total,
                    quizBest: Math.max(x.quizBest ?? 0, correct / total),
                    quizAt: Date.now(),
                    attempts: (x.attempts ?? 0) + 1,
                    wrong: wrongIds,
                  };
                });
              }}
            />
            <div className="lesson-end">
              <button type="button" className="btn" onClick={() => go("open")}>
                לשאלות המיון הפתוחות ←
              </button>
            </div>
          </section>
        )}

        {active === "open" && <OpenQuestions topic={topic} progress={p} />}

        {active === "drill" && (
          <section className="drills">
            <p className="lead">
              תרגול שליפה: לשלוף מהזיכרון בלי להסתכל בחומר. זה מה שמקבע את הידע,
              וזה בדיוק מה שהראיון דורש.
            </p>
            {topic.flow && topic.flow.length >= 3 && (
              <>
                <h2>סדר את תרשים הבלוקים</h2>
                <FlowDrill topic={topic} />
              </>
            )}
            <h2>הסבר בדקה</h2>
            <PitchDrill topic={topic} />
            <NextTopic current={topic.id} />
          </section>
        )}
      </div>

      {!tutorOpen && (
        <button
          type="button"
          className="tutor-fab"
          onClick={() => setTutorOpen(true)}
        >
          <span aria-hidden>🤖</span> שאל את העוזר
        </button>
      )}
      <TutorPanel
        topic={topic}
        open={tutorOpen}
        onClose={() => setTutorOpen(false)}
      />
    </article>
  );
}
