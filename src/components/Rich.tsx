import { InlineMath } from "../lib/math";
import { fixArrows, groupSubscripts, mathRuns } from "../lib/bidi";

/** Inline markup: **bold** and `ltr math`. Raw "V_DS" notation is typeset, and arrows follow the RTL flow. */
export function Rich({ text }: { text: string }) {
  return <Inline text={prepare(text)} />;
}

function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((s, i) => {
        if (s.startsWith("**") && s.endsWith("**") && s.length > 4)
          return (
            <strong key={i}>
              <Inline text={s.slice(2, -2)} />
            </strong>
          );
        if (s.startsWith("`") && s.endsWith("`")) return <InlineMath key={i} src={s.slice(1, -1)} />;
        return s;
      })}
    </>
  );
}

const prepared = new Map<string, string>();
function prepare(text: string): string {
  let out = prepared.get(text);
  if (out !== undefined) return out;
  // 1. notation with a subscript outside `…` becomes `…`
  out = text
    .split(/(`[^`]+`)/g)
    .map((part, k) => {
      if (k % 2 === 1 || !part.includes("_")) return part;
      let res = "";
      let last = 0;
      for (const [a, b] of mathRuns(part)) {
        res += part.slice(last, a) + "`" + groupSubscripts(part.slice(a, b)) + "`";
        last = b;
      }
      return res + part.slice(last);
    })
    .join("");
  // 2. arrows in the Hebrew prose (the `…` spans are isolated, so they count as neutral)
  const code: boolean[] = [];
  let inCode = false;
  for (const c of out) {
    if (c === "`") inCode = !inCode;
    code.push(inCode || c === "`");
  }
  out = fixArrows(out, /[א-ת]/.test(out), (j) => code[j]);
  prepared.set(text, out);
  return out;
}
