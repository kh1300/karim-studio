// MONTAGE v9 (9 Dec 2026). Karim: "voice and motion speed between the trial (v7, 50 s) and the main (v8, 65 s); the
// trial keeps only the scrolling of pages (no scroll motion blur, nothing moving inside a page)".
// Voice = v8's Sadachbia take time-stretched ×1.095 (atempo) → 59.3 s; the word timings are v8's scaled by 1/1.095
// (same words, same indexes), PUT into both projects.
//   klifi      → @klifi.karim TRIAL: rail + full-page scroll (one screen per part) + English line
//   bettounsi  → @ai.bettounsi: big talking face, one scene per phrase, docks (v8 look)
//   npx tsx scripts/style3-montage-v9.ts klifi|bettounsi
import "dotenv/config";
import { readFileSync } from "node:fs";
import * as si from "simple-icons";
import type { BrollProps, CaptionProps, Item, Project, SfxProps, Word } from "../src/lib/types";
import { BASE } from "../server/paths";
const BETT_ID = "p_r12Za0iM", KLIFI_ID = "p_r12klif1";   // klifi = disk copy of the bettounsi project (same voice)

const V: string = process.argv[2] === "klifi" ? "klifi" : "bettounsi";
const ID = V === "klifi" ? KLIFI_ID : BETT_ID;
const get = async <T>(u: string) => (await (await fetch(`${BASE}${u}`)).json()) as T;
const tw = await get<{ i: number; text: string; start: number; end: number }[]>(`/api/projects/${ID}/transcript`);
const { project: p0 } = await get<{ project: Project }>(`/api/projects/${ID}`);
const S = (i: number) => tw[i].start, E = (i: number) => tw[i].end;
const DUR = p0.source!.duration;
const NOCOPY = S(79);   // «أما ما تكوبيش» (Whisper caught it this time)
const svg = (i: { path: string; hex: string }) => `data:image/svg+xml;base64,${Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${i.hex}" d="${i.path}"/></svg>`).toString("base64")}`;
const LOGO = {
  claude: svg(si.siClaude), ffmpeg: svg(si.siFfmpeg), openai: svg(si.siOpenai), chrome: svg(si.siGooglechrome), instagram: svg(si.siInstagram),
  remotion: `data:image/png;base64,${readFileSync("node_modules/@remotion/studio-server/web/favicon.png").toString("base64")}`,
};
const SHOT = `data:image/jpeg;base64,${readFileSync("D:/KarimStudio/styles/style-3/Raw Footage/montage-claude/karim_studio_editor.jpg").toString("base64")}`;

// 1) captions (start/end in seconds)
const KEY = /^(montage|Claude|Code|Chat|dossier|Raw|Footage|References|Exports|Remotion|FFmpeg|Whisper|AI|setup|بلاش|prompts|navigateur|السرّ|style|vocal|hook|Karim|Studio|ذوقك|MONTAGE|follow|sous-titres|zooms|sons|شوفو)$/;
const W = (a: number, b: number): [number, number] => [S(a), E(b)];
const phrases: [string, [number, number]][] = [
  ["شوفو!", W(0, 0)], ["الصوت هذا موش صوتي!", W(1, 4)], ["و حتى الـ montage؟ ما عملتوش بيدي!", W(5, 9)], ["توّا نوريك الـ setup الكل، بلاش:", W(10, 14)],
  ["dossier واحد، تلاثة أدوات، و تلاثة prompts!", W(15, 20)], ["أوّل حاجة: تحمّل Claude على الـ PC،", W(21, 27)], ["و تحلّ Code.", W(28, 29)],
  ["موش الـ Chat، و موش في الـ navigateur!", W(30, 34)], ["تعمل dossier واحد فيه:", W(35, 38)], ["Raw Footage، References، و Exports.", W(39, 43)],
  ["تختارو في Claude Code،", W(44, 47)], ["و هكا يشوف الفيديوات متاعك!", W(48, 51)], ["و ما تركّب حتى شي بيدك!", W(52, 56)],
  ["تقولّو: ركّبلي Remotion، FFmpeg، و Whisper.", W(57, 63)], ["و هو يركّب!", W(64, 65)], ["و هنا السرّ يا جماعة!", W(66, 68)],
  ["تحطّ تلاثة لخمسة reels تعجبك،", W(69, 73)], ["و تقولّو: تعلّم الـ style متاعهم،", W(74, 78)], ["أما ما تكوبيش!", W(79, 81)],
  ["تحطّ الفيديو الخام،", W(82, 84)], ["و تكتبلو: اعمل montage!", W(85, 88)], ["و هو يقصّ، يكتب الـ sous-titres،", W(89, 92)], ["يزيد الـ zooms و الـ sons!", W(93, 95)],
  ["ما عجبكش حاجة؟", W(96, 98)], ["تبعثلو vocal: كبّر الـ hook!", W(99, 103)], ["و في ثواني يصلّح!", W(104, 106)],
  ["و أنا بالطريقة هاذي بنيت Karim Studio،", W(107, 112)], ["و الفيديو هذا خرج منها!", W(113, 116)], ["أهم حاجة:", W(117, 118)],
  ["Claude ما يعرفش ذوقك،", W(119, 122)], ["كان ما وريتهولوش!", W(123, 125)], ["تحب الـ dossier و الـ prompts؟", W(126, 128)],
  ["اكتب MONTAGE في commentaire،", W(129, 132)], ["و نبعثهملك بلاش! و اعمل follow!", W(133, 137)],
];
const captions: Item<CaptionProps>[] = phrases.map(([text, [t0, t1]], k) => {
  const parts = text.split(/\s+/);
  const len = parts.map((w) => Math.max(2, w.replace(/[،؟:.…!]/g, "").length));
  const tot = len.reduce((x, y) => x + y, 0);
  let acc = 0;
  const words: Word[] = parts.map((w, i) => {
    const s = t0 + (acc / tot) * (t1 - t0); acc += len[i];
    return { text: w, start: +s.toFixed(3), end: +(t0 + (acc / tot) * (t1 - t0)).toFixed(3) };
  });
  if (k === 0) words.forEach((w) => { w.start = -0.25; });   // frame 0: «شوفو!» already on screen
  const hl = parts.map((w, i) => (KEY.test(w.replace(/[،؟:.…!]/g, "")) ? i : -1)).filter((i) => i >= 0);
  const next = phrases[k + 1] ? phrases[k + 1][1][0] : DUR;
  return { id: `c${k}`, start: +Math.max(0, t0).toFixed(3), end: +Math.min(next, t1 + 0.3).toFixed(3), props: { text, words, lang: "ar", hl, ...(V === "klifi" ? { size: 58 } : {}) } as CaptionProps };
});
if (V === "klifi") {   // English subtitle line (his test on the main account), above Instagram's buttons
  const EN = ["Look!", "This voice isn't mine!", "And the editing? Not done by hand!", "I'll show you the whole setup, free:", "one folder, three tools, three prompts!",
    "First: download Claude on your PC,", "and open Code.", "Not Chat, and not in the browser!", "Make one folder with:", "Raw Footage, References and Exports.",
    "Pick it in Claude Code,", "so it sees your videos!", "Don't install anything by hand!", "Tell it: install Remotion, FFmpeg and Whisper.", "And it installs them!",
    "And here's the secret, guys!", "Drop in 3 to 5 reels you like,", "and tell it: learn their style,", "but don't copy!", "Drop in your raw video,", "and write: edit it!",
    "It cuts, writes the subtitles,", "adds zooms and sounds!", "Don't like something?", "Send a voice note: make the hook bigger!", "Fixed in seconds!",
    "That's how I built Karim Studio,", "and this video came out of it!", "Most important:", "Claude doesn't know your taste,", "unless you show it!",
    "Want the folder and the prompts?", "Comment MONTAGE,", "I'll send them free! And follow!"];
  if (EN.length !== phrases.length) throw new Error(`EN ${EN.length} vs ${phrases.length}`);
  phrases.forEach(([, [t0, t1]], k) => {
    const parts = EN[k].split(/\s+/), step = (t1 - t0) / parts.length;
    captions.push({ id: `en${k}`, start: captions[k].start, end: captions[k].end, props: { text: EN[k], lang: "en", hl: [], size: 38, y: 0.79,
      words: parts.map((w, i) => ({ text: w, start: +(t0 + i * step).toFixed(3), end: +(t0 + (i + 1) * step).toFixed(3) })) } as CaptionProps });
  });
}

// 2) the demo elements: r(i, from) = seconds from `from` to word i
let n = 0;
const B = (start: number, end: number, props: BrollProps): Item<BrollProps> => ({ id: `b${n++}`, start: +start.toFixed(2), end: +end.toFixed(2), props });
const r = (i: number, from: number) => +Math.max(0, S(i) - from).toFixed(2);
const show: BrollProps = { type: "vshow", text: "الصوت هذا *AI*", subtitle: "و حتى الـ montage", scenes: [
  { type: "vprogress", text: "Claude", subtitle: "Desktop app", emoji: LOGO.claude, cta: "OPEN", textAt: 0.55 },
  { type: "vdrop", text: "Raw Footage", subtitle: "Raw Footage", emoji: "📁", uiItems: [{ emoji: "🎬", label: "clip_001.mp4", at: 0.55 }] },
  { type: "vswitch", text: "Claude Code", emoji: LOGO.claude, textAt: 0.2, uiItems: [{ emoji: "☁️", label: "Cloud" }, { emoji: "💻", label: "Local" }] }] };
const head = (chip: string, text: string, subtitle?: string) => (): BrollProps => ({ type: "vhead", chip, text, subtitle });
const setup = (f: number): BrollProps => ({ type: "vtitle", text: "الـ setup الكل *بلاش*", uiItems: [
  { emoji: "📁", label: "1 dossier", at: r(15, f) }, { emoji: "🛠️", label: "3 أدوات", at: r(17, f) }, { emoji: "💬", label: "3 prompts", at: r(19, f) }] });
const progress = (f: number): BrollProps => ({ type: "vprogress", text: "Claude", subtitle: "Desktop app · Anthropic", emoji: LOGO.claude, cta: "OPEN", textAt: r(27, f) });
const tabs = (f: number): BrollProps => ({ type: "vcard", text: "Claude", subtitle: "Chat · Cowork · Code", emoji: LOGO.claude, cta: "Code", chip: "✓", textAt: r(29, f),
  uiItems: [{ label: "Chat", at: 0.05 }, { label: "Cowork", at: 0.1 }, { label: "Code", at: r(29, f) }] });
const browser = (f: number): BrollProps => ({ type: "vlist", text: "موش في", theme: "strike", textAt: r(34, f), uiItems: [{ emoji: LOGO.chrome, label: "claude.ai · navigateur", at: 0.05 }] });
const tree = (f: number): BrollProps => ({ type: "vtree", text: "Montage", subtitle: "على الـ PC متاعك", emoji: "📁",
  uiItems: [{ emoji: "🎬", label: "Raw Footage", at: r(39, f) }, { emoji: "⭐", label: "References", at: r(41, f) }, { emoji: "📤", label: "Exports", at: r(43, f) }] });
const local = (f: number): BrollProps => ({ type: "vswitch", text: "Claude Code", emoji: LOGO.claude, subtitle: "~/Desktop/Montage", textAt: r(47, f),
  uiItems: [{ emoji: "☁️", label: "Cloud" }, { emoji: "💻", label: "Local" }, { label: "lecture", at: r(50, f) }, { label: "écriture", at: r(51, f) }] });
const manual = (f: number): BrollProps => ({ type: "vstamp", text: "Installation manuelle", emoji: "🧰", theme: "ok", chip: "موش لازم ✓", textAt: r(56, f),
  uiItems: [{ label: "Installer Remotion", at: 0.05 }, { label: "Installer FFmpeg", at: 0.1 }, { label: "Installer Whisper", at: 0.15 }] });
const install = (f: number): BrollProps => ({ type: "vcode", text: "", subtitle: "Claude Code", chip: "LOCAL", uiItems: [
  { label: "> ركّبلي Remotion, FFmpeg, Whisper", sub: "hl", at: r(58, f) }, { label: "✓ remotion", at: r(60, f) }, { label: "✓ ffmpeg", at: r(61, f) }, { label: "✓ whisper", at: r(63, f) }] });
const reels = (f: number): BrollProps => ({ type: "vdrop", text: "References", subtitle: "References", emoji: "📁",
  uiItems: [0, 1, 2, 3, 4].map((k) => ({ emoji: LOGO.instagram, label: `reel ${k + 1}`, at: +(r(70, f) + k * ((r(73, f) - r(70, f)) / 4)).toFixed(2) })) });
const taste = (f: number): BrollProps => ({ type: "vcode", text: "", subtitle: "prompt-02.md", chip: "TASTE", uiItems: [
  { label: "# Learn my taste", at: 0.05 }, { label: "pacing · captions · colours", at: r(76, f) }, { label: "Inspired, not a copy.", sub: "hl", at: +(NOCOPY - f).toFixed(2) }] });
const clip = (f: number): BrollProps => ({ type: "vdrop", text: "Raw Footage", subtitle: "Raw Footage", emoji: "📁", uiItems: [{ emoji: "🎬", label: "clip_001.mp4", at: r(84, f) }] });
const edit = (f: number): BrollProps => ({ type: "vcode", text: "", subtitle: "Claude Code", chip: "LOCAL", uiItems: [{ label: "> اعمل montage", sub: "hl", at: r(87, f) }] });
const ticks = (f: number): BrollProps => ({ type: "vlist", text: "", uiItems: [
  { emoji: "✂️", label: "السكتات", at: r(90, f) }, { emoji: "💬", label: "sous-titres", at: r(92, f) }, { emoji: "🔍", label: "zooms", at: r(94, f) }, { emoji: "🔊", label: "sons", at: r(95, f) }] });
const voice = (f: number): BrollProps => ({ type: "vvoice", text: "كبّر الـ *hook*", subtitle: "vocal", chip: "الـ hook", textAt: r(103, f) });
const fixed = (f: number): BrollProps => ({ type: "vlist", text: "", uiItems: [{ label: "يصلّح في ثواني ✓", at: r(105, f) }] });
const proof = (f: number): BrollProps => ({ type: "vshot", text: "بنيتها بـ Claude", subtitle: "Karim Studio", media: SHOT, focus: [0.465, 0.36], count: 2, textAt: r(113, f) });
const punch: BrollProps = { type: "vtitle", text: "Claude ما يعرفش *ذوقك*", theme: "dark" };
const kit = (f: number): BrollProps => ({ type: "vcode", text: "", subtitle: "MONTAGE · بلاش", chip: "FREE", uiItems: [
  { label: "📁 dossier template", at: r(127, f) }, { label: "01 · check the tools", at: r(128, f) }, { label: "02 · learn my taste", at: r(128, f) }, { label: "03 · edit", sub: "hl", at: r(128, f) + 0.25 }] });
const tiles = (f: number): BrollProps => ({ type: "vtiles", text: "MONTAGE", subtitle: "نبعثلك الـ dossier و الـ prompts", textAt: r(133, f) });
const profile = (f: number): BrollProps => ({ type: "vprofile", text: "Karim", handle: V === "klifi" ? "@klifi.karim" : "@ai.bettounsi", subtitle: V === "klifi" ? "AI & Web 🇹🇳" : "الـ AI بالتونسي 🇹🇳", cta: "Follow", textAt: r(137, f) });

const broll: Item<BrollProps>[] = [];
// a page: items slide in at their time (seconds, absolute) under each other; theme scroll = one long scrolling page
const page = (a: number, b: number, theme: string, items: [number, (f: number) => BrollProps][], extra: Partial<BrollProps> = {}) =>
  broll.push(B(a, b, { type: "vpage", text: "", theme, ...extra, scenes: items.map(([t, mk]) => ({ ...mk(t), from: +(t - a).toFixed(2) })) }));
if (V === "klifi") {
  const chapK: [number, string][] = [[0, "الـ setup بلاش"], [S(21), "Claude"], [S(35), "dossier واحد"], [S(52), "الأدوات"], [S(66), "الذوق"], [S(82), "Edit"],
    [S(96), "Feedback"], [S(107), "Karim Studio"], [S(117), "أهم حاجة"], [S(126), "MONTAGE"]];
  chapK.forEach(([t, text], i) => broll.push(B(t, chapK[i + 1]?.[0] ?? DUR, { type: "vchapter", text })));
  broll.push(B(0, S(10), show));
  page(S(10), S(107), "scroll-page", [
    [S(10), setup],
    [S(21), head("01 · Claude", "تحمّل *Claude*")], [S(23), progress], [S(28), tabs], [S(30), browser],
    [S(35), head("02 · dossier", "dossier *واحد*")], [S(36), tree], [S(44), local],
    [S(52), head("03 · الأدوات", "ما تركّب *حتى شي*")], [S(53), manual], [S(57), install],
    [S(66), head("04 · الذوق", "هنا *السرّ*")], [S(69), reels], [S(74), taste],
    [S(82), head("05 · Edit", "اعمل *montage*")], [S(83), clip], [S(85), edit], [S(89), ticks],
    [S(96), head("06 · Feedback", "ما عجبكش؟")], [S(99), voice], [S(104), fixed]]);
  broll.push(B(S(107), S(117), proof(S(107))));
  broll.push(B(S(117), S(126), punch));
  broll.push(B(S(126), S(129), kit(S(126))));
  broll.push(B(S(129), S(136), tiles(S(129))));
  broll.push(B(S(136), DUR, profile(S(136))));
  for (const b of broll) if (b.props.type !== "vchapter") (b.props as BrollProps & { area?: object }).area = { top: 0.27, bottom: 0.745, left: 0.12, right: 0.94 };
} else {
// tools as a network (more visual than a terminal for the big-face look)
const tools = (f: number): BrollProps => ({ type: "vnetwork", text: "", emoji: LOGO.claude, chip: "tools",
  uiItems: [{ emoji: LOGO.remotion, label: "Remotion", at: r(60, f) }, { emoji: LOGO.ffmpeg, label: "FFmpeg", at: r(61, f) }, { emoji: LOGO.openai, label: "Whisper", at: r(63, f) }] });
const chap: [number, string][] = [[0, "Claude"], [S(35), "dossier"], [S(52), "الأدوات"], [S(66), "الذوق"], [S(82), "Edit"], [S(126), "MONTAGE"]];
chap.forEach(([t, text], i) => broll.push(B(t, chap[i + 1]?.[0] ?? DUR, { type: "vchapter", text })));
const heads: [number, number, string, string][] = [
  [0, S(10), "الصوت هذا AI", "و حتى الـ montage"], [S(10), S(21), "Montage بـ Claude", "الـ setup الكل بلاش"], [S(21), S(35), "تحلّ Claude", "Code · على الـ PC"],
  [S(35), S(52), "dossier واحد", "و Claude يشوفو"], [S(52), S(66), "تلاثة أدوات", "ما تركّب حتى شي"], [S(66), S(82), "هنا السرّ", "تعلّم، ما تكوبيش"],
  [S(82), S(96), "اعمل montage", "و هو يقصّ و يكتب"], [S(96), S(107), "ما عجبكش؟", "vocal"], [S(107), S(117), "Karim Studio", "بنيتها بـ Claude"],
  [S(117), S(126), "أهم حاجة", "Claude ما يعرفش ذوقك"], [S(126), DUR, "اكتب MONTAGE", "نبعثلك الـ setup"]];
heads.forEach(([a, b, text, subtitle], i) => broll.push(B(a, b, { type: "vhead", text, subtitle, instant: i === 0, textAt: i === 0 ? 0 : 0.35 })));
// big face (no scene): 0 → S(10) hook, S(66) → S(69) «و هنا السرّ يا جماعة!», S(96) → S(99) «ما عجبكش حاجة؟», S(117) → S(126) punchline
const sc: [number, number, (f: number) => BrollProps][] = [
  [S(10), S(21), setup], [S(21), S(28), progress], [S(28), S(30), tabs], [S(30), S(35), browser], [S(35), S(44), tree], [S(44), S(52), local],
  [S(52), S(57), manual], [S(57), S(66), tools],
  [S(69), S(74), reels], [S(74), S(82), taste], [S(82), S(85), clip], [S(85), S(89), edit], [S(89), S(96), ticks],
  [S(99), S(104), voice], [S(104), S(107), fixed], [S(107), S(117), proof],
  [S(126), S(129), kit], [S(129), S(136), tiles], [S(136), DUR, profile]];
sc.forEach(([a, b, mk], i) => broll.push(B(a, b, { ...mk(a), dock: i % 2 ? "top" : "bottom" })));
}

// 3) sound: no nasheed; one sound for every thing that moves, a whoosh on every scroll, risers into the big moments
const sfx: Item<SfxProps>[] = [];
const addS = (t: number, name: string, volume = 0.6) => sfx.push({ id: `s${sfx.length}`, start: +t.toFixed(2), end: +(t + 1).toFixed(2), props: { name, volume } });
const soundsFor = (p: BrollProps, t0: number) => {
  const ta = p.textAt !== undefined && p.textAt < 50 ? t0 + p.textAt : undefined;
  if (p.type === "vhead") { addS(t0, "whoosh_med_01", 0.5); addS(t0 + 0.12, "pop_02", 0.5); }
  if (p.type === "vtitle") addS(t0 + 0.08, p.theme === "dark" ? "hit_heavy_01" : "pop_02", 0.6);
  if (p.type === "vstamp" && ta !== undefined) addS(ta, "hit_heavy_01", 0.65);
  if (p.type === "vprogress") { addS(t0 + 0.1, "scifi_click_01", 0.4); if (ta !== undefined) { addS(ta, "ui_success_01", 0.6); addS(ta + 0.3, "ui_click_01", 0.65); } }
  if (p.type === "vswitch" && ta !== undefined) addS(ta, "click_mech_01", 0.75);
  if (p.type === "vcard" && ta !== undefined) addS(ta, "ui_click_01", 0.7);
  if (p.type === "vvoice") { addS(t0 + 0.1, "notification_01", 0.55); if (ta !== undefined) addS(ta, "ui_success_01", 0.6); }
  if (p.type === "vshot" && ta !== undefined) addS(ta, "swipe_01", 0.65);
  if (p.type === "vtree") addS(t0 + 0.1, "pop_01", 0.5);
  for (const u of p.uiItems ?? []) {
    if (u.at === undefined) continue;
    const t = t0 + u.at;
    if (p.type === "vcode") addS(t, "typing_01", 0.55);
    else if (p.type === "vlist" && p.theme !== "strike") addS(t, "ui_ding_01", 0.45);
    else if (p.theme === "strike") addS(t + 0.25, "ui_fail_01", 0.6);
    else if (p.type === "vdrop") addS(t, "pop_02", 0.45);
    else if (p.type !== "vswitch" && p.type !== "vstamp") addS(t, "pop_01", 0.5);
  }
};
for (const b of broll) {
  const ty = b.props.type;
  if (ty === "vchapter") { if (b.start > 0.5) addS(b.start, "ui_ding_01", 0.3); continue; }
  if (ty === "vhead") { if (b.start > 0.5) addS(b.start + 0.05, "pop_02", 0.3); continue; }
  if (b.start > 0.5) addS(b.start, ty === "vshot" ? "whoosh_rise_01" : "whoosh_short_01", 0.5);
  if (ty === "vshow") {
    const per = (b.end - b.start) / (b.props.scenes?.length || 1);
    b.props.scenes?.forEach((k, i) => { addS(b.start + i * per + (k.textAt ?? k.uiItems?.[0]?.at ?? 0.5), i === 0 ? "ui_success_01" : i === 1 ? "pop_02" : "click_mech_01", 0.55); if (i) addS(b.start + i * per, "whoosh_short_01", 0.4); });
  } else if (ty === "vpage") {
    b.props.scenes?.forEach((k, i) => { const t0 = b.start + (k.from ?? 0); if (i && k.type !== "vhead") addS(t0, "swoosh", 0.4); soundsFor(k, t0); });
  } else soundsFor(b.props, b.start);
}
addS(0, "hit_bass_01", 0.45);                       // a punch on frame 0 with «شوفو!»
addS(S(66) - 0.35, "riser_metal_01", 0.4);          // into «هنا السرّ»
addS(S(117) - 0.45, "riser_bass_01", 0.5);          // into the punchline
addS(S(130), "typing_01", 0.6);
addS(S(134), "notification_01", 0.7);
if (V === "bettounsi") for (const t of [S(66), S(96), S(117)]) addS(t, "whoosh_rise_01", 0.5);   // the face comes back big   // the face comes back big
sfx.sort((a, b) => a.start - b.start);

const project: Project = {
  ...p0, name: V === "klifi" ? "MONTAGE_v9_klifi_trial" : "MONTAGE_v9_ai_bettounsi", layout: "voice", styleId: "style3", avatar: "cartoon",
  voiceMode: V === "klifi" ? "rail" : "headline", series: V === "klifi" ? "KARIM / AI WORKFLOWS" : "AI BETTOUNSI", igHandle: V === "klifi" ? "@klifi.karim" : "@ai.bettounsi", faceLight: 0,
  tracks: { ...p0.tracks, captions, broll, sfx, icons: [], zoom: [], effects: [] },
} as Project;
const res = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project, label: `Style 3 MONTAGE v9 ${V}`, changed: ["captions", "broll", "sfx"] }) });
console.log(res.status, V, `captions ${captions.length} · broll ${broll.length} · sfx ${sfx.length} · ${DUR.toFixed(1)} s`);
