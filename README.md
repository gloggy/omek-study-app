# Omek (עומק) — deep-understanding study app for technical interviews

A Hebrew, right-to-left study PWA for preparing for technical "how does it work?"
interviews in electrical engineering, physics and computer science. It focuses on
explaining systems from first principles, then drilling them until they stick.

**Stack:** React 18 · TypeScript · Vite 5 · KaTeX · Canvas · SVG · Vercel Functions · Anthropic SDK (optional)

## What's inside

- **76 topics** organised as a staged learning path (`src/data/`): each has a lesson,
  hand-drawn SVG figures, interactive canvas simulations, a quiz, interview
  questions and curated videos.
- **Interactive simulations** (`src/sims/`): circuits, signals, digital logic and
  more, built on a small canvas helper kit with no charting library.
- **Spaced repetition:** one Leitner card per quiz question (boxes 1–5 →
  1/3/7/14/30 days). "Mastered" requires a second pass at least 3 days later.
- **Daily practice:** due cards, new questions from studied topics, one interview
  question and one block-diagram ordering drill.
- **Recall drills:** order a system's block diagram; 60-second pitch with a timer
  and optional local recording (MediaRecorder, never uploaded).
- **"Cold systems":** 30 unfamiliar systems to reason about in 3 minutes, with the
  skeleton revealed step by step.
- **Math in Hebrew prose:** a plain-notation → KaTeX layer plus bidi handling that
  mirrors arrows and typesets subscripts correctly inside RTL text (`src/lib/math.tsx`, `src/lib/bidi.ts`).
- **Optional AI tutor** (`api/tutor.ts`): grounded in the topic's own lesson text,
  generated at build time by `scripts/build-contexts.mjs`. Off unless a key is set.
- **Progress sync** between devices with a personal code (`api/sync.ts`, Vercel Blob).
- Code-split bundle: topic pages, simulations, figures and KaTeX load on demand.

## Run it

```bash
npm install
npm run dev      # builds the tutor contexts, then starts Vite
npm run check    # TypeScript
npm run build
```

### Optional environment variables

| Var | Purpose |
| --- | --- |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob store for progress sync |
| `ANTHROPIC_API_KEY` | Enables the AI tutor |
| `TUTOR_ACCESS_CODE` | Required on Vercel when the tutor is on; users type it once |
| `TUTOR_MODEL` | Model override for the tutor |

Without any of them the app is fully usable offline; progress is kept in `localStorage`.

## Layout

```
src/data/        topics as data (lessons, quizzes, interview questions), curriculum stages
src/figs/        inline SVG figures + a small drawing kit
src/sims/        canvas simulations + UI helpers
src/lib/         state, spaced repetition, daily plan, math/bidi rendering, sync, tutor
src/components/  Rich text renderer, Quiz, Drills, Tutor panel
src/views/       pages (home, map, topic, daily, exam, cold systems, search, sheet, sync)
api/             Vercel functions: tutor, sync
```
