import { useState } from "react";
import { TOPICS } from "../data";
import { CATEGORY_COLOR, CATEGORY_LABEL } from "../data/types";
import { PageHead } from "../components/ui";
import { Rich } from "../components/Rich";
import { DisplayMath } from "../lib/math";
import { level } from "../lib/progress";
import { useStore } from "../lib/store";

/**
 * The night-before sheet: for each topic only what is worth reading one last
 * time — the block diagram, the key points and the main formulas. Printable.
 */
export function SheetView() {
  const state = useStore();
  const studied = TOPICS.filter((t) => level(t, state.topics[t.id]) !== "new");
  const [all, setAll] = useState(studied.length === 0);
  const list = all ? TOPICS : studied;

  return (
    <div className="sheet">
      <PageHead title="דף ללילה שלפני" sub="לכל נושא: תרשים הבלוקים, הנקודות שחייבים לזכור והנוסחאות. קריאה של כמה דקות לנושא — לא לימוד חדש." />
      <div className="sim-row no-print">
        <button type="button" className={"btn" + (!all ? " primary" : "")} disabled={!studied.length} onClick={() => setAll(false)}>
          רק מה שלמדתי ({studied.length})
        </button>
        <button type="button" className={"btn" + (all ? " primary" : "")} onClick={() => setAll(true)}>
          כל הנושאים ({TOPICS.length})
        </button>
        <button type="button" className="btn" onClick={() => window.print()}>
          🖨 הדפסה / PDF
        </button>
      </div>
      {list.map((t) => {
        const keys = t.lesson.filter((b) => b.t === "key") as {
          t: "key";
          text: string;
        }[];
        const formulas = (
          t.lesson.filter((b) => b.t === "formula") as {
            t: "formula";
            text: string;
            note?: string;
          }[]
        ).slice(0, 4);
        const pitfalls = (
          t.lesson.filter((b) => b.t === "pitfall") as {
            t: "pitfall";
            text: string;
          }[]
        ).slice(0, 1);
        return (
          <section key={t.id} className="sheet-topic" style={{ ["--dc" as string]: CATEGORY_COLOR[t.category] }}>
            <h2>
              <span aria-hidden>{t.emoji}</span> <a href={`#/topic/${t.id}`}>{t.title}</a>
              <small>{CATEGORY_LABEL[t.category]}</small>
            </h2>
            {t.flow && (
              <p className="sheet-flow">
                <Rich text={t.flow.join(" ← ")} />
              </p>
            )}
            {keys.length > 0 && (
              <ul>
                {keys.map((k, i) => (
                  <li key={i}>
                    <Rich text={k.text} />
                  </li>
                ))}
              </ul>
            )}
            {formulas.length > 0 && (
              <div className="sheet-formulas">
                {formulas.map((f, i) => (
                  <div key={i}>
                    <DisplayMath src={f.text} />
                    {f.note && (
                      <span className="muted small">
                        <Rich text={f.note} />
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
            {pitfalls.map((pf, i) => (
              <p key={i} className="sheet-pit">
                ⚠️ <Rich text={pf.text} />
              </p>
            ))}
          </section>
        );
      })}
    </div>
  );
}
