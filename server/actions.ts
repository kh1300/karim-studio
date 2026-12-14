// High-level actions shared by the HTTP API (buttons) and the AI agent (tools).
import fs from "node:fs";
import path from "node:path";
import { buildCaptions, buildZooms, outputWords, punchAt, type Face } from "../src/lib/auto";
import { autoBroll, autoEmphasis, autoIcons, autoScenes, autoSfx, latinKeywords, topicOf, type Keyword } from "../src/lib/magic";
import { check, fixAll, type Face as CheckFace, type Issue } from "../src/lib/check";
import { cutRange, findItem, removeSilences, updateProps } from "../src/lib/ops";
import type { Project, TranscriptWord } from "../src/lib/types";
import { cleanAudio, waveform, type VoiceMode } from "./media";
import { EXPORTS, projectDir, STYLE } from "./paths";
import { exportProject, type ExportPreset } from "./render";
import { applyCorrections, learn } from "./learn";
import { findTrims, TRIM_PAUSE, type TrimMode } from "../src/lib/trim";
import { addFollow, smoothFaces, voicePeaks } from "../src/lib/motion";
import { scoreHook, setHookTitle } from "../src/lib/hook";
import { TEMPLATES } from "../src/remotion/templates";
import * as store from "./store";

const readJson = <T>(id: string, name: string, fallback: T): T => {
  const f = path.join(projectDir(id), name);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : fallback;
};

export const transcript = (id: string) => readJson<TranscriptWord[]>(id, "transcript.json", []);
/** Transcript with Karim's learned darija fixes applied (style/corrections.json): used for captions. */
export const captionWords = (id: string) => applyCorrections(transcript(id));
export const silences = (id: string) => readJson<[number, number][]>(id, "silences.json", []);
/** Face track, smoothed (no jitter). */
export const facesOf = (id: string) => smoothFaces(readJson<Face[]>(id, "faces.json", []));
export const waveformOf = (id: string) => readJson<number[]>(id, "waveform.json", []);
export const style = () => JSON.parse(fs.readFileSync(path.join(STYLE, "style.json"), "utf8"));

