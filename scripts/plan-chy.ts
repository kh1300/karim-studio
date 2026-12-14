// "karim chy" (p_SnR29j20), 2026-10-16: clean caption chunks + the suggested plan, so Karim can fix both on the planning page.
// Caption text = my best darija reading of Whisper; the unsure words are kept as Whisper heard them (Karim fixes them).
// New caption ids, so nothing here is learned as one of Karim's darija fixes.
//   npx tsx scripts/plan-chy.ts [projectId] [--force]
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { outputWords } from "../src/lib/auto";
import { newId } from "../src/lib/ops";
import type { Project } from "../src/lib/types";
import { BASE, PROJECTS } from "../server/paths";

const ID = process.argv[2]?.startsWith("p_") ? process.argv[2] : "p_SnR29j20";
const dir = path.join(PROJECTS, ID);
const p: Project = (await (await fetch(`${BASE}/api/projects/${ID}`)).json()).project;
const words = outputWords(p, JSON.parse(fs.readFileSync(path.join(dir, "transcript.json"), "utf8")));
const W = (i: number) => words.find((w) => w.i === i)!;
const r3 = (x: number) => Math.round(x * 1000) / 1000;

// ---- captions: [first word, last word, text]. Latin words in their own chunk. The numbers 1/2/3 are chapter circles, not captions.
const chunks: [number, number, string][] = [
  [0, 1, "ثلاثة حاجات"], [2, 3, "عليك يزمج"], [4, 4, "SITE"], [5, 5, "البروجام"],
  [7, 8, "في 2026"], [9, 10, "الكليون يدخلو"], [11, 11, "GOOGLE"],
  [12, 14, "قبل ما يمشي"], [15, 16, "لأي بلاصة"],
  [17, 19, "وكان ما عندكش"], [20, 20, "SITE"], [21, 22, "يمشي لغيرك"],
  [24, 24, "INSTAGRAM"], [25, 25, "وحدو"], [26, 28, "ما عادش كافي"],
  [29, 29, "يلزم"], [30, 30, "MENU"], [31, 31, "والوقت"], [32, 32, "ADRESSE"], [33, 35, "يكونو في بلاصة"],
  [37, 37, "SITE"], [38, 39, "يدخّل الكليون"], [40, 42, "يربح برشة وقت"],
  [43, 43, "يدخل"], [44, 44, "SITE"], [45, 47, "يلقى فيه كل شي"], [48, 50, "خير ما يبقى"], [51, 52, "يدور في"], [53, 54, "GOOGLE MAPS"],
  [55, 57, "مالا كان تحب"], [58, 60, "تدخل أكثر كليونات"],
  [61, 61, "أعمل"], [62, 62, "FOLLOW"], [63, 63, "اكتب"], [64, 64, "GOOGLE"], [65, 65, "في"], [66, 66, "COMMENT"],
  [67, 69, "واستنى الفيديو الجاي"],
];
p.tracks.captions = chunks.map(([a, b, text]) => {
  const ws = words.filter((w) => w.i >= a && w.i <= b);
  const parts = text.split(" ");
  // keep each spoken word's timing; when my text has a different word count, spread it over the chunk
  const timed = parts.length === ws.length ? ws.map((w, k) => ({ text: parts[k], start: r3(w.start), end: r3(w.end) }))
    : parts.map((t, k) => ({ text: t, start: r3(ws[0].start + (k * (ws.at(-1)!.end - ws[0].start)) / parts.length), end: r3(ws[0].start + ((k + 1) * (ws.at(-1)!.end - ws[0].start)) / parts.length) }));
  return { id: newId("ca"), start: r3(ws[0].start), end: r3(W(b + 1)?.start ?? ws.at(-1)!.end), props: { text, words: timed, lang: /[؀-ۿ]/.test(text) ? "ar" : "lat" } };
});
// a caption never runs into a chapter circle
for (const c of p.tracks.captions) for (const i of [6, 23, 36]) if (c.start < W(i).start && c.end > W(i).start) c.end = r3(W(i).start);

const put = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project: p, label: "Captions: clean chunks (for the plan)", changed: [] }) });
console.log(put.status, `captions ${p.tracks.captions.length}`);

// ---- plan ----
const span = (a: number, b: number) => ({ start: +W(a).start.toFixed(2), end: +W(b).end.toFixed(2),
  text: p.tracks.captions.filter((c) => c.start >= W(a).start - 0.01 && c.start <= W(b).start + 0.01).map((c) => c.props.text).join(" ") || W(a).text.replace(".", "") });
