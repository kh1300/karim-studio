// Reel REVISION (14 Dec 2026). Karim: "a prompt that summarizes all your lessons, with quizzes and questions like the devoir".
// Lessons from STAGE (75-82% skipped in the first 3 s): no «شوفو», the result is on screen at frame 0, 38 s instead of 60.
// Demo = the prompt really run on a real course (Wikiversité, Suites arithmétiques, CC BY-SA): content/ai.bettounsi/REVISION/DEMO_OUTPUT.md
// Voice Sadachbia --speed 1.2, then slowed to 1.1× (Karim, 14 Dec): 41 s. Two versions, sound effects only:
//   klifi      → @klifi.karim TRIAL: rail + full-page scroll (one screen per part) + English line
//   bettounsi  → @ai.bettounsi: big talking face, one scene per phrase, docks
//   npx tsx scripts/style3-revision.ts klifi|bettounsi
import "dotenv/config";
import * as si from "simple-icons";
import type { BrollProps, CaptionProps, Item, Project, SfxProps, Word } from "../src/lib/types";
import { BASE } from "../server/paths";

const V: string = process.argv[2] === "klifi" ? "klifi" : "bettounsi";
const ID = V === "klifi" ? "p_eVGLklif" : "p_eVGLl5ql";   // 14 Dec: voice 1.1× (the 1.2× voice slowed, its transcript scaled ×1.2/1.1); klifi = disk copy
const get = async <T>(u: string) => (await (await fetch(`${BASE}${u}`)).json()) as T;
const tw = await get<{ i: number; text: string; start: number; end: number }[]>(`/api/projects/${ID}/transcript`);
const { project: p0 } = await get<{ project: Project }>(`/api/projects/${ID}`);
const S = (i: number) => tw[i].start, E = (i: number) => tw[i].end;
const DUR = p0.source!.duration;
const svg = (i: { path: string; hex: string }) => `data:image/svg+xml;base64,${Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${i.hex}" d="${i.path}"/></svg>`).toString("base64")}`;
const LOGO = { claude: svg(si.siClaude), openai: svg(si.siOpenai), gemini: svg(si.siGooglegemini) };

// 1) captions
const KEY = /^(devoir|prompt|درس|PDF|slides|ChatGPT|Claude|Gemini|NotebookLM|الكروشيات|résumé|chapitre|formules|hors|cours|fiche|quiz|blanc|barème|نوطة|REVISION|بلاش|خير)$/;
const W = (a: number, b: number): [number, number] => [S(a), E(b)];
const phrases: [string, [number, number]][] = [
  ["باك ولا devoir بعد العطلة؟", W(0, 4)], ["هذا الـ prompt يلخّصلك أي درس!", W(5, 11)], ["تحطّ الدرس الكل: PDF، slides،", W(12, 16)], ["حتى تصاور الكرّاس.", W(17, 19)],
  ["في ChatGPT، Claude، Gemini، ولا NotebookLM.", W(20, 27)], ["و تبدّل كان اللي بين الكروشيات:", W(28, 32)], ["الـ matière، الـ date، و نوع الـ examen.", W(33, 36)],
  ["يعطيك résumé لكل chapitre:", W(37, 40)], ["définitions، formules، و exemples!", W(41, 43)], ["و ما يخترع شي:", W(44, 46)],
  ["اللي موش في الدرس، يكتبلك hors cours.", W(47, 54)], ["و fiche وحدة لليلة الـ examen.", W(55, 58)], ["من بعد quiz،", W(59, 61)],
  ["و devoir blanc على نفس ستيل الـ devoirs متاعك، بالـ barème!", W(62, 69)], ["تجاوب، يصحّحلك، يعطيك نوطة،", W(70, 74)], ["و يقلّك أنهو chapitre تعاود.", W(75, 80)],
  ["الـ AI ما يقراش في بلاصتك،", W(81, 85)], ["يخلّيك تقرا خير!", W(86, 88)], ["تحب الـ prompt؟", W(89, 90)], ["اكتب REVISION في commentaire،", W(91, 94)], ["و نبعثهولك بلاش!", W(95, 97)],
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
  if (k === 0) words.forEach((w) => { w.start = -0.25; });
  const hl = parts.map((w, i) => (KEY.test(w.replace(/[،؟:.…!]/g, "")) ? i : -1)).filter((i) => i >= 0);
  const next = phrases[k + 1] ? phrases[k + 1][1][0] : DUR;
  return { id: `c${k}`, start: +Math.max(0, t0).toFixed(3), end: +Math.min(next, t1 + 0.3).toFixed(3), props: { text, words, lang: "ar", hl, ...(V === "klifi" ? { size: 58 } : {}) } as CaptionProps };
});
if (V === "klifi") {
  const EN = ["Bac, or a test after the holidays?", "This prompt summarizes any lesson for you!", "Put in the whole lesson: PDF, slides,", "even photos of your notebook.",
    "In ChatGPT, Claude, Gemini or NotebookLM.", "Only change what's between the brackets:", "the subject, the date, and the type of exam.",
    "It gives you a summary for every chapter:", "definitions, formulas and examples!", "And it makes nothing up:", "if it's not in your lesson, it writes \"not in the course\".",
    "And one sheet for the night before the exam.", "Then a quiz,", "and a practice test in the style of your own tests, with the marking scheme!",
    "You answer, it corrects you, gives you a mark,", "and tells you which chapter to go back to.", "AI doesn't study for you,", "it helps you study better!",
    "Want the prompt?", "Comment REVISION,", "and I'll send it free!"];
  if (EN.length !== phrases.length) throw new Error(`EN ${EN.length} vs ${phrases.length}`);
  phrases.forEach(([, [t0, t1]], k) => {
    const parts = EN[k].split(/\s+/), step = (t1 - t0) / parts.length;
    captions.push({ id: `en${k}`, start: captions[k].start, end: captions[k].end, props: { text: EN[k], lang: "en", hl: [], size: 38, y: 0.79,
      words: parts.map((w, i) => ({ text: w, start: +(t0 + i * step).toFixed(3), end: +(t0 + (i + 1) * step).toFixed(3) })) } as CaptionProps });
  });
}

// 2) the demo elements (f = when the element starts; times inside are relative to it). Every value comes from DEMO_OUTPUT.md.
let n = 0;
const B = (start: number, end: number, props: BrollProps): Item<BrollProps> => ({ id: `b${n++}`, start: +start.toFixed(2), end: +end.toFixed(2), props });
const at = (t: number, f: number) => +Math.max(0, t - f).toFixed(2);
const r = (i: number, f: number) => at(S(i), f);
const promise = (f: number): BrollProps => ({ type: "vtitle", text: "أي *درس*", uiItems: [
  { emoji: "📝", label: "résumé", at: r(8, f) }, { emoji: "❓", label: "quiz", at: r(9, f) }, { emoji: "📄", label: "devoir blanc", at: r(10, f) }] });
const fileDrop = (f: number): BrollProps => ({ type: "vdrop", text: "Chat", subtitle: "Chat", emoji: "💬", uiItems: [
  { emoji: "📄", label: "Suites_arithmetiques.pdf", at: r(15, f) }, { emoji: "📊", label: "slides.pptx", at: r(16, f) }, { emoji: "📷", label: "cahier.jpg", at: r(19, f) }] });
const modelsList = (f: number): BrollProps => ({ type: "vlist", text: "", uiItems: [
  { emoji: LOGO.openai, label: "ChatGPT", at: r(21, f) }, { emoji: LOGO.claude, label: "Claude", at: r(23, f) }, { emoji: LOGO.gemini, label: "Gemini", at: r(24, f) }, { emoji: "📓", label: "NotebookLM", at: r(26, f) }] });
const promptCard = (f: number): BrollProps => ({ type: "vcode", text: "", subtitle: "prompt REVISION", chip: "COPIER", uiItems: [
  { label: "Tu es mon prof particulier. Je joins tous mes cours.", at: r(28, f) },
  { label: "Matière : [Maths · Suites]", sub: "hl", at: r(33, f) },
  { label: "Examen : [devoir de contrôle · janvier]", sub: "hl", at: r(34, f) },
  { label: "Type : [QCM + exercices]", sub: "hl", at: r(36, f) }] });
const resume = (f: number): BrollProps => ({ type: "vcode", text: "", subtitle: "Résumé · Suites arithmétiques", chip: "CHAPITRE 2", uiItems: [
  { label: "Définition : u(n+1) = u(n) + r", at: r(41, f) },
  { label: "Formule : u(n) = u(0) + n × r", sub: "hl", at: r(42, f) },
  { label: "Exemple : u(0) = −3, r = 3,5 → u(11) = 35,5", at: r(43, f) }] });
const horsCours = (f: number): BrollProps => ({ type: "vstamp", text: "Somme d'une suite géométrique ?", subtitle: "question", emoji: "❓", chip: "hors cours", textAt: r(53, f),
  uiItems: [{ label: "pas dans tes documents", at: 0.1 }] });
const fiche = (f: number): BrollProps => ({ type: "vcard", text: "Fiche express", subtitle: "u(n) = u(0) + n·r · S = nb × (1er + dernier) / 2", emoji: "📄", cta: "1 page", chip: "✓ la veille", textAt: r(57, f) });
const quiz = (f: number): BrollProps => ({ type: "vlist", text: "", uiItems: [
  { emoji: "❓", label: "u(11) = ?  B · 35,5 ✓", at: r(60, f) }, { emoji: "❓", label: "r = −6 → décroissante ✓", at: r(61, f) }] });
const devoir = (f: number): BrollProps => ({ type: "vcode", text: "", subtitle: "Devoir blanc · /20", chip: "BARÈME", uiItems: [
  { label: "Exercice 1 · QCM · 5 pts", at: r(63, f) },
  { label: "Exercice 2 · 6 pts : S = 1 + 3 + 5 + … + 131", sub: "hl", at: r(66, f) },
  { label: "Exercice 3 · 9 pts : sens de variation", at: r(69, f) }] });
const score = (f: number): BrollProps => ({ type: "vprogress", text: "Correction", subtitle: "à revoir : Somme des termes", emoji: "✏️", cta: "14/20", textAt: r(74, f) });
const punch: BrollProps = { type: "vtitle", text: "الـ AI ما يقراش *في بلاصتك*", theme: "dark" };
const tiles = (f: number): BrollProps => ({ type: "vtiles", text: "REVISION", subtitle: "نبعثلك الـ prompt كامل", textAt: r(91, f) });
const profile = (f: number): BrollProps => ({ type: "vprofile", text: "Karim", handle: V === "klifi" ? "@klifi.karim" : "@ai.bettounsi", subtitle: V === "klifi" ? "AI & Web 🇹🇳" : "الـ AI بالتونسي 🇹🇳", cta: "Follow", textAt: r(97, f) });
const head = (chip: string, text: string) => (): BrollProps => ({ type: "vhead", chip, text });
// frame 0: the result is already on screen (what you get → the résumé → the mark). @ai.bettounsi has the hook in its vhead, so no title twice.
const show = (): BrollProps => ({ type: "vshow", text: V === "klifi" ? "باك ولا *devoir*؟" : "", subtitle: V === "klifi" ? "أي درس يتلخّص" : undefined, scenes: [
  { type: "vlist", text: "", uiItems: [{ emoji: "📝", label: "Résumé · Suites ✓", at: -0.6 }, { emoji: "❓", label: "Quiz · 15 QCM", at: -0.5 }, { emoji: "📄", label: "Devoir blanc · /20", at: -0.4 }] },
  { type: "vcode", text: "", subtitle: "Résumé", chip: "✓", uiItems: [{ label: "u(n) = u(0) + n × r", sub: "hl", at: 0.05 }] },
  { type: "vprogress", text: "Correction", subtitle: "à revoir : Somme des termes", emoji: "✏️", cta: "14/20", textAt: 0.5 }] });

const broll: Item<BrollProps>[] = [];
const page = (a: number, b: number, theme: string, items: [number, (f: number) => BrollProps][]) =>
  broll.push(B(a, b, { type: "vpage", text: "", theme, scenes: items.map(([t, mk]) => ({ ...mk(t), from: +(t - a).toFixed(2) })) }));
if (V === "klifi") {
  const chap: [number, string][] = [[0, "Révision"], [S(12), "Cours"], [S(28), "Prompt"], [S(37), "Résumé"], [S(59), "Quiz"], [S(81), "أهم حاجة"], [S(89), "REVISION"]];
  chap.forEach(([t, text], i) => broll.push(B(t, chap[i + 1]?.[0] ?? DUR, { type: "vchapter", text })));
  broll.push(B(0, S(12), show()));   // the hook + «هذا الـ prompt…» over the showreel (~3.7 s, ~1.2 s per result)
  page(S(12), S(81), "scroll-page", [
    [S(12), head("01 · Le cours", "حطّ الدرس *الكل*")], [S(12) + 0.2, fileDrop], [S(20), modelsList],
    [S(28), head("02 · Le prompt", "بدّل اللي بين *[ ]*")], [S(28) + 0.2, promptCard],
    [S(37), head("03 · Résumé", "لكل *chapitre*")], [S(37) + 0.2, resume], [S(44), horsCours], [S(55), fiche],
    [S(59), head("04 · Quiz", "و *devoir blanc*")], [S(59) + 0.2, quiz], [S(62), devoir], [S(70), score]]);
  broll.push(B(S(81), S(89), punch));
  broll.push(B(S(89), S(95), tiles(S(89))));
  broll.push(B(S(95), DUR, profile(S(95))));
  for (const b of broll) if (b.props.type !== "vchapter") (b.props as BrollProps & { area?: object }).area = { top: 0.27, bottom: 0.745, left: 0.12, right: 0.94 };
} else {
  const chap: [number, string][] = [[0, "Révision"], [S(28), "Prompt"], [S(37), "Résumé"], [S(59), "Quiz"], [S(89), "REVISION"]];
  chap.forEach(([t, text], i) => broll.push(B(t, chap[i + 1]?.[0] ?? DUR, { type: "vchapter", text })));
  const heads: [number, number, string, string][] = [
    [0, S(12), "باك ولا devoir؟", "أي درس يتلخّص"], [S(12), S(28), "حطّ الدرس الكل", "PDF · slides · تصاور"], [S(28), S(37), "الـ prompt", "بدّل اللي بين [ ]"],
    [S(37), S(55), "résumé لكل chapitre", "و ما يخترع شي"], [S(55), S(59), "fiche وحدة", "لليلة الـ examen"], [S(59), S(81), "quiz و devoir blanc", "بالـ barème"],
    [S(81), S(89), "أهم حاجة", "تقرا خير"], [S(89), DUR, "اكتب REVISION", "نبعثلك الـ prompt"]];
  heads.forEach(([a, b, text, subtitle], i) => broll.push(B(a, b, { type: "vhead", text, subtitle, instant: i === 0, textAt: i === 0 ? 0 : 0.35 })));
  // 14 Dec (Karim): big face speaks the hook full size (0 → S(5)), like STAGE; the scenes start on «هذا الـ prompt…»; the punchline is face only
  const sc: [number, number, (f: number) => BrollProps][] = [
    [S(5), S(12), promise], [S(12), S(20), fileDrop], [S(20), S(28), modelsList], [S(28), S(37), promptCard], [S(37), S(44), resume],
    [S(44), S(55), horsCours], [S(55), S(59), fiche], [S(59), S(62), quiz], [S(62), S(70), devoir], [S(70), S(81), score], [S(89), S(95), tiles], [S(95), DUR, profile]];
  sc.forEach(([a, b, mk], i) => broll.push(B(a, b, { ...mk(a), dock: i % 2 ? "top" : "bottom" })));
}

// 3) sound effects only (no nasheed): one sound for every thing that moves
const sfx: Item<SfxProps>[] = [];
const addS = (t: number, name: string, volume = 0.6) => sfx.push({ id: `s${sfx.length}`, start: +t.toFixed(2), end: +(t + 1).toFixed(2), props: { name, volume } });
const soundsFor = (p: BrollProps, t0: number) => {
  const ta = p.textAt !== undefined && p.textAt < 50 ? t0 + p.textAt : undefined;
  if (p.type === "vhead") { addS(t0, "whoosh_med_01", 0.5); addS(t0 + 0.12, "pop_02", 0.5); }
  if (p.type === "vtitle") addS(t0 + 0.08, p.theme === "dark" ? "hit_heavy_01" : "pop_02", 0.6);
  if (p.type === "vstamp" && ta !== undefined) addS(ta, "hit_heavy_01", 0.65);
  if (p.type === "vprogress") { addS(t0 + 0.1, "scifi_click_01", 0.4); if (ta !== undefined) { addS(ta, "ui_success_01", 0.6); addS(ta + 0.3, "notification_01", 0.6); } }
  if (p.type === "vswitch" && ta !== undefined) addS(ta, "click_mech_01", 0.75);
  if (p.type === "vcard" && ta !== undefined) addS(ta, "ui_click_01", 0.7);
  for (const u of p.uiItems ?? []) {
    if (u.at === undefined) continue;
    const t = t0 + u.at;
    if (p.type === "vcode") addS(t, "typing_01", 0.55);
    else if (p.type === "vlist") addS(t, "ui_ding_01", 0.45);
    else if (p.type === "vdrop") addS(t, "pop_02", 0.45);
    else if (p.type !== "vswitch" && p.type !== "vstamp") addS(t, "pop_01", 0.5);
  }
};
for (const b of broll) {
  const ty = b.props.type;
  if (ty === "vchapter") { if (b.start > 0.5) addS(b.start, "ui_ding_01", 0.3); continue; }
  if (ty === "vhead") { if (b.start > 0.5) addS(b.start + 0.05, "pop_02", 0.3); continue; }
  if (b.start > 0.5) addS(b.start, "whoosh_short_01", 0.5);
  if (ty === "vshow") {
    const per = (b.end - b.start) / (b.props.scenes?.length || 1);
    b.props.scenes?.forEach((k, i) => { addS(b.start + i * per + (k.textAt ?? k.uiItems?.[0]?.at ?? 0.4), i === 0 ? "hit_heavy_01" : i === 1 ? "ui_ding_01" : "ui_success_01", 0.55); if (i) addS(b.start + i * per, "whoosh_short_01", 0.4); });
  } else if (ty === "vpage") {
    b.props.scenes?.forEach((k, i) => { const t0 = b.start + (k.from ?? 0); if (i && k.type !== "vhead") addS(t0, "swoosh", 0.35); soundsFor(k, t0); });
  } else soundsFor(b.props, b.start);
}
addS(0, "hit_bass_01", 0.45);
addS(S(81) - 0.45, "riser_bass_01", 0.5);
addS(S(91), "typing_01", 0.6);
addS(S(95), "notification_01", 0.7);
if (V === "bettounsi") addS(S(81), "whoosh_rise_01", 0.5);   // the face comes back big
sfx.sort((a, b) => a.start - b.start);

const project: Project = {
  ...p0, name: V === "klifi" ? "REVISION_klifi_trial" : "REVISION_ai_bettounsi", layout: "voice", styleId: "style3", avatar: "cartoon",
  voiceMode: V === "klifi" ? "rail" : "headline", series: V === "klifi" ? "KARIM / AI WORKFLOWS" : "AI BETTOUNSI", igHandle: V === "klifi" ? "@klifi.karim" : "@ai.bettounsi", faceLight: 0,
  tracks: { ...p0.tracks, captions, broll, sfx, icons: [], zoom: [], effects: [] },
} as Project;
const res = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project, label: `REVISION ${V}`, changed: ["captions", "broll", "sfx"] }) });
console.log(res.status, V, `captions ${captions.length} · broll ${broll.length} · sfx ${sfx.length} · ${DUR.toFixed(1)} s`);
