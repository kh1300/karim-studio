// Sound pass for "karim chy" (p_SnR29j20), guides/SOUND_GUIDE.md: sound follows motion, max 5 per 10 s, no music,
// nothing on the last CTA word. Replaces the project's sound effects. Prints the event list + density.
//   npx tsx scripts/sound-chy.ts [projectId]
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { outputWords } from "../src/lib/auto";
import type { Project } from "../src/lib/types";
import { ASSETS, BASE, PROJECTS } from "../server/paths";

const ID = process.argv[2] ?? "p_SnR29j20";
const dir = path.join(PROJECTS, ID);
const p: Project = (await (await fetch(`${BASE}/api/projects/${ID}`)).json()).project;
const words = outputWords(p, JSON.parse(fs.readFileSync(path.join(dir, "transcript.json"), "utf8")));
const at = (i: number) => words.find((w) => w.i === i)!.start;
const scene = (type: string, ui?: string) => p.tracks.broll.find((b) => b.props.type === type && (!ui || b.props.ui === ui))!;
const len = (name: string) => { const b = fs.readFileSync(path.join(ASSETS, "sfx", `${name}.wav`)); return (b.length - 44) / b.readUInt32LE(28); };
const r2 = (x: number) => Math.round(x * 100) / 100;

const reveal = scene("devices").start;
const events: [number, string, string][] = [
  [0, "whoosh_med_01", "hook: punch zoom 130 → 115 %"],
  [0, "hit_heavy_01", "hook: the punch lands"],
  [at(4), "pop_02", "promise word SITE: keyword line + website icon"],
  [scene("ui", "search").start + 0.13, "typing_01", "search card types 'café autour de moi'"],
  [scene("lost").start, "ui_fail_01", "half screen: site introuvable"],
  // chapter circles stay silent (density: max 5 per 10 s after the breath cuts)
  [at(26), "hit_heavy_01", "130 % punch: ما عادش يكفي (Instagram card)"],
  [at(30), "pop_01", "first tile (Menu) of the split screen"],
  [reveal - len("riser_bass_01"), "riser_bass_01", "build into the reveal"],
  [reveal, "hit_bass_01", "reveal: your template on laptop + phone"],
  [scene("ui", "maps").start, "ui_click_01", "Google Maps card"],
  [at(60), "cash_01", "promise: كليونات + 130 % punch"],
  [scene("ui", "comment").start + 0.2, "typing_01", "comment box types the word"],
  [scene("endcard").start, "ui_ding_01", "end card (the last word stays clean)"],
];
const calls = events.map(([t, name]) => ({ name: "add_sfx", input: { time: r2(Math.max(0, t)), name } }));
p.tracks.sfx = [];
const put = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project: p, label: "Sound pass: clear", changed: [] }) });
const r = await fetch(`${BASE}/api/projects/${ID}/tools`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ calls }) });
console.log(put.status, r.status);
for (const [t, name, why] of events) console.log(`${r2(t).toFixed(2).padStart(6)}  ${name.padEnd(15)} ${why}`);
const total = Math.max(...p.tracks.video.map((c) => c.end), ...p.tracks.broll.map((b) => b.end));
for (let w = 0; w < total; w += 10) console.log(`${w}–${Math.min(total, w + 10).toFixed(1)} s: ${events.filter(([t]) => t >= w && t < w + 10).length} sounds`);
