// MONTAGE v6 (2 Dec 2026): energetic voice (Charon, "!" instead of "…", 15% faster: Karim found v5 "slow, like a robot"),
// V1's winning hook «الصوت هذا موش صوتي». Two versions from the same voice (Karim's rule), no nasheed baked in (he adds a
// vocal-only one inside Instagram):
//   klifi      → @klifi.karim TRIAL: @mrcreates.ai's format (format only): rail + word-by-word top line, and each chapter is
//                a scrolling PAGE (vpage) where cards stack under each other, the page scrolls up, then the cards scatter.
//   bettounsi  → @ai.bettounsi: the big talking face (headline look): avatar big on the hook / «هنا السرّ» / «ما عجبكش» /
//                the punchline, docked top-bottom (it glides) while one scene per phrase plays.
//   npx tsx scripts/style3-montage-v6.ts klifi|bettounsi
import "dotenv/config";
import { readFileSync } from "node:fs";
import * as si from "simple-icons";
import type { BrollProps, CaptionProps, Item, Project, SfxProps, Word } from "../src/lib/types";
import { BASE } from "../server/paths";

const V = process.argv[2] === "bettounsi" ? "bettounsi" : "klifi";
const ID = V === "klifi" ? "p_R6klifi1" : "p_R6bsuWE9";   // p_R6klifi1 = a disk copy of p_R6bsuWE9 (same voice, same transcript)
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
const SHOT = `data:image/jpeg;base64,${readFileSync("D:/KarimStudio/styles/style-3/Raw Footage/montage-claude/karim_studio_editor.jpg").toString("base64")}`;

// 1) captions: the script text, timed on the transcript words
const KEY = /^(montage|Claude|Code|Chat|dossier|Raw|Footage|References|Exports|Remotion|FFmpeg|Whisper|AI|setup|بلاش|prompts|navigateur|السرّ|style|vocal|hook|Karim|Studio|ذوقك|MONTAGE|follow|sous-titres|zooms|sons)$/;
const phrases: [string, number, number][] = [
  ["الصوت هذا موش صوتي!", 0, 3], ["و حتى الـ montage، ما عملتوش بيدي!", 4, 8], ["نوريك الـ setup الكل، بلاش:", 9, 12], ["dossier واحد، تلاثة أدوات، تلاثة prompts!", 13, 18],
  ["أوّل حاجة: تحمّل Claude على الـ PC.", 19, 24], ["تحلّ Code، موش الـ Chat،", 25, 28], ["و موش في الـ navigateur!", 29, 31],
  ["تعمل dossier واحد فيه:", 32, 35], ["Raw Footage، References، و Exports.", 36, 40], ["تختارو في Claude Code،", 41, 44], ["و هكا يشوف الفيديوات متاعك!", 45, 48],
  ["ما تركّب حتى شي بيدك!", 49, 53], ["تقولّو: ركّبلي Remotion، FFmpeg، و Whisper.", 54, 61],
  ["و هنا السرّ!", 62, 63], ["تحطّ تلاثة لخمسة reels تعجبك،", 64, 69], ["و تقولّو: تعلّم الـ style متاعهم،", 70, 73], ["أما ما تكوبيش!", 74, 76],
  ["تحطّ الفيديو الخام،", 77, 79], ["و تكتبلو: اعمل montage!", 80, 82], ["يقصّ السكتات، يحطّ الـ sous-titres،", 83, 86], ["الـ zooms و الـ sons.", 87, 88],
  ["ما عجبكش حاجة؟", 89, 91], ["تبعثلو vocal: كبّر الـ hook!", 92, 96], ["و هو يصلّح.", 97, 98],
  ["بالطريقة هاذي بنيت Karim Studio،", 99, 103], ["و الفيديو هذا خرج منها!", 104, 107],
  ["أهم حاجة:", 108, 109], ["Claude ما يعرفش ذوقك،", 110, 113], ["كان ما وريتهولوش!", 114, 117],
  ["تحب الـ dossier و الـ prompts؟", 118, 121], ["اكتب MONTAGE في commentaire،", 122, 125], ["و نبعثهملك بلاش! و اعمل follow!", 126, 130],
];
const captions: Item<CaptionProps>[] = phrases.map(([text, a, b], k) => {
  const parts = text.split(/\s+/);
  const t0 = S(a), t1 = E(b);
  const len = parts.map((w) => Math.max(2, w.replace(/[،؟:.…!]/g, "").length));
  const tot = len.reduce((x, y) => x + y, 0);
  let acc = 0;
  const words: Word[] = parts.map((w, i) => {
    const s = t0 + (acc / tot) * (t1 - t0); acc += len[i];
    return { text: w, start: +s.toFixed(3), end: +(t0 + (acc / tot) * (t1 - t0)).toFixed(3) };
  });
  if (k === 0) words.slice(0, 2).forEach((w) => { w.start = -0.25; });   // frame 0: the first words are already on screen
  const hl = parts.map((w, i) => (KEY.test(w.replace(/[،؟:.…!]/g, "")) ? i : -1)).filter((i) => i >= 0);
  const next = phrases[k + 1] ? S(phrases[k + 1][1]) : DUR;
  return { id: `c${k}`, start: +t0.toFixed(3), end: +Math.min(next, t1 + 0.3).toFixed(3), props: { text, words, lang: "ar", hl, ...(V === "klifi" ? { size: 58 } : {}) } as CaptionProps };
});