type Row = { words: [number, number]; scene: string; category: string; describe: string; keyword?: string; keywordColor?: string; icon?: string; sfx?: string };
const rows: Row[] = [
  { words: [0, 5], scene: "Captions", category: "text", describe: "HOOK. Face only, punch zoom 130→115 % in 0.3 s, whoosh + hit. Keyword line SITE WEB (blue) + glossy blue website icon on 'SITE'.", keyword: "SITE WEB", keywordColor: "#2F6BFF", icon: "website", sfx: "whoosh_med_01 + hit_heavy_01" },
  { words: [6, 6], scene: "Captions", category: "text", describe: "Chapter circle 1 (glossy blue, pops in above the captions), 115 % zoom.", sfx: "pop_02" },
  { words: [7, 11], scene: "Captions + UI", category: "graphic", describe: "Google search card types 'café Sousse' while you say 2026 / GOOGLE. You darkened 40 % + blur 12 px, card at 66 %, captions at 49 %.", sfx: "typing_01" },
  { words: [12, 16], scene: "Captions", category: "text", describe: "Normal captions, 100 % zoom (new sentence)." },
  { words: [17, 22], scene: "Half screen", category: "graphic", describe: "Top 40 %: your result 'Site introuvable' (page not available) on 'ما عندكش SITE', then the click goes to a competitor's card on 'لغيرك'. Video slides down 20 %.", sfx: "ui_fail_01 + swipe_01" },
  { words: [23, 23], scene: "Captions", category: "text", describe: "Chapter circle 2.", sfx: "pop_02" },
  { words: [24, 28], scene: "Captions", category: "object", describe: "Keyword line INSTAGRAM (yellow) + glossy blue Instagram icon; 130 % punch on 'ما عادش كافي'.", keyword: "INSTAGRAM", keywordColor: "#FFD600", icon: "instagram", sfx: "pop_01" },
  { words: [29, 35], scene: "Half screen", category: "object", describe: "Top 40 %: three glossy tiles, each on its word: menu (MENU) · hours (والوقت) · Maps pin (ADRESSE), then they join into one card 'newwebai.app' on 'بلاصة'.", sfx: "pop_01 / ui_click_01 / pop_01" },
  { words: [36, 36], scene: "Captions", category: "text", describe: "Chapter circle 3.", sfx: "pop_02" },
  { words: [37, 42], scene: "Full screen", category: "object", describe: "WOW: your coffee template on a phone + a laptop (assets/screens/coffee_*.mp4), light background + grid, slow push 100→106 %, data chip ⏱️ on 'برشة وقت'.", sfx: "riser_bass_01 → hit_bass_01" },
  { words: [43, 54], scene: "Captions + UI", category: "graphic", describe: "Glass card: everything on the site (menu · horaires · adresse) → on 'GOOGLE MAPS' a Maps card with the pin. Captions at 49 %.", sfx: "ui_click_01 + notification_01" },
  { words: [55, 60], scene: "Captions", category: "object", describe: "PROMISE: keyword line CLIENTS (yellow) + glossy blue clients icon, 130 % punch on كليونات.", keyword: "CLIENTS", keywordColor: "#FFD600", icon: "clients", sfx: "cash_01" },
  { words: [61, 62], scene: "Captions", category: "text", describe: "FOLLOW in its own chunk, 115 % zoom.", sfx: "ui_click_01" },
  { words: [63, 66], scene: "Captions + UI", category: "object", describe: "CTA: an Instagram comment box types the word (SITE?) with a cursor click. Check the word you say: Whisper heard GOOGLE.", sfx: "typing_01 + click_mech_01" },
  { words: [67, 69], scene: "Full screen", category: "text", describe: "END CARD 1.5 s (from your prompt): blurred last frame + 'NewWeb AI' · newwebai.app · @klifi.karim · 'Comment SITE 👇'. No sound on the last word.", sfx: "ui_ding_01 at the card start only" },
];

const plan = {
  project: ID,
  savedAt: new Date().toISOString(),
  style: { accent: "#FFD600", brand: "#2F6BFF", font: "Cairo Black", latinFont: "Montserrat Black", specialWordFont: "none", textColor: "#FFFFFF", activeWord: "#FFD600" },
  rows: rows.map((r, k) => ({ id: k + 1, ...span(r.words[0], r.words[1]), ...r })),
  assets: [
    { name: "Coffee template, phone + desktop recordings", path: "assets/screens/coffee_phone.mp4 + coffee_desktop.mp4", have: true },
    { name: "Glossy blue icons: website, Instagram, clients, menu, maps", path: "built by the studio", have: true },
    { name: "New scenes I build: chapter circles, Google search card, 'site introuvable', comment box, end card", path: "built by the studio (next step)", have: true },
    { name: "Optional: a screenshot of your real Instagram profile (row 7)", path: "D:/KarimStudio/projects/p_SnR29j20/assets", have: false },
    { name: "Optional: a real client's Google Maps listing (row 11)", path: "D:/KarimStudio/projects/p_SnR29j20/assets", have: false },
  ],
};
const total = Math.max(...p.tracks.video.map((c) => c.end));
const share: Record<string, number> = {};
for (const r of plan.rows) share[r.scene] = (share[r.scene] ?? 0) + (r.end - r.start);
fs.writeFileSync(path.join(dir, "plan.suggested.json"), JSON.stringify(plan, null, 1));
if (!fs.existsSync(path.join(dir, "plan.json")) || process.argv.includes("--force")) fs.writeFileSync(path.join(dir, "plan.json"), JSON.stringify(plan, null, 1));
for (const r of plan.rows) console.log(`${String(r.id).padStart(2)} ${r.start.toFixed(1).padStart(5)}–${r.end.toFixed(1).padStart(5)}  ${r.scene.padEnd(13)} ${r.category.padEnd(7)} ${r.text}`);
console.log("mix:", Object.entries(share).map(([k, v]) => `${k} ${Math.round((v / total) * 100)}%`).join(" · "));
