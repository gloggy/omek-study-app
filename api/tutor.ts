// ---------------------------------------------------------------------------
// /api/tutor — the AI tutor behind the "עוזר" panel and the answer checker.
//
// The browser sends only a topic id (plus the chat or the written answer). The
// lesson text and the model answers come from api/_contexts.ts, generated from
// src/data at build time — so the endpoint can't be used as a general chatbot.
// The API key lives only here (a Vercel environment variable).
//
//   mode "tutor"    — free questions about the current topic
//   mode "examiner" — the tutor asks interview questions and grades the replies
//   mode "grade"    — grades one written answer to an open question, as JSON
//
// Environment:
//   ANTHROPIC_API_KEY   required
//   TUTOR_ACCESS_CODE   required on Vercel; the code people type once in the app
//   TUTOR_MODEL         optional, default claude-opus-5-5
// ---------------------------------------------------------------------------
import Anthropic from "@anthropic-ai/sdk";
import { CONTEXTS } from "./_contexts.js";

declare const process: { env: Record<string, string | undefined> };

const MODEL = process.env.TUTOR_MODEL || "claude-opus-5-5";
const ON_VERCEL = !!process.env.VERCEL_ENV;
const MAX_MESSAGE = 3_000; // characters per chat message
const MAX_TURNS = 16;
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 40;

type Turn = { role: "user" | "assistant"; content: string };

interface Body {
  mode?: "tutor" | "examiner" | "grade";
  topicId?: string;
  focus?: string;
  messages?: Turn[];
  questionId?: string;
  answer?: string;
}

const BASE = `אתה מורה פרטי להנדסת חשמל ופיזיקה. התלמיד הוא סטודנט להנדסה שמתכונן לראיונות טכניים מעמיקים: ראיונות שבהם שואלים "איך זה עובד?" ובודקים הבנה עמוקה של יסודות.

כללים:
- כתוב בעברית, בגובה העיניים, קצר וממוקד. מונחים מקצועיים אפשר להשאיר באנגלית.
- נוסחאות ומשתנים כתוב בתוך \`גרש הפוך\` כדי שיוצגו משמאל לימין. אל תשתמש ב-LaTeX.
- כשמשהו מופשט, הוסף אנלוגיה מהחיים (מים, תנועה, כסף, ספורט) — ואז חזור לפיזיקה האמיתית.
- אם התלמיד טועה, אמור זאת בבירור ובעדינות, והסבר איפה הטעות.
- אל תמציא עובדות. אם אינך בטוח, אמור זאת.
- אתה עוזר רק בנושאי הלימוד של האפליקציה (הנדסה, פיזיקה ומדעי המחשב). לבקשות שאינן קשורות — סרב בנימוס במשפט אחד והצע לחזור לנושא.`;

const MODES = {
  tutor: `תפקידך עכשיו: לענות על שאלות התלמיד על הנושא. העדף הסבר שבונה הבנה על פני רשימת עובדות. אם התלמיד נמצא באמצע מבחן אמריקאי, אל תגלה את התשובה — תן רמז שמכוון לעיקרון.`,
  examiner: `תפקידך עכשיו: בוחן במיון טכני.
- שאל שאלה אחת בכל פעם, ברמת קושי עולה: הבנת עיקרון, אחר כך חישוב או הערכת סדר גודל, אחר כך "מה יקרה אם…".
- כשהתלמיד עונה, תן: ציון מ-10, מה היה טוב, מה חסר או שגוי, ומה הנקודות שתשובה מלאה הייתה כוללת. אחר כך שאל את השאלה הבאה.
- אם התלמיד כותב "לא יודע", תן רמז אחד לפני שאתה מגלה.`,
  grade: `תפקידך עכשיו: לבדוק תשובה כתובה של התלמיד לשאלת מיון פתוחה.
- השווה לתשובה לדוגמה, אבל קבל גם תשובה נכונה שמנוסחת אחרת או מכסה נקודות אחרות שהן נכונות.
- ציון 0–10: 9–10 מלאה ומדויקת, 6–8 נכונה בעיקרה עם חסרים, 3–5 חלקית, 0–2 שגויה או ריקה.
- היה ספציפי: ציין מושגים, נוסחאות או צעדים חסרים בשמם.
- "improved" היא תשובה מלאה וקצרה (עד כ-120 מילים) שהתלמיד יכול ללמוד ממנה.`,
} as const;

const GRADE_SCHEMA = {
  type: "object",
  properties: {
    score: { type: "integer", description: "0 עד 10" },
    verdict: { type: "string", description: "משפט אחד שמסכם את התשובה" },
    strengths: { type: "array", items: { type: "string" } },
    gaps: { type: "array", items: { type: "string" } },
    improved: { type: "string" },
  },
  required: ["score", "verdict", "strengths", "gaps", "improved"],
  additionalProperties: false,
} as const;

