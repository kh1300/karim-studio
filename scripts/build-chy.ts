// Build "karim chy" (p_SnR29j20) from its approved plan.json (2026-10-16), after the 1.1× speed-up (scripts/speed.ts).
// Visuals only (the sound pass is a separate step). Keeps Karim's own caption fixes from the planning page.
// Karim: no real names and no restaurant photos -> every business on screen is invented and drawn with icons.
//   npx tsx scripts/build-chy.ts [projectId]
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { outputWords } from "../src/lib/auto";
import { addFollow, smoothFaces } from "../src/lib/motion";
import { newId } from "../src/lib/ops";
import type { Project } from "../src/lib/types";
import { BASE, PROJECTS, STYLE } from "../server/paths";

const ID = process.argv[2] ?? "p_SnR29j20";
const dir = path.join(PROJECTS, ID);
const style = JSON.parse(fs.readFileSync(path.join(STYLE, "style.json"), "utf8"));
let p: Project = (await (await fetch(`${BASE}/api/projects/${ID}`)).json()).project;
// re-runnable: start from the newest version that is not a build or sound step (Karim's captions + cuts, no scenes)
const hist = JSON.parse(fs.readFileSync(path.join(dir, "history.json"), "utf8")) as { stack: { file: string; label: string }[]; index: number };
const GENERATED = /^(Build from plan|Sound pass|SFX |Quality fixes|Face light|4K master)/;
const base = hist.stack.slice(0, hist.index + 1).reverse().find((e) => !GENERATED.test(e.label));
const live = p;
if (base && base !== hist.stack[hist.index]) p = { ...JSON.parse(fs.readFileSync(path.join(dir, "versions", base.file), "utf8")), id: ID };
// settings made after the build stay (4K master, face light)
p = { ...p, source: live.source, faceLight: live.faceLight };
const faces = smoothFaces(JSON.parse(fs.readFileSync(path.join(dir, "faces.json"), "utf8")));
const words = outputWords(p, JSON.parse(fs.readFileSync(path.join(dir, "transcript.json"), "utf8")));
const W = (i: number) => words.find((w) => w.i === i)!;
const at = (i: number) => W(i).start;
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const BLUE = style.keywordLine.colors.brand, YELLOW = style.keywordLine.colors.default;
const total = Math.max(...p.tracks.video.map((c) => c.end));
const CTA_WORD = "GOOGLE";            // what Karim says at "اكتب … في COMMENT" (kept on the planning page)

// ---- keyword lines (plan rows 1 and 12). A Latin word that is its own caption shows only as the keyword line
//      under the caption before it, which is extended over its time (same rule as min8ir).
const capAt = (i: number) => p.tracks.captions.findIndex((c) => Math.abs(c.start - at(i)) < 0.06);
function keyword(i: number, text: string, color: string, own: boolean) {
  const k = capAt(i);
  if (k < 0) throw new Error(`no caption at word ${i}`);
  if (own && k > 0) {
    const prev = p.tracks.captions[k - 1];
    prev.end = p.tracks.captions[k].end;
    prev.props.keywordLine = { text, color };
    p.tracks.captions.splice(k, 1);
  } else p.tracks.captions[k].props.keywordLine = { text, color };
}
for (const c of p.tracks.captions) delete c.props.keywordLine;
// Karim's script line (plan row 8) says فرد بلاصة
for (const c of p.tracks.captions) if (c.props.text === "يكونو في بلاصة") { c.props.text = "يكونو فرد بلاصة"; c.props.words = c.props.words.map((w, k) => ({ ...w, text: c.props.text.split(" ")[k] ?? w.text })); }
keyword(4, "SITE WEB", BLUE, true);          // hook promise (SITE)
keyword(58, "CLIENTS", YELLOW, false);       // "تدخل أكثر كليونات"

// ---- zooms: 100/115 % per sentence, follow the face; hook settles 130 → 115 %; punches on the two key moments ----
const SENTENCES = [6, 7, 12, 17, 23, 24, 29, 36, 37, 43, 55, 61, 67];
const faceAt = (t: number) => faces.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a), faces[0]);
const starts = [1.5, ...SENTENCES.map(at).filter((t) => t > 1.5)];
p.tracks.zoom = starts.map((t, k) => {
  const end = starts[k + 1] ?? total, f = faceAt((t + end) / 2);
  return { id: newId("zo"), start: r3(t), end: r3(end), props: { scale: k % 2 ? style.zoom.alt : style.zoom.base, ax: f.x, ay: f.y } };
});
const f0 = faces[0] ?? { x: 0.5, y: 0.3 };
p.tracks.zoom.unshift({ id: newId("zo"), start: 0, end: 1.5, props: { scale: style.hook.punchSettle, settle: style.hook.punchZoom, ax: f0.x, ay: f0.y } });
for (const i of [26, 60]) {                  // "ما عادش يكفي", "كليونات"
  const f = faceAt(at(i));
  p.tracks.zoom.push({ id: newId("zo"), start: r3(at(i)), end: r3(at(i) + 0.8), props: { scale: style.zoom.punch, punch: true, ax: f.x, ay: f.y } });
}
p.tracks.zoom.sort((a, b) => a.start - b.start);
p = addFollow(p, faces);

