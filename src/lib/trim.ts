// Smart Trim: fillers ("euh", "ممم"), stutters ("نعملو نعملو") and repeated takes (a sentence started, stopped and
// said again: keep the LAST take). Works on the transcript in output time; the cuts are applied with cutRange.
import type { Word } from "./types";

export type TrimMode = "natural" | "fast" | "extra";
export const TRIM_PAUSE: Record<TrimMode, number> = { natural: 0.5, fast: 0.3, extra: 0.18 };

export interface TrimHit { kind: "filler" | "stutter" | "retake"; indices: number[]; start: number; end: number; text: string }

const norm = (t: string) => t.replace(/[\s،؛؟.,!?:;"'«»()…\-]+/g, "").toLowerCase().replace(/^ال/, "").replace(/[أإآ]/g, "ا").replace(/ة$/, "ه");

/** Find what a pro editor would cut. words = output-time words with transcript index i. */
export function findTrims(words: (Word & { i: number })[], fillers: string[], mode: TrimMode = "natural"): TrimHit[] {
  const F = new Set(fillers.map(norm));
  const hits: TrimHit[] = [];
  const taken = new Set<number>();
  const push = (h: TrimHit) => { if (h.indices.some((i) => taken.has(i))) return; h.indices.forEach((i) => taken.add(i)); hits.push(h); };

  // 1. repeated takes: the same 2-5 words said again within 5 s -> cut the first take (from its start to the retake)
  for (let n = 5; n >= (mode === "natural" ? 3 : 2); n--) {
    for (let a = 0; a + n <= words.length; a++) {
      const key = words.slice(a, a + n).map((w) => norm(w.text)).join(" ");
      if (key.replace(/ /g, "").length < 4) continue;
      for (let b = a + n; b + n <= words.length && words[b].start - words[a].start < 5; b++) {
        if (words.slice(b, b + n).map((w) => norm(w.text)).join(" ") !== key) continue;
        const idx = words.slice(a, b).map((w) => w.i);
        if (b - a <= 12) push({ kind: "retake", indices: idx, start: words[a].start, end: words[b].start, text: words.slice(a, b).map((w) => w.text).join(" ") });
        break;
      }
    }
  }
  // 2. stutter: the same word twice in a row
  for (let k = 0; k + 1 < words.length; k++) {
    if (norm(words[k].text).length >= 2 && norm(words[k].text) === norm(words[k + 1].text) && words[k + 1].start - words[k].end < 0.6) {
      push({ kind: "stutter", indices: [words[k].i], start: words[k].start, end: words[k + 1].start, text: words[k].text });
    }
  }
  // 3. fillers (in natural mode only clear ones: not "يعني" inside a sentence)
  const soft = new Set(["يعني", "مالا", "ايه", "زعما"].map(norm));
  for (const w of words) {
    const t = norm(w.text);
    if (!F.has(t)) continue;
    if (mode === "natural" && soft.has(t)) continue;
    push({ kind: "filler", indices: [w.i], start: w.start, end: w.end, text: w.text });
  }
  return hits.sort((x, y) => x.start - y.start);
}
