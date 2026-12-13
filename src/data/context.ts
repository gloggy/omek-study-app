import { TOPICS } from "./index";
import type { Block, Topic } from "./types";

// ---------------------------------------------------------------------------
// The text the AI tutor gets about each topic. Built at build time into
// api/_contexts.ts (scripts/build-contexts.mjs), so the server never trusts
// lesson text sent by the browser.
// ---------------------------------------------------------------------------

export interface TopicContext {
  title: string;
  context: string;
  open: Record<string, { q: string; answer: string }>;
}

const strip = (s: string) => s.replace(/\*\*/g, "");

function blockText(b: Block): string {
  switch (b.t) {
    case "h":
      return `\n## ${b.text}`;
    case "p":
    case "key":
    case "interview":
      return strip(b.text);
    case "analogy":
      return `אנלוגיה — ${b.title}: ${strip(b.text)}`;
    case "formula":
      return `נוסחה: ${b.text}${b.note ? ` (${strip(b.note)})` : ""}`;
    case "list":
      return b.items.map((i) => `- ${strip(i)}`).join("\n");
    case "fig":
      return `[איור: ${b.caption}]`;
    case "ex":
      return [
        `דוגמה פתורה — ${b.title}: ${strip(b.problem)}`,
        ...b.steps.map((s, i) => `${i + 1}) ${strip(s)}`),
        `תשובה: ${strip(b.answer)}`,
      ].join("\n");
    case "pitfall":
      return `טעות נפוצה: ${strip(b.text)}`;
  }
}

export function topicContext(topic: Topic): string {
  const parts = [
    `נושא: ${topic.title}`,
    topic.summary,
    `קורסים רלוונטיים: ${topic.courses.join(", ")}`,
    topic.flow ? `${topic.track === "lab" ? "מהלך הניסוי" : "תרשים בלוקים"}: ${topic.flow.join(" ← ")}` : "",
    "\n# ההסבר שהתלמיד קרא",
    topic.lesson.map(blockText).join("\n"),
    topic.simIntro ? `\n# הסימולציה באפליקציה\n${topic.simIntro}\nמשימות: ${(topic.simTasks ?? []).join(" | ")}` : "",
    "\n# שאלות המיון של הנושא (עם תשובות לדוגמה)",
    topic.open.map((o, i) => `${i + 1}. ${o.q}\nתשובה לדוגמה: ${o.answer}`).join("\n\n"),
  ];
  return parts.filter(Boolean).join("\n");
}

export function allContexts(): Record<string, TopicContext> {
  const out: Record<string, TopicContext> = {};
  for (const t of TOPICS) {
    out[t.id] = {
      title: t.title,
      context: topicContext(t),
      open: Object.fromEntries(t.open.map((o) => [o.id, { q: o.q, answer: o.answer }])),
    };
  }
  return out;
}
