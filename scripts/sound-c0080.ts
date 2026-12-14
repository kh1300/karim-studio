// Sound pass for the C0080 referral reel (p_rbIcibkz), guides/SOUND_GUIDE.md: sound follows motion, max 5 per 10 s,
// one tension pair max, no music, nothing on the last CTA word. Replaces the project's sound effects; prints events + density.
//   npx tsx scripts/sound-c0080.ts [projectId]
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { outputWords } from "../src/lib/auto";
import type { Project } from "../src/lib/types";
import { ASSETS, BASE, PROJECTS } from "../server/paths";

const ID = process.argv[2] ?? "p_rbIcibkz";
const dir = path.join(PROJECTS, ID);
const p: Project = (await (await fetch(`${BASE}/api/projects/${ID}`)).json()).project;
const words = outputWords(p, JSON.parse(fs.readFileSync(path.join(dir, "transcript.json"), "utf8")));
const at = (i: number) => words.find((w) => w.i === i)!.start;
const scene = (type: string, ui?: string, text?: string) => p.tracks.broll.find((b) => b.props.type === type && (!ui || b.props.ui === ui) && (!text || b.props.text === text))!;
const len = (name: string) => { const b = fs.readFileSync(path.join(ASSETS, "sfx", `${name}.wav`)); return (b.length - 44) / b.readUInt32LE(28); };
const r2 = (x: number) => Math.round(x * 100) / 100;

const reveal = scene("devices").start;
const wa = scene("ui", "whatsapp");
const waSent = wa.start + (4 + wa.props.text.length * Math.min(1.4, Math.max(0.3, ((wa.end - wa.start) * 30 * 0.5 - 4) / wa.props.text.length)) + 4) / 30;
const whips = p.tracks.effects.filter((e) => e.props.type === "whip").map((e) => (e.start + e.end) / 2);
const list = scene("ui", "list");
// Karim 2026-10-26: "more sound effects so the video is not boring" → every transition and pop has its sound (denser than the 5 / 10 s rule)
const events: [number, string, string][] = ([
  [0, "whoosh_med_01", "hook: zoom 145 → 115 %"],
  [0, "hit_heavy_01", "hook: the punch lands"],
  [0.05, "cash_01", "money: مليون (chip 1 000 DT)"],
  [at(2), "hit_heavy_01", "punch on زوز"],
  [at(2) + 0.04, "cash_01", "money: زوز (chip 2 000 DT)"],
  [whips[0] - 0.12, "whoosh_short_01", "zoom-blur into the money counter"],
  [at(5), "scifi_click_01", "punch on 3 + counter running"],
  ...[0.25, 0.5, 0.75].map((k): [number, string, string] => [at(3) + (at(6) - at(3)) * k, "click_metal_01", "money: counter tick"]),
  [at(6), "cash_01", "money: 3 ملايين (counter lands on 3 000 DT)"],
  [scene("card").start, "swipe_01", "name card Karim Klifi"],
  [at(14), "pop_02", "punch on AGENCE"],
  [reveal - len("whoosh_long_01") * 0.6, "whoosh_long_01", "zoom-blur into the site reveal"],
  [reveal + 0.1, "hit_bass_01", "reveal: VIP Gym on laptop + phone"],
  [whips[2] - 0.1, "whoosh_short_01", "zoom-blur back to the face"],
  [list.start, "whoosh_textured_01", "café: into the blurred screen"],
  [list.start + 0.08, "ui_success_01", "step circle 1 + Café card"],
  [at(28), "pop_01", "Resto card"],
  [at(30), "pop_01", "Gym card"],
  [at(33), "pop_02", "punch on BUSINESS"],
  [scene("steps", undefined, "2").start - 0.1, "whoosh_short_01", "zoom-blur into WhatsApp"],
  [scene("steps", undefined, "2").start + 0.08, "typing_01", "step 2: the message types"],
  [waSent, "notification_01", "WhatsApp message sent"],
  [at(42), "hit_heavy_01", "punch on COMMISSION"],
  [at(42) + 0.05, "cash_01", "money: COMMISSION"],
  [scene("steps", undefined, "3").start - 0.12, "whoosh_med_01", "zoom-blur into the 30 % ring"],
  [scene("steps", undefined, "3").start + 0.1, "ui_success_01", "step circle 3"],
  [scene("steps", undefined, "3").start + 0.25, "riser_metal_01", "ring fills 0 → 30 %"],
  [at(47), "cash_01", "money: 30%"],
  [at(50), "click_metal_01", "money: سوم الخدمة"],
  [whips[6] - 0.1, "whoosh_short_01", "zoom-blur back to the face (CTA)"],
  [at(54), "ui_click_01", "FOLLOW punch"],
  [at(55), "pop_01", "CTA: keyword line SITE + Instagram icon (the last word stays clean)"],
] as [number, string, string][]).sort((a, b) => a[0] - b[0]);
const calls = events.map(([t, name]) => ({ name: "add_sfx", input: { time: r2(Math.max(0, t)), name } }));
p.tracks.sfx = [];
const put = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project: p, label: "Sound pass: clear", changed: [] }) });
const r = await fetch(`${BASE}/api/projects/${ID}/tools`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ calls }) });
console.log(put.status, r.status);
for (const [t, name, why] of events) console.log(`${r2(t).toFixed(2).padStart(6)}  ${name.padEnd(15)} ${why}`);
const total = Math.max(...p.tracks.video.map((c) => c.end), ...p.tracks.broll.map((b) => b.end));
for (let w = 0; w < total; w += 10) console.log(`${w}–${Math.min(total, w + 10).toFixed(1)} s: ${events.filter(([t]) => t >= w && t < w + 10).length} sounds`);
console.log(`last word starts at ${at(64).toFixed(2)} s: last sound at ${Math.max(...events.map(([t]) => t)).toFixed(2)} s`);
