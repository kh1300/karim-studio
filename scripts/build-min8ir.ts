// Build min8ir (p_ygmsS--g) from its approved plan.json (2026-10-14), following guides/VISUAL_GUIDE.md.
// Visuals only (the sound pass is a separate step). Saves through the studio API so it appears live and is undoable.
//   npx tsx scripts/build-min8ir.ts [projectId]
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { buildCaptions, buildZooms, outputWords } from "../src/lib/auto";
import { addFollow, smoothFaces } from "../src/lib/motion";
import { newId } from "../src/lib/ops";
import type { CaptionProps, Item, Project } from "../src/lib/types";
import { BASE, PROJECTS, STYLE } from "../server/paths";

const ID = process.argv[2] ?? "p_ygmsS--g";
const dir = path.join(PROJECTS, ID);
const style = JSON.parse(fs.readFileSync(path.join(STYLE, "style.json"), "utf8"));
const res = await fetch(`${BASE}/api/projects/${ID}`);
let p: Project = (await res.json()).project;
const transcript = JSON.parse(fs.readFileSync(path.join(dir, "transcript.json"), "utf8"));
const faces = smoothFaces(JSON.parse(fs.readFileSync(path.join(dir, "faces.json"), "utf8")));
const words = outputWords(p, transcript);
const W = (i: number) => words.find((w) => w.i === i)!;
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const BLUE = style.keywordLine.colors.brand, YELLOW = style.keywordLine.colors.default;
const total = Math.max(...p.tracks.video.map((c) => c.end));

// ---- captions: 1–3 words; the list words (menu … vidéo) one per caption ----
p = buildCaptions({ ...p, tracks: { ...p.tracks, captions: [] } }, transcript, 3);
const ONE_BY_ONE = new Set([35, 36, 37, 38, 39]);
const byStart = (w: { start: number }) => (c: Item<CaptionProps>) => c.props.words.some((x) => Math.abs(x.start - w.start) < 0.005);
const split: Item<CaptionProps>[] = [];
for (const c of p.tracks.captions) {
  const ids = c.props.words.map((x) => words.find((w) => Math.abs(w.start - x.start) < 0.005)?.i ?? -1);
  if (!ids.some((i) => ONE_BY_ONE.has(i))) { split.push(c); continue; }
  c.props.words.forEach((x, k) => split.push({ id: newId("ca"), start: r3(x.start), end: r3(c.props.words[k + 1]?.start ?? c.end), props: { ...c.props, text: x.text, words: [x], lang: "lat" } }));
}
p.tracks.captions = split;

// sentence starts (from the plan rows): no caption crosses one, and the zoom changes on each
const SENTENCES = [7, 12, 14, 20, 24, 30, 35, 43, 53, 58, 63, 66];
const cut: Item<CaptionProps>[] = [];
for (const c of p.tracks.captions) {
  const ids = c.props.words.map((x) => words.find((w) => Math.abs(w.start - x.start) < 0.005)?.i ?? -1);
  const k = ids.findIndex((i, n) => n > 0 && SENTENCES.includes(i));
  if (k < 0) { cut.push(c); continue; }
  const a = c.props.words.slice(0, k), b = c.props.words.slice(k);
  cut.push({ ...c, end: r3(b[0].start), props: { ...c.props, text: a.map((w) => w.text).join(" "), words: a } });
  cut.push({ id: newId("ca"), start: r3(b[0].start), end: c.end, props: { ...c.props, text: b.map((w) => w.text).join(" "), words: b } });
}
p.tracks.captions = cut;

