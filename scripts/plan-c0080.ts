// C0080 referral reel (p_rbIcibkz), 2026-10-26: clean caption chunks (Karim's script) + the suggested plan for the planning page.
// Script fixed by Karim's brief: the number is 30 % (Whisper heard 32).
//   npx tsx scripts/plan-c0080.ts [projectId] [--force]
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { outputWords } from "../src/lib/auto";
import { newId } from "../src/lib/ops";
import type { Project } from "../src/lib/types";
import { BASE, PROJECTS } from "../server/paths";

const ID = process.argv[2]?.startsWith("p_") ? process.argv[2] : "p_rbIcibkz";
const dir = path.join(PROJECTS, ID);
const p: Project = (await (await fetch(`${BASE}/api/projects/${ID}`)).json()).project;
const words = outputWords(p, JSON.parse(fs.readFileSync(path.join(dir, "transcript.json"), "utf8")));
const W = (i: number) => words.find((w) => w.i === i)!;
const r3 = (x: number) => Math.round(x * 1000) / 1000;

// ---- captions: [first word, last word, text]. 1–3 words, Latin words in their own chunk.
const chunks: [number, number, string][] = [
  [0, 0, "مليون"], [1, 2, "ولا زوز"], [3, 4, "ولا حتى"], [5, 6, "3 ملايين"], [7, 8, "تنجم تدخلهم"], [9, 10, "بطريقة ساهلة"],
  [11, 12, "أنا كريم"], [13, 13, "وعندي"], [14, 15, "AGENCE"], [16, 16, "نعملو"], [17, 19, "SITES WEB"], [20, 20, "PROFESSIONNELS"], [21, 21, "IA"],
  [22, 25, "إذا كنت تعرف"], [26, 26, "CAFÉ"], [27, 27, "ولا"], [28, 28, "RESTO"], [29, 29, "ولا"], [30, 30, "GYM"],
  [31, 32, "ولا أي"], [33, 33, "BUSINESS"], [34, 34, "يستحق"], [35, 36, "SITE WEB"],
  [37, 38, "ما عليك كان"], [39, 40, "تخليهم يكونتاكتيونا"], [41, 41, "وتاخو"], [42, 42, "COMMISSION"],
  [43, 44, "على كل"], [45, 45, "CLIENT"], [46, 46, "تجيبو"], [47, 48, "30%"], [49, 52, "من سوم الخدمة"],
  [53, 53, "أعمل"], [54, 54, "FOLLOW"], [55, 55, "واكتب"], [56, 57, "في الكومنت"], [58, 60, "باش نبعثلك"], [61, 62, "كيفاش تبدا"], [63, 64, "من اليوم"],
];
p.tracks.captions = chunks.map(([a, b, text]) => {
  const ws = words.filter((w) => w.i >= a && w.i <= b);
  const parts = text.split(" ");
  // keep each spoken word's timing; when my text has a different word count, spread it over the chunk
  const timed = parts.length === ws.length ? ws.map((w, k) => ({ text: parts[k], start: r3(w.start), end: r3(w.end) }))
    : parts.map((t, k) => ({ text: t, start: r3(ws[0].start + (k * (ws.at(-1)!.end - ws[0].start)) / parts.length), end: r3(ws[0].start + ((k + 1) * (ws.at(-1)!.end - ws[0].start)) / parts.length) }));
  return { id: newId("ca"), start: r3(ws[0].start), end: r3(W(b + 1)?.start ?? ws.at(-1)!.end), props: { text, words: timed, lang: /[؀-ۿ]/.test(text) ? "ar" : "lat" } };
});

const put = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project: p, label: "Captions: clean chunks (for the plan)", changed: [] }) });
console.log(put.status, `captions ${p.tracks.captions.length}`);

// ---- plan ----
const span = (a: number, b: number) => ({ start: +W(a).start.toFixed(2), end: +(W(b + 1)?.start ?? W(b).end).toFixed(2),
  text: p.tracks.captions.filter((c) => c.start >= W(a).start - 0.01 && c.start <= W(b).start + 0.01).map((c) => c.props.text).join(" ") });
