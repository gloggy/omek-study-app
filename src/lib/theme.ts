/**
 * Theme: dark (default) or light.
 *
 * Drawing code (figures, sim canvases) is written once with the light-theme
 * colours. `tc()` turns any of those colours into its dark-theme twin when the
 * dark theme is active; colours it does not know (physical colours such as an
 * LED's red or the spectrum) pass through unchanged.
 *
 * The theme is read once at start-up and switching reloads the page, so every
 * module-level colour constant is computed for the right theme.
 */
export type Theme = "dark" | "light";

const KEY = "omek-theme";

function readTheme(): Theme {
  try {
    return localStorage.getItem(KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export const THEME: Theme = readTheme();
export const isDark = THEME === "dark";

if (typeof document !== "undefined") {
  document.documentElement.dataset.theme = THEME;
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute("content", isDark ? "#0b1020" : "#f2f4f9");
}

export function setTheme(t: Theme) {
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* private mode: the switch still applies for this load */
  }
  location.reload();
}

/** light colour → dark colour (hex, lower-case). */
const HEX: Record<string, string> = {
  // drawing accents
  "#3b5bdb": "#7c9cff",
  "#0d9488": "#5eead4",
  "#d97706": "#fbbf24",
  "#e11d48": "#fb7185",
  "#9333ea": "#c084fc",
  "#16a34a": "#4ade80",
  "#0284c7": "#38bdf8",
  "#db2777": "#f472b6",
  "#ea580c": "#fb923c",
  "#ca8a04": "#facc15",
  "#7c3aed": "#a78bfa",
  "#be123c": "#ff4d6d",
  "#f59e0b": "#ffe08a",
  // domain colours (CATEGORY_COLOR)
  "#2563eb": "#60a5fa",
  "#0891b2": "#22d3ee",
  "#65a30d": "#a3e635",
  "#dc2626": "#f87171",
  // neutrals
  "#1e293b": "#e9ecfb",
  "#475569": "#aab2d5",
  "#64748b": "#8a94c0",
  "#94a3b8": "#56608c",
  "#cbd5e1": "#262c48",
  "#334155": "#1c2033",
  "#f1f5f9": "#1c2240",
  "#ffffff": "#0e1426",
};

/** light rgb triple → dark rgb triple. */
const RGB: Record<string, string> = {
  "59,91,219": "124,156,255",
  "13,148,136": "94,234,212",
  "217,119,6": "251,191,36",
  "225,29,72": "251,113,133",
  "147,51,234": "192,132,252",
  "22,163,74": "74,222,128",
  "2,132,199": "56,189,248",
  "234,88,12": "251,146,60",
  "202,138,4": "250,204,21",
  "15,23,42": "255,255,255",
  "71,85,105": "170,178,213",
  "100,116,139": "138,148,192",
  "255,255,255": "14,20,38",
  "241,245,249": "28,34,64",
};

const cache = new Map<string, string>();

/** Theme colour: returns `c` itself in the light theme, its dark twin in the dark theme. */
export function tc(c: string): string {
  if (!isDark) return c;
  const hit = cache.get(c);
  if (hit !== undefined) return hit;
  let out = c;
  const h = c.toLowerCase();
  if (HEX[h]) out = HEX[h];
  else {
    const m = /^(rgba?)\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(.*)$/.exec(c);
    if (m) {
      const key = `${m[2]},${m[3]},${m[4]}`;
      if (RGB[key]) out = `${m[1]}(${RGB[key]}${m[5]}`;
    }
  }
  cache.set(c, out);
  return out;
}

/** For template-built colours: `rgba(${tcRgb("59,91,219")},${a})`. */
export function tcRgb(triple: string): string {
  return isDark ? RGB[triple.replace(/\s/g, "")] ?? triple : triple;
}
