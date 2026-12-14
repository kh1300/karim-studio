// The studio learns Karim's darija: every caption fixed by hand (or by Claude in the chat) is compared with what
// Whisper heard, and the "heard -> correct" pairs go to style/corrections.json. New captions apply them, and
// Whisper gets the corrected words as hints. Edit the file by hand any time.
import fs from "node:fs";
import path from "node:path";
import type { Project, TranscriptWord } from "../src/lib/types";
import { STYLE } from "./paths";

interface Entry { to: string; n: number; by?: string; votes?: Record<string, number> }
interface Corrections { _help?: string; words: Record<string, Entry>; phrases: Record<string, Entry> }

const FILE = path.join(STYLE, "corrections.json");
const PUNCT = /^[\s،؛؟.,!?:;"'«»()…\-]+|[\s،؛؟.,!?:;"'«»()…\-]+$/g;

export const clean = (t: string) => t.replace(PUNCT, "").trim();

// Very common words: a single fix of one of these is usually about context (the sentence), not the word,
// so it only becomes a rule after Karim fixed it the same way twice.
const COMMON = new Set(["في", "من", "على", "إلى", "الى", "عن", "مع", "أو", "او", "و", "ما", "لا", "هذا", "هذي", "هذه",
  "يكون", "كان", "إذا", "اذا", "ولكي", "لكي", "قريب", "أن", "ان", "هو", "هي", "كل", "شي", "مثل", "فيديو", "جاي",
  "كافي"]);   // كافي = "enough" or café: only after 2 identical fixes
const active = (from: string, e: Entry) => e.n >= 2 || (!COMMON.has(from) && from.length > 2);
const tokens = (text: string) => text.split(/\s+/).map(clean).filter(Boolean);

export function load(): Corrections {
  if (!fs.existsSync(FILE)) return { words: {}, phrases: {} };
  const c = JSON.parse(fs.readFileSync(FILE, "utf8"));
  return { _help: c._help, words: c.words ?? {}, phrases: c.phrases ?? {} };
}

function save(c: Corrections) {
  c._help = "Learned darija fixes: what Whisper heard -> what Karim says. 'n' = how many times it was fixed. "
    + "Delete a line to forget it. Phrases (several words) only apply when the same words come in the same order.";
  fs.writeFileSync(FILE, JSON.stringify(c, null, 1));
}

/** Word-level diff with LCS: equal gaps map word by word, short unequal gaps map as a phrase. */
export function diffPairs(before: string, after: string): { from: string; to: string }[] {
  const a = tokens(before), b = tokens(after);
  const L = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: { from: string; to: string }[] = [];
  let i = 0, j = 0, ga: string[] = [], gb: string[] = [];
  const flush = () => {
    if (ga.length && gb.length) {
      if (ga.length === gb.length) ga.forEach((w, k) => out.push({ from: w, to: gb[k] }));
      else if (ga.length <= 4 && gb.length <= 4) out.push({ from: ga.join(" "), to: gb.join(" ") });
    }
    ga = []; gb = [];
  };
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { flush(); i++; j++; }
    else if (j < b.length && (i >= a.length || L[i][j + 1] >= L[i + 1][j])) gb.push(b[j++]);
    else ga.push(a[i++]);
  }
  flush();
  return out.filter((p) => p.from !== p.to);
}

export function learn(pairs: { from: string; to: string }[], by = "user"): number {
  if (!pairs.length) return 0;
  const c = load();
  for (const { from, to } of pairs) {
    const bucket = from.includes(" ") ? c.phrases : c.words;
    const e = bucket[from] ?? { to, n: 0, by };
    // count every answer; the most frequent one is used (Karim's own fix beats Claude's on a tie)
    const votes = e.votes ?? { [e.to]: e.n };
    votes[to] = (votes[to] ?? 0) + (by === "user" ? 1.01 : 1);
    const best = Object.entries(votes).sort((x, y) => y[1] - x[1])[0];
    bucket[from] = { to: best[0], n: Math.round(best[1]), by: best[0] === to ? by : e.by, ...(Object.keys(votes).length > 1 ? { votes } : {}) };
  }
  save(c);
  return pairs.length;
}

/** Called on every save: captions that kept their id but changed text were fixed by hand -> learn. */
export function learnFromEdit(before: Project | null, after: Project, by: string): number {
  if (!before) return 0;
  const old = new Map(before.tracks.captions.map((c) => [c.id, c.props]));
  const pairs: { from: string; to: string }[] = [];
  for (const c of after.tracks.captions) {
    const o = old.get(c.id);
    // titles (hook, CTA) are written, not heard: only spoken captions teach darija
    if (!o || o.text === c.props.text || o.keyword || c.props.keyword || !o.words?.length) continue;
    pairs.push(...diffPairs(o.text, c.props.text));
  }
  return learn(pairs, by);
}

/** Apply learned fixes to Whisper words (phrases first, longest first). Times of merged words are spread evenly. */
export function applyCorrections(words: TranscriptWord[]): TranscriptWord[] {
  const c = load();
  const phrases = Object.entries(c.phrases).filter(([k, e]) => active(k, e)).map(([k, e]) => ({ from: k.split(" "), to: e.to })).sort((x, y) => y.from.length - x.from.length);
  const out: TranscriptWord[] = [];
  for (let i = 0; i < words.length;) {
    const ph = phrases.find((p) => p.from.every((t, k) => words[i + k] && clean(words[i + k].text) === t));
    if (ph) {
      const span = words.slice(i, i + ph.from.length);
      const parts = ph.to.split(" ");
      const t0 = span[0].start, t1 = span[span.length - 1].end, d = (t1 - t0) / parts.length;
      parts.forEach((t, k) => out.push({ i: span[0].i, text: t, start: +(t0 + k * d).toFixed(3), end: +(t0 + (k + 1) * d).toFixed(3) }));
      i += ph.from.length;
      continue;
    }
    const w = words[i];
    const key = clean(w.text);
    const e = c.words[key] && active(key, c.words[key]) ? c.words[key] : undefined;
    // keep a question/exclamation mark the speaker clearly meant
    out.push(e ? { ...w, text: e.to + (/[؟?!]$/.test(w.text) ? w.text.slice(-1) : "") } : w);
    i++;
  }
  return out;
}

/** Hints for Whisper: a darija example sentence + the words Karim uses (keywords + learned fixes). */
export function whisperHints(latinKeywords: string[]): { prompt: string; hotwords: string } {
  const c = load();
  const learned = Object.values(c.words).concat(Object.values(c.phrases))
    .sort((a, b) => b.n - a.n).map((e) => e.to).filter((t, k, all) => all.indexOf(t) === k).slice(0, 40);
  const prompt = `كان عندك ريستو ولا كافي؟ نعملو سيت في 48 ساعة. شوف الفيديو هذا. ${learned.join(" ")}`.slice(0, 600);
  // Tested on min8ir (word error rate vs the approved darija): old prompt 83 %, this prompt 36 %, this prompt +
  // Latin hotwords 45 %. Hotwords and Latin word lists make Whisper worse, so they stay off.
  void latinKeywords;
  return { prompt, hotwords: "" };
}