// Best-effort brake, per instance and IP. Only allowed requests count, so a
// client that keeps retrying is not locked out for longer than the window.
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

const clip = (s: unknown, n: number) => (typeof s === "string" ? s.slice(0, n) : "");

export async function GET(): Promise<Response> {
  // Lets the app say "not connected yet" instead of failing on the first question.
  const code = process.env.TUTOR_ACCESS_CODE;
  return json({
    configured: (!!process.env.ANTHROPIC_API_KEY || !!process.env.TUTOR_MOCK) && (!!code || !ON_VERCEL),
    needsCode: !!code,
  });
}

export async function POST(request: Request): Promise<Response> {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (limited(ip)) return json({ error: "rate" }, 429);

  const code = process.env.TUTOR_ACCESS_CODE;
  if (ON_VERCEL && !code) return json({ error: "no_code_configured" }, 503);
  if (code && request.headers.get("x-tutor-code") !== code) return json({ error: "code" }, 401);

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return json({ error: "bad body" }, 400);
  }
  const mode = body.mode === "examiner" || body.mode === "grade" ? body.mode : "tutor";
  const topic = typeof body.topicId === "string" ? CONTEXTS[body.topicId] : undefined;
  if (!topic) return json({ error: "topic" }, 400);

  // Stable prefix (cached): instructions + the lesson. Volatile things go in the messages.
  const system = [
    { type: "text" as const, text: `${BASE}\n\n${MODES[mode]}` },
    {
      type: "text" as const,
      text: `חומר הלימוד של הנושא "${topic.title}":\n\n${topic.context}`,
      cache_control: { type: "ephemeral" as const },
    },
  ];

  let messages: Turn[];
  if (mode === "grade") {
    const q = typeof body.questionId === "string" ? topic.open[body.questionId] : undefined;
    const answer = clip(body.answer, MAX_MESSAGE).trim();
    if (!q) return json({ error: "question" }, 400);
    if (!answer) return json({ error: "empty" }, 400);
    messages = [
      {
        role: "user",
        content: `השאלה:\n${q.q}\n\nתשובה לדוגמה (לשימושך בלבד):\n${q.answer}\n\nהתשובה של התלמיד:\n${answer}`,
      },
    ];
  } else {
    messages = (Array.isArray(body.messages) ? body.messages : [])
      .filter((m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && m.content.trim())
      .slice(-MAX_TURNS)
      .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_MESSAGE) }));
    while (messages.length && messages[0].role !== "user") messages.shift();
    if (!messages.length || messages[messages.length - 1].role !== "user") return json({ error: "empty" }, 400);
    const focus = clip(body.focus, 600);
    if (focus) {
      const last = messages[messages.length - 1];
      messages[messages.length - 1] = { role: "user", content: `[מה התלמיד רואה עכשיו: ${focus}]\n\n${last.content}` };
    }
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    if (process.env.TUTOR_MOCK) return json(mock(mode));
    return json({ error: "no_key" }, 503);
  }

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      // Thinking counts toward this cap; replies themselves are asked to be short.
      max_tokens: mode === "grade" ? 4000 : 3000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system,
      messages,
      output_config: {
        effort: mode === "tutor" ? "low" : "medium",
        ...(mode === "grade" ? { format: { type: "json_schema", schema: GRADE_SCHEMA } } : {}),
      },
    });

    if (response.stop_reason === "refusal") return json({ error: "refusal" }, 422);
    const text = response.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("")
      .trim();

    if (mode === "grade") {
      try {
        return json({ grade: JSON.parse(text) });
      } catch {
        return json({ error: "parse" }, 502);
      }
    }
    return json({ reply: text, truncated: response.stop_reason === "max_tokens" });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) return json({ error: "bad_key" }, 503);
    if (error instanceof Anthropic.RateLimitError) return json({ error: "rate" }, 429);
    if (error instanceof Anthropic.APIError) return json({ error: "api", status: error.status }, 502);
    return json({ error: "network" }, 502);
  }
}

/** Local development without a key: canned replies so the UI can be exercised. */
function mock(mode: "tutor" | "examiner" | "grade") {
  if (mode === "grade") {
    return {
      grade: {
        score: 7,
        verdict: "(מצב בדיקה מקומי) תשובה נכונה בעיקרה.",
        strengths: ["זיהית את העיקרון המרכזי", "הסבר מסודר"],
        gaps: ["חסרה נוסחה מרכזית", "חסרה הערכת סדר גודל"],
        improved: "(מצב בדיקה מקומי — כאן תופיע תשובה מחוזקת מהמודל.)",
      },
    };
  }
  return {
    reply:
      mode === "examiner"
        ? "(מצב בדיקה מקומי) שאלה 1: הסבר במילים שלך את הרעיון המרכזי של הנושא."
        : "(מצב בדיקה מקומי) כאן תופיע תשובת העוזר. המפתח לא מוגדר בסביבת הפיתוח, ולכן מוצגת תשובה קבועה.",
  };
}