// 1b) klifi trial only (Karim 2 Dec: test English subtitles on the main account): one English line per phrase, in the
// safe zone above Instagram's caption/buttons (y 0.79); the scenes move up to make room (area bottom 0.745)
const EN = ["This voice isn't mine!", "And I didn't edit this video by hand either!", "I'll show you the whole setup, free:", "one folder, three tools, three prompts!",
  "First: download Claude on your PC.", "Open Code, not Chat,", "and not in the browser!", "Make one folder with:", "Raw Footage, References and Exports.",
  "Pick it in Claude Code,", "so it can see your videos!", "Don't install anything by hand!", "Tell it: install Remotion, FFmpeg and Whisper.",
  "And here's the secret!", "Drop in 3 to 5 reels you like,", "and tell it: learn their style,", "but don't copy!", "Drop in your raw video,", "and write: edit it!",
  "It cuts the silences, adds subtitles,", "zooms and sounds.", "Don't like something?", "Send a voice note: make the hook bigger!", "And it fixes it.",
  "That's how I built Karim Studio,", "and this video came out of it!", "Most important:", "Claude doesn't know your taste,", "unless you show it!",
  "Want the folder and the prompts?", "Comment MONTAGE,", "and I'll send them free! And follow!"];
if (EN.length !== phrases.length) throw new Error(`EN has ${EN.length} lines for ${phrases.length} phrases`);
if (V === "klifi") phrases.forEach(([, a, b], k) => {
  const parts = EN[k].split(/\s+/), t0 = S(a), t1 = E(b), step = (t1 - t0) / parts.length;
  const words: Word[] = parts.map((w, i) => ({ text: w, start: +(t0 + i * step).toFixed(3), end: +(t0 + (i + 1) * step).toFixed(3) }));
  captions.push({ id: `en${k}`, start: captions[k].start, end: captions[k].end, props: { text: EN[k], words, lang: "en", hl: [], size: 38, y: 0.79 } as CaptionProps });
});

// 2) the demo elements (shared): `r(i, from)` = seconds from `from` to word i
let n = 0;
const B = (start: number, end: number, props: BrollProps): Item<BrollProps> => ({ id: `b${n++}`, start: +start.toFixed(2), end: +end.toFixed(2), props });
const r = (i: number, from: number) => +Math.max(0, S(i) - from).toFixed(2);
const show: BrollProps = { type: "vshow", text: "الصوت هذا *AI*", subtitle: "و حتى الـ montage", scenes: [
  { type: "vprogress", text: "Claude", subtitle: "Desktop app", emoji: LOGO.claude, cta: "OPEN", textAt: 0.6 },
  { type: "vdrop", text: "Raw Footage", subtitle: "Raw Footage", emoji: "📁", uiItems: [{ emoji: "🎬", label: "clip_001.mp4", at: 0.6 }] },
  { type: "vswitch", text: "Claude Code", emoji: LOGO.claude, textAt: 0.25, uiItems: [{ emoji: "☁️", label: "Cloud" }, { emoji: "💻", label: "Local" }] }] };
