import { useEffect, useRef, useState } from "react";
import type { Topic } from "../data/types";
import {
  ERROR_TEXT,
  TutorError,
  ask,
  externalPrompt,
  getAccessCode,
  loadChat,
  openExternal,
  saveChat,
  setAccessCode,
  useEngine,
  useFocus,
  type ExternalSite,
  type Turn,
  type TutorMode,
} from "../lib/tutor";
import { Rich } from "./Rich";

/** Light markdown: paragraphs, "-" bullets, "#" headings, plus Rich's **bold** and `ltr`. */
export function Md({ text }: { text: string }) {
  const lines = text.split("\n");
  const out: JSX.Element[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) {
      out.push(
        <ul key={`l${out.length}`}>
          {list.map((l, i) => (
            <li key={i}>
              <Rich text={l} />
            </li>
          ))}
        </ul>,
      );
      list = [];
    }
  };
  lines.forEach((raw) => {
    const line = raw.trim();
    if (/^[-•*]\s+/.test(line)) {
      list.push(line.replace(/^[-•*]\s+/, ""));
      return;
    }
    flush();
    if (!line) return;
    if (/^#{1,4}\s+/.test(line)) {
      out.push(
        <h4 key={`h${out.length}`}>
          <Rich text={line.replace(/^#{1,4}\s+/, "")} />
        </h4>,
      );
      return;
    }
    out.push(
      <p key={`p${out.length}`}>
        <Rich text={line} />
      </p>,
    );
  });
  flush();
  return <>{out}</>;
}

const STARTERS: Record<TutorMode, string[]> = {
  tutor: [
    "הסבר לי שוב את הרעיון המרכזי, בפשטות",
    "תן לי דוגמה מהחיים שממחישה את זה",
    "מה הטעות הנפוצה בנושא הזה?",
    "איך זה מתחבר לנושאים אחרים שלמדתי?",
  ],
  examiner: ["שאל אותי את השאלה הראשונה", "שאל אותי שאלה קשה", "שאלה שמחברת תיאוריה למכשיר אמיתי"],
};

export function TutorPanel({ topic, open, onClose }: { topic: Topic; open: boolean; onClose: () => void }) {
  const [mode, setMode] = useState<TutorMode>("tutor");
  const key = `${topic.id}:${mode}`;
  const [turns, setTurns] = useState<Turn[]>(() => loadChat(key));
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState(getAccessCode());
  const focus = useFocus();
  const listRef = useRef<HTMLDivElement>(null);
  const keyRef = useRef(key);
  keyRef.current = key;
  const { engine, serverReady, setEngine } = useEngine();

  useEffect(() => {
    setTurns(loadChat(key));
    setError("");
  }, [key]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [turns, busy, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    const next: Turn[] = [...turns, { role: "user", content }];
    setTurns(next);
    saveChat(key, next);
    setDraft("");
    setError("");
    setBusy(true);
    try {
      const reply = await ask(topic, mode, next);
      const withReply: Turn[] = [...next, { role: "assistant", content: reply || "(אין תשובה)" }];
      saveChat(key, withReply); // saved to the chat it belongs to, even if the user switched away
      if (keyRef.current === key) setTurns(withReply);
    } catch (e) {
      if (keyRef.current !== key) return;
      const kind = e instanceof TutorError ? e.kind : "network";
      setError(ERROR_TEXT[kind] ?? "משהו השתבש. נסה שוב.");
      // Leave the question in the box so it can be re-sent.
      setTurns(turns);
      saveChat(key, turns);
      setDraft(content);
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <aside className="tutor" role="dialog" aria-label="העוזר">
      <header className="tutor-head">
        <div>
          <b>🤖 העוזר</b>
          <span>{topic.title}</span>
        </div>
        <button type="button" className="icon-x" onClick={onClose} aria-label="סגירה">
          ✕
        </button>
      </header>
      <div className="seg tutor-modes">
        <button type="button" className={mode === "tutor" ? "on" : ""} onClick={() => setMode("tutor")}>
          שאלות על הנושא
        </button>
        <button type="button" className={mode === "examiner" ? "on" : ""} onClick={() => setMode("examiner")}>
          בחן אותי בעל-פה
        </button>
      </div>
      {focus && (
        <div className="tutor-focus" title="העוזר יודע מה מוצג לך עכשיו">
          👁 {focus.length > 90 ? focus.slice(0, 90) + "…" : focus}
        </div>
      )}

      {serverReady ? (
        <div className="seg engine-seg">
          <button type="button" className={engine === "builtin" ? "on" : ""} onClick={() => setEngine("builtin")}>
            עוזר מובנה
          </button>
          <button type="button" className={engine === "external" ? "on" : ""} onClick={() => setEngine("external")}>
            Claude/ChatGPT שלי (חינם)
          </button>
        </div>
      ) : null}
      {engine === "external" ? (
        <ExternalTutor topic={topic} mode={mode} focus={focus} />
      ) : (
      <>
      <div className="tutor-list" ref={listRef}>
        {turns.length === 0 && (
          <div className="tutor-empty">
            <p>
              {mode === "tutor"
                ? "העוזר מכיר את ההסבר, הסימולציה ושאלות המיון של הנושא הזה. אפשר לשאול כל דבר."
                : "העוזר ישאל אותך שאלות מיון אחת-אחת. כתוב תשובה מלאה, כמו שהיית אומר בראיון, וקבל ציון ומשוב."}
            </p>
            <div className="tutor-starters">
              {STARTERS[mode].map((s) => (
                <button key={s} type="button" className="chip-btn" onClick={() => void send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {turns.map((t, i) => (
          <div key={i} className={"bubble " + t.role}>
            {t.role === "assistant" ? <Md text={t.content} /> : <p>{t.content}</p>}
          </div>
        ))}
        {busy && (
          <div className="bubble assistant typing">
            <span />
            <span />
            <span />
          </div>
        )}
      </div>

      {error && (
        <div className="tutor-error">
          {error}
          {error === ERROR_TEXT.code && (
            <div className="sim-row">
              <input className="num-in" dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} placeholder="קוד גישה" />
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setAccessCode(code.trim());
                  setError("");
                }}
              >
                שמור
              </button>
            </div>
          )}
        </div>
      )}

      <form
        className="tutor-input"
        onSubmit={(e) => {
          e.preventDefault();
          void send(draft);
        }}
      >
        <textarea
          value={draft}
          rows={mode === "examiner" ? 4 : 2}
          placeholder={mode === "examiner" ? "כתוב את התשובה המלאה שלך…" : "שאל משהו על הנושא…"}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && mode === "tutor") {
              e.preventDefault();
              void send(draft);
            }
          }}
        />
        <div className="tutor-actions">
          {turns.length > 0 && (
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                setTurns([]);
                saveChat(key, []);
              }}
            >
              שיחה חדשה
            </button>
          )}
          <button type="submit" className="btn primary" disabled={busy || !draft.trim()}>
            {busy ? "חושב…" : mode === "examiner" ? "שלח תשובה" : "שלח"}
          </button>
        </div>
      </form>
      </>
      )}
    </aside>
  );
}

/** Free mode: write the question here, then the full prompt goes to the student's own Claude / ChatGPT. */
function ExternalTutor({ topic, mode, focus }: { topic: Topic; mode: TutorMode; focus: string }) {
  const [q, setQ] = useState("");
  const [note, setNote] = useState("");
  const [fallback, setFallback] = useState("");
  const go = async (site: ExternalSite) => {
    const prompt = externalPrompt(topic, mode, { question: q, focus });
    const copied = await openExternal(prompt, site);
    setFallback(copied ? "" : prompt);
    setNote(
      copied
        ? `הועתק ✓ — בחלון של ${site === "claude" ? "Claude" : "ChatGPT"} שנפתח, הדבק (Ctrl+V, או לחיצה ארוכה ← הדבק) ושלח.`
        : "הדפדפן חסם העתקה אוטומטית. סמן את כל הטקסט בתיבה למטה, העתק והדבק בצ׳אט.",
    );
  };
  return (
    <div className="ext-tutor">
      <p className="muted small">
        מצב חינמי: האפליקציה מכינה הודעה עם כל חומר השיעור {mode === "examiner" ? "והוראות לבחינה" : "והשאלה שלך"}, מעתיקה אותה, ופותחת את Claude או
        ChatGPT שלך. ההמשך מתנהל שם, בלי עלות נוספת.
      </p>
      {mode === "tutor" ? (
        <>
          <textarea className="answer-box" rows={4} placeholder="מה תרצה לשאול על הנושא?" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="tutor-starters">
            {STARTERS.tutor.map((s) => (
              <button key={s} type="button" className="chip-btn" onClick={() => setQ(s)}>
                {s}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p>העוזר ישאל אותך שאלות מיון אחת-אחת, יבדוק כל תשובה וייתן ציון ומשוב.</p>
      )}
      <div className="sim-row">
        <button type="button" className="btn primary" disabled={mode === "tutor" && !q.trim()} onClick={() => void go("claude")}>
          📋 העתק ופתח ב-Claude
        </button>
        <button type="button" className="btn" disabled={mode === "tutor" && !q.trim()} onClick={() => void go("chatgpt")}>
          📋 העתק ופתח ב-ChatGPT
        </button>
      </div>
      {note && <div className="ext-note">{note}</div>}
      {fallback && <textarea className="answer-box" readOnly rows={6} value={fallback} onFocus={(e) => e.target.select()} />}
    </div>
  );
}
