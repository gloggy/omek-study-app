import katex from "katex";
import "katex/dist/katex.min.css";

// ---------------------------------------------------------------------------
// Typeset math. The lessons are written in a readable plain notation
// (v_C, e^(−t/τ), √(1 + x²), a / b, ·, ≈ …); this file turns it into LaTeX
// and renders it with KaTeX, so the content files stay easy to write.
// Check every formula of every topic at the unlinked page #/math.
// ---------------------------------------------------------------------------

const HEBREW_RUN = /[֐-׿][֐-׿\s\-"״׳',.:]*[֐-׿:,.]?/g;
const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+", "ⁿ": "n", "ⁱ": "i", "ˢ": "s" };
const SUB: Record<string, string> = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "₊": "+", "₋": "-", "ₙ": "n", "ₘ": "m", "ₖ": "k", "ᵢ": "i", "ⱼ": "j" };

const SYMBOLS: [string, string][] = [
  ["−", "-"],
  ["∗", "*"],
  ["·", "\\cdot "],
  ["×", "\\times "],
  ["≈", "\\approx "],
  ["≤", "\\le "],
  ["≥", "\\ge "],
  ["≫", "\\gg "],
  ["≪", "\\ll "],
  ["≠", "\\ne "],
  ["≡", "\\equiv "],
  ["∝", "\\propto "],
  ["∥", "\\parallel "],
  ["⊕", "\\oplus "],
  ["∫", "\\int "],
  ["Σ", "\\sum "],
  ["∞", "\\infty "],
  ["→", "\\to "],
  ["←", "\\leftarrow "],
  ["⇐", "\\Leftarrow "],
  ["⇒", "\\Rightarrow "],
  ["⇔", "\\Leftrightarrow "],
  ["±", "\\pm "],
  ["½", "\\tfrac12"],
  ["⌈", "\\lceil "],
  ["⌉", "\\rceil "],
  ["⌊", "\\lfloor "],
  ["⌋", "\\rfloor "],
  ["%", "\\%"],
  ["#", "\\#"],
  ["&", "\\&"],
  ["′", "'"],
  ["…", "\\dots "],
];

// Units glued to a number ("5V", "1.6kHz"). T, K, C, S, A are left out: "2kT" is physics, not kilo-tesla.
const UNITS_GLUED = "(?:(?:µ|m|k|M|G|n|p)?(?:Hz|V|Ω|F|J|W|dBi|dBm|dB|eV|s)|(?:µ|m|n|k)A|(?:c|m|k|n|µ)?m)";
// Units after a space ("3.5×10⁻⁹ F", "100 s").
const UNITS_SPACED = "(?:µ|m|k|M|G|n|p|c)?(?:Hz|V|A|Ω|F|s|J|W|m|dBi|dBm|dB|eV|K|C|T|S)";
const RELATIONS = /^(=|\\approx|\\le|\\ge|\\propto|\\equiv|\\to|\\Leftarrow|\\Rightarrow|\\Leftrightarrow|\\gg|\\ll|\\ne)/;

/** Index of the bracket that closes the one at `open`. */
function closing(s: string, open: number, a: string, b: string): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === a) depth++;
    else if (s[i] === b && --depth === 0) return i;
  }
  return -1;
}
/** Index of the bracket that opens the one at `close`. */
function opening(s: string, close: number, a: string, b: string): number {
  let depth = 0;
  for (let i = close; i >= 0; i--) {
    if (s[i] === b) depth++;
    else if (s[i] === a && --depth === 0) return i;
  }
  return -1;
}

/** Replace `marker(` … `)` (balanced) by `before{` … `}`. */
function parenGroups(s: string, marker: string, before: string): string {
  let i = s.indexOf(marker + "(");
  while (i >= 0) {
    const open = i + marker.length;
    const close = closing(s, open, "(", ")");
    if (close < 0) break;
    s = s.slice(0, i) + before + "{" + s.slice(open + 1, close) + "}" + s.slice(close + 1);
    i = s.indexOf(marker + "(", i + 1);
  }
  return s;
}

const unwrap = (x: string) => {
  const t = x.trim();
  return t.startsWith("(") && closing(t, 0, "(", ")") === t.length - 1 ? t.slice(1, -1).trim() : t;
};