const setup = (from: number): BrollProps => ({ type: "vtitle", text: "الـ setup الكل *بلاش*", uiItems: [
  { emoji: "📁", label: "1 dossier", at: r(13, from) }, { emoji: "🛠️", label: "3 أدوات", at: r(15, from) }, { emoji: "💬", label: "3 prompts", at: r(17, from) }] });
const progress = (from: number): BrollProps => ({ type: "vprogress", text: "Claude", subtitle: "Desktop app · Anthropic", emoji: LOGO.claude, cta: "OPEN", textAt: r(24, from) });
const tabs = (from: number): BrollProps => ({ type: "vcard", text: "Claude", subtitle: "Chat · Cowork · Code", emoji: LOGO.claude, cta: "Code", chip: "✓", textAt: r(26, from),
  uiItems: [{ label: "Chat", at: 0.05 }, { label: "Cowork", at: 0.12 }, { label: "Code", at: r(26, from) }] });
const browser = (from: number): BrollProps => ({ type: "vlist", text: "موش في", theme: "strike", chip: "لا ❌", textAt: r(31, from), uiItems: [{ emoji: LOGO.chrome, label: "claude.ai · navigateur", at: 0.1 }] });
const tree = (from: number): BrollProps => ({ type: "vtree", text: "Montage", subtitle: "على الـ PC متاعك", emoji: "📁",
  uiItems: [{ emoji: "🎬", label: "Raw Footage", at: r(36, from) }, { emoji: "⭐", label: "References", at: r(38, from) }, { emoji: "📤", label: "Exports", at: r(40, from) }] });
const local = (from: number): BrollProps => ({ type: "vswitch", text: "Claude Code", emoji: LOGO.claude, subtitle: "~/Desktop/Montage", textAt: r(43, from),
  uiItems: [{ emoji: "☁️", label: "Cloud" }, { emoji: "💻", label: "Local" }, { label: "lecture", at: r(46, from) }, { label: "écriture", at: r(47, from) }] });
const manual = (from: number): BrollProps => ({ type: "vstamp", text: "Installation manuelle", subtitle: "à la main", emoji: "🧰", theme: "ok", chip: "موش لازم ✓", textAt: r(52, from),
  uiItems: [{ label: "Installer Remotion", at: 0.1 }, { label: "Installer FFmpeg", at: 0.2 }, { label: "Installer Whisper", at: 0.3 }] });
const install = (from: number): BrollProps => ({ type: "vcode", text: "", subtitle: "Claude Code", chip: "LOCAL", uiItems: [
  { label: "> ركّبلي Remotion, FFmpeg, Whisper", sub: "hl", at: r(55, from) }, { label: "✓ remotion", at: r(58, from) }, { label: "✓ ffmpeg", at: r(59, from) }, { label: "✓ whisper", at: r(61, from) }] });
const tools = (from: number): BrollProps => ({ type: "vnetwork", text: "", emoji: LOGO.claude, chip: "tools",
  uiItems: [{ emoji: LOGO.remotion, label: "Remotion", at: r(58, from) }, { emoji: LOGO.ffmpeg, label: "FFmpeg", at: r(59, from) }, { emoji: LOGO.openai, label: "Whisper", at: r(61, from) }] });
const reels = (from: number): BrollProps => ({ type: "vdrop", text: "References", subtitle: "References", emoji: "📁",
  uiItems: [0, 1, 2, 3, 4].map((k) => ({ emoji: LOGO.instagram, label: `reel ${k + 1}`, at: +(r(65, from) + k * ((r(69, from) - r(65, from)) / 4)).toFixed(2) })) });
