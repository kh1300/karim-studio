// Test the automatic designed scenes on an approved edit (v3 darija text) without touching any project.
//   npx tsx scripts/scenes-test.ts <projectId> <words.json> <plan.json> <outDir>
// Rebuilds captions from the plan text, runs keywords + scenes + icons + sound, prints the timeline and saves frames.
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { buildCaptions } from "../src/lib/auto";
import { check } from "../src/lib/check";
import { autoIcons, autoScenes, autoSfx, latinKeywords, type Keyword } from "../src/lib/magic";
import type { Project, TranscriptWord } from "../src/lib/types";
import { PROJECTS, STYLE } from "../server/paths";
import { still } from "../server/render";

const [id, wordsFile, planFile, out] = process.argv.slice(2);
const p0: Project = JSON.parse(fs.readFileSync(path.join(PROJECTS, id, "project.json"), "utf8"));
const raw = JSON.parse(fs.readFileSync(wordsFile, "utf8"));
const ws: { start: number; end: number }[] = Array.isArray(raw) ? raw : raw.words;
const plan = JSON.parse(fs.readFileSync(planFile, "utf8")) as { captions: { from_word: number; to_word: number; text: string }[] };

// approved darija text, timed on Whisper's word times
const words: TranscriptWord[] = plan.captions.flatMap((c) => {
  const a = ws[c.from_word].start, b = ws[c.to_word].end, parts = c.text.split(/\s+/);
  return parts.map((t, k) => ({ i: 0, text: t, start: a + ((b - a) * k) / parts.length, end: a + ((b - a) * (k + 1)) / parts.length }));
}).map((w, i) => ({ ...w, i }));

const style = JSON.parse(fs.readFileSync(path.join(STYLE, "style.json"), "utf8"));
const kw: Keyword[] = JSON.parse(fs.readFileSync(path.join(STYLE, "keywords.json"), "utf8")).keywords;
const dur = p0.source!.duration;
let p: Project = { ...p0, tracks: { ...p0.tracks, video: [{ id: "v", start: 0, end: dur, props: { in: 0, out: dur } }], captions: [], icons: [], broll: [], sfx: [], effects: [] } };
p = buildCaptions(p, words, 3);
p = latinKeywords(p, kw).project;
p = autoScenes(p, kw, style.brand).project;
p = autoIcons(p, kw, { captionY: style.captions.y, safeBottom: style.safeZones.bottom, iconSize: style.icons.size }).project;
p = autoSfx(p).project;

for (const b of p.tracks.broll) console.log(`${b.start.toFixed(1)}–${b.end.toFixed(1)} ${b.props.type}: ${b.props.text} ${b.props.items?.map((x) => x.label).join(" / ") ?? b.props.subtitle ?? ""}`);
console.log("icons", p.tracks.icons.map((i) => `${i.start.toFixed(1)} ${i.props.name}`).join(", "));
console.log("sfx", p.tracks.sfx.map((s) => `${s.start.toFixed(1)} ${s.props.name}`).join(", "));
const faces = JSON.parse(fs.readFileSync(path.join(PROJECTS, id, "faces.json"), "utf8"));
console.log("check:", check(p, faces).map((i) => `${i.kind}@${i.at.toFixed(1)}`).join(", ") || "clean");
fs.mkdirSync(out, { recursive: true });
for (const b of p.tracks.broll) fs.writeFileSync(path.join(out, `scene_${b.props.type}_${b.start.toFixed(1)}.jpg`), await still(p, b.start + Math.min(1.6, (b.end - b.start) * 0.7)));
fs.writeFileSync(path.join(out, "scenes_project.json"), JSON.stringify(p));
