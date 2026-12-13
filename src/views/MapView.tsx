import { PLANNED, TOPICS } from "../data";
import { CURRICULUM, TRACK_CATEGORIES } from "../data/curriculum";
import { CATEGORY_COLOR, CATEGORY_LABEL, STAGE_HINT, STAGE_LABEL, TRACK_LABEL, type Category, type Stage, type Topic } from "../data/types";
import { Bar, PageHead, TopicCard } from "../components/ui";
import { level, overall } from "../lib/progress";
import { useStore, type AppState } from "../lib/store";

const CATEGORY_INFO: Record<Category, { emoji: string; blurb: string }> = {
  circuits: { emoji: "⚡", blurb: "קירכהוף, RC, מגברי שרת וקווי תמסורת" },
  signals: { emoji: "🎼", blurb: "פורייה, LTI, דגימה, מסננים ורעש" },
  digital: { emoji: "🔣", blurb: "ייצוג מספרים, שערים, מכונות מצבים ומעבד" },
  cs: { emoji: "🌳", blurb: "סיבוכיות, מיון, עצים, גרפים ותכנון דינמי" },
  control: { emoji: "🔄", blurb: "משוב, PID, יציבות ומרחב מצב" },
  optics: { emoji: "🔍", blurb: "עדשות, קיטוב, לייזר, סיבים וגלאים" },
  devices: { emoji: "🧪", blurb: "מוליכים למחצה, צומת PN, MOSFET ו-FinFET" },
  general: { emoji: "🏠", blurb: "ניקוז, גלאי עשן, מדפסת תלת-ממד ועוד" },
  electrical: { emoji: "📡", blurb: "סוללה, שלט, אנטנה, אוזניות, GPS ועוד" },
  physics: { emoji: "🔬", blurb: "יאנג, פוטואלקטרי, מיליקן, הול ועוד" },
};

const isDone = (state: AppState, t: Topic) => {
  const l = level(t, state.topics[t.id]);
  return l === "understood" || l === "mastered";
};

const readyIn = (cat: Category) => TOPICS.filter((t) => t.category === cat);
const plannedIn = (cat: Category) => PLANNED.filter((t) => t.category === cat);

function Legend() {
  return (
    <div className="legend-row">
      <span className="chip lvl-new">טרם התחלתי</span>
      <span className="chip lvl-learning">בתהליך</span>
      <span className="chip lvl-understood">הבנתי</span>
      <span className="chip lvl-mastered">שולט</span>
    </div>
  );
}

/** One domain tile on the overview. */
function DomainTile({ cat, state }: { cat: Category; state: AppState }) {
  const ready = readyIn(cat);
  const done = ready.filter((t) => isDone(state, t)).length;
  const total = ready.length + plannedIn(cat).length;
  const info = CATEGORY_INFO[cat];
  // What stage the student is at in this domain: the first stage with unfinished ready topics.
  const current = ([1, 2, 3] as Stage[]).find((st) => ready.some((t) => CURRICULUM[cat][st].includes(t.id) && !isDone(state, t)));
  return (
    <a className="domain-tile" href={`#/map/${cat}`} style={{ ["--dc" as string]: CATEGORY_COLOR[cat] }}>
      <div className="domain-top">
        <span className="domain-emoji" aria-hidden>{info.emoji}</span>
        <span className="chip">{ready.length ? `${done}/${ready.length} הושלמו` : "בבנייה"}</span>
      </div>
      <h3>{CATEGORY_LABEL[cat]}</h3>
      <p>{info.blurb}</p>
      <div className="stage-dots" aria-hidden>
        {([1, 2, 3] as Stage[]).map((st) => {
          const ids = CURRICULUM[cat][st];
          const rs = ready.filter((t) => ids.includes(t.id));
          const cls = rs.length && rs.every((t) => isDone(state, t)) ? "done" : current === st ? "now" : rs.length ? "open" : "";
          return <span key={st} className={"sd " + cls}>{st}</span>;
        })}
      </div>
      <div className="tcard-foot">
        <Bar value={overall(state, ready)} />
        <span>
          {ready.length} שיעורים
        </span>
      </div>
    </a>
  );
}

function Overview() {
  const state = useStore();
  return (
    <div>
      <PageHead title="מפת הנושאים" sub="כל תחום הוא ריבוע — לחץ כדי לראות את השיעורים שלו, מסודרים בשלושה שלבים: יסודות, בונים על הבסיס, ומתקדם." />
      {TRACK_CATEGORIES.map(([track, cats]) => (
        <section key={track} className="track-section">
          <h2>{TRACK_LABEL[track]}</h2>
          <div className="domain-grid">
            {cats.map((cat) => (
              <DomainTile key={cat} cat={cat} state={state} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function Domain({ cat }: { cat: Category }) {
  const state = useStore();
  const ready = readyIn(cat);
  const info = CATEGORY_INFO[cat];
  return (
    <div className="domain-page" style={{ ["--dc" as string]: CATEGORY_COLOR[cat] }}>
      <a className="back" href="#/map">
        → כל התחומים
      </a>
      <header className="domain-head">
        <span className="topic-emoji" aria-hidden>{info.emoji}</span>
        <div>
          <h1>{CATEGORY_LABEL[cat]}</h1>
          <p className="muted">{info.blurb}</p>
          <div className="domain-progress">
            <Bar value={overall(state, ready)} />
            <span>
              {ready.filter((t) => isDone(state, t)).length}/{ready.length} הושלמו{plannedIn(cat).length > 0 ? ` · עוד ${plannedIn(cat).length} בתכנון` : ""}
            </span>
          </div>
        </div>
      </header>
      <Legend />
      {([1, 2, 3] as Stage[]).map((st) => {
        const ids = CURRICULUM[cat][st];
        const rs = ids.map((id) => TOPICS.find((t) => t.id === id)).filter((t): t is Topic => !!t);
        const ps = ids.map((id) => PLANNED.find((t) => t.id === id)).filter((t) => !!t);
        if (!rs.length && !ps.length) return null;
        const prevOpen = st > 1 && TOPICS.some((t) => CURRICULUM[cat][(st - 1) as Stage].includes(t.id) && !isDone(state, t));
        return (
          <div key={st} className={"stage stage-" + st}>
            <div className="stage-head">
              <span className="stage-n">{st}</span>
              <div>
                <b>{STAGE_LABEL[st]}</b>
                <span>{prevOpen ? "מומלץ אחרי השלב הקודם" : STAGE_HINT[st]}</span>
              </div>
              {rs.length > 0 && (
                <span className="count">
                  {rs.filter((t) => isDone(state, t)).length}/{rs.length}
                </span>
              )}
            </div>
            <div className="grid">
              {rs.map((t) => (
                <TopicCard key={t.id} topic={t} progress={state.topics[t.id]} />
              ))}
              {ps.map((t) => (
                <div key={t!.id} className="tcard planned">
                  <div className="tcard-top">
                    <span className="tcard-emoji" aria-hidden>{t!.emoji}</span>
                    <span className="chip">בתכנון</span>
                  </div>
                  <h3>{t!.title}</h3>
                  <p>{t!.summary}</p>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function MapView({ cat }: { cat?: string }) {
  if (cat && cat in CURRICULUM) return <Domain cat={cat as Category} />;
  return <Overview />;
}
