// MONTAGE v4 · @klifi.karim TRIAL version (1 Dec 2026), Karim's two-version rule: V1's big talking avatar on frame 0
// held best (34%), so the avatar is big in the middle on the hook, «هنا السرّ», «ما عجبكش حاجة؟» and the punchline, and
// docks top / bottom in turn while a scene is on. Same voice as V3, transcript copied. Version B = style3-montage-v4-bettounsi.ts.
//   npx tsx scripts/style3-montage-v4-klifi.ts
import "dotenv/config";
import { readFileSync } from "node:fs";
import * as si from "simple-icons";
import type { BrollProps, CaptionProps, Item, Project, SfxProps, Word } from "../src/lib/types";
import { BASE } from "../server/paths";

const ID = "p_DkDXxpDj";
const DIR = "D:/KarimStudio/styles/style-3/Raw Footage/montage-claude";
const get = async <T>(u: string) => (await (await fetch(`${BASE}${u}`)).json()) as T;
const tw = await get<{ i: number; text: string; start: number; end: number }[]>(`/api/projects/${ID}/transcript`);
const { project: p0 } = await get<{ project: Project }>(`/api/projects/${ID}`);
const S = (i: number) => tw[i].start, E = (i: number) => tw[i].end;
const DUR = p0.source!.duration;

