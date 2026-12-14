// Hook lab: a checklist score for the first 3 seconds (modelled on Opus Clip's "hook" criterion, but transparent:
// every point has a reason) + hook title ideas in darija. Offline rules, not a prediction of views.
import { newId, touch } from "./ops";
import type { Project, Word } from "./types";

export interface HookCheck { ok: boolean; label: string; points: number; tip?: string }
export interface HookReport { score: number; checks: HookCheck[]; ideas: string[]; topic: string | null }

const QUESTION = /^(كان|عندك|تحب|شنوة|شنو|علاش|كيفاش|قداش|وقتاش|وين|إذا|اذا|ماتعرفش|تعرف|pov|استنى|ما|حاجة)/i;

export function scoreHook(p: Project, words: (Word & { i: number })[], opts: { topic?: string | null; fillersInHook?: number } = {}): HookReport {
  const T = p.tracks;
  const first = words[0];
  const firstSentence: string[] = [];
  for (const w of words) {
    firstSentence.push(w.text);
    if (/[.!?؟…]$/.test(w.text) || firstSentence.length >= 12) break;
    const next = words[words.indexOf(w) + 1];
    if (next && next.start - w.end > 0.35) break;
  }
  const opening = words.filter((w) => w.start < 3);
  const title = T.captions.some((c) => c.start < 1.5 && (!c.props.words?.length || c.props.keyword || (c.props.size ?? 0) >= 100));
  const visual = T.zoom.some((z) => z.start < 1 && z.props.punch) || T.broll.some((b) => b.start < 1) || T.effects.some((e) => e.start < 1);
  const sound = T.sfx.some((s) => s.start < 0.4 && /whoosh|hit|riser|swoosh/.test(s.props.name));
  const events = [...T.video.map((c) => c.start), ...T.zoom.map((z) => z.start), ...T.broll.map((b) => b.start), ...T.icons.map((i) => i.start),
    ...T.effects.map((e) => e.start), ...T.captions.filter((c) => c.props.keyword).map((c) => c.start)].filter((t) => t > 0.05 && t < 3).sort((a, b) => a - b);
  const gaps = [0, ...events, 3].slice(1).map((t, k, all) => t - (k ? all[k - 1] : 0));
  const lively = gaps.every((g) => g <= 1.6);
  const startsStrong = !!first && (QUESTION.test(first.text) || /^\d/.test(first.text) || firstSentence.join(" ").includes("؟") || firstSentence.join(" ").includes("?"));

  const checks: HookCheck[] = [
    { ok: !!first && first.start <= 0.4, points: 15, label: "You speak in the first 0.4 s", tip: "Cut the silence before your first word (Smart trim)." },
    { ok: startsStrong, points: 20, label: "Opens with a question, a problem or a number", tip: "Start with « كان عندك… ؟ », « علاش… », « 3 حاجات… »." },
    { ok: firstSentence.length > 0 && firstSentence.length <= 8, points: 10, label: `First sentence is short (${firstSentence.length} words)`, tip: "Keep the first sentence under 8 words." },
    { ok: title, points: 15, label: "Big title or keyword on screen in the first 1.5 s", tip: "Pick a hook title below." },
    { ok: visual, points: 10, label: "Punch zoom / visual in the first second", tip: "Press 🎯 Face zooms (adds a hook punch)." },
    { ok: sound, points: 5, label: "Whoosh or hit at the start", tip: "Press 🔊 Auto sound." },
    { ok: (opts.fillersInHook ?? 0) === 0, points: 10, label: "No euh / stutter in the first 3 s", tip: "Smart trim removes them." },
    { ok: lively, points: 10, label: "Something changes at least every 1.6 s", tip: "Add a zoom, keyword or icon in the first 3 s." },
    { ok: !!opts.topic && opening.length > 0, points: 5, label: opts.topic ? `Topic is clear early (${opts.topic})` : "Topic is clear in the first 3 s", tip: "Say who it is for (resto, café, business…) right away." },
  ];
  const score = checks.reduce((s, c) => s + (c.ok ? c.points : 0), 0);
  return { score, checks, ideas: hookIdeas(opts.topic ?? null, firstSentence.join(" ")), topic: opts.topic ?? null };
}

/** Three darija hook titles for the topic (Claude in the chat writes better ones from the full transcript). */
export function hookIdeas(topic: string | null, firstSentence: string): string[] {
  const t = (topic ?? "BUSINESS").toUpperCase();
  const ar: Record<string, string> = { RESTO: "ريستو", "CAFÉ": "كافي", BUSINESS: "بيزنس", "SITE WEB": "سيت", CLIENTS: "كليونات", INSTAGRAM: "إنستا", AGENCE: "أجونص", "ÉTUDIANT": "طالب" };
  const w = ar[t] ?? t;
  const ideas = [
    `عندك ${w} وما عندكش سيت؟`,
    `${w} متاعك يخسر كليونات كل نهار`,
    `3 حاجات لازم يعملهم كل ${w}`,
  ];
  const q = firstSentence.replace(/[،,.؟?]+/gu, " ").split(/\s+/).filter(Boolean).slice(0, 6).join(" ");
  if (q && !ideas.includes(q)) ideas.unshift(q.endsWith("؟") ? q : `${q}؟`);
  return ideas.slice(0, 4);
}

/** Put a hook title above the head for the first 1.6 s (replaces the previous hook title). */
export function setHookTitle(project: Project, text: string): Project {
  const p = structuredClone(project);
  p.tracks.captions = p.tracks.captions.filter((c) => !(c.props as { hook?: boolean }).hook);
  p.tracks.captions.push({ id: newId("ca"), start: 0, end: 1.6, props: { text, words: [], lang: /[؀-ۿ]/.test(text) ? "ar" : "lat", size: 104, y: 0.13, hook: true } as never });
  p.tracks.captions.sort((a, b) => a.start - b.start);
  return touch(p);
}
