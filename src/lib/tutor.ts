import { useSyncExternalStore } from "react";
import type { Topic } from "../data/types";
import { topicContext } from "../data/context";

// ---------------------------------------------------------------------------
// Client side of the AI tutor: what the tutor is told about the topic, what the
// student is looking at right now, the saved chats, and the calls to /api/tutor.
// ---------------------------------------------------------------------------

export type Turn = { role: "user" | "assistant"; content: string };
export type TutorMode = "tutor" | "examiner";

export interface Grade {
  score: number;
  verdict: string;
  strengths: string[];
  gaps: string[];
  improved: string;
}

// --- what the student is looking at (set by the topic page and the quiz) ----------
let focus = "";
const focusListeners = new Set<() => void>();
export function setFocus(text: string) {
  if (text === focus) return;
  focus = text;
  focusListeners.forEach((l) => l());
}
export const getFocus = () => focus;
export function useFocus(): string {
  return useSyncExternalStore(
    (cb) => {
      focusListeners.add(cb);
      return () => focusListeners.delete(cb);
    },
    () => focus,
  );
}

// --- saved chats, per topic and mode -------------------------------------------------
const CHATS = "omek.tutor.v1";
type ChatStore = Record<string, Turn[]>;
function readChats(): ChatStore {
  try {
    const raw = JSON.parse(localStorage.getItem(CHATS) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}
export function loadChat(key: string): Turn[] {
  const list = readChats()[key];
  return Array.isArray(list) ? list.filter((t) => t && typeof t.content === "string") : [];
}
export function saveChat(key: string, turns: Turn[]) {
  try {
    const all = readChats();
    all[key] = turns.slice(-30);
    localStorage.setItem(CHATS, JSON.stringify(all));
  } catch {
    /* storage full — the chat just won't persist */
  }
}

// --- drafts of written answers -----------------------------------------------------
const DRAFTS = "omek.drafts.v1";
export function loadDraft(id: string): string {
  try {
    return JSON.parse(localStorage.getItem(DRAFTS) || "{}")[id] ?? "";
  } catch {
    return "";
  }
}
export function saveDraft(id: string, text: string) {
  try {
    const all = JSON.parse(localStorage.getItem(DRAFTS) || "{}");
    all[id] = text;
    localStorage.setItem(DRAFTS, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}

// --- access code (only if the site owner set one) ------------------------------------
const CODE = "omek.tutorcode.v1";
export const getAccessCode = () => {
  try {
    return localStorage.getItem(CODE) || "";
  } catch {
    return "";
  }
};
export const setAccessCode = (c: string) => {
  try {
    localStorage.setItem(CODE, c);
  } catch {
    /* ignore */
  }
};

// --- calls ---------------------------------------------------------------------------
export class TutorError extends Error {
  constructor(public kind: string) {
    super(kind);
  }
}

export const ERROR_TEXT: Record<string, string> = {
  no_key: "העוזר עוד לא מחובר: בעל האתר צריך להגדיר מפתח API.",
  bad_key: "מפתח ה-API שהוגדר באתר לא תקין.",
  code: "צריך קוד גישה לעוזר. הקלד אותו בחלונית העוזר (פעם אחת בכל מכשיר).",
  no_code_configured: "העוזר עוד לא מחובר: בעל האתר צריך להגדיר קוד גישה.",
  topic: "העוזר עוד לא מכיר את הנושא הזה (צריך לבנות את האתר מחדש).",
  question: "העוזר לא מצא את השאלה הזו.",
  rate: "יותר מדי שאלות ברצף — חכה כמה דקות ונסה שוב.",
  refusal: "העוזר לא יכול לענות על הבקשה הזו. נסה לנסח אחרת.",
  network: "אין חיבור לשרת. בדוק את האינטרנט ונסה שוב.",
  offline: "אין חיבור לאינטרנט. העוזר עובד רק אונליין.",
};

async function call(body: unknown): Promise<any> {
  if (!navigator.onLine) throw new TutorError("offline");
  let res: Response;
  try {
    res = await fetch("/api/tutor", {
      method: "POST",
      headers: { "content-type": "application/json", "x-tutor-code": getAccessCode() },
      body: JSON.stringify(body),
    });
  } catch {
    throw new TutorError("network");
  }
  let data: any = {};
  try {
    data = await res.json();
  } catch {
    /* empty or HTML error page */
  }
  if (!res.ok) throw new TutorError(data.error || (res.status === 404 ? "network" : "api"));
  return data;
}

export async function ask(topic: Topic, mode: TutorMode, turns: Turn[]): Promise<string> {
  const data = await call({ mode, topicId: topic.id, focus: getFocus(), messages: turns });
  return String(data.reply ?? "");
}

export async function grade(topic: Topic, questionId: string, answer: string): Promise<Grade> {
  const data = await call({ mode: "grade", topicId: topic.id, questionId, answer });
  const g = data.grade ?? {};
  return {
    score: Math.max(0, Math.min(10, Math.round(Number(g.score) || 0))),
    verdict: String(g.verdict ?? ""),
    strengths: Array.isArray(g.strengths) ? g.strengths.map(String) : [],
    gaps: Array.isArray(g.gaps) ? g.gaps.map(String) : [],
    improved: String(g.improved ?? ""),
  };
}

// ---------------------------------------------------------------------------
// Free mode: no server, no API cost. The app writes the full prompt (lesson,
// question, rubric), copies it, and opens the student's own Claude / ChatGPT.
// ---------------------------------------------------------------------------

export type Engine = "external" | "builtin";
export type ExternalSite = "claude" | "chatgpt";

const ENGINE = "omek.tutor.engine.v1";
let engine: Engine | null = (() => {
  try {
    const v = localStorage.getItem(ENGINE);
    return v === "external" || v === "builtin" ? v : null;
  } catch {
    return null;
  }
})();
let serverReady: boolean | null = null;
const engineListeners = new Set<() => void>();
const emitEngine = () => engineListeners.forEach((l) => l());

fetch("/api/tutor")
  .then((r) => (r.ok ? r.json() : { configured: false }))
  .then((d) => {
    serverReady = !!d.configured;
    emitEngine();
  })
  .catch(() => {
    serverReady = false;
    emitEngine();
  });

/** Which engine is in use, and whether the built-in one is available at all. */
export function useEngine(): { engine: Engine; serverReady: boolean | null; setEngine: (e: Engine) => void } {
  useSyncExternalStore(
    (cb) => {
      engineListeners.add(cb);
      return () => engineListeners.delete(cb);
    },
    () => `${engine}|${serverReady}`,
  );
  const effective: Engine = serverReady ? (engine ?? "builtin") : "external";
  return {
    engine: effective,
    serverReady,
    setEngine: (e) => {
      engine = e;
      try {
        localStorage.setItem(ENGINE, e);
      } catch {
        /* ignore */
      }
      emitEngine();
    },
  };
}

const INTRO = (title: string) =>
  `אני סטודנט להנדסה ומתכונן לראיונות טכניים מעמיקים (ראיונות של ״איך זה עובד?״). אני לומד עכשיו את הנושא "${title}".
ענה בעברית, ברור ובגובה העיניים. כשמשהו מופשט — הוסף אנלוגיה מהחיים ואז חזור לפיזיקה. אם אני טועה, אמור לי בדיוק איפה.`;

const wrap = (topic: Topic) => `חומר הלימוד שלי בנושא (להקשר בלבד):\n"""\n${topicContext(topic)}\n"""`;

export function externalPrompt(
  topic: Topic,
  kind: "tutor" | "examiner" | "grade",
  extra: { question?: string; modelAnswer?: string; answer?: string; focus?: string } = {},
): string {
  if (kind === "examiner") {
    return `${INTRO(topic.title)}

תשמש כבוחן במיון טכני על הנושא הזה:
- שאל שאלה אחת בכל פעם, ברמת קושי עולה: עיקרון, אחר כך חישוב או הערכת סדר גודל, אחר כך ״מה יקרה אם…״.
- אחרי כל תשובה שלי תן: ציון מ-10, מה היה טוב, מה חסר או שגוי, ומה תשובה מלאה הייתה כוללת — ואז שאל את השאלה הבאה.
- אם אכתוב ״לא יודע״, תן רמז אחד לפני שאתה מגלה.

${wrap(topic)}

התחל עכשיו בשאלה הראשונה.`;
  }
  if (kind === "grade") {
    return `${INTRO(topic.title)}

בדוק את התשובה שכתבתי לשאלת מיון פתוחה.
- תן ציון 0–10 (9–10 מלאה ומדויקת, 6–8 נכונה בעיקרה עם חסרים, 3–5 חלקית, 0–2 שגויה).
- כתוב: משפט סיכום, מה היה טוב, מה חסר או לא מדויק (בשמות מושגים ונוסחאות), ותשובה מחוזקת של עד 120 מילים.
- קבל גם תשובה נכונה שמנוסחת אחרת מהתשובה לדוגמה.

השאלה:
${extra.question}

תשובה לדוגמה (לשימושך בהשוואה):
${extra.modelAnswer}

התשובה שלי:
${extra.answer}

${wrap(topic)}`;
  }
  return `${INTRO(topic.title)}
${extra.focus ? `\n(מה שאני רואה עכשיו באפליקציה: ${extra.focus})\n` : ""}
${wrap(topic)}

השאלה שלי:
${extra.question ?? ""}`;
}

const SITE_URL: Record<ExternalSite, string> = {
  claude: "https://claude.ai/new",
  chatgpt: "https://chatgpt.com/",
};

/** Copies the prompt and opens the chat site. Returns false if the clipboard was blocked. */
export async function openExternal(prompt: string, site: ExternalSite): Promise<boolean> {
  let copied = true;
  try {
    await navigator.clipboard.writeText(prompt);
  } catch {
    copied = false;
  }
  window.open(SITE_URL[site], "_blank", "noopener");
  return copied;
}
