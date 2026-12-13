import { useEffect, useMemo, useRef, useState } from "react";
import type { Topic } from "../data/types";
import { award, patchTopic, useStore } from "../lib/store";
import { Rich } from "./Rich";

function shuffled<T>(arr: T[]): T[] {
  if (arr.length < 2) return [...arr];
  for (let tries = 0; tries < 20; tries++) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (a.some((x, i) => x !== arr[i])) return a;
  }
  return [...arr].reverse();
}

/**
 * Recall drill: put the topic's block diagram back in signal-flow order.
 * Tap the blocks in order; tap a placed block to take it back.
 */
export function FlowDrill({ topic, onDone }: { topic: Topic; onDone?: (score: number) => void }) {
  const steps = topic.flow ?? [];
  const [run, setRun] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const pool = useMemo(() => shuffled(steps.map((_, i) => i)), [topic.id, run]);
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);

  if (steps.length < 3) return null;
  const left = pool.filter((i) => !picked.includes(i));
  const right = picked.filter((v, k) => v === k).length;
  const score = right / steps.length;

  const check = () => {
    setChecked(true);
    const best = Math.max(score, 0);
    patchTopic(topic.id, (x) => ({
      ...x,
      flowBest: Math.max(x.flowBest ?? 0, best),
    }));
    award(score === 1 ? 5 : 2);
    onDone?.(score);
  };

  return (
    <div className="drill">
      <p className="muted small">לחץ על הבלוקים לפי סדר זרימת האות — מהכניסה ליציאה. לחיצה על בלוק שכבר בחרת מחזירה אותו.</p>
      <ol className="drill-order">
        {picked.map((i, k) => (
          <li key={i}>
            <button
              type="button"
              className={"drill-chip placed" + (checked ? (i === k ? " right" : " wrong") : "")}
              disabled={checked}
              onClick={() => setPicked(picked.filter((x) => x !== i))}
            >
              <span className="drill-n">{k + 1}</span>
              <Rich text={steps[i]} />
            </button>
          </li>
        ))}
        {!picked.length && <li className="drill-empty">הבלוק הראשון…</li>}
      </ol>
      {left.length > 0 && (
        <div className="drill-pool">
          {left.map((i) => (
            <button key={i} type="button" className="drill-chip" onClick={() => setPicked([...picked, i])}>
              <Rich text={steps[i]} />
            </button>
          ))}
        </div>
      )}
      <div className="sim-row">
        {!checked ? (
          <button type="button" className="btn primary" disabled={left.length > 0} onClick={check}>
            בדוק את הסדר
          </button>
        ) : (
          <>
            <b className={score === 1 ? "good-text" : ""}>
              {right} מתוך {steps.length} במקום הנכון
              {score === 1 ? " — מושלם" : ""}
            </b>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setPicked([]);
                setChecked(false);
                setRun((r) => r + 1);
              }}
            >
              שוב
            </button>
          </>
        )}
      </div>
      {checked && score < 1 && (
        <div className="drill-answer">
          <div className="callout-tag">הסדר הנכון</div>
          <ol>
            {steps.map((s, i) => (
              <li key={i}>
                <Rich text={s} />
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

const PITCH_SECONDS = 60;
const PITCH_GUIDE = ["מה המערכת עושה ולמה (משפט אחד)", "הבלוקים, לפי סדר הזרימה", "העיקרון הפיזיקלי ומספר אופייני אחד", "מגבלה אחת או פשרה אחת"];

/** Explain the topic out loud in one minute, optionally recorded (stays on the device), then self-check. */
export function PitchDrill({ topic }: { topic: Topic }) {
  const state = useStore();
  const [phase, setPhase] = useState<"idle" | "run" | "check">("idle");
  const [left, setLeft] = useState(PITCH_SECONDS);
  const [record, setRecord] = useState(false);
  const [audio, setAudio] = useState<string | null>(null);
  const [micError, setMicError] = useState("");
  const [ticks, setTicks] = useState<boolean[]>(PITCH_GUIDE.map(() => false));
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  useEffect(() => {
    if (phase !== "run") return;
    const started = Date.now();
    const id = window.setInterval(() => {
      const l = PITCH_SECONDS - Math.floor((Date.now() - started) / 1000);
      setLeft(Math.max(0, l));
      if (l <= 0) stop();
    }, 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => () => stopTracks(), []);
  useEffect(() => () => void (audio && URL.revokeObjectURL(audio)), [audio]);

  function stopTracks() {
    rec.current?.stream.getTracks().forEach((t) => t.stop());
  }

  async function start() {
    setMicError("");
    setAudio(null);
    setTicks(PITCH_GUIDE.map(() => false));
    if (record) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        const r = new MediaRecorder(stream);
        chunks.current = [];
        r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
        r.onstop = () => {
          setAudio(URL.createObjectURL(new Blob(chunks.current, { type: r.mimeType })));
          stopTracks();
        };
        r.start();
        rec.current = r;
      } catch {
        setMicError("אין גישה למיקרופון — ממשיכים בלי הקלטה.");
        rec.current = null;
      }
    }
    setLeft(PITCH_SECONDS);
    setPhase("run");
  }

  function stop() {
    if (rec.current && rec.current.state === "recording") rec.current.stop();
    setPhase("check");
  }

  const keys = topic.lesson.filter((b) => b.t === "key").slice(0, 3) as {
    t: "key";
    text: string;
  }[];
  const last = state.topics[topic.id]?.pitchAt;

  return (
    <div className="drill pitch">
      {phase === "idle" && (
        <>
          <p>
            הסבר בקול את <b>{topic.title}</b> בדקה אחת, כאילו המראיין שאל ״איך זה עובד?״. בלי להסתכל בחומר.
          </p>
          <ul className="pitch-guide">
            {PITCH_GUIDE.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
          <label className="check-line">
            <input type="checkbox" checked={record} onChange={(e) => setRecord(e.target.checked)} /> להקליט את עצמי (ההקלטה נשארת במכשיר ולא נשמרת)
          </label>
          <div className="sim-row">
            <button type="button" className="btn primary" onClick={() => void start()}>
              ▶ התחל דקה
            </button>
            {last && <span className="muted small">פעם אחרונה: {new Date(last).toLocaleDateString("he-IL")}</span>}
          </div>
        </>
      )}
      {phase === "run" && (
        <>
          <div className={"pitch-clock" + (left <= 10 ? " low" : "")} aria-live="polite">
            {left}
            <small>שניות</small>
          </div>
          <ul className="pitch-guide">
            {PITCH_GUIDE.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
          {micError && <p className="muted small">{micError}</p>}
          <div className="sim-row">
            <button type="button" className="btn" onClick={stop}>
              סיימתי
            </button>
          </div>
        </>
      )}
      {phase === "check" && (
        <>
          {audio && <audio controls src={audio} className="pitch-audio" />}
          <p>מה הספקת להגיד?</p>
          <div className="pitch-checks">
            {PITCH_GUIDE.map((g, i) => (
              <label key={g} className="check-line">
                <input type="checkbox" checked={ticks[i]} onChange={() => setTicks(ticks.map((t, k) => (k === i ? !t : t)))} /> {g}
              </label>
            ))}
          </div>
          {(topic.flow || keys.length > 0) && (
            <div className="drill-answer">
              <div className="callout-tag">להשוואה</div>
              {topic.flow && (
                <p className="flow-line">
                  <Rich text={topic.flow.join(" ← ")} />
                </p>
              )}
              {keys.map((k, i) => (
                <p key={i}>
                  <Rich text={k.text} />
                </p>
              ))}
            </div>
          )}
          <div className="sim-row">
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                const n = ticks.filter(Boolean).length;
                patchTopic(topic.id, (x) => ({ ...x, pitchAt: Date.now() }));
                award(2 + n);
                setPhase("idle");
              }}
            >
              שמור ({ticks.filter(Boolean).length}/{PITCH_GUIDE.length})
            </button>
            <button type="button" className="btn" onClick={() => void start()}>
              עוד דקה
            </button>
          </div>
        </>
      )}
    </div>
  );
}