// ---- scenes (plan rows) ----
const broll = (start: number, end: number, props: Record<string, unknown>) =>
  p.tracks.broll.push({ id: newId("br"), start: r3(start), end: r3(end), props: { text: "", layout: "full", ...props } as never });
p.tracks.broll = [];
const chapter = (i: number, n: string) => broll(at(i) - 0.05, at(i + 1) - 0.05, { type: "chapter", text: n, y: 0.5 });
chapter(6, "1"); chapter(23, "2"); chapter(36, "3");                                                          // rows 2, 6, 9

const s3 = at(7);                                                                                              // row 3
broll(s3, at(12) - 0.05, { type: "ui", ui: "search", text: "café autour de moi", uiItems: [
  { emoji: "coffee", label: "Café Lumière", sub: "4.9 (120) · Ouvert", at: at(9) - s3 },
  { emoji: "coffee", label: "Coffee Lab", sub: "4.7 (86) · Ouvert", at: at(11) - s3 },
] });
const s5 = at(17) - 0.1;                                                                                       // row 5
broll(s5, Math.min(W(22).end + 0.15, at(23) - 0.1), { type: "lost", layout: "half", text: "Site introuvable", url: "ton-cafe.tn", subtitle: "Café d'en face", textAt: at(21) - s5 });
broll(at(24), at(29) - 0.1, { type: "ui", ui: "insta", text: "ton.cafe", subtitle: "☕ Café · Sousse" });     // row 7
const s8 = at(29) - 0.05;                                                                                       // row 8
broll(s8, at(36) - 0.1, { type: "trio", layout: "half", text: "UN SEUL SITE", textAt: at(33) - s8, items: [
  { emoji: "menu", label: "Menu", at: at(30) - s8 }, { emoji: "clock", label: "Horaires", at: at(31) - s8 }, { emoji: "maps", label: "Adresse", at: at(32) - s8 },
] });
broll(at(37), W(42).end + 0.1, { type: "devices", phoneVideo: `${BASE}/assets/screens/coffee_phone.mp4`,          // row 10
  desktopVideo: `${BASE}/assets/screens/coffee_desktop.mp4`, chip: "GAIN DE TEMPS", chipIcon: "clock" });
const s11 = at(45) - 0.1;                                                                                            // row 11
broll(s11, at(51) - 0.05, { type: "ui", ui: "list", uiItems: [
  { emoji: "menu", label: "Menu", at: at(45) - s11 }, { emoji: "clock", label: "Horaires", at: at(45) - s11 + 0.35 }, { emoji: "maps", label: "Adresse", at: at(45) - s11 + 0.7 },
] });
broll(at(51) - 0.05, at(55) + 0.4, { type: "ui", ui: "maps", text: "Ton café", subtitle: "★ 4.8 · Ouvert · Ferme à 22:00" });
broll(at(63), at(67) - 0.05, { type: "ui", ui: "comment", text: CTA_WORD });                                  // row 14
broll(at(67), at(67) + 1.5, { type: "endcard", url: "newwebai.app", handle: "@klifi.karim", cta: `Comment ${CTA_WORD} 👇` }); // row 15

// ---- icons: glossy blue, under the keyword line, inside the safe zone ----
p.tracks.icons = [
  { id: newId("ic"), start: r3(at(4)), end: r3(at(6) - 0.05), props: { name: "website", y: 0.765, size: 0.25 } },  // hook promise
  { id: newId("ic"), start: r3(at(60)), end: r3(at(61)), props: { name: "clients", y: 0.765, size: 0.25 } },      // كليونات
];
p.tracks.effects = [];
p.watermark = "";
p.look = "natural";
p.captionTemplate = "latin";

const put = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project: p, label: "Build from plan (visuals)", changed: [] }) });
const end = Math.max(total, ...p.tracks.broll.map((b) => b.end));
console.log(put.status, `captions ${p.tracks.captions.length} · zooms ${p.tracks.zoom.length} · scenes ${p.tracks.broll.length} · icons ${p.tracks.icons.length} · ${end.toFixed(2)} s`);
for (const b of p.tracks.broll) console.log(`  ${b.start.toFixed(2)}–${b.end.toFixed(2)} ${b.props.type}${b.props.ui ? "/" + b.props.ui : ""} ${b.props.text}`);