const taste = (from: number): BrollProps => ({ type: "vcode", text: "", subtitle: "prompt-02.md", chip: "TASTE", uiItems: [
  { label: "# Learn my taste", at: 0.1 }, { label: "pacing · captions · colours", at: r(72, from) }, { label: "Inspired, not a copy.", sub: "hl", at: r(75, from) }] });
const clip = (from: number): BrollProps => ({ type: "vdrop", text: "Raw Footage", subtitle: "Raw Footage", emoji: "📁", uiItems: [{ emoji: "🎬", label: "clip_001.mp4", at: r(79, from) }] });
const edit = (from: number): BrollProps => ({ type: "vcode", text: "", subtitle: "Claude Code", chip: "LOCAL", uiItems: [{ label: "> اعمل montage", sub: "hl", at: r(81, from) }] });
const ticks = (from: number): BrollProps => ({ type: "vlist", text: "Claude يخدم", uiItems: [
  { emoji: "✂️", label: "السكتات", at: r(84, from) }, { emoji: "💬", label: "sous-titres", at: r(86, from) }, { emoji: "🔍", label: "zooms", at: r(87, from) }, { emoji: "🔊", label: "sons", at: r(88, from) }] });
const voice = (from: number): BrollProps => ({ type: "vvoice", text: "كبّر الـ *hook*", subtitle: "vocal", chip: "الـ hook", textAt: r(96, from) });
const fixed = (from: number): BrollProps => ({ type: "vlist", text: "", uiItems: [{ label: "هو يصلّح ✓", at: r(97, from) }] });
const proof = (from: number): BrollProps => ({ type: "vshot", text: "بنيتها بـ Claude", subtitle: "Karim Studio", media: SHOT, focus: [0.465, 0.36], count: 2, textAt: r(104, from) });
const punch: BrollProps = { type: "vtitle", text: "Claude ما يعرفش *ذوقك*", theme: "dark" };
const kit = (from: number): BrollProps => ({ type: "vcode", text: "", subtitle: "MONTAGE · بلاش", chip: "FREE", uiItems: [
  { label: "📁 dossier template", at: r(119, from) }, { label: "01 · check the tools", at: r(120, from) }, { label: "02 · learn my taste", at: r(121, from) }, { label: "03 · edit", sub: "hl", at: r(121, from) + 0.25 }] });
const tiles = (from: number): BrollProps => ({ type: "vtiles", text: "MONTAGE", subtitle: "نبعثلك الـ dossier و الـ prompts", textAt: r(126, from) });
const profile = (from: number): BrollProps => ({ type: "vprofile", text: "Karim", handle: V === "klifi" ? "@klifi.karim" : "@ai.bettounsi", subtitle: V === "klifi" ? "AI & Web 🇹🇳" : "الـ AI بالتونسي 🇹🇳", cta: "Follow", textAt: r(129, from) });

