/**
 * Small bidi helpers for Hebrew (RTL) text that carries Latin notation.
 *
 * Arrows: Unicode does not mirror arrows, so a "⇒" written between two Hebrew
 * words in an RTL line is drawn pointing back at the first word. `fixArrows`
 * finds where the Unicode bidi algorithm puts each right-pointing arrow and
 * swaps it for its left-pointing twin when it lands in right-to-left flow.
 * Arrows between two Latin runs (inside "A→B") keep their direction.
 *
 * Subscripts: the content is written as "V_DS". `mathRuns` finds such
 * notation in prose so it can be typeset instead of shown with a raw "_".
 */

const FLIP: Record<string, string> = { "⇒": "⇐", "→": "←", "⟹": "⟸" };
const R_CH = /[֐-ࣿ‏יִ-﷿]/;
const L_CH = /[A-Za-zÀ-ɏͰ-ϿЀ-ӿ‎]/;
const DIGIT = /[0-9]/;
const ISO_OPEN = /[⁦⁧⁨]/;
const ISO_CLOSE = "⁩";

type Dir = "L" | "R" | null;

/** Strong direction before index i (digits count as R unless a Latin letter precedes them). Isolates are skipped. */
function strongBefore(s: string, i: number, skip: (j: number) => boolean): { dir: Dir; digit: boolean } {
  let digit = false;
  for (let j = i - 1; j >= 0; j--) {
    if (skip(j)) continue;
    const c = s[j];
    if (c === ISO_CLOSE) {
      let depth = 1;
      while (--j >= 0 && depth > 0) {
        if (s[j] === ISO_CLOSE) depth++;
        else if (ISO_OPEN.test(s[j])) depth--;
      }
      continue;
    }
    if (L_CH.test(c)) return { dir: "L", digit };
    if (R_CH.test(c)) return { dir: "R", digit };
    if (DIGIT.test(c)) digit = true;
  }
  return { dir: null, digit };
}

function strongAfter(s: string, i: number, skip: (j: number) => boolean): { dir: Dir; digit: boolean } {
  for (let j = i + 1; j < s.length; j++) {
    if (skip(j)) continue;
    const c = s[j];
    if (ISO_OPEN.test(c)) {
      let depth = 1;
      while (++j < s.length && depth > 0) {
        if (ISO_OPEN.test(s[j])) depth++;
        else if (s[j] === ISO_CLOSE) depth--;
      }
      j--;
      continue;
    }
    if (L_CH.test(c)) return { dir: "L", digit: false };
    if (R_CH.test(c)) return { dir: "R", digit: false };
    if (DIGIT.test(c)) return { dir: null, digit: true };
  }
  return { dir: null, digit: false };
}

/**
 * Flip right-pointing arrows that the bidi algorithm will lay out right-to-left.
 * `rtl` is the paragraph direction; `skip(j)` marks characters that are not part
 * of this text run (e.g. isolated `code` spans), which act as neutrals.
 */
export function fixArrows(s: string, rtl: boolean, skip: (j: number) => boolean = () => false): string {
  if (!rtl || !/[⇒→⟹]/.test(s)) return s;
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (!FLIP[c] || skip(i) || insideIsolate(s, i)) {
      out += c;
      continue;
    }
    const b = strongBefore(s, i, skip);
    const a = strongAfter(s, i, skip);
    // European digits take the direction of the strong letter before them (rule W7), else act as R.
    const before: Dir = b.dir === "L" ? "L" : b.dir === "R" || b.digit ? "R" : null;
    const after: Dir = a.dir ?? (a.digit ? (b.dir === "L" ? "L" : "R") : null);
    const ltr = (before ?? "R") === "L" && (after ?? "R") === "L";
    out += ltr ? c : FLIP[c];
  }
  return out;
}

function insideIsolate(s: string, i: number): boolean {
  let depth = 0;
  for (let j = 0; j < i; j++) {
    if (ISO_OPEN.test(s[j])) depth++;
    else if (s[j] === ISO_CLOSE && depth > 0) depth--;
  }
  return depth > 0;
}

// ---------------------------------------------------------------------------
// Subscript notation in prose
// ---------------------------------------------------------------------------

