// Suggested plan for min8ir (p_ygmsS--g), from the corrected transcript, in OUTPUT time (after the clean cut).
// Writes <project>/plan.json. Rows follow guides/VISUAL_GUIDE.md + the answers of 2026-10-14.
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { outputWords } from "../src/lib/auto";
import { PROJECTS } from "../server/paths";

const ID = process.argv[2] ?? "p_ygmsS--g";
const dir = path.join(PROJECTS, ID);
const project = JSON.parse(fs.readFileSync(path.join(dir, "project.json"), "utf8"));
const words = outputWords(project, JSON.parse(fs.readFileSync(path.join(dir, "transcript.json"), "utf8")));
const span = (a: number, b: number) => {
  const ws = words.filter((w) => w.i >= a && w.i <= b);
  return { start: +ws[0].start.toFixed(2), end: +ws[ws.length - 1].end.toFixed(2), text: ws.map((w) => w.text).join(" ") };
};

type Row = { words: [number, number]; scene: string; category: string; describe: string; keyword?: string; keywordColor?: string; icon?: string; sfx?: string };
const rows: Row[] = [
  { words: [0, 6], scene: "Captions", category: "text", describe: "HOOK. Face only, punch zoom 130→115 % in 0.3 s, whoosh + hit. Latin words RESTO / CAFÉ / BUSINESS in their own chunks.", sfx: "whoosh_med_01 + hit_heavy_01" },
  { words: [7, 11], scene: "Captions", category: "object", describe: "PROMISE word كليونات: keyword line CLIENTS (yellow) + glossy blue 👥 3D icon under it.", keyword: "CLIENTS", keywordColor: "#FFD600", icon: "clients", sfx: "pop_02 (promise)" },
  { words: [12, 13], scene: "Captions", category: "text", describe: "Normal captions, 115 % zoom (new sentence)." },
  { words: [14, 19], scene: "Captions", category: "person", describe: "Covers the old black shrink: picture-in-picture on the blue/pink gradient + name card 'Karim Klifi · CEO · newwebai.app'. Keyword line NEWWEBAI (blue).", keyword: "NEWWEBAI", keywordColor: "#2F6BFF", sfx: "pop_01" },
  { words: [20, 23], scene: "Captions + UI", category: "graphic", describe: "Glass card '#1 AI Web Agency · أول agence في تونس'. You darkened 40 % + blur 12 px, card at 66 %, captions at 49 %.", keyword: "AGENCE", keywordColor: "#2F6BFF", sfx: "ui_click_01" },
  { words: [24, 29], scene: "Full screen", category: "object", describe: "REVEAL: your coffee template on a phone + a laptop (assets/screens/coffee_phone.mp4 + coffee_desktop.mp4), light background + grid, 3-object rule, slow push 100→106 %. Data chip 48H.", keyword: "48H", keywordColor: "#2F6BFF", sfx: "riser_bass_01 → hit_bass_01 + whoosh_long_01" },
  { words: [30, 33], scene: "Captions", category: "text", describe: "Normal captions (فيه كل شي) leading into the list." },
  { words: [35, 41], scene: "Captions + UI", category: "graphic", describe: "List: one Latin word per caption (menu · produit · adresse · photo · vidéo) and a glass card for each, appearing one by one in the lower half. Then 'projet تاعك'.", sfx: "pop_01 / ui_click_01 alternating (max 3)" },
  { words: [43, 51], scene: "Half screen", category: "graphic", describe: "Top half: Instagram bio link → Google Maps card (pin + reviews) → QR code, one after the other. You + captions in the bottom half.", keyword: "INSTAGRAM · MAPS · QR CODE", keywordColor: "#FFD600", sfx: "whoosh_short_01 + pop_01" },
  { words: [53, 56], scene: "Captions + UI", category: "graphic", describe: "Notification card 'Nouveau client · via Google Maps' (illustration, not a real client).", sfx: "notification_01" },
  { words: [58, 62], scene: "Captions", category: "text", describe: "Normal captions, 115 % zoom." },
  { words: [63, 65], scene: "Captions", category: "object", describe: "Keyword line LES CONCURRENTS (yellow) + glossy blue 3D people icon above it (like the inspiration board 'Concurrent'). 130 % punch.", keyword: "LES CONCURRENTS", keywordColor: "#FFD600", icon: "clients", sfx: "hit_heavy_01" },
  { words: [66, 74], scene: "Captions", category: "object", describe: "CTA: keyword line 'Commenti SITE wala ab3athli DM' (SITE in blue) + 3D Instagram icon, no handle. No sound on the last word.", keyword: "Commenti SITE wala ab3athli DM", keywordColor: "#2F6BFF", icon: "instagram", sfx: "pop_01 at the start only" },
];

const plan = {
  project: ID,
  savedAt: new Date().toISOString(),
  style: { accent: "#FFD600", brand: "#2F6BFF", font: "Cairo Black", latinFont: "Montserrat Black", specialWordFont: "none", textColor: "#FFFFFF", activeWord: "#FFD600" },
  rows: rows.map((r, k) => ({ id: k + 1, ...span(r.words[0], r.words[1]), ...r })),
  assets: [
    { name: "Coffee template, phone recording (7 s)", path: "assets/screens/coffee_phone.mp4", have: true },
    { name: "Coffee template, desktop recording (7 s)", path: "assets/screens/coffee_desktop.mp4", have: true },
    { name: "Instagram bio link, Google Maps card, QR code UI", path: "built by the studio (no file needed)", have: true },
    { name: "Glossy blue 3D icons: clients, Instagram", path: "built by the studio", have: true },
    { name: "Optional: a real Google Maps screenshot of a client (for row 9)", path: "projects/min8ir/assets/", have: false },
  ],
};
const total = words.at(-1)!.end;
const share: Record<string, number> = {};
for (const r of plan.rows) share[r.scene] = (share[r.scene] ?? 0) + (r.end - r.start);
fs.writeFileSync(path.join(dir, "plan.suggested.json"), JSON.stringify(plan, null, 1));
if (!fs.existsSync(path.join(dir, "plan.json")) || process.argv.includes("--force")) fs.writeFileSync(path.join(dir, "plan.json"), JSON.stringify(plan, null, 1));
for (const r of plan.rows) console.log(`${String(r.id).padStart(2)} ${r.start.toFixed(1).padStart(5)}–${r.end.toFixed(1).padStart(5)}  ${r.scene.padEnd(13)} ${r.category.padEnd(7)} ${r.text}`);
console.log("mix:", Object.entries(share).map(([k, v]) => `${k} ${Math.round((v / total) * 100)}%`).join(" · "));
