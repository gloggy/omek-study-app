import { Component, type ReactNode } from "react";
import { resetAll } from "../lib/store";

/** Last line of defence: if a screen crashes, offer a way back instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="empty">
        <h2>משהו השתבש בתצוגה</h2>
        <p className="muted">אפשר לנסות לטעון מחדש. אם זה חוזר, ייתכן שנתוני ההתקדמות השמורים פגומים.</p>
        <div className="sim-row" style={{ justifyContent: "center" }}>
          <button type="button" className="btn primary" onClick={() => window.location.reload()}>
            טעינה מחדש
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (window.confirm("למחוק את כל ההתקדמות השמורה ולהתחיל מחדש?")) {
                resetAll();
                window.location.hash = "#/";
                window.location.reload();
              }
            }}
          >
            איפוס ההתקדמות
          </button>
        </div>
      </div>
    );
  }
}
