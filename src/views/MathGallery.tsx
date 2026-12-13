import { TOPICS } from "../data";
import type { Block } from "../data/types";
import { DisplayMath, InlineMath, toTex } from "../lib/math";

/** Unlinked QA page (#/math): every formula and inline expression, with the LaTeX it became. */
export function MathGallery() {
  const inline = (t: string) => [...t.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  const textsOf = (b: Block): string[] =>
    b.t === "list" ? b.items : b.t === "ex" ? [b.problem, ...b.steps, b.answer] : b.t === "analogy" ? [b.text] : "text" in b ? [b.text] : [];
  return (
    <div className="math-gallery">
      {TOPICS.map((t) => (
        <section key={t.id}>
          <h2>{t.title}</h2>
          {t.lesson.flatMap((b, i) => {
            const out = [];
            if (b.t === "formula")
              out.push(
                <div key={"f" + i} className="mg-row">
                  <DisplayMath src={b.text} />
                  <code>{b.text.split(/\s{3,}/).map((p) => toTex(p, true)).join("   |   ")}</code>
                </div>,
              );
            for (const [j, s] of textsOf(b).flatMap(inline).entries())
              out.push(
                <div key={"i" + i + "-" + j} className="mg-row">
                  <InlineMath src={s} />
                  <code>{toTex(s, false)}</code>
                </div>,
              );
            return out;
          })}
        </section>
      ))}
    </div>
  );
}
