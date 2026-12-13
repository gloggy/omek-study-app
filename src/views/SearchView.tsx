import { useMemo, useState } from "react";
import { TOPICS } from "../data";
import { COLD } from "../data/cold";
import type { Block, Topic } from "../data/types";
import { PageHead } from "../components/ui";
import { Rich } from "../components/Rich";

interface Hit {
  href: string;
  title: string;
  where: string;
  snippet: string;
  rank: number;
}

const clean = (s: string) => s.replace(/[`*]/g, "").replace(/[‎‏]/g, "");
/** Lower-case, no niqqud, final letters as regular ones — so "קבל" also finds "קבלים". */
const norm = (s: string) => clean(s).toLowerCase().replace(/[֑-ׇ]/g, "").replace(/ך/g, "כ").replace(/ם/g, "מ").replace(/ן/g, "נ").replace(/ף/g, "פ").replace(/ץ/g, "צ");

function blockText(b: Block): string {
  switch (b.t) {
    case "list":
      return b.items.join(" · ");
    case "fig":
      return b.caption;
    case "ex":
      return `${b.title}: ${b.problem}`;
    case "analogy":
      return `${b.title}: ${b.text}`;
    case "formula":
      return `${b.text} ${b.note ?? ""}`;
    default:
      return b.text;
  }
}

interface Doc {
  href: string;
  title: string;
  where: string;
  text: string;
  weight: number;
}

function docsOf(t: Topic): Doc[] {
  const base = `#/topic/${t.id}`;
  const docs: Doc[] = [
    {
      href: base,
      title: t.title,
      where: "נושא",
      text: `${t.title} ${t.summary}`,
      weight: 3,
    },
  ];
  let section = "";
  for (const b of t.lesson) {
    if (b.t === "h") section = b.text;
    docs.push({
      href: base,
      title: t.title,
      where: section ? `בשיעור · ${clean(section)}` : "בשיעור",
      text: blockText(b),
      weight: b.t === "h" ? 2 : 1,
    });
  }
  if (t.flow)
    docs.push({
      href: base,
      title: t.title,
      where: "תרשים בלוקים",
      text: t.flow.join(" ← "),
      weight: 1,
    });
  for (const q of t.quiz)
    docs.push({
      href: `${base}/quiz`,
      title: t.title,
      where: "שאלת מבחן",
      text: q.q,
      weight: 0.8,
    });
  for (const o of t.open)
    docs.push({
      href: `${base}/open`,
      title: t.title,
      where: "שאלת מיון",
      text: o.q,
      weight: 1,
    });
  return docs;
}

let index: { doc: Doc; n: string }[] | null = null;
function getIndex() {
  if (!index) {
    const docs = [
      ...TOPICS.flatMap(docsOf),
      ...COLD.map((c) => ({
        href: `#/cold/${c.id}`,
        title: c.title,
        where: "מערכת לא מוכרת",
        text: `${c.title} ${c.goal} ${c.blocks.join(" ")}`,
        weight: 1.5,
      })),
    ];
    index = docs.map((doc) => ({ doc, n: norm(doc.text) }));
  }
  return index;
}

function snippet(text: string, word: string): string {
  const t = clean(text);
  const i = norm(t).indexOf(word);
  if (i < 0 || t.length <= 140) return t.slice(0, 140) + (t.length > 140 ? "…" : "");
  const a = Math.max(0, i - 50);
  return (a > 0 ? "…" : "") + t.slice(a, a + 140) + (a + 140 < t.length ? "…" : "");
}

export function search(query: string, limit = 40): Hit[] {
  const words = norm(query)
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  if (!words.length) return [];
  const hits: Hit[] = [];
  for (const { doc, n } of getIndex()) {
    if (!words.every((w) => n.includes(w))) continue;
    const inTitle = words.every((w) => norm(doc.title).includes(w)) ? 2 : 0;
    hits.push({
      href: doc.href,
      title: doc.title,
      where: doc.where,
      snippet: snippet(doc.text, words[0]),
      rank: doc.weight + inTitle,
    });
  }
  // one hit per topic and place, best first
  const seen = new Set<string>();
  return hits
    .sort((a, b) => b.rank - a.rank)
    .filter((h) => {
      const k = h.title + "|" + h.where;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, limit);
}

export function SearchView() {
  const [q, setQ] = useState(() => new URLSearchParams(location.hash.split("?")[1] ?? "").get("q") ?? "");
  const hits = useMemo(() => search(q), [q]);
  const topics = new Set(hits.map((h) => h.title)).size;

  return (
    <div className="search">
      <PageHead title="חיפוש" sub="בכל השיעורים, השאלות והמערכות. למשל: ״תהודה״, ״קבל״, ״MOSFET״, ״דופלר״." />
      <input
        className="search-box"
        type="search"
        autoFocus
        placeholder="מה לחפש?"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          history.replaceState(null, "", `#/search?q=${encodeURIComponent(e.target.value)}`);
        }}
        aria-label="חיפוש"
      />
      {q.trim().length >= 2 && (
        <p className="muted small" aria-live="polite">
          {hits.length ? `${hits.length} תוצאות ב-${topics} נושאים` : "לא נמצא. נסה מילה אחרת או קצרה יותר."}
        </p>
      )}
      <div className="search-hits">
        {hits.map((h, i) => (
          <a key={i} className="search-hit" href={h.href}>
            <span className="search-where">
              <b>{h.title}</b> · {h.where}
            </span>
            <span className="search-snip">
              <Rich text={h.snippet} />
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