/** Turn `A / B` into \frac{A}{B} when both sides are a clear operand. */
function fractions(s: string): string {
  // Keep exponents as inline slashes: a tiny stacked fraction in e^{…} is harder to read.
  const saved: string[] = [];
  s = s.replace(/\^\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g, (m) => {
    saved.push(m);
    return `\u0001${saved.length - 1}\u0001`;
  });
  const isTok = (c: string) => /[A-Za-z0-9.Ͱ-ϿµΩ_\u0001\u0003']/.test(c);

  for (let guard = 0; guard < 30; guard++) {
    const slash = s.search(/\//);
    if (slash < 0) break;
    let lStart = -1;
    let rEnd = -1;
    const spaced = s[slash - 1] === " " && s[slash + 1] === " ";

    if (spaced) {
      // "a·b / (c + d)": the whole term on each side, up to a relation sign or an open bracket.
      let k = slash - 1;
      for (; k >= 0; k--) {
        const c = s[k];
        if (c === ")" || c === "}") {
          k = opening(s, k, c === ")" ? "(" : "{", c);
          if (k < 0) break;
          continue;
        }
        // division binds tighter than + and −, so a term ends there
        if (c === "(" || c === "{" || c === "|" || c === "," || c === "+" || c === "-") break;
        if (c === "=" || (c === "\\" && RELATIONS.test(s.slice(k)))) break;
      }
      // a relation command was found at k: skip past its name
      lStart = k + 1;
      if (s[k] === "\\") lStart = k + (s.slice(k).match(RELATIONS)?.[0].length ?? 1);
      let j = slash + 1;
      for (; j < s.length; j++) {
        const c = s[j];
        if (c === "(" || c === "{") {
          j = closing(s, j, c, c === "(" ? ")" : "}");
          if (j < 0) break;
          continue;
        }
        if (c === ")" || c === "}" || c === "|" || c === "," || c === "+" || c === "-") break;
        if (c === "=" || (c === "\\" && RELATIONS.test(s.slice(j)))) break;
      }
      rEnd = j - 1;
    } else {
      // "1/(2πRC)", "f/f_c", "1/\sqrt{…}": the nearest operand on each side.
      const l = slash - 1;
      if (s[l] === ")") {
        lStart = opening(s, l, "(", ")");
        if (lStart > 0 && /[A-Za-z]/.test(s[lStart - 1])) {
          while (lStart > 0 && /[A-Za-z\\]/.test(s[lStart - 1])) lStart--;
        }
      } else if (s[l] === "}") {
        lStart = opening(s, l, "{", "}");
        while (lStart > 0 && /[A-Za-z\\_^]/.test(s[lStart - 1])) lStart--;
        while (lStart > 0 && isTok(s[lStart - 1])) lStart--;
      } else if (l >= 0 && isTok(s[l])) {
        lStart = l;
        while (lStart > 0 && isTok(s[lStart - 1])) lStart--;
      }
      const r = slash + 1;
      if (s[r] === "(") {
        rEnd = closing(s, r, "(", ")");
        if (rEnd >= 0 && (s[rEnd + 1] === "^" || s[rEnd + 1] === "_")) rEnd = -1;
      } else if (s.startsWith("\\sqrt{", r)) {
        rEnd = closing(s, r + 5, "{", "}");
      } else if (isTok(s[r] ?? "")) {
        let k = r;
        while (k < s.length && isTok(s[k])) {
          if (s[k] === "_" && s[k + 1] === "{") {
            k = closing(s, k + 1, "{", "}") + 1;
            if (k <= 0) break;
          } else k++;
        }
        rEnd = k - 1;
      }
    }
    const left = lStart >= 0 ? s.slice(lStart, slash) : "";
    const right = rEnd >= slash ? s.slice(slash + 1, rEnd + 1) : "";
    if (!left.trim() || !right.trim()) {
      s = s.slice(0, slash) + "\u0002" + s.slice(slash + 1); // leave this slash as it is
      continue;
    }
    const lead = s.slice(lStart).match(/^\s*/)?.[0] ?? "";
    s = s.slice(0, lStart) + lead + `\\frac{${unwrap(left)}}{${unwrap(right)}}` + s.slice(rEnd + 1);
  }
  s = s.replace(/\u0002/g, "/");
  s = s.replace(/\u0001(\d+)\u0001/g, (_, i) => saved[Number(i)]);
  // "(\frac{a}{b})" → "\frac{a}{b}" unless it is a function's argument or carries an exponent.
  for (let i = s.indexOf("(\\frac{"); i >= 0; i = s.indexOf("(\\frac{", i + 1)) {
    const close = closing(s, i, "(", ")");
    if (close < 0) continue;
    const inner = s.slice(i + 1, close);
    const fracEnd = closing(inner, closing(inner, 5, "{", "}") + 1, "{", "}");
    const fn = i > 0 && /[A-Za-z]/.test(s[i - 1]);
    if (!fn && fracEnd === inner.length - 1 && s[close + 1] !== "^") s = s.slice(0, i) + inner + s.slice(close + 1);
  }
  return s;
}

export function toTex(src: string, display: boolean): string {
  let s = src.replace(/[‎‏]/g, "");
  // 1. Hebrew stays text.
  const texts: string[] = [];
  s = s.replace(HEBREW_RUN, (m) => {
    texts.push(m.trim());
    return ` \u0003${texts.length - 1}\u0003 `;
  });
  s = s.replace(/_\s*(\u0003\d+\u0003)/g, "_{$1}");
  // 2. Unicode super/subscripts.
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿⁱˢ]+/g, (m) => `^{${[...m].map((c) => SUP[c]).join("")}}`);
  s = s.replace(/[₀₁₂₃₄₅₆₇₈₉₊₋ₙₘₖᵢⱼ]+/g, (m) => `_{${[...m].map((c) => SUB[c]).join("")}}`);
  // 3. Grouped exponents, roots, and subscripts.
  s = parenGroups(s, "^", "^");
  s = parenGroups(s, "√", "\\sqrt");
  s = s.replace(/√([A-Za-z0-9Ͱ-Ͽ]+)/g, "\\sqrt{$1}");
  s = parenGroups(s, "_", "_");
  s = s.replace(/_([A-Za-z0-9Ͱ-Ͽ]+(?:,[A-Za-z]+)?)/g, "_{$1}");
  s = s.replace(/\^(\d+(?:\.\d+)?|[A-Za-zͰ-Ͽ])(?![{])/g, "^{$1}");
  // 4. Symbols.
  for (const [a, b] of SYMBOLS) s = s.split(a).join(b);
  // 5. Units after numbers (upright), function names, and longer words.
  s = s.replace(new RegExp(`(\\d)(${UNITS_GLUED})(?![A-Za-z_])`, "g"), "$1\\,\\mathrm{$2}");
  s = s.replace(new RegExp(`([\\d}])\\s+(${UNITS_SPACED})(?![A-Za-z_])`, "g"), "$1\\,\\mathrm{$2}");
  s = s.replace(/(\d)\s+(cm|mm|km|nm|µm|ms|µs|ns|kΩ|MΩ)(?![A-Za-z])/g, "$1\\,\\mathrm{$2}");
  s = s.replace(/(?<![A-Za-z\\])(arctan|sin|cos|tan|ln|log|exp|max|min)(?![A-Za-z])/g, "\\$1");
  s = s.replace(/(?<![A-Za-z\\])([A-Za-z]{3,})(?![A-Za-z])/g, (m) => (["frac", "sqrt", "text", "mathrm", "tfrac"].includes(m) ? m : `\\mathrm{${m}}`));
  s = s.replace(/\\mathrm\{\\mathrm\{([^{}]*)\}\}/g, "\\mathrm{$1}");
  // 6. Display formulas get real fractions.
  if (display) s = fractions(s);
  // 7. Put the prose back.
  s = s.replace(/\u0003(\d+)\u0003/g, (_, i) => `\\text{${texts[Number(i)].replace(/[{}\\]/g, "")}}`);
  return s;
}

/** Plain-notation strings that should be typeset (code, hex, CSS colours etc. are left alone). */
export function looksLikeMath(s: string): boolean {
  if (/::|0x|#[0-9A-F]{3}|^\s*[A-Z]\d+\s+[A-Z]/i.test(s)) return false;
  // a number with a unit ("15.9kHz", "47 µF") is typeset too, so all quantities look alike
  if (/^s*[d.,]+s*(?:[µa-zA-ZΩ]{1,4})s*$/.test(s)) return true;
  return /[=_^√·≈≤≥⁰¹²³⁴⁵⁶⁷⁸⁹∝∫Σ∥⊕]|[Ͱ-Ͽ]/.test(s);
}

const cache = new Map<string, string>();
function render(tex: string, display: boolean): string {
  const k = (display ? "D" : "I") + tex;
  let html = cache.get(k);
  if (!html) {
    html = katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: "ignore", output: "html" });
    cache.set(k, html);
  }
  return html;
}

/** Inline math inside Hebrew text. */
export function InlineMath({ src }: { src: string }) {
  if (!looksLikeMath(src)) {
    return (
      <bdi dir="ltr" className="m">
        {src}
      </bdi>
    );
  }
  return <bdi dir="ltr" className="km" dangerouslySetInnerHTML={{ __html: render(toTex(src, false), false) }} />;
}

/** A display formula. Several formulas on one line are separated by 3+ spaces. */
export function DisplayMath({ src }: { src: string }) {
  if (!looksLikeMath(src)) return <bdi dir="ltr">{src}</bdi>;
  const parts = src.split(/\s{3,}/).filter((x) => x.trim());
  return (
    <div className="kd" dir="ltr">
      {parts.map((p, i) => (
        <span key={i} dangerouslySetInnerHTML={{ __html: render(toTex(p.trim(), true), true) }} />
      ))}
    </div>
  );
}