const svg = (i: { path: string; hex: string }) => `data:image/svg+xml;base64,${Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${i.hex}" d="${i.path}"/></svg>`).toString("base64")}`;
const LOGO = {
  claude: svg(si.siClaude), ffmpeg: svg(si.siFfmpeg), openai: svg(si.siOpenai), chrome: svg(si.siGooglechrome), instagram: svg(si.siInstagram),
  remotion: `data:image/png;base64,${readFileSync("node_modules/@remotion/studio-server/web/favicon.png").toString("base64")}`,
};
const SHOT = `data:image/jpeg;base64,${readFileSync(`${DIR}/karim_studio_editor.jpg`).toString("base64")}`;   // real Karim Studio editor, this very project

// 1) captions (rail mode: the top line, word by word): short phrases of the SCRIPT text, timed on the transcript words
const KEY = /^(montage|formation|Claude|Code|dossier|Raw|Footage|References|Exports|Remotion|FFmpeg|Whisper|AI|setup|بلاش|prompts|navigateur|السرّ|style|vocal|hook|Karim|Studio|ذوقك|MONTAGE|follow|motion|graphics|Local)$/;
const phrases: [string, number, number][] = [
  ["تحب تخلّص formation", 0, 2], ["باش تتعلّم الـ montage؟", 3, 5], ["استنّى.", 6, 6],
  ["أنا ما عملتش حتى montage بيدي…", 7, 12], ["و حتى الصوت هذا AI.", 13, 16],
  ["نوريك الـ setup الكل بلاش:", 17, 20], ["dossier واحد، تلاثة أدوات،", 21, 24], ["تلاثة prompts.", 25, 26],
  ["أوّل حاجة: تحمّل تطبيق Claude", 27, 31], ["على الـ PC،", 32, 33], ["تحلّ Code، موش الـ Chat،", 34, 37], ["و موش في الـ navigateur.", 38, 40],
  ["تعمل dossier واحد فيه تلاثة:", 41, 45], ["Raw Footage، References، و Exports.", 46, 50],
  ["تختارو في Claude Code،", 51, 54], ["و هكا ولّى يشوف الفيديوات متاعك.", 55, 59],
  ["ما تركّب حتى شي بيدك:", 60, 64], ["تقولّو ركّبلي Remotion،", 65, 69], ["FFmpeg و Whisper.", 70, 71],
  ["هنا السرّ:", 72, 73], ["تحطّ تلاثة لخمسة reels تعجبك", 74, 78], ["في References،", 79, 80],
  ["و تقولّو: تعلّم الـ style متاعهم،", 81, 85], ["أما ما تكوبيش.", 86, 88],
  ["تحطّ الفيديو الخام،", 89, 91], ["و تكتبلو: اعمل montage.", 92, 95],
  ["ما عجبكش حاجة؟", 96, 98], ["تبعثلو vocal: كبّر الـ hook.", 99, 104],
  ["بالطريقة هاذي بنيت Karim Studio،", 105, 109], ["application كاملة للـ montage متاعي…", 110, 113], ["و الفيديو هذا خرج منها.", 114, 117],
  ["أهم حاجة:", 118, 119], ["Claude ما يعرفش ذوقك،", 120, 123], ["كان ما وريتهولوش.", 124, 126],
  ["تحب الـ dossier و الـ 3 prompts؟", 127, 130], ["اكتب MONTAGE في commentaire", 131, 134], ["و نبعثهملك بلاش.", 135, 137],
  ["و اعمل follow:", 138, 139], ["الـ épisode الجاية نوريك", 140, 142], ["كيفاش تعمل الـ motion graphics.", 143, 146],
];
const captions: Item<CaptionProps>[] = phrases.map(([text, a, b], k) => {
  const parts = text.split(/\s+/);
  const t0 = S(a), t1 = E(b);
  const len = parts.map((w) => Math.max(2, w.replace(/[،؟:.…]/g, "").length));
  const tot = len.reduce((x, y) => x + y, 0);
  let acc = 0;
  const words: Word[] = parts.map((w, i) => {
    const s = t0 + (acc / tot) * (t1 - t0); acc += len[i];
    return { text: w, start: +s.toFixed(3), end: +(t0 + (acc / tot) * (t1 - t0)).toFixed(3) };
  });
  if (k === 0) words.slice(0, 2).forEach((w) => { w.start = -0.25; });   // frame 0: the first words are already on screen
  const hl = parts.map((w, i) => (KEY.test(w.replace(/[،؟:.…]/g, "")) ? i : -1)).filter((i) => i >= 0);
  const next = phrases[k + 1] ? S(phrases[k + 1][1]) : DUR;
  return { id: `c${k}`, start: +t0.toFixed(3), end: +Math.min(next, t1 + 0.4).toFixed(3), props: { text, words, lang: "ar", hl } as CaptionProps };
});

// 2) rail chapters + one demo scene per phrase (at = seconds from the scene start, on the word that names the thing)
let n = 0;
const B = (start: number, end: number, props: BrollProps): Item<BrollProps> => ({ id: `b${n++}`, start: +start.toFixed(2), end: +end.toFixed(2), props });
const at = (i: number, from: number) => +(S(i) - from).toFixed(2);
const chap: [number, string][] = [[0, "Claude"], [S(41), "dossier"], [S(60), "الأدوات"], [S(72), "الذوق"], [S(89), "Edit"], [S(127), "MONTAGE"]];
const broll: Item<BrollProps>[] = chap.map(([t, text], i) => B(t, chap[i + 1]?.[0] ?? DUR, { type: "vchapter", text }));
const sc: [number, number, BrollProps][] = [
  // frame 0: the promise big + 3 real animations already moving; then the paid course gets stamped on «استنّى»
  [0, S(6), { type: "vshow", text: "Montage بـ Claude", subtitle: "الـ setup الكل بلاش", scenes: [
    { type: "vprogress", text: "Claude", subtitle: "Desktop app", emoji: LOGO.claude, cta: "OPEN", textAt: 0.6 },
    { type: "vdrop", text: "Raw Footage", subtitle: "Raw Footage", emoji: "📁", uiItems: [{ emoji: "🎬", label: "clip_001.mp4", at: 0.6 }] },
    { type: "vswitch", text: "Claude Code", emoji: LOGO.claude, textAt: 0.25, uiItems: [{ emoji: "☁️", label: "Cloud" }, { emoji: "💻", label: "Local" }] }] }],
  [S(6), S(7), { type: "vstamp", text: "Formation montage", subtitle: "Paiement", emoji: "🎓", instant: true, chip: "استنّى ✋", textAt: 0.12,
    uiItems: [{ label: "Email", at: 0 }, { label: "Carte bancaire", at: 0 }, { label: "Payer", sub: "button", at: 0 }] }],
  [S(7), S(13), { type: "vlist", text: "حتى montage", theme: "strike", chip: "بيدي ❌", textAt: at(11, S(7)), uiItems: [{ emoji: "✂️", label: "montage بيدي", at: at(10, S(7)) }] }],
  [S(13), S(17), { type: "vvoice", text: "الصوت هذا *AI*", subtitle: "AI voice", textAt: 99 }],
  [S(17), S(27), { type: "vtitle", text: "الـ setup الكل *بلاش*", uiItems: [
    { emoji: "📁", label: "1 dossier", at: at(21, S(17)) }, { emoji: "🛠️", label: "3 أدوات", at: at(23, S(17)) }, { emoji: "💬", label: "3 prompts", at: at(25, S(17)) }] }],
  // 01 Claude
  [S(27), S(34), { type: "vprogress", text: "Claude", subtitle: "Desktop app · Anthropic", emoji: LOGO.claude, cta: "OPEN", textAt: at(33, S(27)) }],
  [S(34), S(38), { type: "vcard", text: "Claude", subtitle: "Chat · Cowork · Code", emoji: LOGO.claude, cta: "Code", chip: "✓", textAt: at(35, S(34)),
    uiItems: [{ label: "Chat", at: 0.05 }, { label: "Cowork", at: 0.15 }, { label: "Code", at: at(35, S(34)) }] }],
  [S(38), S(41), { type: "vlist", text: "موش في", theme: "strike", chip: "لا ❌", textAt: at(40, S(38)), uiItems: [{ emoji: LOGO.chrome, label: "navigateur", at: at(40, S(38)) - 0.3 }] }],
  // 02 dossier
  [S(41), S(51), { type: "vtree", text: "Montage", subtitle: "على الـ PC متاعك", emoji: "📁",
    uiItems: [{ emoji: "🎬", label: "Raw Footage", at: at(46, S(41)) }, { emoji: "⭐", label: "References", at: at(48, S(41)) }, { emoji: "📤", label: "Exports", at: at(50, S(41)) }] }],
  // 03 Local
  [S(51), S(60), { type: "vswitch", text: "Claude Code", emoji: LOGO.claude, subtitle: "~/Desktop/Montage", textAt: at(53, S(51)),
    uiItems: [{ emoji: "☁️", label: "Cloud" }, { emoji: "💻", label: "Local" }, { label: "lecture", at: at(57, S(51)) }, { label: "écriture", at: at(58, S(51)) }] }],
  // 04 tools: no manual install, then they join Claude
  [S(60), S(65), { type: "vstamp", text: "Installation manuelle", subtitle: "à la main", emoji: "🧰", theme: "ok", chip: "موش لازم ✓", textAt: at(63, S(60)),
    uiItems: [{ label: "Installer Remotion", at: 0.15 }, { label: "Installer FFmpeg", at: 0.3 }, { label: "Installer Whisper", at: 0.45 }] }],
  [S(65), S(72), { type: "vnetwork", text: "", emoji: LOGO.claude, chip: "tools",
    uiItems: [{ emoji: LOGO.remotion, label: "Remotion", at: at(68, S(65)) }, { emoji: LOGO.ffmpeg, label: "FFmpeg", at: at(70, S(65)) }, { emoji: LOGO.openai, label: "Whisper", at: at(71, S(65)) }] }],
  // 05 taste
  [S(72), S(74), { type: "vtitle", text: "هنا *السرّ*" }],
  [S(74), S(81), { type: "vdrop", text: "References", subtitle: "References", emoji: "📁",
    uiItems: [0, 1, 2, 3, 4].map((k) => ({ emoji: LOGO.instagram, label: `reel ${k + 1}`, at: +(at(76, S(74)) + k * ((at(80, S(74)) - at(76, S(74))) / 4)).toFixed(2) })) }],
  [S(81), S(89), { type: "vcode", text: "", subtitle: "prompt-02.md", chip: "TASTE", uiItems: [
    { label: "# Learn my taste", at: 0.1 }, { label: "pacing · captions · colours", at: at(84, S(81)) }, { label: "Inspired, not a copy.", sub: "hl", at: at(87, S(81)) }] }],
  // 06 edit
  [S(89), S(92), { type: "vdrop", text: "Raw Footage", subtitle: "Raw Footage", emoji: "📁", uiItems: [{ emoji: "🎬", label: "clip_001.mp4", at: at(91, S(89)) }] }],
  [S(92), S(96), { type: "vcode", text: "", subtitle: "Claude Code", chip: "LOCAL", uiItems: [
    { label: "> اعمل montage", sub: "hl", at: at(94, S(92)) }, { label: "✓ السكتات · sous-titres", at: at(95, S(92)) + 0.3 }, { label: "✓ zooms · sons", at: at(95, S(92)) + 0.6 }] }],
  // 07 feedback: a voice note, the hook grows
  [S(96), S(105), { type: "vvoice", text: "كبّر الـ *hook*", subtitle: "vocal", chip: "الـ hook", textAt: at(104, S(96)) }],
  // proof: the real Karim Studio, zoom on this very video
  [S(105), S(118), { type: "vshot", text: "بنيتها بـ Claude", subtitle: "Karim Studio", media: SHOT, focus: [0.465, 0.36], count: 2, textAt: at(114, S(105)) }],
  // punchline (dark once)
  [S(118), S(127), { type: "vtitle", text: "Claude ما يعرفش *ذوقك*", theme: "dark" }],
  // CTA
  [S(127), S(131), { type: "vcode", text: "", subtitle: "MONTAGE · بلاش", chip: "FREE", uiItems: [
    { label: "📁 dossier template", at: at(128, S(127)) }, { label: "01 · check the tools", at: at(129, S(127)) }, { label: "02 · learn my taste", at: at(130, S(127)) }, { label: "03 · edit", sub: "hl", at: at(130, S(127)) + 0.3 }] }],
  [S(131), S(137), { type: "vtiles", text: "MONTAGE", subtitle: "نبعثلك الـ dossier و الـ prompts", textAt: at(135, S(131)) }],
  [S(137), S(141), { type: "vprofile", text: "Karim", handle: "@ai.bettounsi", subtitle: "الـ AI بالتونسي 🇹🇳", cta: "Follow", textAt: at(139, S(137)) }],
  [S(141), DUR, { type: "vcard", text: "Motion graphics", subtitle: "الـ épisode الجاية", emoji: "🎬", cta: "Épisode 2", chip: "🔔 قريب", textAt: at(145, S(141)) }],
];
// klifi look: one headline per beat on top; no showreel and no title cards: the big avatar talks on those lines instead,
// and while a scene is on the small avatar docks at the bottom, then the top, in turn (it glides between them)
const heads: [number, number, string, string][] = [
  [0, S(27), "Montage بـ Claude", "الـ setup الكل بلاش"], [S(27), S(41), "تحلّ Claude", "Code · على الـ PC"], [S(41), S(51), "dossier واحد", "فيه تلاثة"],
  [S(51), S(60), "Local", "يشوف الفيديوات متاعك"], [S(60), S(72), "تلاثة أدوات", "ما تركّب حتى شي بيدك"], [S(72), S(89), "هنا السرّ", "تعلّم، ما تكوبيش"],
  [S(89), S(96), "اعمل montage", "و هو يقصّ و يكتب"], [S(96), S(105), "ما عجبكش؟", "vocal"], [S(105), S(118), "Karim Studio", "بنيتها بـ Claude"],
  [S(118), S(127), "أهم حاجة", "Claude ما يعرفش ذوقك"], [S(127), DUR, "اكتب MONTAGE", "نبعثلك الـ setup"]];
heads.forEach(([a, b, text, subtitle], i) => broll.push(B(a, b, { type: "vhead", text, subtitle, instant: i === 0, textAt: i === 0 ? 0 : 0.5 })));
let dk = 0;
for (const [a0, b0, p] of sc) {
  if (p.type === "vshow" || (p.type === "vtitle" && (p.theme === "dark" || p.text.includes("السرّ")))) continue;   // big avatar there
  let a = a0, q = { ...p };
  if (p.type === "vvoice" && p.chip === "الـ hook") { a = S(99); q.textAt = +((p.textAt ?? 0) - (S(99) - a0)).toFixed(2); }   // «ما عجبكش حاجة؟» = big avatar
  if (p.type === "vprofile") q = { ...q, handle: "@klifi.karim", subtitle: "AI & Web 🇹🇳" };
  broll.push(B(a, b0, { ...q, instant: undefined, dock: dk++ % 2 ? "top" : "bottom" }));
}

// 3) sound: whoosh into every scene + one sound per thing that happens; NO music (the nasheed bed is added after export)
const sfx: Item<SfxProps>[] = [];
const addS = (t: number, name: string, volume = 0.6) => sfx.push({ id: `s${sfx.length}`, start: +t.toFixed(2), end: +(t + 1).toFixed(2), props: { name, volume } });
for (const b of broll) {
  const ty = b.props.type, ta = b.props.textAt !== undefined && b.props.textAt < 50 ? b.start + b.props.textAt : undefined;
  if (ty === "vchapter") { if (b.start > 0.5) addS(b.start, "ui_ding_01", 0.35); continue; }
  if (ty === "vhead") { if (b.start > 0.5) addS(b.start + 0.05, "pop_02", 0.3); continue; }
  if (b.start > 0.5) addS(b.start, ty === "vshot" ? "whoosh_rise_01" : "whoosh_short_01", 0.45);
  if (ty === "vshow") {   // one sound per mini scene of the showreel
    const per = (b.end - b.start) / (b.props.scenes?.length || 1);
    b.props.scenes?.forEach((k, i) => { addS(b.start + i * per + (k.textAt ?? k.uiItems?.[0]?.at ?? 0.5), i === 0 ? "ui_success_01" : i === 1 ? "pop_01" : "click_mech_01", 0.5); if (i) addS(b.start + i * per, "whoosh_short_01", 0.35); });
  }
  if (ty === "vtitle") addS(b.start + 0.1, b.props.theme === "dark" ? "hit_heavy_01" : "pop_02", 0.55);
  if (ty === "vstamp" && ta !== undefined) addS(ta, "hit_heavy_01", 0.6);
  if (ty === "vprogress" && ta !== undefined) { addS(ta, "ui_success_01", 0.55); addS(ta + 0.4, "ui_click_01", 0.65); }
  if (ty === "vswitch" && ta !== undefined) addS(ta, "click_mech_01", 0.7);
  if (ty === "vcard" && ta !== undefined) addS(ta, "ui_click_01", 0.65);
  if (ty === "vvoice") { addS(b.start + 0.15, "notification_01", 0.5); if (ta !== undefined) addS(ta, "ui_success_01", 0.55); }
  if (ty === "vshot" && ta !== undefined) addS(ta, "swipe_01", 0.6);
  for (const u of b.props.uiItems ?? []) {
    if (u.at === undefined || (ty === "vstamp" && b.start === 0)) continue;
    const t = b.start + u.at;
    if (ty === "vcode") addS(t, "typing_01", 0.5);
    else if (ty === "vswitch") addS(t, "pop_01", 0.45);
    else if (b.props.theme === "strike") addS(t, "ui_fail_01", 0.55);
    else addS(t, "pop_01", 0.5);
  }
}
addS(S(118) - 0.4, "riser_bass_01", 0.45);
for (const t of [S(72), S(96), S(118)]) addS(t, "whoosh_rise_01", 0.45);   // the avatar comes back big
addS(S(132), "typing_01", 0.6);
addS(S(135), "notification_01", 0.7);

const project: Project = {
  ...p0, name: "MONTAGE_v4_klifi_trial", layout: "voice", styleId: "style3", avatar: "cartoon", voiceMode: "headline", series: "KARIM / AI WORKFLOWS", igHandle: "@klifi.karim", faceLight: 0,
  tracks: { ...p0.tracks, captions, broll, sfx, icons: [], zoom: [], effects: [] },
} as Project;
const r = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project, label: "Style 3 MONTAGE v4 klifi trial (big avatar + docks)", changed: ["captions", "broll", "sfx"] }) });
console.log(r.status, `captions ${captions.length} · broll ${broll.length} · sfx ${sfx.length}`);
