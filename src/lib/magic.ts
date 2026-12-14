// One-click "magic" actions (no AI needed): Latin keyword captions, auto icons, auto emphasis, auto B-roll,
// auto sound effects. Items they create carry props.auto = true so pressing the button again rebuilds them
// instead of stacking duplicates. Manual items are never touched.
import { iconFit } from "./check";
import { newId, outputToSource, touch } from "./ops";
import type { BrollProps, CaptionProps, Item, Project, Word, ZoomProps } from "./types";

export interface Keyword {
  match: string[]; latin: string; icon?: string; broll?: { type: BrollProps["type"]; text: string };
  list?: boolean;                                              // a feature/channel: 3 close together -> list scene
  card?: { emoji: string; title: string; subtitle?: string };  // glass card under the face when said
}
export interface Brand { name?: string; role?: string; watermark?: string; accent?: string; listTitle?: string; channelsTitle?: string }

const r3 = (x: number) => Math.round(x * 1000) / 1000;
const PUNCT = /[،؛؟.,!?:;"'«»()…-]/g;

/** Candidate forms of a spoken word: without punctuation and without Arabic prefixes (و ف ب ل ك ال لل). */
function forms(word: string): string[] {
  const w = word.replace(PUNCT, "").trim().toLowerCase();
  const out = new Set([w]);
  const strip = [/^(و|ف)/, /^(ب|ل|ك)/, /^(ال|لل)/];
  let cur = w;
  for (const re of strip) { cur = cur.replace(re, ""); out.add(cur); }
  out.add(w.replace(/^(وال|فال|بال|كال|لل|ال)/, ""));
  return [...out].filter((x) => x.length >= 2);
}

export function matchKeyword(word: string, keywords: Keyword[]): Keyword | null {
  const f = forms(word);
  for (const k of keywords) {
    for (const m of k.match) {
      const mm = m.toLowerCase().replace(/^ال/, "");
      if (f.includes(m.toLowerCase()) || f.includes(mm)) return k;
    }
  }
  return null;
}

const clearAuto = (items: Item[]) => items.filter((x) => !(x.props as { auto?: boolean }).auto);

/** Split captions so each important word becomes its own big Latin caption (AI, SITE WEB, ÉTUDIANT…). */
export function latinKeywords(project: Project, keywords: Keyword[], minGap = 2): { project: Project; count: number } {
  const p = structuredClone(project);
  const out: Item<CaptionProps>[] = [];
  let count = 0;
  let lastKey = -9;                         // only the important words: at most one Latin keyword every minGap seconds
  for (const c of p.tracks.captions) {
    const words = c.props.words ?? [];
    if (!words.length || c.props.keyword) { out.push(c); continue; }
    let buf: Word[] = [];
    let bufStart = c.start;
    let busyUntil = c.start;               // end of the last keyword chunk: nothing may start before it
    const flush = (end: number) => {
      if (!buf.length) return;
      const s = Math.max(bufStart, busyUntil);
      if (end - s > 0.08) {
        out.push({ id: newId("ca"), start: r3(s), end: r3(end), props: { ...c.props, text: buf.map((w) => w.text).join(" "), words: buf } });
      }
      buf = [];
    };
    words.forEach((w, i) => {
      const k0 = matchKeyword(w.text, keywords);
      const k = k0 && w.start - lastKey >= minGap ? k0 : null;
      if (k) lastKey = w.start;
      if (!k) { if (!buf.length) bufStart = i === 0 ? c.start : w.start; buf.push(w); return; }
      const start = Math.max(w.start, busyUntil);
      flush(start);
      const next = words[i + 1];
      // show the keyword at least 0.35 s, never past the next word (Whisper word ends overlap) or the caption
      const limit = Math.min(next ? next.start : c.end, c.end);
      const end = Math.min(Math.max(start + 0.35, Math.min(w.start + 0.6, limit)), Math.max(limit, start + 0.35));
      out.push({ id: newId("ca"), start: r3(start), end: r3(end), props: { text: k.latin, words: [{ text: k.latin, start, end }], lang: "lat", keyword: true } });
      count++;
      busyUntil = end;
    });
    flush(c.end);
  }
  out.sort((a, b) => a.start - b.start);
  const timed = out.filter((c) => c.props.words?.length);   // titles (hook, CTA) live at another height: leave them
  for (let k = 0; k < timed.length - 1; k++) {         // never two captions on screen at once
    if (timed[k].end > timed[k + 1].start) timed[k].end = r3(Math.max(timed[k].start + 0.1, timed[k + 1].start));
  }
  p.tracks.captions = out;
  return { project: touch(p), count };
}

/** Keyword hits in output time, from the timed caption words. */
function hits(p: Project, keywords: Keyword[]) {
  const list: { t: number; end: number; k: Keyword }[] = [];
  for (const c of p.tracks.captions) {
    for (const w of c.props.words ?? []) {
      const k = c.props.keyword ? keywords.find((x) => x.latin === c.props.text) ?? null : matchKeyword(w.text, keywords);
      if (k && !list.some((h) => Math.abs(h.t - w.start) < 0.05)) list.push({ t: w.start, end: w.end, k });
    }
  }
  return list.sort((a, b) => a.t - b.t);
}

/** Big bouncing icon on each important word (min 1.5 s apart) + a pop. */
export function autoIcons(project: Project, keywords: Keyword[], fit: { captionY?: number; safeBottom?: number; iconSize?: number } = {}): { project: Project; count: number } {
  const p = structuredClone(project);
  p.tracks.icons = clearAuto(p.tracks.icons);
  let last = -9;
  let count = 0;
  for (const h of hits(p, keywords)) {
    if (!h.k.icon || h.t - last < 1.5) continue;
    if (p.tracks.broll.some((b) => h.t >= b.start && h.t < b.end)) continue;   // not on top of a b-roll
    // no label when the same word is already a big Latin caption on screen; size/position fit above Instagram's zone
    const shown = p.tracks.captions.some((c) => c.props.keyword && c.props.text === h.k.latin && c.start < h.t + 1.3 && c.end > h.t);
    const label = shown ? undefined : h.k.latin;
    const f = iconFit(fit, !!label);
    p.tracks.icons.push({ id: newId("ic"), start: r3(h.t), end: r3(h.t + 1.3), props: { name: h.k.icon, ...(label ? { label } : {}), size: f.size, y: f.y, auto: true } as never });
    last = h.t;
    count++;
  }
  p.tracks.icons.sort((a, b) => a.start - b.start);
  return { project: touch(p), count };
}

/** Punch zoom on important words, every other one with a flash or light leak, max one effect per 3 s. */
export function autoEmphasis(project: Project, keywords: Keyword[], faceAt: (s: number | null) => { x: number; y: number },
  voice: number[] = [], ease: ZoomProps["ease"] = "smooth", allowed: string[] = ["punch"]): { project: Project; count: number } {
  const p = structuredClone(project);
  p.tracks.zoom = clearAuto(p.tracks.zoom);
  p.tracks.effects = clearAuto(p.tracks.effects);
  let last = -9;
  let k = 0;
  // important words first, then the moments where the voice gets stronger (voice peaks), max one per 3 s
  const moments = [...hits(p, keywords).map((h) => h.t), ...voice.filter((v) => !hits(p, keywords).some((h) => Math.abs(h.t - v) < 3))].sort((a, b) => a - b);
  for (const t of moments) {
    if (t - last < 3 || t < 1) continue;
    const h = { t };
    const f = faceAt(outputToSource(p, h.t));
    p.tracks.zoom.push({ id: newId("zo"), start: r3(h.t), end: r3(h.t + 0.7), props: { scale: 1.3, punch: true, ease, ax: f.x, ay: f.y, auto: true } as never });
    // style.json effects.allowed (Karim 2026-10-14: punch zoom only, no flash / light leak)
    if (k % 2 === 0 && allowed.includes("flash")) p.tracks.effects.push({ id: newId("ef"), start: r3(h.t), end: r3(h.t + 0.12), props: { type: "flash", color: "#ffffff", auto: true } as never });
    else if (k % 2 === 1 && allowed.includes("lightleak")) p.tracks.effects.push({ id: newId("ef"), start: r3(h.t - 0.1), end: r3(h.t + 0.7), props: { type: "lightleak", auto: true } as never });
    last = h.t;
    k++;
  }
  p.tracks.zoom.sort((a, b) => a.start - b.start);
  p.tracks.effects.sort((a, b) => a.start - b.start);
  return { project: touch(p), count: k };
}

/** Designed B-roll where an important word has one (site -> phone, google -> search, page -> not found…), every ≥5 s. */
export function autoBroll(project: Project, keywords: Keyword[]): { project: Project; count: number } {
  const p = structuredClone(project);
  p.tracks.broll = p.tracks.broll.filter((x) => !(x.props as { auto?: boolean }).auto || SCENES.has(x.props.type));
  const total = Math.max(...p.tracks.video.map((c) => c.end), 0);
  let last = -9;
  let count = 0;
  for (const h of hits(p, keywords)) {
    if (!h.k.broll || h.t < 1.5 || h.t - last < 5 || h.t > total - 2.5) continue;
    if (p.tracks.broll.some((b) => h.t < b.end + 1 && h.t + 2.2 > b.start)) continue;
    p.tracks.broll.push({ id: newId("br"), start: r3(h.t), end: r3(h.t + 2.2), props: { ...h.k.broll, layout: "full", auto: true } as never });
    last = h.t;
    count++;
  }
  p.tracks.broll.sort((a, b) => a.start - b.start);
  return { project: touch(p), count };
}

/** Sound design from what is on the timeline: whoosh on cuts + b-roll, pop on icons, click on UI scenes,
 *  hit on the first punch zoom, riser before the CTA. Never music. */
export function autoSfx(project: Project): { project: Project; count: number } {
  const p = structuredClone(project);
  p.tracks.sfx = clearAuto(p.tracks.sfx);
  const add = (name: string, t: number, volume = 1) => {
    if (t < 0 || p.tracks.sfx.some((s) => Math.abs(s.start - t) < 0.25)) return;
    p.tracks.sfx.push({ id: newId("sf"), start: r3(t), end: r3(t + 0.8), props: { name, volume, auto: true } as never });
  };
  add("whoosh", 0, 1);
  let lastCut = 0;
  for (const c of p.tracks.video.slice(1)) {
    if (c.start - lastCut >= 1.5) { add("swoosh", c.start - 0.05, 0.6); lastCut = c.start; }
  }
  for (const b of p.tracks.broll) {
    if (b.props.type === "card") { add(b.props.emoji === "👋" ? "pop" : "notification", b.start + 0.05, 0.8); continue; }
    if (b.props.type === "list") (b.props.items ?? []).forEach((_, i, all) => add("click", b.start + 0.25 + (i * (b.end - b.start) * 0.6) / all.length, 0.6));
    add("whoosh", b.start - 0.1, 1);
    if (b.props.type === "google" || b.props.type === "phone") add(b.props.type === "google" ? "typing" : "click", b.start + 0.4, 0.8);
  }
  for (const i of p.tracks.icons) add("pop", i.start, 0.9);
  const punch = p.tracks.zoom.find((z) => z.props.punch && z.start > 1.2);
  if (punch) add("hit", punch.start, 0.9);
  const total = Math.max(...p.tracks.video.map((c) => c.end), 0);
  const cta = p.tracks.captions.find((c) => c.start > total - 4 && c.props.keyword);
  if (cta) add("riser", Math.max(0, cta.start - 1), 0.7);
  for (const e of p.tracks.effects) if (e.props.type === "flash") add("hit", e.start, 0.5);
  p.tracks.sfx.sort((a, b) => a.start - b.start);
  return { project: touch(p), count: p.tracks.sfx.filter((s) => (s.props as { auto?: boolean }).auto).length };
}

export const LOOK_NAMES = ["natural", "bright", "warm", "cinematic", "punchy", "cool", "bw"] as const;

// ---- v3 designed scenes: name card + picture-in-picture, feature lists, offer cards (from what Karim says) ----
const SCENES = new Set(["list", "card", "pip"]);
const CHANNELS = new Set(["INSTAGRAM", "GOOGLE MAPS", "QR CODE", "FACEBOOK", "GOOGLE", "TIKTOK"]);
const nice = (latin: string) => latin.length <= 3 ? latin : latin.split(" ").map((w) => w[0] + w.slice(1).toLowerCase()).join(" ");

export function autoScenes(project: Project, keywords: Keyword[], brand: Brand = {}): { project: Project; count: number } {
  const p = structuredClone(project);
  p.tracks.broll = p.tracks.broll.filter((x) => !((x.props as { auto?: boolean }).auto && SCENES.has(x.props.type)));
  const total = Math.max(...p.tracks.video.map((c) => c.end), 0);
  const free = (a: number, b: number) => a >= 0.8 && b <= total - 0.3 && !p.tracks.broll.some((x) => a < x.end + 0.3 && b > x.start - 0.3);
  const add = (start: number, end: number, props: Partial<BrollProps>) => {
    p.tracks.broll.push({ id: newId("br"), start: r3(start), end: r3(end), props: { text: "", layout: "full", ...props, auto: true } as never });
  };
  let count = 0;
  const words = p.tracks.captions.flatMap((c) => c.props.words ?? []);

  // 1. "أنا كريم" in the first 12 s -> picture-in-picture + name card
  const k = words.findIndex((w, i) => w.start < 12 && (/كريم|karim/i.test(w.text) || (/قريب/.test(w.text) && /^(أنا|انا|إني|اني)$/.test(words[i - 1]?.text ?? ""))));
  if (k >= 0 && brand.name) {
    const t = Math.max(0.9, words[k].start - 0.15);
    if (free(t, t + 2.6)) {
      add(t, t + 2.6, { type: "pip" });
      add(t + 0.15, t + 2.6, { type: "card", text: brand.name, subtitle: brand.role, emoji: "👋", accent: brand.accent });
      count += 2;
    }
  }

  // 2. three features / channels said within 5 s -> list scene
  const h = hits(p, keywords).filter((x) => x.k.list);
  for (let a = 0; a < h.length; a++) {
    const group = [h[a]];
    for (let b = a + 1; b < h.length && h[b].t - h[a].t < 5; b++) if (!group.some((g) => g.k.latin === h[b].k.latin)) group.push(h[b]);
    if (group.length < 3) continue;
    const start = Math.max(0.8, group[0].t - 0.25);
    const end = Math.min(total - 0.3, Math.max(start + 2.6, group[group.length - 1].end + 0.9), start + 4.2);
    if (!free(start, end)) continue;
    // title: the darija words said just before the list ("فيه كل شي", "الكليون يلقاك"), else the brand default
    const numbered = group.every((g) => CHANNELS.has(g.k.latin));
    add(start, end, {
      type: "list", text: numbered ? brand.channelsTitle ?? "الكليون يلقاك" : brand.listTitle ?? "فيه كل شي", numbered, theme: numbered ? "lavender" : "mint", accent: brand.accent,
      items: group.slice(0, 4).map((g) => ({ emoji: g.k.icon ? ICON_EMOJI[g.k.icon] : undefined, label: nice(g.k.latin) })),
    });
    count++;
    a += group.length - 1;
  }

  // 3. offer cards (keywords.json "card"): "Site web prêt · في 48 ساعة", "Nouvelle commande"…, at least 4 s apart
  let last = -9;
  for (const x of hits(p, keywords)) {
    if (!x.k.card || x.t - last < 4 || !free(x.t, x.t + 2.1)) continue;
    add(x.t, x.t + 2.1, { type: "card", text: x.k.card.title, subtitle: x.k.card.subtitle, emoji: x.k.card.emoji, accent: brand.accent });
    last = x.t;
    count++;
  }
  p.tracks.broll.sort((a, b) => a.start - b.start);
  if (brand.watermark && p.watermark === undefined) p.watermark = brand.watermark;
  return { project: touch(p), count };
}

const ICON_EMOJI: Record<string, string> = {
  money: "💰", clients: "👥", time: "⏱️", "48h": "⚡", instagram: "📸", maps: "📍", location: "📍", qr: "🔳", menu: "🍽️", phone: "📱",
  website: "🌐", google: "🔍", star: "⭐", check: "✅", fire: "🔥", rocket: "🚀", coffee: "☕", restaurant: "🍽️", chat: "💬", camera: "📷",
};

/** The business the video talks about (most said: RESTO, CAFÉ, BUSINESS…), for hook ideas. */
const TOPICS = ["RESTO", "CAFÉ", "BUSINESS", "SITE WEB", "CLIENTS", "INSTAGRAM", "ÉTUDIANT", "AGENCE", "AI"];
export function topicOf(p: Project, keywords: Keyword[]): string | null {
  const n = new Map<string, number>();
  for (const h of hits(p, keywords)) if (TOPICS.includes(h.k.latin)) n.set(h.k.latin, (n.get(h.k.latin) ?? 0) + 1 + (h.t < 3 ? 1 : 0));
  return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}
