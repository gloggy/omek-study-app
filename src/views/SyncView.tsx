import { useEffect, useState } from "react";
import { PageHead } from "../components/ui";
import { connect, disconnect, newCode, normalizeCode, syncNow, useSync } from "../lib/sync";

function ago(ts: number | null): string {
  if (!ts) return "עוד לא";
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return "לפני רגע";
  if (s < 3600) return `לפני ${Math.round(s / 60)} דק׳`;
  return new Date(ts).toLocaleString("he-IL", { dateStyle: "short", timeStyle: "short" });
}

export function SyncView() {
  const sync = useSync();
  const [input, setInput] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const [store, setStore] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/sync?ping")
      .then((r) => (r.ok ? r.json() : { configured: false }))
      .then((d) => setStore(!!d.configured))
      .catch(() => setStore(false));
  }, []);

  const join = async () => {
    const code = normalizeCode(input);
    if (!code) {
      setErr("הקוד צריך להיות 12 תווים, למשל K7QM-2XPA-9DTR");
      return;
    }
    setErr("");
    setInput("");
    await connect(code);
  };

  return (
    <div className="sync-page">
      <PageHead
        title="סנכרון בין מכשירים"
        sub="קוד אישי אחד מחבר את הטלפון והמחשב: מה שלמדת במכשיר אחד מופיע גם בשני. לכל אדם קוד משלו — את הקוד שלך אל תשתף, הוא כמו סיסמה."
      />

      {store === false && (
        <div className="callout key">
          <p>האחסון בענן עוד לא מחובר לאתר, ולכן הסנכרון עדיין לא פעיל. ההתקדמות נשמרת במכשיר הזה כרגיל.</p>
        </div>
      )}

      {sync.code ? (
        <div className="sync-card">
          <span className="muted">הקוד של המכשיר הזה</span>
          <bdi dir="ltr" className="sync-code">
            {sync.code}
          </bdi>
          <div className="sim-row">
            <button
              type="button"
              className="btn primary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(sync.code!);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                } catch {
                  /* clipboard blocked — the code is on screen */
                }
              }}
            >
              {copied ? "✓ הועתק" : "העתק קוד"}
            </button>
            <button type="button" className="btn" disabled={sync.status === "syncing"} onClick={() => void syncNow()}>
              {sync.status === "syncing" ? "מסנכרן…" : "סנכרן עכשיו"}
            </button>
          </div>
          <div className={"sync-status s-" + sync.status}>
            {sync.status === "ok" && `✓ מסונכרן · ${ago(sync.lastSync)}`}
            {sync.status === "syncing" && "מסנכרן…"}
            {sync.status === "idle" && `סונכרן לאחרונה: ${ago(sync.lastSync)}`}
            {(sync.status === "error" || sync.status === "unavailable") && sync.message}
          </div>
          <ol className="sync-steps">
            <li>בטלפון (או במחשב השני) פתח את האפליקציה ← סנכרון.</li>
            <li>בחר ״יש לי כבר קוד״ והקלד את הקוד שלמעלה.</li>
            <li>ההתקדמות משני המכשירים תתאחד, ומעכשיו תתעדכן לבד.</li>
          </ol>
          <button
            type="button"
            className="link-btn danger"
            onClick={() => {
              if (window.confirm("לנתק את המכשיר הזה מהסנכרון? ההתקדמות שכבר כאן תישאר במכשיר.")) disconnect();
            }}
          >
            ניתוק המכשיר הזה
          </button>
        </div>
      ) : (
        <div className="sync-choices">
          <div className="sync-card">
            <h3>פעם ראשונה?</h3>
            <p className="muted">צור קוד חדש. ההתקדמות שכבר יש במכשיר הזה תעלה איתו.</p>
            <button type="button" className="btn primary" disabled={store === false} onClick={() => void connect(newCode())}>
              צור קוד אישי
            </button>
          </div>
          <div className="sync-card">
            <h3>יש לי כבר קוד</h3>
            <p className="muted">הקלד את הקוד מהמכשיר השני. ההתקדמות משני המכשירים תתאחד.</p>
            <input
              className="num-in code-in"
              dir="ltr"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              placeholder="XXXX-XXXX-XXXX"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void join()}
            />
            {err && <span className="err">{err}</span>}
            <button type="button" className="btn" disabled={store === false || !input.trim()} onClick={() => void join()}>
              חבר את המכשיר
            </button>
          </div>
        </div>
      )}
      <p className="muted small">
        מה נשמר בענן: רק נתוני ההתקדמות (אילו נושאים, ציונים, ימי לימוד). הקוד עצמו לא נשלח לשרת — נשלח רק ״טביעת אצבע״ שלו.
      </p>
    </div>
  );
}
