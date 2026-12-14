// Build the C0080 referral reel (p_rbIcibkz) from its approved plan.json (2026-10-26). Visuals only (sound = sound-c0080.ts).
// Karim: no real business names or photos (icons only); the only site shown is his own VIP Gym demo; the number is 30 %.
//   npx tsx scripts/build-c0080.ts [projectId]
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { outputWords } from "../src/lib/auto";
import { addFollow, smoothFaces } from "../src/lib/motion";
import { newId } from "../src/lib/ops";
import type { Project } from "../src/lib/types";
import { BASE, PROJECTS, STYLE } from "../server/paths";

const ID = process.argv[2] ?? "p_rbIcibkz";
const dir = path.join(PROJECTS, ID);
const style = JSON.parse(fs.readFileSync(path.join(STYLE, "style.json"), "utf8"));
let p: Project = (await (await fetch(`${BASE}/api/projects/${ID}`)).json()).project;
// re-runnable: start from the newest version that is not a build or sound step (Karim's captions + cuts, no scenes)
const hist = JSON.parse(fs.readFileSync(path.join(dir, "history.json"), "utf8")) as { stack: { file: string; label: string }[]; index: number };
const GENERATED = /^(Build from plan|Sound pass|SFX |Quality fixes|Face light|4K master)/;
const base = hist.stack.slice(0, hist.index + 1).reverse().find((e) => !GENERATED.test(e.label));
const live = p;
if (base && base !== hist.stack[hist.index]) p = { ...JSON.parse(fs.readFileSync(path.join(dir, "versions", base.file), "utf8")), id: ID };
p = { ...p, source: live.source };
const faces = smoothFaces(JSON.parse(fs.readFileSync(path.join(dir, "faces.json"), "utf8")));
const words = outputWords(p, JSON.parse(fs.readFileSync(path.join(dir, "transcript.json"), "utf8")));
const W = (i: number) => words.find((w) => w.i === i)!;
const at = (i: number) => W(i).start;
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const BLUE = style.keywordLine.colors.brand, YELLOW = style.keywordLine.colors.default;
const total = Math.max(...p.tracks.video.map((c) => c.end));

// ---- keyword lines. A Latin word that is its own caption shows only as the keyword line under the caption before it,
//      which is extended over its time (same rule as min8ir / karim chy).
const capAt = (i: number) => p.tracks.captions.findIndex((c) => Math.abs(c.start - at(i)) < 0.06);
function keyword(i: number, text: string, color: string, own: boolean) {
  const k = capAt(i);
  if (k < 0) throw new Error(`no caption at word ${i}`);
  if (own && k > 0) {
    const prev = p.tracks.captions[k - 1];
    prev.end = p.tracks.captions[k].end;
    prev.props.keywordLine = { text, color, at: r3(at(i)) };            // pops on its own word, not at the caption start
    p.tracks.captions.splice(k, 1);
  } else p.tracks.captions[k].props.keywordLine = { text, color };
}
for (const c of p.tracks.captions) delete c.props.keywordLine;
keyword(7, "تدخلهم", YELLOW, false);        // row 2: promise word
keyword(14, "AGENCE", BLUE, true);           // row 3
keyword(17, "SITE WEB", BLUE, true);         // row 4
keyword(21, "AI", BLUE, true);               // row 4 (under PROFESSIONNELS); Karim wrote AI on the plan
keyword(26, "CAFÉ", YELLOW, true);           // row 5
keyword(28, "RESTO", YELLOW, true);
keyword(30, "GYM", YELLOW, true);
keyword(33, "BUSINESS", YELLOW, true);       // row 6
keyword(35, "SITE WEB", BLUE, true);
keyword(42, "COMMISSION", YELLOW, true);     // row 8
keyword(45, "CLIENT", YELLOW, true);
keyword(54, "FOLLOW", YELLOW, true);         // row 10
// CTA: Karim wrote "واكتب site": the Latin word goes to the blue keyword line under واكتب (never inside an Arabic chunk)
{ const k = capAt(55); const c = p.tracks.captions[k];
  if (/site/i.test(c.props.text)) { c.props.text = "واكتب"; c.props.words = [{ ...c.props.words[0], end: c.props.words.at(-1)!.end }]; }
  c.props.keywordLine = { text: "SITE", color: BLUE }; }

// ---- zooms: hook settles 130 → 115 %, then 100/115 % per sentence following the face; one punch on COMMISSION ----
const SENTENCES = [11, 22, 31, 37, 41, 47, 53, 58];
const faceAt = (t: number) => faces.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a), faces[0]);
const starts = [1.5, ...SENTENCES.map(at).filter((t) => t > 1.5)];
p.tracks.zoom = starts.map((t, k) => {
  const end = starts[k + 1] ?? total, f = faceAt((t + end) / 2);
  return { id: newId("zo"), start: r3(t), end: r3(end), props: { scale: k % 2 ? style.zoom.alt : style.zoom.base, ax: f.x, ay: f.y } };
});
const f0 = faces[0] ?? { x: 0.5, y: 0.3 };
// Karim 2026-10-26: "more zoom in the hook" → starts at 145 %, then punches on زوز and on 3 (ملايين)
p.tracks.zoom.unshift({ id: newId("zo"), start: 0, end: 1.5, props: { scale: style.hook.punchSettle, settle: 1.45, ax: f0.x, ay: f0.y } });
const punch = (i: number, scale: number, ease: "smooth" | "expo" = "smooth", len = 0.7) => {
  const f = faceAt(at(i));
  p.tracks.zoom.push({ id: newId("zo"), start: r3(at(i)), end: r3(Math.min(total, at(i) + len)), props: { scale, punch: true, ease, ax: f.x, ay: f.y } });
};
punch(2, 1.32, "expo", 0.5);        // زوز
punch(5, 1.25, "expo", 0.6);        // 3 ملايين (under the half screen)
punch(14, 1.25);                    // AGENCE
punch(33, 1.25);                    // BUSINESS
punch(42, style.zoom.punch);        // COMMISSION
punch(54, 1.25, "expo", 0.6);       // FOLLOW
p.tracks.zoom.sort((a, b) => a.start - b.start);
p = addFollow(p, faces);