const broll: Item<BrollProps>[] = [];
if (V === "klifi") {
  // rail chapters; each chapter = one scrolling page (items slide in under each other, `from` = seconds into the page)
  const chap: [number, string][] = [[0, "الـ setup بلاش"], [S(19), "Claude"], [S(32), "dossier واحد"], [S(49), "الأدوات"], [S(62), "الذوق"], [S(77), "Edit"],
    [S(89), "Feedback"], [S(99), "Karim Studio"], [S(108), "أهم حاجة"], [S(118), "MONTAGE"]];
  chap.forEach(([t, text], i) => broll.push(B(t, chap[i + 1]?.[0] ?? DUR, { type: "vchapter", text })));
  const page = (a: number, b: number, items: [number, (from: number) => BrollProps][]) =>
    broll.push(B(a, b, { type: "vpage", text: "", scenes: items.map(([i, mk]) => { const st = S(i); return { ...mk(st), from: +(st - a).toFixed(2) }; }) }));
  broll.push(B(0, S(9), show));
  broll.push(B(S(9), S(19), setup(S(9))));
  page(S(19), S(32), [[19, progress], [25, tabs], [29, browser]]);
  page(S(32), S(49), [[32, tree], [41, local]]);
  page(S(49), S(62), [[49, manual], [54, install]]);
  page(S(62), S(77), [[62, () => ({ type: "vtitle", text: "هنا *السرّ*" })], [64, reels], [70, taste]]);
  page(S(77), S(89), [[77, clip], [80, edit], [83, ticks]]);
  page(S(89), S(99), [[89, voice], [97, fixed]]);
  broll.push(B(S(99), S(108), proof(S(99))));
  broll.push(B(S(108), S(118), punch));
  broll.push(B(S(118), S(122), kit(S(118))));
  broll.push(B(S(122), S(129), tiles(S(122))));
  broll.push(B(S(129), DUR, profile(S(129))));
} else {
  // headline look: tabs + one headline per beat; the big avatar talks where there is no scene, docks top/bottom otherwise
  const chap: [number, string][] = [[0, "Claude"], [S(32), "dossier"], [S(49), "الأدوات"], [S(62), "الذوق"], [S(77), "Edit"], [S(118), "MONTAGE"]];
  chap.forEach(([t, text], i) => broll.push(B(t, chap[i + 1]?.[0] ?? DUR, { type: "vchapter", text })));
  const heads: [number, number, string, string][] = [
    [0, S(9), "الصوت هذا AI", "و حتى الـ montage"], [S(9), S(19), "Montage بـ Claude", "الـ setup الكل بلاش"], [S(19), S(32), "تحلّ Claude", "Code · على الـ PC"],
    [S(32), S(49), "dossier واحد", "و Claude يشوفو"], [S(49), S(62), "تلاثة أدوات", "ما تركّب حتى شي"], [S(62), S(77), "هنا السرّ", "تعلّم، ما تكوبيش"],
    [S(77), S(89), "اعمل montage", "و هو يقصّ و يكتب"], [S(89), S(99), "ما عجبكش؟", "vocal"], [S(99), S(108), "Karim Studio", "بنيتها بـ Claude"],
    [S(108), S(118), "أهم حاجة", "Claude ما يعرفش ذوقك"], [S(118), DUR, "اكتب MONTAGE", "نبعثلك الـ setup"]];
  heads.forEach(([a, b, text, subtitle], i) => broll.push(B(a, b, { type: "vhead", text, subtitle, instant: i === 0, textAt: i === 0 ? 0 : 0.4 })));
  const sc: [number, number, (from: number) => BrollProps][] = [
    [S(9), S(19), setup], [S(19), S(25), progress], [S(25), S(29), tabs], [S(29), S(32), browser], [S(32), S(41), tree], [S(41), S(49), local],
    [S(49), S(54), manual], [S(54), S(62), tools],
    // S(62) → S(64): «و هنا السرّ!» = big avatar
    [S(64), S(70), reels], [S(70), S(77), taste], [S(77), S(80), clip], [S(80), S(83), edit], [S(83), S(89), ticks],
    // S(89) → S(92): «ما عجبكش حاجة؟» = big avatar
    [S(92), S(99), voice], [S(99), S(108), proof],
    // S(108) → S(118): the punchline = big avatar
    [S(118), S(122), kit], [S(122), S(129), tiles], [S(129), DUR, profile]];
  sc.forEach(([a, b, mk], i) => broll.push(B(a, b, { ...mk(a), dock: i % 2 ? "top" : "bottom" })));
}

if (V === "klifi") for (const b of broll) if (b.props.type !== "vchapter") (b.props as BrollProps & { area?: object }).area = { top: 0.27, bottom: 0.745, left: 0.12, right: 0.94 };

