// Automatic builders from the transcript + face track. Used by the agent tools and the UI buttons.
import { newId, outputToSource, sourceToOutput, touch } from "./ops";
import type { CaptionProps, Item, Project, TranscriptWord, Word, ZoomProps } from "./types";

export interface Face { t: number; x: number; y: number; w: number }

// Arabic LETTERS only: Arabic punctuation (، ؟) after a French word must not make the word "Arabic"
const isAr = (s: string) => /[ء-يٮ-ۓۺ-ۿ]/.test(s);
const endsSentence = (s: string) => /[.!?؟…]$/.test(s);
/** Pro captions have no commas or full stops (keep ? and !). */
const tidy = (s: string) => s.replace(/[،,.;:…]+$/u, "").replace(/^[،,.;:…]+/u, "") || s;
const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** Transcript words mapped to output time (words that were cut away are dropped). */
export function outputWords(p: Project, words: TranscriptWord[]): (Word & { i: number })[] {
  const out: (Word & { i: number })[] = [];
  for (const w of words) {
    if (!w.text.trim()) continue;          // a word deleted in the transcript fix (said, but not shown)
    let s = sourceToOutput(p, w.start);
    if (s === null) {
      // the word's start was cut (Whisper's start is often early): keep it if its middle survived
      const mid = sourceToOutput(p, (w.start + w.end) / 2);
      if (mid === null) continue;
      s = Math.max(0, mid - (w.end - w.start) / 2);
    }
    const e = sourceToOutput(p, w.end) ?? s + Math.min(0.6, w.end - w.start);
    out.push({ i: w.i, text: w.text, start: s, end: Math.max(s + 0.05, e) });
  }
  return out;
}

/** 1-3 word caption chunks. A new chunk starts on: max words, Arabic<->Latin switch, a pause, or sentence end. */
export function buildCaptions(project: Project, words: TranscriptWord[], maxWords = 3): Project {
  const p = structuredClone(project);
  const ws = outputWords(p, words);
  const chunks: (Word & { i: number })[][] = [];
  for (const w of ws) {
    const cur = chunks[chunks.length - 1];
    const prev = cur?.[cur.length - 1];
    const split = !cur || cur.length >= maxWords || isAr(w.text) !== isAr(prev!.text)
      || w.start - prev!.end > 0.35 || endsSentence(prev!.text);
    if (split) chunks.push([w]); else cur.push(w);
  }
  p.tracks.captions = chunks.map((c, k) => {
    const next = chunks[k + 1];
    const end = next && next[0].start - c[c.length - 1].end < 0.3 ? next[0].start : c[c.length - 1].end + 0.08;
    const lang: CaptionProps["lang"] = c.some((w) => isAr(w.text)) ? "ar" : "lat";
    return {
      id: newId("ca"), start: r3(c[0].start), end: r3(end),
      props: { text: c.map((w) => tidy(w.text)).join(" "), words: c.map(({ text, start, end }) => ({ text: tidy(text), start, end })), lang },
    } satisfies Item<CaptionProps>;
  });
  return touch(p);
}

function faceAt(faces: Face[], s: number | null): { x: number; y: number } {
  if (!faces.length || s === null) return { x: 0.5, y: 0.38 };
  let best = faces[0];
  for (const f of faces) if (Math.abs(f.t - s) < Math.abs(best.t - s)) best = f;
  return { x: best.x, y: best.y };
}

/** Sentence-level zoom alternation (base / alt) anchored on the face, plus a punch on the hook. */
export function buildZooms(project: Project, words: TranscriptWord[], faces: Face[],
  opt = { base: 1.0, alt: 1.15, punch: 1.3, hookSeconds: 1.5 }): Project {
  const p = structuredClone(project);
  const ws = outputWords(p, words);
  // sentence starts: first word, after pauses, after sentence punctuation, and at every jump cut
  const starts = new Set<number>([0]);
  ws.forEach((w, k) => {
    const prev = ws[k - 1];
    if (prev && (w.start - prev.end > 0.3 || endsSentence(prev.text))) starts.add(r3(w.start));
  });
  for (const c of p.tracks.video) starts.add(r3(c.start));
  const total = Math.max(...p.tracks.video.map((c) => c.end), 0.1);
  const pts = [...starts].filter((t) => t < total - 0.2).sort((a, b) => a - b);
  const zooms: Item<ZoomProps>[] = [];
  pts.forEach((t, k) => {
    const end = pts[k + 1] ?? total;
    if (end - t < 0.2) return;
    const f = faceAt(faces, outputToSource(p, (t + end) / 2));
    zooms.push({ id: newId("zo"), start: r3(t), end: r3(end), props: { scale: k % 2 ? opt.alt : opt.base, ax: f.x, ay: f.y } });
  });
  if (opt.hookSeconds > 0) {
    const f = faceAt(faces, outputToSource(p, 0.5));
    zooms.push({ id: newId("zo"), start: 0, end: Math.min(opt.hookSeconds, total), props: { scale: opt.punch, punch: true, ax: f.x, ay: f.y } });
  }
  p.tracks.zoom = zooms.sort((a, b) => a.start - b.start);
  return touch(p);
}

/** Add a punch zoom on a keyword (output time). */
export function punchAt(project: Project, t: number, faces: Face[], scale = 1.3, dur = 0.7): Project {
  const p = structuredClone(project);
  const f = faceAt(faces, outputToSource(p, t));
  p.tracks.zoom.push({ id: newId("zo"), start: r3(t), end: r3(t + dur), props: { scale, punch: true, ax: f.x, ay: f.y } });
  p.tracks.zoom.sort((a, b) => a.start - b.start);
  return touch(p);
}
