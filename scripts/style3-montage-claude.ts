// Style 3 reel "كيفاش تعمل montage بـ Claude" (27 Nov 2026, for the new account @ai.bettounsi): AI voice Charon (Gemini TTS, not a clone of Karim's voice),
// project p_x6dhI8fQ. Captions use the SCRIPT text (Whisper's darija spelling is wrong), timed on the transcript words.
//   npx tsx scripts/style3-montage-claude.ts            → writes the edit into the project (undo-able in the editor)
import "dotenv/config";
import type { BrollProps, CaptionProps, Item, Project, SfxProps, Word } from "../src/lib/types";
import { BASE } from "../server/paths";
import { readFileSync } from "node:fs";
import * as si from "simple-icons";

// real logos (Karim: "use real icons like Claude and every one"): simple-icons SVGs in their brand colour,
// Remotion's own logo from its installed package; inlined as data URIs so the render needs no download
const svg = (i: { path: string; hex: string }) => `data:image/svg+xml;base64,${Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${i.hex}" d="${i.path}"/></svg>`).toString("base64")}`;
const LOGO = {
  claude: svg(si.siClaude), ffmpeg: svg(si.siFfmpeg), openai: svg(si.siOpenai), chrome: svg(si.siGooglechrome),
  instagram: svg(si.siInstagram), markdown: svg(si.siMarkdown),
  remotion: `data:image/png;base64,${readFileSync("node_modules/@remotion/studio-server/web/favicon.png").toString("base64")}`,
};

const ID = "p_x6dhI8fQ";
const get = async <T>(u: string) => (await (await fetch(`${BASE}${u}`)).json()) as T;
const tw = await get<{ i: number; text: string; start: number; end: number }[]>(`/api/projects/${ID}/transcript`);
const { project: p0 } = await get<{ project: Project }>(`/api/projects/${ID}`);
const S = (i: number) => tw[i].start, E = (i: number) => tw[i].end;

// 1) captions: one phrase per item, script words spread over the transcript span (by length); KEY words go in blue boxes
const KEY = /^(montage|Claude|Code|dossier|Raw|Footage|References|Exports|Remotion|FFmpeg|Whisper|السرّ|style|sous-titres|zooms|hook|ذوقك|MONTAGE|feedback|prompts|AI)$/;
const phrases: [string, number, number][] = [
  ["الصوت هذا موش صوتي…", 0, 3], ["و حتى الـ montage ما عملتوش بيدي.", 4, 8], ["كيفاش؟ عطيني دقيقة.", 9, 11],
  ["أوّل حاجة: تحلّ تطبيق Claude على الـ PC،", 12, 18], ["تمشي لـ Code، و تخدم في dossier", 19, 23], ["على الـ PC متاعك، موش في الـ navigateur.", 24, 29],
  ["تعمل dossier واحد فيه تلاثة:", 30, 34], ["Raw Footage للفيديوات الخام،", 35, 38], ["References للـ reels اللي تعجبك،", 39, 42], ["و Exports للنتيجة.", 43, 45],
  ["تقول لـ Claude يركّبلك تلاثة أدوات:", 46, 51], ["Remotion للـ montage، FFmpeg للفيديو،", 52, 55], ["و Whisper باش يكتب الكلام.", 56, 60],
  ["هنا السرّ:", 61, 62], ["تعطيه تلاثة ولا خمسة reels تعجبك،", 63, 68], ["و تقولّو: تعلّم الـ style متاعهم،", 69, 74], ["أما ما تكوبيش.", 75, 77],
  ["تحطّ الفيديو الخام،", 78, 80], ["و تكتبلو: اعمل montage.", 81, 85], ["يقصّ السكتات، يحطّ الـ sous-titres،", 86, 89], ["الـ zooms و الـ sons.", 90, 92],
  ["ما عجبكش حاجة؟ تقولّو بالكلام:", 93, 98], ["كبّر الـ hook، ولا نحّي الكتيبة من على وجهي،", 99, 106], ["و هو يصلّح.", 107, 108],
  ["أهم حاجة في الكل:", 109, 112], ["Claude ما يعرفش ذوقك، كان ما وريتهولوش.", 113, 119],
  ["يعني: Claude Code، dossier واحد،", 120, 124], ["تلاثة أدوات، الذوق متاعك، و الـ feedback.", 125, 129],
  ["تحب الـ prompts اللي نستعمل فيهم؟", 130, 134], ["اكتب MONTAGE في commentaire، و اعمل follow.", 135, 141],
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
  const hl = parts.map((w, i) => (KEY.test(w.replace(/[،؟:.…]/g, "")) ? i : -1)).filter((i) => i >= 0);
  const next = phrases[k + 1] ? S(phrases[k + 1][1]) : p0.source!.duration;
  return { id: `vc${k}`, start: +t0.toFixed(3), end: +Math.min(next, t1 + 0.4).toFixed(3), props: { text, words, lang: "ar", hl } as CaptionProps };
});

// 2) chapters, one headline per beat, one scene per sentence (at = seconds from the scene start)
let n = 0;
const B = (start: number, end: number, props: BrollProps): Item<BrollProps> => ({ id: `vb${n++}`, start: +start.toFixed(2), end: +end.toFixed(2), props });
const at = (i: number, from: number) => +(S(i) - from).toFixed(2);
const DUR = p0.source!.duration;
const c1 = S(12), c2 = S(30), c3 = S(46), c4 = S(61) - 0.2, c5 = S(78) - 0.2, c6 = S(93) - 0.2, punch = S(109) - 0.2, recap = S(120) - 0.2, cta = S(130) - 0.2;
const broll: Item<BrollProps>[] = [
  B(0, c2, { type: "vchapter", text: "Claude Code" }),
  B(c2, c3, { type: "vchapter", text: "dossier واحد" }),
  B(c3, c4, { type: "vchapter", text: "الأدوات" }),
  B(c4, c5, { type: "vchapter", text: "الذوق متاعك" }),
  B(c5, c6, { type: "vchapter", text: "Edit" }),
  B(c6, DUR, { type: "vchapter", text: "Feedback" }),

  B(0, c1, { type: "vhead", text: "الصوت هذا AI", subtitle: "و حتى الـ montage", textAt: at(4, 0) }),
  B(c1, c2, { type: "vhead", text: "تحلّ Claude", subtitle: "Code · على الـ PC", textAt: at(19, c1) }),
  B(c2, c3, { type: "vhead", text: "dossier واحد", subtitle: "فيه تلاثة", textAt: at(34, c2) }),
  B(c3, c4, { type: "vhead", text: "تلاثة أدوات", subtitle: "Remotion · FFmpeg · Whisper", textAt: at(52, c3) }),
  B(c4, c5, { type: "vhead", text: "هنا السرّ", subtitle: "تعلّم، ما تكوبيش", textAt: at(75, c4) }),
  B(c5, c6, { type: "vhead", text: "اعمل montage", subtitle: "و هو يقصّ و يكتب", textAt: at(86, c5) }),
  B(c6, punch, { type: "vhead", text: "قولّو بالكلام", subtitle: "كبّر الـ hook", textAt: at(99, c6) }),
  B(punch, recap, { type: "vhead", text: "أهم حاجة", subtitle: "Claude ما يعرفش ذوقك", textAt: at(113, punch) }),
  B(recap, cta, { type: "vhead", text: "الخلاصة", subtitle: "6 خطوات", textAt: 0.5 }),
  B(cta, DUR, { type: "vhead", text: "اكتب MONTAGE", subtitle: "نبعثلك الـ prompts", textAt: at(135, cta) }),

  // v2 (Karim: "too boring, more action, motion for every word, more sound"): one scene per phrase, a change every 1.5-2.5 s
  // hook v3 (trial insights: 66% skip in the first 2 s when frame 0 was the avatar alone): the promise is on screen
  // from frame 0 (no fade-in), the tools' logos pop in, then the finished file; the avatar stays small in its corner
  B(0, S(4), { type: "vtitle", text: "كيفاش تعمل *montage*", subtitle: "بـ Claude؟", instant: true, textAt: 0, uiItems: [
    { emoji: LOGO.claude, label: "Claude", at: 0.15 }, { emoji: LOGO.remotion, label: "Remotion", at: 0.4 },
    { emoji: LOGO.ffmpeg, label: "FFmpeg", at: 0.65 }, { emoji: "✅", label: "montage.mp4", at: 0.95 }] }),
  B(S(4), S(9), { type: "vtitle", text: "حتى الـ montage *AI*" }),
  B(S(9), S(12), { type: "vtitle", text: "عطيني", count: 60, chip: " ثانية" }),
  // 01 Claude Code
  B(S(12), S(16), { type: "vlevel", text: "Claude Code", count: 1, subtitle: "تحلّ التطبيق" }),
  B(S(16), S(19), { type: "vcard", text: "Claude", subtitle: "Desktop app", emoji: LOGO.claude, cta: "OPEN", chip: "PC ✓", textAt: 0.5 }),
  B(S(19), S(21), { type: "vcard", text: "Claude", subtitle: "Chat · Cowork · Code", emoji: LOGO.claude, cta: "Code", chip: "✓", textAt: at(20, S(19)),
    uiItems: [{ label: "Chat", at: 0.1 }, { label: "Cowork", at: 0.25 }, { label: "Code", at: at(20, S(19)) }] }),
  B(S(21), S(27), { type: "vtree", text: "dossier", subtitle: "على الـ PC متاعك", emoji: "💻",
    uiItems: [{ emoji: "📁", label: "dossier", at: at(23, S(21)) }, { emoji: "💻", label: "PC متاعك", at: at(25, S(21)) }] }),
  B(S(27), S(30), { type: "vlist", text: "موش في", theme: "strike", chip: "لا ❌", textAt: at(29, S(27)), uiItems: [{ emoji: LOGO.chrome, label: "navigateur", at: at(29, S(27)) }] }),
  // 02 dossier واحد
  B(S(30), S(35), { type: "vlevel", text: "dossier واحد", count: 2, subtitle: "فيه تلاثة" }),
  B(S(35), S(46), { type: "vtree", text: "Karim Studio", subtitle: "D:\KarimStudio", emoji: "📁",
    uiItems: [{ emoji: "🎬", label: "Raw Footage", at: 0.1 }, { emoji: "⭐", label: "References", at: at(39, S(35)) }, { emoji: "📤", label: "Exports", at: at(44, S(35)) }] }),
  // 03 الأدوات
  B(S(46), S(52), { type: "vlevel", text: "تلاثة أدوات", count: 3, subtitle: "Claude يركّبهم" }),
  B(S(52), S(54), { type: "vcard", text: "Remotion", subtitle: "الـ montage", emoji: LOGO.remotion, cta: "RENDER", chip: "1/3", textAt: 0.6 }),
  B(S(54), S(56), { type: "vcard", text: "FFmpeg", subtitle: "الفيديو", emoji: LOGO.ffmpeg, cta: "CONVERT", chip: "2/3", textAt: 0.6 }),
  B(S(56), S(61), { type: "vcard", text: "Whisper", subtitle: "OpenAI · يكتب الكلام", emoji: LOGO.openai, cta: "TRANSCRIBE", chip: "3/3", textAt: at(59, S(56)) }),
  // 04 الذوق متاعك
  B(S(61), S(63), { type: "vtitle", text: "هنا *السرّ*" }),
  B(S(63), S(69), { type: "vnetwork", text: "", emoji: LOGO.claude, chip: "reels",
    uiItems: [1, 2, 3, 4, 5].map((k) => ({ emoji: LOGO.instagram, label: `reel ${k}`, at: at(64, S(63)) + (k - 1) * 0.22 })) }),
  B(S(69), S(75), { type: "vcode", text: "", subtitle: "prompt-02.md", chip: "TASTE", uiItems: [
    { label: "# Learn my taste", at: 0.1 }, { label: "pacing · captions", at: at(72, S(69)) }, { label: "colours · motion", at: at(73, S(69)) },
    { label: "style متاعهم", sub: "hl", at: at(74, S(69)) }] }),
  B(S(75), S(78), { type: "vlist", text: "أما", theme: "strike", chip: "ما تكوبيش", textAt: at(77, S(75)), uiItems: [{ emoji: "📋", label: "copy / paste", at: at(76, S(75)) }] }),
  // 05 Edit
  B(S(78), S(81), { type: "vlevel", text: "Edit", count: 5, subtitle: "تحطّ الفيديو الخام" }),
  B(S(81), S(86), { type: "vcode", text: "", subtitle: "Claude Code", chip: "CHAT", uiItems: [{ label: "> اعمل montage", sub: "hl", at: at(84, S(81)) }] }),
  B(S(86), S(93), { type: "vlist", text: "Claude يخدم", uiItems: [
    { emoji: "✂️", label: "السكتات", at: at(87, S(86)) }, { emoji: "💬", label: "sous-titres", at: at(89, S(86)) }, { emoji: "🔍", label: "zooms", at: at(90, S(86)) }, { emoji: "🔊", label: "sons", at: at(92, S(86)) }] }),
  // 06 Feedback
  B(S(93), S(99), { type: "vlevel", text: "Feedback", count: 6, subtitle: "بالكلام" }),
  B(S(99), S(102), { type: "vtitle", text: "كبّر الـ *hook*" }),
  B(S(102), S(107), { type: "vtitle", text: "نحّي الكتيبة *من على وجهي*" }),
  B(S(107), S(109), { type: "vcard", text: "Claude", subtitle: "يصلّح…", emoji: LOGO.claude, cta: "FIXED", chip: "✓", textAt: 0.4 }),
  // punchline: S(109)-S(113) = the big avatar alone, then the line on a dark stage (dark once per video)
  B(S(113), S(120), { type: "vtitle", text: "Claude ما يعرفش *ذوقك*", theme: "dark" }),
  // recap
  B(S(120), S(130), { type: "vsteps", text: "", uiItems: ["Claude Code", "dossier واحد", "تلاثة أدوات", "الذوق متاعك", "Edit", "Feedback"]
    .map((label, i) => ({ label, at: [at(121, S(120)), at(123, S(120)), at(125, S(120)), at(127, S(120)), at(128, S(120)), at(129, S(120))][i] })) }),
  // CTA
  B(S(130), S(135), { type: "vcode", text: "", subtitle: "3 prompts", chip: "FREE", uiItems: [
    { label: "01 · check the tools", at: 0.2 }, { label: "02 · learn my taste", at: 0.6 }, { label: "03 · edit", sub: "hl", at: 1.0 }] }),
  B(S(135) - 0.1, S(139), { type: "vtiles", text: "MONTAGE", subtitle: "Karim بعثلك الـ prompts", textAt: at(136, S(135) - 0.1) }),
  B(S(139), DUR, { type: "vprofile", text: "Karim", handle: "@ai.bettounsi", subtitle: "الـ AI بالتونسي 🇹🇳", cta: "Follow", textAt: at(141, S(139)) }),
];

// 3) sound v2: whoosh into every scene, pop on each element, click on buttons, ding on ticks, fail on crossed-out items,
// typing under code/keyword, level-up on chapters, riser + hit on the punchline. NO music (the nasheed bed is added after export).
const sfx: Item<SfxProps>[] = [];
const addS = (t: number, name: string, volume = 0.8) => sfx.push({ id: `vs${sfx.length}`, start: +t.toFixed(2), end: +(t + 1).toFixed(2), props: { name, volume } });
for (const b of broll) {
  const ty = b.props.type;
  if (ty === "vchapter" || ty === "vhead") continue;
  if (b.start > 0.5) addS(b.start, ty === "vlevel" ? "whoosh_rise_01" : "whoosh_short_01", 0.5);
  if (ty === "vlevel") addS(b.start + 0.25, "ui_success_01", 0.55);
  if (ty === "vtitle") addS(b.start + 0.1, b.props.theme === "dark" ? "hit_heavy_01" : "pop_02", 0.55);
  if (ty === "vcard" && b.props.textAt !== undefined) addS(b.start + b.props.textAt, "ui_click_01", 0.65);
  for (const u of b.props.uiItems ?? []) {
    const t = b.start + (u.at ?? 0);
    if (ty === "vcode") addS(t, "typing_01", 0.55);
    else if (ty === "vsteps") addS(t, "ui_ding_01", 0.45);
    else if (b.props.theme === "strike") addS(t, "ui_fail_01", 0.55);
    else addS(t, "pop_01", 0.55);
  }
}
addS(S(109) - 0.4, "riser_bass_01", 0.45);
addS(S(135), "typing_01", 0.65);
addS(S(138), "notification_01", 0.75);
addS(S(141), "ui_click_01", 0.7);


const project: Project = {
  ...p0, name: "MONTAGE_claude_style3", layout: "voice", styleId: "style3", avatar: "cartoon", voiceMode: "headline", series: "KARIM / AI WORKFLOWS", igHandle: "@ai.bettounsi", faceLight: 0,
  tracks: { ...p0.tracks, captions, broll, sfx, icons: [], zoom: [], effects: [] },
} as Project;
const r = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project, label: "Style 3 MONTAGE edit (Claude)", changed: ["captions", "broll", "sfx"] }) });
console.log(r.status, `captions ${captions.length} · broll ${broll.length} · sfx ${sfx.length}`);
