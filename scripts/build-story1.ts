// story_1 (Karim's intro reel, filmed 2026-09-28, never edited before): style 1 edit built by Claude on 2026-11-02.
// The darija text below is Claude's reconstruction (Whisper was garbled; a French pass gave the meaning):
// Karim must check it on the plan page before posting. No real business names; the site shown is his own coffee demo.
//   npx tsx scripts/build-story1.ts
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { cutRange, newId } from "../src/lib/ops";
import { addFollow, smoothFaces } from "../src/lib/motion";
import type { CaptionProps, Item, Project, Word } from "../src/lib/types";
import { BASE, PROJECTS, STYLE } from "../server/paths";

const ID = "p_-6CPo2mr";
const dir = path.join(PROJECTS, ID);
const style = JSON.parse(fs.readFileSync(path.join(STYLE, "style.json"), "utf8"));
const BLUE = style.keywordLine.colors.brand, YELLOW = style.keywordLine.colors.default;
const r3 = (x: number) => Math.round(x * 1000) / 1000;
let p: Project = (await (await fetch(`${BASE}/api/projects/${ID}`)).json()).project;
const SRC_END = Math.min(p.source!.duration - 0.05, 23.0);
p.name = "story_1";
p.tracks = { video: [{ id: newId("vi"), start: 0, end: SRC_END, props: { in: 0, out: SRC_END } }], zoom: [], captions: [], icons: [], broll: [], sfx: [], effects: [] };

// ---- captions (SOURCE seconds; one clip from 0, so output = source until the cuts) ----
// [start, end, text, keyword line?]  Latin words: own chunk in UPPERCASE, or the keyword line under the chunk before.
type Row = [number, number, string, ([string, string] | null)?];
const ROWS: Row[] = [
  [0.05, 0.70, "كان"], [0.70, 1.29, "ÉTUDIANT"], [1.29, 1.69, "ولا عندك"], [1.69, 2.15, "BUSINESS"], [2.15, 2.59, "ولا مغروم"],
  [2.59, 3.15, "بالـ", ["AI", BLUE]],
  [3.89, 4.57, "الفيديو هذا"], [4.57, 5.30, "للي ما يعرفنيش"],
  [5.30, 5.90, "أنا كريم"], [5.90, 6.50, "ÉTUDIANT"], [6.50, 7.30, "مغروم بالـ", ["AI", BLUE]],
  [7.50, 8.40, "في الفترة الأخيرة"], [8.40, 9.45, "أسّست أول", ["AGENCE", BLUE]], [9.45, 10.25, "في تونس تعمل"],
  [10.25, 11.10, "LES SITES", ["بالـ AI", BLUE]],
  [11.20, 12.30, "كي نقول", ["SITE WEB", BLUE]], [12.60, 13.30, "مش هكا"], [13.40, 14.00, "ولا هكا"], [14.50, 15.15, "نقصد هكا"],
  [15.80, 16.60, "إذا تحب تعرف"], [16.60, 17.60, "كيفاش بنيت", ["AGENCE", BLUE]], [18.00, 18.70, "وكيفاش لانسيتها"],
  [19.40, 20.40, "أعمل", ["FOLLOW", YELLOW]], [20.80, 21.45, "خلّي", ["COMMENT", YELLOW]], [22.00, 22.85, "واستنى الفيديو الجاي"],
];
p.tracks.captions = ROWS.map(([a, b, text, kl]): Item<CaptionProps> => {
  const parts = text.split(/\s+/);
  const words: Word[] = parts.map((t, k) => ({ text: t, start: r3(a + ((b - a) * k) / parts.length), end: r3(a + ((b - a) * (k + 1)) / parts.length) }));
  const lat = !/[؀-ۿ]/.test(text);
  return { id: newId("ca"), start: a, end: b, props: { text, words, lang: lat ? "lat" : "ar", ...(kl ? { keywordLine: { text: kl[0], color: kl[1], at: r3(b - 0.25) } } : {}) } };
});
// extend each caption to the next one (no blank frames)
p.tracks.captions.forEach((c, i, all) => { const n = all[i + 1]; if (n && n.start - c.end < 0.8) c.end = n.start; });

// ---- cut the long pauses (output seconds; from the end so earlier times stay valid) ----
for (const [a, b] of [[21.5, 21.95], [18.75, 19.3], [15.2, 15.75], [3.2, 3.85]] as [number, number][]) p = cutRange(p, a, b);
const T = (src: number) => src - [[3.2, 3.85], [15.2, 15.75], [18.75, 19.3], [21.5, 21.95]].reduce((d, [a, b]) => (src > b ? d + (b - a) : d), 0);
const total = Math.max(...p.tracks.video.map((c) => c.end));