export function saveTranscript(id: string, words: TranscriptWord[]) {
  // a word fixed by hand in the Transcript tab is a darija lesson too
  const old = new Map(transcript(id).map((w) => [w.i, w.text]));
  const pairs = words.filter((w) => old.has(w.i) && old.get(w.i) !== w.text && w.text.trim())
    .map((w) => ({ from: old.get(w.i)!.replace(/[،؛؟.,!?:;"'«»()…-]+$/g, ""), to: w.text.trim() }));
  if (learn(pairs, "user")) store.emit(id, { type: "learned", count: pairs.length });
  fs.writeFileSync(path.join(projectDir(id), "transcript.json"), JSON.stringify(words));
  store.emit(id, { type: "transcript" });
}

const ids = (p: Project, track: keyof Project["tracks"]) => p.tracks[track].map((x) => x.id);

export function doRemoveSilences(id: string, threshold?: number, by = "user"): Project {
  const th = threshold ?? style().silences.maxPause;
  const before = store.load(id);
  const p = removeSilences(before, silences(id), th, 0.04);
  const saved = (before.tracks.video.at(-1)?.end ?? 0) - (p.tracks.video.at(-1)?.end ?? 0);
  return store.save(p, `Removed pauses > ${th}s (−${saved.toFixed(1)}s)`, by, ids(p, "video"));
}

export function doCaptions(id: string, maxWords?: number, by = "user"): Project {
  const p = buildCaptions(store.load(id), captionWords(id), maxWords ?? style().captions.maxWords);
  return store.save(p, `Captions (${p.tracks.captions.length} chunks)`, by, ids(p, "captions"));
}

export function doZooms(id: string, by = "user"): Project {
  const s = style();
  const p = addFollow(buildZooms(store.load(id), transcript(id), facesOf(id),
    { base: s.zoom.base, alt: s.zoom.alt, punch: s.zoom.punch, hookSeconds: s.hook.seconds }), facesOf(id));
  return store.save(p, `Face zooms (${p.tracks.zoom.length})`, by, ids(p, "zoom"));
}

export function doPunch(id: string, t: number, scale?: number, by = "user"): Project {
  const p = punchAt(store.load(id), t, facesOf(id), scale ?? style().zoom.punch);
  return store.save(p, `Punch zoom at ${t.toFixed(1)}s`, by, [p.tracks.zoom.find((z) => Math.abs(z.start - t) < 0.01)?.id ?? ""]);
}

export const keywords = (): Keyword[] => JSON.parse(fs.readFileSync(path.join(STYLE, "keywords.json"), "utf8")).keywords;

function faceAtSource(id: string) {
  const faces = facesOf(id);
  return (s: number | null) => {
    if (!faces.length || s === null) return { x: 0.5, y: 0.38 };
    let best = faces[0];
    for (const f of faces) if (Math.abs(f.t - s) < Math.abs(best.t - s)) best = f;
    return { x: best.x, y: best.y };
  };
}

export type MagicName = "keywords" | "scenes" | "icons" | "emphasis" | "broll" | "sfx" | "all";

/** One-click actions. "all" = the full automatic edit without AI. Returns a short summary. */
export function doMagic(id: string, name: MagicName, by = "user"): string {
  const kw = keywords();
  const run = (label: string, fn: (p: Project) => { project: Project; count: number }) => {
    const r = fn(store.load(id));
    store.save(r.project, `${label} (${r.count})`, by, []);
    return `${label}: ${r.count}`;
  };
  const steps: Record<Exclude<MagicName, "all">, () => string> = {
    keywords: () => {
      // pressed again: start from fresh captions (your caption fixes come back through the learned corrections)
      if (store.load(id).tracks.captions.some((c) => c.props.keyword)) doCaptions(id, undefined, by);
      return run("Latin keywords", (p) => latinKeywords(p, kw));
    },
    scenes: () => run("Designed scenes", (p) => autoScenes(p, kw, style().brand)),
    icons: () => run("Auto icons", (p) => autoIcons(p, kw, checkOpts())),
    emphasis: () => run("Auto emphasis", (p) => autoEmphasis(p, kw, faceAtSource(id), voicePeaks(p, outputWords(p, transcript(id)), waveformOf(id)), style().zoom.ease ?? "smooth", style().effects?.allowed ?? ["punch"])),
    broll: () => run("Auto B-roll", (p) => autoBroll(p, kw)),
    sfx: () => run("Auto sound", (p) => autoSfx(p)),
  };
  if (name !== "all") return steps[name]();
  const out: string[] = [];
  out.push(doSmartTrim(id, "natural", by));
  if (!store.load(id).tracks.captions.length) { doCaptions(id, undefined, by); out.push("captions"); }
  doZooms(id, by); out.push("face zooms");
  for (const k of ["keywords", "scenes", "emphasis", "icons", "broll", "sfx"] as const) out.push(steps[k]());
  return out.join(" · ");
}

export function doTemplate(id: string, template: string, by = "user") {
  if (!TEMPLATES[template]) throw new Error(`Unknown caption style "${template}". Use: ${Object.keys(TEMPLATES).join(", ")}`);
  const p = store.load(id);
  p.captionTemplate = template;
  store.save(p, `Caption style: ${TEMPLATES[template].label}`, by, ids(p, "captions"));
}

export function doLook(id: string, look: string, by = "user") {
  const p = store.load(id);
  p.look = look;
  store.save(p, `Light: ${look}`, by, []);
}

/** Layout = Karim's 3 styles: "full" (style 1, face full screen), "split" (style 2, tool window on top, face in a
 *  rounded box below), "voice" (style 3, voice only: motion explainer on a white grid, his real photo in the rail). */
export function doLayout(id: string, layout: string, by = "user") {
  const p = store.load(id);
  p.layout = layout === "split" || layout === "voice" ? layout : "full";
  p.styleId = p.layout === "split" ? "style2" : p.layout === "voice" ? "style3" : "style1";
  if (p.layout === "voice" && !p.avatar) p.avatar = "cartoon";   // his line-art avatar (2026-11-02); a photo URL also works
  store.save(p, `Layout: ${p.layout}`, by, []);
}

/** Text-based editing: cut transcript words (by index) out of the video. */
export function doCutWords(id: string, indices: number[], by = "user"): Project {
  let p = store.load(id);
  const all = outputWords(p, transcript(id));
  const sel = all.filter((w) => indices.includes(w.i)).sort((a, b) => b.start - a.start);
  for (const w of sel) {
    const k = all.indexOf(w);
    const a = Math.max(w.start - 0.02, k > 0 ? all[k - 1].end : 0);
    const b = w.end;
    p = cutRange(p, a, b);
  }
  return store.save(p, `Cut ${sel.length} word(s): ${sel.map((w) => w.text).reverse().join(" ")}`, by, ids(p, "video"));
}

// ---- quality check before export (src/lib/check.ts) ----
const checkOpts = () => {
  const s = style();
  return { maxStatic: Math.max(3, s.rhythm?.maxStaticSeconds ?? 3), safeBottom: s.safeZones?.bottom, safeRight: s.safeZones?.right, captionY: s.captions?.y, iconSize: s.icons?.size, iconTile: s.icons?.set === "glossy-blue-3d" ? 0.72 : 1 };
};

export function doCheck(id: string): Issue[] {
  return check(store.load(id), facesOf(id) as CheckFace[], checkOpts());
}

/** Fix everything fixable, as one undoable version. Returns what is left (things only Karim can fix). */
export function doFixAll(id: string, by = "user"): { fixed: number; left: Issue[] } {
  const p = store.load(id);
  const issues = check(p, facesOf(id) as CheckFace[], checkOpts());
  const fixable = issues.filter((i) => i.fixable);
  if (fixable.length) {
    const np = fixAll(p, fixable, facesOf(id) as CheckFace[], { ...checkOpts(), buildCaptions: (x) => buildCaptions(x, captionWords(id), style().captions.maxWords) });
    store.save(np, `Quality fixes (${fixable.length})`, by, []);
  }
  return { fixed: fixable.length, left: doCheck(id) };
}

// ---- Smart Trim: pauses by mode + fillers + stutters + repeated takes (src/lib/trim.ts) ----
const fillers = (): string[] => JSON.parse(fs.readFileSync(path.join(STYLE, "fillers.json"), "utf8")).fillers;

export function trimSuggestions(id: string, mode: TrimMode = "natural") {
  return findTrims(outputWords(store.load(id), transcript(id)), fillers(), mode);
}

export function doSmartTrim(id: string, mode: TrimMode = "natural", by = "user"): string {
  let p = store.load(id);
  const before = p.tracks.video.at(-1)?.end ?? 0;
  const hits = findTrims(outputWords(p, transcript(id)), fillers(), mode);
  // cut from the end so earlier times stay valid
  for (const h of [...hits].sort((a, b) => b.start - a.start)) p = cutRange(p, Math.max(0, h.start - 0.02), h.end);
  p = removeSilences(p, silences(id), TRIM_PAUSE[mode], 0.04);
  const saved = before - (p.tracks.video.at(-1)?.end ?? 0);
  const n = (k: string) => hits.filter((h) => h.kind === k).length;
  const label = `Smart trim ${mode}: −${saved.toFixed(1)}s (${n("retake")} retakes, ${n("stutter")} stutters, ${n("filler")} fillers)`;
  store.save(p, label, by, ids(p, "video"));
  return label;
}

// ---- Hook lab (src/lib/hook.ts) ----
export function doHook(id: string) {
  const p = store.load(id);
  const words = outputWords(p, captionWords(id));
  const fillersInHook = findTrims(words.filter((w) => w.start < 3), fillers(), "fast").length;
  return scoreHook(p, words, { topic: topicOf(p, keywords()), fillersInHook });
}

export function doHookTitle(id: string, text: string, by = "user") {
  store.save(setHookTitle(store.load(id), text), `Hook title: ${text}`, by, []);
}

// ---- Studio voice (Off / Light / Strong) ----
export async function doVoice(id: string, mode: VoiceMode, by = "user") {
  const dir = projectDir(id);
  store.setStatus(id, { stage: "audio", message: `Studio voice: ${mode}…`, progress: 0.5 });
  try {
    const file = `clean_${mode}.wav`;                    // new name per mode: the preview never plays a cached old file
    await cleanAudio(path.join(dir, "master.mp4"), path.join(dir, file), style().audio?.lufs ?? -14, mode);
    fs.writeFileSync(path.join(dir, "waveform.json"), JSON.stringify(await waveform(path.join(dir, file))));
    const p = store.load(id);
    p.source = { ...p.source!, audio: file };
    p.voice = mode;
    store.save(p, `Studio voice: ${mode}`, by, []);
  } finally {
    store.setStatus(id, { stage: "ready", message: "Ready", progress: 1 });
  }
}

// ---- Export pack: progress with time left, cover, Instagram caption ----
export async function doExport(id: string, preset: ExportPreset = "reel") {
  const p = store.load(id);
  const t0 = Date.now();
  const r = await exportProject(p, (x) => {
    const sec = x > 0.03 ? ((Date.now() - t0) / 1000) * (1 - x) / x : 0;
    const left = sec ? ` · ~${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")} left` : "";
    store.emit(id, { type: "status", stage: "export", message: `Exporting ${Math.round(x * 100)} %${left}`, progress: x });
  }, preset);
  const caption = instagramCaption(p);
  fs.writeFileSync(path.join(EXPORTS, `${r.name}_caption.txt`), caption, "utf8");
  store.emit(id, { type: "status", stage: "ready", message: "Exported" });
  return { ...r, caption: `/exports/${encodeURIComponent(r.name)}_caption.txt`, captionText: caption };
}

export interface CaptionEdit { id: string; text?: string; keywordLine?: { text: string; color?: string } | null }

/** Caption fixes from the planning page: one version (undo works), and the darija fixes are learned like any user edit. */
export function doEditCaptions(id: string, edits: CaptionEdit[]): number {
  let p = store.load(id);
  let n = 0;
  for (const e of edits) {
    const f = findItem(p, e.id);
    if (!f || f.track !== "captions") continue;
    const props: Record<string, unknown> = {};
    const text = e.text?.trim();
    if (text && text !== f.item.props.text) {
      // same retiming as the agent's edit_caption_text: keep word times when the word count is unchanged
      const words = text.split(/\s+/);
      const span = (f.item.end - f.item.start) / words.length;
      const old = (f.item.props.words ?? []) as { start: number; end: number }[];
      props.text = text;
      // titles / CTA have no word timing: keep them without
      props.words = !old.length ? [] : words.map((w, i) => old.length === words.length ? { text: w, start: old[i].start, end: old[i].end }
        : { text: w, start: f.item.start + i * span, end: f.item.start + (i + 1) * span });
    }
    if (e.keywordLine !== undefined) props.keywordLine = e.keywordLine?.text.trim() ? { text: e.keywordLine.text.trim(), color: e.keywordLine.color } : undefined;
    if (!Object.keys(props).length) continue;
    p = updateProps(p, e.id, props);
    n++;
  }
  if (n) store.save(p, `Captions edited on the plan page (${n})`, "user", edits.map((e) => e.id));
  return n;
}

/** A ready-to-paste Instagram caption: Karim's own text from the planning page if he wrote one, else hook, offer, CTA, hashtags. */
export function instagramCaption(p: Project): string {
  const planFile = path.join(projectDir(p.id), "plan.json");
  const own = fs.existsSync(planFile) ? (JSON.parse(fs.readFileSync(planFile, "utf8")) as { postCaption?: string }).postCaption?.trim() : "";
  if (own) return own;
  const s = style();
  const topic = topicOf(p, keywords());
  const hook = p.tracks.captions.find((c) => (c.props as { hook?: boolean }).hook)?.props.text
    ?? p.tracks.captions.slice(0, 3).map((c) => c.props.text).join(" ");
  const tags: Record<string, string[]> = {
    RESTO: ["#restaurant", "#restotunisie"], "CAFÉ": ["#cafe", "#coffeeshop"], BUSINESS: ["#business", "#entrepreneur"],
    "SITE WEB": ["#siteweb", "#webdesign"], CLIENTS: ["#marketing", "#clients"], INSTAGRAM: ["#instagram", "#socialmedia"],
    "ÉTUDIANT": ["#etudiant", "#student"], AI: ["#ai", "#intelligenceartificielle"], AGENCE: ["#agence", "#digital"],
  };
  const hashtags = ["#newwebai", "#sousse", "#tunisie", "#tunisia", ...(topic ? tags[topic] ?? [] : []), "#siteweb", "#ai"]
    .filter((t, i, all) => all.indexOf(t) === i).slice(0, 10);
  return [
    hook,
    "",
    "✅ Site web pro en 48h · Menu, adresse, photos, QR code",
    `👉 ${s.cta?.text ?? "Commenti SITE"} w nab3thlek el détails`,
    "",
    hashtags.join(" "),
  ].join("\n");
}