// ---- scenes (plan rows) ----
p.tracks.broll = [];
const broll = (start: number, end: number, props: Record<string, unknown>) =>
  p.tracks.broll.push({ id: newId("br"), start: r3(start), end: r3(end), props: { text: "", layout: "full", ...props } as never });

// row 1: data chips on each number, under the captions
broll(at(0), at(3) - 0.05, { type: "chips", y: 0.75, items: [
  { emoji: "moneybag", label: "1 000 DT", at: 0.05 }, { emoji: "moneybag", label: "2 000 DT", at: at(2) - at(0) },
] });
// row 2: half screen, money counter 0 → 3 000 DT landing on "3 ملايين"
const s2 = at(3) - 0.05;
broll(s2, at(11) - 0.05, { type: "counter", layout: "half", count: 3000, text: "DT", textAt: at(6) - s2 });
// row 3: name card under the chin on "أنا كريم"
broll(at(11), at(13) - 0.05, { type: "card", text: "Karim Klifi", subtitle: "newwebai.app", emoji: "🌐", y: 0.71 });
// row 4: full-screen reveal of his real VIP Gym site
broll(at(17) - 0.05, at(22) - 0.05, { type: "devices", desktopVideo: `${BASE}/assets/screens/vipgym_desktop.mp4`,
  phoneVideo: `${BASE}/assets/screens/vipgym_phone.mp4` });
// row 5: step 1 + glass cards popping on each business word (icons only)
const s5 = at(26) - 0.05;           // Karim: the blurred screen starts when he says café
broll(s5, at(31) - 0.05, { type: "ui", ui: "list", uiItems: [
  { emoji: "coffee", label: "Café", at: 0.05 }, { emoji: "menu", label: "Resto", at: at(28) - s5 }, { emoji: "🏋️", label: "Gym", at: at(30) - s5 },
] });
// row 7: step 2 + WhatsApp message
broll(at(37), at(41) - 0.05, { type: "ui", ui: "whatsapp", text: "Salem, 3andi client y7eb site web 👋", subtitle: "Client" });
// row 9: step 3 + 30 % ring
broll(at(47) - 0.05, at(53) - 0.05, { type: "percent", layout: "half", count: 30, chip: "حتى", subtitle: "على كل client" });
// step circles last, so they draw on top of the scenes
broll(s5, at(31) - 0.05, { type: "steps", text: "1", count: 3, y: 0.12 });
broll(at(37), at(41) - 0.05, { type: "steps", text: "2", count: 3, y: 0.12 });
broll(at(47) - 0.05, at(53) - 0.05, { type: "steps", text: "3", count: 3, y: 0.12 });

// ---- icons: glossy blue, under the keyword line, inside the safe zone ----
p.tracks.icons = [
  { id: newId("ic"), start: r3(at(55)), end: r3(total), props: { name: "instagram", y: 0.765, size: 0.25 } },   // CTA
];
// Karim 2026-10-26: "more effects and transitions": zoom-blur whip at every scene change (no flash / shake / glitch)
const whip = (t: number, amount = 0.3, len = 0.3) => p.tracks.effects.push({ id: newId("ef"), start: r3(Math.max(0, t - len / 2)), end: r3(t + len / 2), props: { type: "whip", amount } });
p.tracks.effects = [];
const sc = (type: string, ui?: string) => p.tracks.broll.find((b) => b.props.type === type && (!ui || b.props.ui === ui))!;
whip(sc("counter").start, 0.35);              // into the money counter
whip(sc("devices").start, 0.4);               // into the site reveal
whip(sc("devices").end, 0.3);                 // back to the face
whip(sc("ui", "list").start, 0.3);            // café: into the blurred screen
whip(sc("ui", "whatsapp").start, 0.3);        // WhatsApp
whip(sc("percent").start, 0.35);              // 30 %
whip(sc("percent").end, 0.3);                 // CTA
p.watermark = "";
p.look = "natural";
p.captionTemplate = "latin";
p.faceLight = 0.8;

const put = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project: p, label: "Build from plan (visuals)", changed: [] }) });
console.log(put.status, `captions ${p.tracks.captions.length} · zooms ${p.tracks.zoom.length} · scenes ${p.tracks.broll.length} · icons ${p.tracks.icons.length} · ${total.toFixed(2)} s`);
for (const b of p.tracks.broll) console.log(`  ${b.start.toFixed(2)}–${b.end.toFixed(2)} ${b.props.type}${b.props.ui ? "/" + b.props.ui : ""} ${b.props.text}`);