type Row = { words: [number, number]; scene: string; category: string; describe: string; keyword?: string; keywordColor?: string; icon?: string; sfx?: string };
const rows: Row[] = [
  { words: [0, 2], scene: "Captions", category: "text", describe: "HOOK. Face only, punch zoom 130→115 % in 0.3 s. Data chips pop on each number: '1 000 DT' on مليون, '2 000 DT' on زوز (beside the keyword line, never on the face).", sfx: "whoosh_med_01 + hit_heavy_01, pop_01 per chip" },
  { words: [3, 10], scene: "Half screen", category: "object", describe: "Top 40 % (dark + glow): glossy blue 3D money bag + counter 0 → 3 000 DT that lands on '3 ملايين'. Video slides down 20 %. Keyword line تدخلهم (yellow) = promise word.", keyword: "تدخلهم", keywordColor: "#FFD600", icon: "money", sfx: "click_metal_01 ticks on the counter + cash_01 when it lands" },
  { words: [11, 16], scene: "Captions", category: "person", describe: "Name card 'Karim Klifi · newwebai.app' under the chin on 'أنا كريم'; keyword line AGENCE (blue). 100 % zoom (new sentence).", keyword: "AGENCE", keywordColor: "#2F6BFF", sfx: "swipe_01 on the name card" },
  { words: [17, 21], scene: "Full screen", category: "object", describe: "WOW reveal 2 s: laptop + phone with your real VIP Gym site scrolling (fbv_vipgymsousse recordings), dark + blue glow, slow push 100→106 %. Keyword line SITE WEB (blue), then IA (blue) on 'بالـ IA'.", keyword: "SITE WEB · IA", keywordColor: "#2F6BFF", sfx: "whoosh_long_01 into the reveal + hit_bass_01" },
  { words: [22, 30], scene: "Captions + UI", category: "graphic", describe: "Chapter circle 1 fills. Glass cards pop ON each word with glossy blue icons: ☕ CAFÉ · 🍽️ RESTO · 🏋️ GYM (no real business names or photos). You darkened 40 % + blur 12 px, cards at 66 %, captions at 49 %. Keyword lines CAFÉ / RESTO / GYM (yellow).", keyword: "CAFÉ / RESTO / GYM", keywordColor: "#FFD600", sfx: "ui_success_01 on the circle, pop_01 per card" },
  { words: [31, 36], scene: "Captions", category: "text", describe: "Back to the face, 115 % zoom. Keyword line BUSINESS (yellow), then SITE WEB (blue) on 'يستحق SITE WEB'.", keyword: "SITE WEB", keywordColor: "#2F6BFF" },
  { words: [37, 40], scene: "Captions + UI", category: "graphic", describe: "Chapter circle 2 fills. WhatsApp DM bubble in the lower card: 'Salem, 3andi client y7eb site web 👋' (typed, then delivered ✓✓). Background darkened 40 % + blur.", sfx: "ui_success_01 + notification_01" },
  { words: [41, 46], scene: "Captions", category: "text", describe: "Keyword line COMMISSION (yellow), 130 % punch on COMMISSION (the only punch in this stretch).", keyword: "COMMISSION", keywordColor: "#FFD600", sfx: "hit_heavy_01 on the punch" },
  { words: [47, 52], scene: "Half screen", category: "graphic", describe: "Chapter circle 3 fills. Top 40 % (dark + glow): big data chip '30%' (blue) + small line 'على كل client' + progress ring 0 → 30 %. Video slides down 20 %.", keyword: "30%", keywordColor: "#2F6BFF", sfx: "ui_success_01 + riser_metal_01 under the ring" },
  { words: [53, 64], scene: "Captions", category: "object", describe: "CTA: FOLLOW in its own chunk, then keyword line SITE (blue) under 'في الكومنت' + 3D Instagram icon, no handle. 100/115 % zooms. NO sound on the last word.", keyword: "SITE", keywordColor: "#2F6BFF", icon: "instagram", sfx: "ui_click_01 on FOLLOW only" },
];

const plan = {
  project: ID,
  savedAt: new Date().toISOString(),
  style: { accent: "#FFD600", brand: "#2F6BFF", font: "Cairo Black", latinFont: "Montserrat Black", specialWordFont: "none", textColor: "#FFFFFF", activeWord: "#FFD600" },
  rows: rows.map((r, k) => ({ id: k + 1, ...span(r.words[0], r.words[1]), ...r })),
  postCaption: "",
  assets: [
    { name: "VIP Gym site, desktop scroll recording", path: "~/.claude/instagram/images/sites/fbv_vipgymsousse_desktop_scroll.mp4", have: true },
    { name: "VIP Gym site, phone scroll recording", path: "I record it with scripts/siterec.ts --phone", have: false },
    { name: "Glossy blue icons: money bag, café, resto, gym, business, Instagram", path: "built by the studio", have: true },
    { name: "Scenes: data chips, money counter, name card, chapter circles, glass cards, WhatsApp bubble, 30% ring", path: "built by the studio (next step)", have: true },
  ],
};
const total = Math.max(...p.tracks.video.map((c) => c.end));
const share: Record<string, number> = {};
for (const r of plan.rows) share[r.scene] = (share[r.scene] ?? 0) + (r.end - r.start);
fs.writeFileSync(path.join(dir, "plan.suggested.json"), JSON.stringify(plan, null, 1));
if (!fs.existsSync(path.join(dir, "plan.json")) || process.argv.includes("--force")) fs.writeFileSync(path.join(dir, "plan.json"), JSON.stringify(plan, null, 1));
for (const r of plan.rows) console.log(`${String(r.id).padStart(2)} ${r.start.toFixed(1).padStart(5)}–${r.end.toFixed(1).padStart(5)}  ${r.scene.padEnd(13)} ${r.category.padEnd(7)} ${r.text}`);
console.log("mix:", Object.entries(share).map(([k, v]) => `${k} ${Math.round((v / total) * 100)}%`).join(" · "));