// ---- zooms: hook 145 → 115 %, 100/115 % per sentence on the face, punches on the key words ----
const faces = smoothFaces(JSON.parse(fs.readFileSync(path.join(dir, "faces.json"), "utf8")));
const faceAt = (t: number) => faces.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a), faces[0]);
const starts = [1.5, T(3.89), T(5.30), T(7.50), T(11.20), T(15.80), T(19.40)];
p.tracks.zoom = starts.map((t, k) => { const end = starts[k + 1] ?? total, f = faceAt((t + end) / 2); return { id: newId("zo"), start: r3(t), end: r3(end), props: { scale: k % 2 ? style.zoom.alt : style.zoom.base, ax: f.x, ay: f.y } }; });
const f0 = faces[0] ?? { x: 0.5, y: 0.3 };
p.tracks.zoom.unshift({ id: newId("zo"), start: 0, end: 1.5, props: { scale: style.hook.punchSettle, settle: 1.45, ax: f0.x, ay: f0.y } });
const punch = (t: number, scale = 1.25, len = 0.6) => { const f = faceAt(t); p.tracks.zoom.push({ id: newId("zo"), start: r3(t), end: r3(Math.min(total, t + len)), props: { scale, punch: true, ease: "expo", ax: f.x, ay: f.y } }); };
punch(T(2.85));            // AI
punch(T(9.1), 1.3);        // AGENCE
punch(T(16.9));            // كيفاش بنيت
punch(T(19.9), 1.25);      // FOLLOW
p.tracks.zoom.sort((a, b) => a.start - b.start);
p = addFollow(p, faces);

// ---- scenes ----
const broll = (start: number, end: number, props: Record<string, unknown>) => p.tracks.broll.push({ id: newId("br"), start: r3(start), end: r3(end), props: { text: "", layout: "full", ...props } as never });
// hook: who is it for, as chips (student / business / AI)
broll(T(0.6), T(3.15), { type: "chips", y: 0.75, items: [{ emoji: "🎓", label: "Étudiant", at: 0.1 }, { emoji: "💼", label: "Business", at: T(1.69) - T(0.6) }, { emoji: "🤖", label: "AI", at: T(2.59) - T(0.6) }] });
// name card
broll(T(5.30), T(7.30), { type: "card", text: "Karim Klifi", subtitle: "Étudiant · fondateur newwebai", emoji: "🌐", y: 0.71 });
// "مش هكا، ولا هكا": two crossed-out kinds of "site"; "نقصد هكا": his own demo site full screen
broll(T(12.55), T(13.35), { type: "ui", ui: "card", text: "Page Facebook", subtitle: "مش هكا ❌", emoji: "📘" });
broll(T(13.35), T(14.40), { type: "ui", ui: "card", text: "Template ممل", subtitle: "ولا هكا ❌", emoji: "📄" });
broll(T(14.45), T(15.7), { type: "devices", desktopVideo: `${BASE}/assets/screens/coffee_desktop.mp4`, phoneVideo: `${BASE}/assets/screens/coffee_phone.mp4` });
// "كيفاش بنيت agence": motion cutaway (style 1 pro motion graphics)
broll(T(16.55), T(18.0), { type: "vlevel", text: "newwebai", count: 1, subtitle: "agence web · AI" });
// CTA icon
p.tracks.icons = [{ id: newId("ic"), start: r3(T(19.4)), end: r3(total), props: { name: "instagram", y: 0.765, size: 0.25 } }];
// whips at scene changes
const whip = (t: number, amount = 0.3, len = 0.3) => p.tracks.effects.push({ id: newId("ef"), start: r3(Math.max(0, t - len / 2)), end: r3(t + len / 2), props: { type: "whip", amount } });
whip(T(12.55)); whip(T(14.45), 0.4); whip(T(15.7)); whip(T(16.55), 0.35); whip(T(18.0));

// ---- sound (no music): hook hit, pops on chips, whooshes on scenes, riser + hit on the reveal, click on FOLLOW ----
const sfx = (t: number, name: string, volume = 1) => p.tracks.sfx.push({ id: newId("sf"), start: r3(t), end: r3(t + 1.2), props: { name, volume } });
sfx(0, "whoosh_short_01"); sfx(0.02, "hit_heavy_01", 0.8);
sfx(T(0.7), "pop_01"); sfx(T(1.69), "pop_02"); sfx(T(2.59), "pop_01"); sfx(T(2.85), "hit_bass_01", 0.7);
sfx(T(5.30), "ui_click_01"); sfx(T(9.1), "hit_bass_01", 0.7);
sfx(T(12.55), "whoosh_short_01"); sfx(T(12.6), "ui_fail_01", 0.7); sfx(T(13.35), "whoosh_short_01"); sfx(T(13.4), "ui_fail_01", 0.7);
sfx(T(14.0), "riser_bass_01", 0.7); sfx(T(14.45), "whoosh_med_01"); sfx(T(14.5), "hit_bass_01");
sfx(T(16.55), "whoosh_rise_01"); sfx(T(16.75), "ui_success_01");
sfx(T(19.9), "ui_click_01"); sfx(T(20.8), "pop_01");
p.tracks.sfx.sort((a, b) => a.start - b.start);

p.watermark = ""; p.look = "natural"; p.captionTemplate = "latin"; p.faceLight = 0.8; p.layout = "full";
const put = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project: p, label: "Build story_1 (style 1, Claude)", changed: [] }) });
console.log(put.status, `captions ${p.tracks.captions.length} · zooms ${p.tracks.zoom.length} · scenes ${p.tracks.broll.length} · sfx ${p.tracks.sfx.length} · ${total.toFixed(2)} s`);