// keyword lines (plan rows 2, 4, 5, 6, 12). A Latin word that is its own caption is shown ONLY as the keyword line
// under the caption before it (no duplicate), so that caption is extended over its time.
function keyword(i: number, text: string, color: string) {
  const w = W(i);
  const k = p.tracks.captions.findIndex(byStart(w));
  const c = p.tracks.captions[k];
  const alone = c.props.words.length === 1 && c.props.lang === "lat";
  if (alone && k > 0) {
    const prev = p.tracks.captions[k - 1];
    prev.end = c.end;
    prev.props.keywordLine = { text, color };
    p.tracks.captions.splice(k, 1);
  } else c.props.keywordLine = { text, color };
}
keyword(11, "CLIENTS", YELLOW);         // promise word (hook)
keyword(19, "NEWWEBAI", BLUE);
keyword(21, "AGENCE", BLUE);
keyword(64, "LES CONCURRENTS", YELLOW);

// CTA title (plan row 13): the style CTA in blue, low on the chest, from "خلي NEWWEBAI" to the end
const ctaStart = W(68).start;
p.tracks.captions.push({ id: newId("ca"), start: r3(ctaStart), end: r3(total), props: { text: "COMMENTI SITE", words: [], lang: "lat", size: 84, y: 0.70, color: BLUE, cta: true } as never });
p.tracks.captions.push({ id: newId("ca"), start: r3(ctaStart + 0.15), end: r3(total), props: { text: "wala ab3athli DM", words: [], lang: "lat", size: 58, y: 0.745, color: "#FFFFFF", cta: true } as never });
p.tracks.captions.sort((a, b) => a.start - b.start);

// ---- zooms: 100/115 % per sentence, follow the face; hook settles 130 → 115 %; punch on les concurrents ----
void buildZooms;
const faceAtOut = (t: number) => {
  const clip = p.tracks.video.find((c) => t >= c.start && t < c.end) ?? p.tracks.video[0];
  const s = clip.props.in + (t - clip.start);
  return faces.reduce((a, b) => (Math.abs(b.t - s) < Math.abs(a.t - s) ? b : a), faces[0]);
};
const starts = [1.5, ...SENTENCES.map((i) => W(i).start).filter((t) => t > 1.5)];
p.tracks.zoom = starts.map((t, k) => {
  const end = starts[k + 1] ?? total, f = faceAtOut((t + end) / 2);
  return { id: newId("zo"), start: r3(t), end: r3(end), props: { scale: k % 2 ? style.zoom.alt : style.zoom.base, ax: f.x, ay: f.y } };
});
const f0 = faces[0] ?? { x: 0.5, y: 0.3 };
p.tracks.zoom.unshift({ id: newId("zo"), start: 0, end: 1.5, props: { scale: style.hook.punchSettle, settle: style.hook.punchZoom, ax: f0.x, ay: f0.y } });
const tC = W(64).start;
const fC = faces.reduce((a, b) => (Math.abs(b.t - (tC + 2.12)) < Math.abs(a.t - (tC + 2.12)) ? b : a), faces[0]);
p.tracks.zoom.push({ id: newId("zo"), start: r3(tC), end: r3(tC + 0.8), props: { scale: style.zoom.punch, punch: true, ax: fC.x, ay: fC.y } });
// the rough cut's own shrink (source 5.10–6.85 s, content = centred 60 % box): zoom 1.68× on the centre to hide the black
const srcOut = (s: number) => { const c = p.tracks.video.find((v) => s >= v.props.in && s < v.props.out)!; return c.start + (s - c.props.in); };
p.tracks.zoom.push({ id: newId("zo"), start: r3(srcOut(5.1)), end: r3(srcOut(6.85)), props: { scale: 1.68, ax: 0.51, ay: 0.5 } });
p.tracks.zoom.sort((a, b) => a.start - b.start);
p = addFollow(p, faces);
for (const z of p.tracks.zoom) if (z.props.scale === 1.68) delete z.props.follow;

// ---- scenes (plan rows 4–10) ----
const at = (i: number) => W(i).start;
const broll = (start: number, end: number, props: Record<string, unknown>) =>
  p.tracks.broll.push({ id: newId("br"), start: r3(start), end: r3(end), props: { text: "", layout: "full", ...props } as never });
