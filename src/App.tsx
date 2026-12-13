import { Suspense, lazy, useEffect } from "react";
import { parse, useHash } from "./lib/router";
import { HomeView } from "./views/HomeView";
import { MapView } from "./views/MapView";
import { MethodView } from "./views/MethodView";
import { SyncView } from "./views/SyncView";
import { ThemeToggle } from "./components/ui";

// Pages with lessons, simulations, figures and KaTeX load on demand, so the first screen opens fast.
const TopicView = lazy(() => import("./views/TopicView").then((m) => ({ default: m.TopicView })));
const ExamView = lazy(() => import("./views/ExamView").then((m) => ({ default: m.ExamView })));
const DailyView = lazy(() => import("./views/DailyView").then((m) => ({ default: m.DailyView })));
const SearchView = lazy(() => import("./views/SearchView").then((m) => ({ default: m.SearchView })));
const SheetView = lazy(() => import("./views/SheetView").then((m) => ({ default: m.SheetView })));
const ColdView = lazy(() => import("./views/ColdView").then((m) => ({ default: m.ColdView })));
const MathGallery = lazy(() => import("./views/MathGallery").then((m) => ({ default: m.MathGallery })));
const FigGallery = lazy(() => import("./views/FigGallery").then((m) => ({ default: m.FigGallery })));

/** path, label, icon, and a shorter label for the phone bar */
const NAV: [string, string, string, string?][] = [
  ["", "בית", "🏠"],
  ["map", "נושאים", "🧭"],
  ["daily", "אימון", "🔁"],
  ["exam", "מבחן מסכם", "📝", "מבחן"],
  ["method", "שיטת תשובה", "🎯", "שיטה"],
  ["sync", "סנכרון", "🔗"],
];

export default function App() {
  const hash = useHash();
  const parts = parse(hash);
  const page = parts[0] ?? "";
  const topicId = parts[1];

  // New page or new topic → start at the top. Switching tabs inside a topic keeps the scroll.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page, topicId]);

  let view;
  if (page === "map") view = <MapView cat={parts[1]} />;
  else if (page === "topic") view = <TopicView id={topicId} tab={parts[2]} />;
  else if (page === "exam") view = <ExamView />;
  else if (page === "daily") view = <DailyView />;
  else if (page === "search") view = <SearchView />;
  else if (page === "sheet") view = <SheetView />;
  else if (page === "cold") view = <ColdView id={parts[1]} />;
  else if (page === "method") view = <MethodView />;
  else if (page === "sync") view = <SyncView />;
  else if (page === "math") view = <MathGallery />;
  else if (page === "figs") view = <FigGallery />;
  else view = <HomeView />;

  const current = page === "topic" ? "map" : page === "cold" || page === "sheet" || page === "search" ? "" : page;

  return (
    <div className="shell">
      <a className="skip-link" href="#main" onClick={(e) => (e.preventDefault(), document.getElementById("main")?.focus())}>
        דלג לתוכן
      </a>
      <nav className="nav" aria-label="ניווט ראשי">
        <a className="brand" href="#/">
          <span className="brand-mark" aria-hidden>
            ע
          </span>
          <span className="brand-name">
            עומק
            <small>הכנה למיונים</small>
          </span>
        </a>
        <div className="nav-links">
          {NAV.map(([path, label, icon, short]) => (
            <a key={path} href={`#/${path}`} className={current === path ? "on" : ""} aria-current={current === path ? "page" : undefined}>
              <span className="nav-ico" aria-hidden>
                {icon}
              </span>
              <span className={short ? "nl-long" : undefined}>{label}</span>
              {short && <span className="nl-short">{short}</span>}
            </a>
          ))}
        </div>
        <ThemeToggle />
      </nav>
      <main className="main" id="main" tabIndex={-1}>
        <Suspense
          fallback={
            <div className="page-loading" aria-busy="true">
              טוען…
            </div>
          }
        >
          {view}
        </Suspense>
      </main>
    </div>
  );
}