// 3) sound: one sound per thing that happens (also inside the pages); no music (the nasheed is added in Instagram)
const sfx: Item<SfxProps>[] = [];
const addS = (t: number, name: string, volume = 0.6) => sfx.push({ id: `s${sfx.length}`, start: +t.toFixed(2), end: +(t + 1).toFixed(2), props: { name, volume } });
const soundsFor = (p: BrollProps, t0: number) => {
  const ta = p.textAt !== undefined && p.textAt < 50 ? t0 + p.textAt : undefined;
  if (p.type === "vtitle") addS(t0 + 0.08, p.theme === "dark" ? "hit_heavy_01" : "pop_02", 0.55);
  if (p.type === "vstamp" && ta !== undefined) addS(ta, "hit_heavy_01", 0.6);
  if (p.type === "vprogress" && ta !== undefined) { addS(ta, "ui_success_01", 0.55); addS(ta + 0.35, "ui_click_01", 0.65); }
  if (p.type === "vswitch" && ta !== undefined) addS(ta, "click_mech_01", 0.7);
  if (p.type === "vcard" && ta !== undefined) addS(ta, "ui_click_01", 0.65);
  if (p.type === "vvoice") { addS(t0 + 0.12, "notification_01", 0.5); if (ta !== undefined) addS(ta, "ui_success_01", 0.55); }
  if (p.type === "vshot" && ta !== undefined) addS(ta, "swipe_01", 0.6);
  for (const u of p.uiItems ?? []) {
    if (u.at === undefined) continue;
    const t = t0 + u.at;
    if (p.type === "vcode") addS(t, "typing_01", 0.5);
    else if (p.type === "vlist" && p.theme !== "strike") addS(t, "ui_ding_01", 0.4);
    else if (p.theme === "strike") addS(t + 0.3, "ui_fail_01", 0.55);
    else if (p.type !== "vswitch") addS(t, "pop_01", 0.45);
  }
};
for (const b of broll) {
  const ty = b.props.type;
  if (ty === "vchapter") { if (b.start > 0.5) addS(b.start, "ui_ding_01", 0.3); continue; }
  if (ty === "vhead") { if (b.start > 0.5) addS(b.start + 0.05, "pop_02", 0.28); continue; }
  if (b.start > 0.5) addS(b.start, ty === "vshot" || ty === "vpage" ? "whoosh_rise_01" : "whoosh_short_01", 0.45);
  if (ty === "vshow") {
    const per = (b.end - b.start) / (b.props.scenes?.length || 1);
    b.props.scenes?.forEach((k, i) => { addS(b.start + i * per + (k.textAt ?? k.uiItems?.[0]?.at ?? 0.5), i === 0 ? "ui_success_01" : i === 1 ? "pop_01" : "click_mech_01", 0.5); if (i) addS(b.start + i * per, "whoosh_short_01", 0.35); });
  } else if (ty === "vpage") {
    b.props.scenes?.forEach((k, i) => { const t0 = b.start + (k.from ?? 0); if (i) addS(t0, "swoosh", 0.35); soundsFor(k, t0); });
    addS(b.end - 0.3, "whoosh_med_01", 0.4);   // the cards scatter
  } else soundsFor(b.props, b.start);
}
addS(S(108) - 0.4, "riser_bass_01", 0.45);
addS(S(123), "typing_01", 0.6);
addS(S(126), "notification_01", 0.7);
if (V === "bettounsi") for (const t of [S(62), S(89), S(108)]) addS(t, "whoosh_rise_01", 0.45);   // the avatar comes back big

const project: Project = {
  ...p0, name: V === "klifi" ? "MONTAGE_v6_klifi_trial" : "MONTAGE_v6_ai_bettounsi", layout: "voice", styleId: "style3", avatar: "cartoon",
  voiceMode: V === "klifi" ? "rail" : "headline", series: V === "klifi" ? "KARIM / AI WORKFLOWS" : "AI BETTOUNSI", igHandle: V === "klifi" ? "@klifi.karim" : "@ai.bettounsi", faceLight: 0,
  tracks: { ...p0.tracks, captions, broll, sfx, icons: [], zoom: [], effects: [] },
} as Project;
const res = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project, label: `Style 3 MONTAGE v6 ${V}`, changed: ["captions", "broll", "sfx"] }) });
console.log(res.status, V, `captions ${captions.length} · broll ${broll.length} · sfx ${sfx.length}`);