p.tracks.broll = [];
// hook visual (Karim 2026-10-14: "come visual in the hook"), from 1.5 s (hook rule) until the promise word
// Karim: start the visual on "café", each tile on its word
const trioStart = at(3) - 0.1;
broll(trioStart, at(10) - 0.1, { type: "trio", layout: "half", items: [
  { emoji: "menu", label: "Resto", at: 0 }, { emoji: "coffee", label: "Café", at: at(3) - trioStart }, { emoji: "briefcase", label: "Business", at: at(6) - trioStart },
] });
broll(at(14) - 0.05, at(20), { type: "pip" });                                                                     // row 4
broll(at(14) + 0.1, at(20), { type: "card", text: style.brand.name, subtitle: "CEO · newwebai.app", emoji: "👋", accent: BLUE });
broll(at(20), at(24), { type: "ui", ui: "card", text: "#1 AI Web Agency", subtitle: "أول agence في تونس", emoji: "star" }); // row 5
broll(at(24), W(29).end, { type: "devices", phoneVideo: `${BASE}/assets/screens/coffee_phone.mp4`, desktopVideo: `${BASE}/assets/screens/coffee_desktop.mp4`, chip: "48H" }); // row 6
const listStart = at(35) - 0.15, listEnd = at(43) - 0.15;                                                          // row 8
broll(listStart, listEnd, { type: "ui", ui: "list", uiItems: [
  { emoji: "🍽️", label: "Menu", at: at(35) - listStart }, { emoji: "🛍️", label: "Produit", at: at(36) - listStart },
  { emoji: "maps", label: "Adresse", at: at(37) - listStart }, { emoji: "📷", label: "Photo", at: at(38) - listStart },
  { emoji: "🎬", label: "Vidéo", at: at(39) - listStart },
] });
broll(at(43) - 0.1, W(51).end + 0.2, { type: "channels", layout: "half", steps: [                                  // row 9
  { kind: "instagram", title: "cafe.sousse", sub: "☕ Specialty coffee · Sousse" },
  { kind: "maps", title: "Café Sousse", sub: "★ 4.8 · Ouvert maintenant" },
  { kind: "qr", title: "Scan · Menu" },
] });
broll(at(53) - 0.1, W(56).end + 0.3, { type: "ui", ui: "notification", uiItems: [                                  // row 10
  { emoji: "bell", label: "Nouveau client 🎉", sub: "Il t'a trouvé sur Google Maps", at: 0.1 },
] });

// ---- icons: glossy blue, under the keyword line, inside the safe zone ----
p.tracks.icons = [
  { id: newId("ic"), start: r3(at(11)), end: r3(at(12) + 0.4), props: { name: "clients", y: 0.765, size: 0.25 } },        // promise
  { id: newId("ic"), start: r3(at(64)), end: r3(at(66)), props: { name: "clients", y: 0.765, size: 0.25 } },               // concurrents
  { id: newId("ic"), start: r3(ctaStart + 0.2), end: r3(total), props: { name: "instagram", x: 0.5, y: 0.793, size: 0.13 } },      // CTA
];
p.tracks.effects = [];
p.watermark = "";
p.look = "natural";
p.captionTemplate = "latin";

const put = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project: p, label: "Build from plan (visuals)", changed: [] }) });
console.log(put.status, `captions ${p.tracks.captions.length} · zooms ${p.tracks.zoom.length} · scenes ${p.tracks.broll.length} · icons ${p.tracks.icons.length} · ${total.toFixed(2)} s`);
for (const b of p.tracks.broll) console.log(`  ${b.start.toFixed(2)}–${b.end.toFixed(2)} ${b.props.type}${b.props.ui ? "/" + b.props.ui : ""} ${b.props.text}`);
for (const c of p.tracks.captions.filter((c) => c.props.keywordLine)) console.log(`  keyword ${c.start.toFixed(2)} "${c.props.text}" + ${c.props.keywordLine!.text}`);
