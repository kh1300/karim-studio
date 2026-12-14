// @klifi.karim TRIAL version of reel 1 · Épisode 2 "Motion graphics بلا After Effects" (1 Dec 2026), keyword MOTION.
// Karim (1 Dec): V1's big talking avatar on frame 0 held best; the avatar should be big in the middle when nothing is on
// screen and glide to the top or the bottom (small) when a scene comes in. Every reel gets 2 versions: this one (headline
// look, trial reel on the main account) and the rail one for @ai.bettounsi (scripts/style3-motion-ep2.ts).
// AI voice Charon (Gemini TTS, not a clone of Karim's voice), project p_hOVoRE9n, script = SCRIPTS_15 reel 1.
// Lesson from the 3 MONTAGE versions (NewPost, 1 Dec): 66-79% left in the first 3 s and V3's payment-form opening
// read like an ad. So frame 0 = the promise in big text + real animations already playing (vshow), then the V3 body
// (rail, one action per phrase). Remotion is "free for individuals" (company licence beyond 3 people), not "open source".
//   npx tsx scripts/style3-motion-ep2.ts            → writes the edit into the project (undo-able in the editor)
import "dotenv/config";
import { existsSync, readFileSync } from "node:fs";
import * as si from "simple-icons";
import type { BrollProps, CaptionProps, Item, Project, SfxProps, Word } from "../src/lib/types";
import { BASE } from "../server/paths";

const ID = "p_dhJSn6m_";   // same voice as p_hOVoRE9n (transcript copied from it)
const DIR = "D:/KarimStudio/styles/style-3/Raw Footage/motion-ep2";
const get = async <T>(u: string) => (await (await fetch(`${BASE}${u}`)).json()) as T;
const tw = await get<{ i: number; text: string; start: number; end: number }[]>(`/api/projects/${ID}/transcript`);
const { project: p0 } = await get<{ project: Project }>(`/api/projects/${ID}`);
const S = (i: number) => tw[i].start, E = (i: number) => tw[i].end;
const DUR = p0.source!.duration;

