import "./lib/theme"; // sets data-theme before anything renders
import React from "react";
import ReactDOM from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import "@fontsource-variable/assistant";
import "./styles.css";
import "./styles-v2.css";
import "./styles-v3.css";
import App from "./App";
import { startSync } from "./lib/sync";
import { ErrorBoundary } from "./components/ErrorBoundary";

// Service worker: caches the app so it opens offline, and updates itself in the background.
registerSW({ immediate: true });
startSync();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