/** One whitespace-free piece of notation that holds a subscript ("V_DS", "K_p·e[k]", "H_משאבה"). */
const SUBTOKEN = /[A-Za-zͰ-ϿµΔ∂]_(?:[A-Za-z0-9Ͱ-Ͽ]|\(|[א-ת])/;
const OP = /^(?:=|≈|<|>|≤|≥|≪|≫|\+|−|-|·|×|\/|⇒|→|∝|≠|~)$/;
const HE_LETTER = /[א-ת]/;

/** Notation token: no spaces, no Hebrew — except a Hebrew subscript right after "_". */
function tokenAt(s: string, i: number): number {
  let j = i;
  while (j < s.length) {
    const c = s[j];
    if (/\s/.test(c) || c === "`" || c === "*") break;
    if (HE_LETTER.test(c) && !/_[א-ת-]*$/.test(s.slice(i, j))) break;
    j++;
  }
  return j;
}

/**
 * Spans [start, end) of notation runs with a subscript in `s`.
 * A run is one token, extended over " op token" pairs ("V_GS > V_th", "K_p·e + K_i·∫e").
 */
export function mathRuns(s: string): [number, number][] {
  const toks: { a: number; b: number }[] = [];
  for (let i = 0; i < s.length;) {
    if (/\s/.test(s[i])) {
      i++;
      continue;
    }
    let a = i;
    // a Hebrew word (with prefix hyphen, as in "ב-V_DS") is not part of the token
    if (HE_LETTER.test(s[i]) || s[i] === "`" || s[i] === "*") {
      while (i < s.length && !/\s/.test(s[i]) && (HE_LETTER.test(s[i]) || /["״׳'`*\-]/.test(s[i]))) i++;
      if (i === a) i++;
      continue;
    }
    const b = tokenAt(s, a);
    if (b === a) {
      i++;
      continue;
    }
    toks.push({ a, b });
    i = b;
  }

  const runs: [number, number][] = [];
  const text = (t: { a: number; b: number }) => s.slice(t.a, t.b);
  const spaced = (x: { b: number }, y: { a: number }) => /^ +$/.test(s.slice(x.b, y.a));
  for (let k = 0; k < toks.length; k++) {
    if (!SUBTOKEN.test(text(toks[k]))) continue;
    let lo = k;
    let hi = k;
    while (lo >= 2 && OP.test(text(toks[lo - 1])) && spaced(toks[lo - 2], toks[lo - 1]) && spaced(toks[lo - 1], toks[lo]) && !/[.,:;?!]$/.test(text(toks[lo - 2]))) lo -= 2;
    while (hi + 2 < toks.length && OP.test(text(toks[hi + 1])) && spaced(toks[hi], toks[hi + 1]) && spaced(toks[hi + 1], toks[hi + 2]) && !/[.,:;?!]$/.test(text(toks[hi])))
      hi += 2;
    let a = toks[lo].a;
    let b = toks[hi].b;
    // trim: leading marks, trailing punctuation and unmatched closing brackets
    while (a < b && /[‎‏(\["״]/.test(s[a]) && !balancedFrom(s.slice(a, b))) a++;
    for (;;) {
      const t = s.slice(a, b);
      if (/[.,:;?!"״]$/.test(t)) b--;
      else if (/\)$/.test(t) && count(t, "(") < count(t, ")")) b--;
      else if (/\]$/.test(t) && count(t, "[") < count(t, "]")) b--;
      else break;
    }
    if (b > a) runs.push([a, b]);
    k = hi;
  }
  return runs;
}

const count = (t: string, c: string) => t.split(c).length - 1;
const balancedFrom = (t: string) => (t[0] === "(" ? count(t, "(") <= count(t, ")") : t[0] === "[" ? count(t, "[") <= count(t, "]") : false);

/** "t_clk→q" means t with subscript "clk→q". */
export const groupSubscripts = (t: string) => t.replace(/_([A-Za-z]+→[A-Za-z]+)/g, "_($1)");

/** Split plain text into base and subscript pieces, for SVG and canvas labels. */
export function subPieces(s: string): { t: string; sub: boolean }[] {
  const out: { t: string; sub: boolean }[] = [];
  const re = /([A-Za-zͰ-Ͽµ])_(\(([^()]+)\)|\{([^{}]+)\}|[A-Za-z0-9Ͱ-Ͽ]+|[א-ת]+)/g;
  let last = 0;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    out.push({ t: s.slice(last, m.index + 1), sub: false });
    out.push({ t: m[3] ?? m[4] ?? m[2], sub: true });
    last = m.index + m[0].length;
  }
  out.push({ t: s.slice(last), sub: false });
  return out.filter((p) => p.t);
}