const svg = (i: { path: string; hex: string }) => `data:image/svg+xml;base64,${Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${i.hex}" d="${i.path}"/></svg>`).toString("base64")}`;
const LOGO = {
  claude: svg(si.siClaude), github: svg(si.siGithub),
  remotion: `data:image/png;base64,${readFileSync("node_modules/@remotion/studio-server/web/favicon.png").toString("base64")}`,
};
// proof: the real Karim Studio editor with THIS project open (falls back to the MONTAGE screenshot)
const shotFile = existsSync(`${DIR}/karim_studio_motion.jpg`) ? `${DIR}/karim_studio_motion.jpg` : "D:/KarimStudio/styles/style-3/Raw Footage/montage-claude/karim_studio_editor.jpg";
const SHOT = `data:image/jpeg;base64,${readFileSync(shotFile).toString("base64")}`;

// 1) captions (rail: the top line, word by word), script text timed on the transcript words
const KEY = /^(animations|animation|After|Effects|Remotion|GitHub|بلاش|code|vidéo|Claude|Code|dossier|download|bar|100%|OPEN|scene|أسرع|render|vertical|reel|motion|graphics|كلام|MOTION|prompt|follow|الصوت)$/;
const phrases: [string, number, number][] = [
  ["تحب animations كيما هاذوما", 0, 4], ["في الـ vidéos متاعك؟", 5, 7],
  ["ما تحتاجش After Effects،", 8, 11], ["و ما تحتاجش تتعلّم animation.", 12, 15],
  ["Remotion:", 16, 16], ["repo على GitHub، بلاش للأفراد،", 17, 21], ["يحوّل الـ code لـ vidéo.", 22, 24],
  ["تقول لـ Claude Code:", 25, 28], ["ركّبلي Remotion في الـ dossier هذا.", 29, 34],
  ["تقولّو بالكلام:", 35, 36], ["download bar يوصل لـ 100%،", 37, 42], ["و يظهر bouton OPEN.", 43, 45],
  ["يكتب الـ scene، و تشوفها تتحرّك.", 46, 49], ["ما عجبتكش؟ تقولّو: أسرع.", 50, 53], ["و هو يصلّح.", 54, 55],
  ["render: fichier vidéo vertical،", 56, 59], ["جاهز للـ reel.", 60, 61],
  ["كل الـ animations اللي في الـ reel هذا تعملو هكا.", 62, 68],
  ["الـ motion graphics ولّات كلام، موش software.", 69, 74],
  ["اكتب MOTION في commentaire", 75, 78], ["نبعثلك الـ prompt،", 79, 81],
  ["و اعمل follow:", 82, 83], ["الـ épisode الجاية، الصوت هذا كيفاش عملتو.", 84, 89],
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

// 2) header tabs + one headline per beat + scenes; the avatar is big (no scene) on the hook, on "ما عجبتكش؟" and on the
// punchline, and docks top / bottom in turn while scenes are on
let n = 0;
const B = (start: number, end: number, props: BrollProps): Item<BrollProps> => ({ id: `b${n++}`, start: +start.toFixed(2), end: +end.toFixed(2), props });
const at = (i: number, from: number) => +(S(i) - from).toFixed(2);
const chap: [number, string][] = [[0, "Motion"], [S(16), "Remotion"], [S(25), "Install"], [S(35), "Scene"], [S(56), "Export"], [S(75), "MOTION"]];
const broll: Item<BrollProps>[] = chap.map(([t, text], i) => B(t, chap[i + 1]?.[0] ?? DUR, { type: "vchapter", text }));
const heads: [number, number, string, string, number?][] = [
  [0, S(16), "Motion graphics", "بلا After Effects"], [S(16), S(25), "Remotion", "code → vidéo"], [S(25), S(35), "جملة وحدة", "و يتركّب"],
  [S(35), S(50), "تحكيلو الـ scene", "بالكلام"], [S(50), S(56), "ما عجبتكش؟", "«أسرع»"], [S(56), S(62), "render", "9:16 جاهز"],
  [S(62), S(69), "Karim Studio", "تعمل هكا"], [S(69), S(75), "الـ motion graphics", "ولّات كلام"], [S(75), DUR, "اكتب MOTION", "نبعثلك الـ prompt"]];
heads.forEach(([a, b, text, subtitle], i) => broll.push(B(a, b, { type: "vhead", text, subtitle, instant: i === 0, textAt: i === 0 ? 0 : 0.5 })));
const sc: [number, number, BrollProps][] = [
  // 0 → S(3): the big avatar talks under the promise; on "كيما هاذوما" the first animation comes in and the avatar glides down
  [S(3), S(8), { type: "vprogress", dock: "bottom", text: "Claude", subtitle: "Desktop app", emoji: LOGO.claude, cta: "OPEN", textAt: at(7, S(3)) }],
  [S(8), S(16), { type: "vstamp", dock: "top", text: "After Effects", subtitle: "abonnement · formation", emoji: "🎞️", theme: "ok", chip: "موش لازم ✓", textAt: at(13, S(8)),
    uiItems: [{ label: "Abonnement", at: 0.15 }, { label: "Formation animation", at: 0.3 }, { label: "Keyframes بيدك", at: 0.45 }] }],
  [S(16), S(22), { type: "vcard", dock: "bottom", text: "Remotion", subtitle: "GitHub · بلاش للأفراد", emoji: LOGO.remotion, cta: "GitHub", chip: "★ code → vidéo", textAt: at(19, S(16)) }],
  [S(22), S(25), { type: "vswitch", dock: "bottom", text: "Remotion", emoji: LOGO.remotion, textAt: at(24, S(22)), uiItems: [{ emoji: "</>", label: "code" }, { emoji: "🎬", label: "vidéo" }] }],
  [S(25), S(35), { type: "vcode", dock: "top", text: "", subtitle: "Claude Code", chip: "LOCAL", uiItems: [
    { label: "> ركّبلي Remotion في الـ dossier هذا", sub: "hl", at: at(29, S(25)) }, { label: "✓ remotion installed", at: at(32, S(25)) }, { label: "✓ Remotion Studio: OK", at: at(34, S(25)) }] }],
  [S(35), S(46), { type: "vvoice", dock: "bottom", text: "download bar → 100% → *OPEN*", subtitle: "vocal", textAt: 99 }],
  [S(46), S(50), { type: "vprogress", dock: "top", text: "Claude", subtitle: "Desktop app · Anthropic", emoji: LOGO.claude, cta: "OPEN", textAt: at(49, S(46)) }],
  // S(50) → S(53): the avatar comes back big: «ما عجبتكش؟ تقولّو:»
  [S(53), S(56), { type: "vvoice", dock: "bottom", text: "«*أسرع*»", subtitle: "vocal", chip: "⚡ x2", textAt: 0.35 }],
  [S(56), S(62), { type: "vdrop", dock: "top", text: "Exports", subtitle: "Exports", emoji: "📁", uiItems: [{ emoji: "🎬", label: "motion.mp4 · 9:16", at: at(59, S(56)) }] }],
  [S(62), S(69), { type: "vshot", dock: "bottom", text: "Remotion + Claude", subtitle: "Karim Studio", media: SHOT, focus: [0.47, 0.33], count: 1.9, textAt: at(66, S(62)) }],
  // S(69) → S(75): punchline, the avatar alone and big
  [S(75), S(82), { type: "vtiles", dock: "bottom", text: "MOTION", subtitle: "نبعثلك الـ prompt", textAt: at(79, S(75)) }],
  [S(82), S(86), { type: "vprofile", dock: "top", text: "Karim", handle: "@klifi.karim", subtitle: "AI & Web 🇹🇳", cta: "Follow", textAt: at(83, S(82)) }],
  [S(86), DUR, { type: "vcard", dock: "top", text: "AI voice", subtitle: "الـ épisode الجاية", emoji: "🎙️", cta: "Épisode 3", chip: "🔔 قريب", textAt: at(88, S(86)) }],
];
for (const [a, b, p] of sc) broll.push(B(a, b, p));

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
    b.props.scenes?.forEach((k, i) => { addS(b.start + i * per + (k.textAt ?? 0.5), i === 2 ? "pop_01" : i === 1 ? "click_mech_01" : "ui_success_01", 0.5); if (i) addS(b.start + i * per, "whoosh_short_01", 0.35); });
  }
  if (ty === "vtitle") addS(b.start + 0.1, b.props.theme === "dark" ? "hit_heavy_01" : "pop_02", 0.55);
  if (ty === "vstamp" && ta !== undefined) addS(ta, "hit_heavy_01", 0.6);
  if (ty === "vprogress" && ta !== undefined) { addS(ta, "ui_success_01", 0.55); addS(ta + 0.4, "ui_click_01", 0.65); }
  if (ty === "vswitch" && ta !== undefined) addS(ta, "click_mech_01", 0.7);
  if (ty === "vcard" && ta !== undefined) addS(ta, "ui_click_01", 0.65);
  if (ty === "vvoice") { addS(b.start + 0.15, "notification_01", 0.5); if (ta !== undefined) addS(ta, "ui_success_01", 0.55); }
  if (ty === "vshot" && ta !== undefined) addS(ta, "swipe_01", 0.6);
  for (const u of b.props.uiItems ?? []) {
    if (u.at === undefined) continue;
    const t = b.start + u.at;
    if (ty === "vcode") addS(t, "typing_01", 0.5);
    else addS(t, "pop_01", 0.5);
  }
}
addS(S(69) - 0.4, "riser_bass_01", 0.45);
for (const t of [S(50), S(69)]) addS(t, "whoosh_rise_01", 0.45);   // the avatar comes back big
addS(S(76), "typing_01", 0.6);
addS(S(79), "notification_01", 0.7);

const project: Project = {
  ...p0, name: "MOTION_ep2_klifi_trial", layout: "voice", styleId: "style3", avatar: "cartoon", voiceMode: "headline", series: "KARIM / AI WORKFLOWS", igHandle: "@klifi.karim", faceLight: 0,
  tracks: { ...p0.tracks, captions, broll, sfx, icons: [], zoom: [], effects: [] },
} as Project;
const r = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project, label: "Style 3 MOTION ép.2 klifi trial (big avatar + docks)", changed: ["captions", "broll", "sfx"] }) });
console.log(r.status, `captions ${captions.length} · broll ${broll.length} · sfx ${sfx.length} · shot ${shotFile.split("/").pop()}`);
