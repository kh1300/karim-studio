// Reel STAGE v3 (10 Dec 2026, "about 60 s, a little faster, faster animation": voice ×1.168 + snappier springs in Voice.tsx). Was: STAGE v2 (10 Dec 2026). Karim: "voice a bit slower, more content: show the prompt and what to fill in, remove
// «à vérifier», add how to connect with email". Voice Sadachbia --speed 1.07 (70 s). Two versions, sound effects only:
//   klifi      → @klifi.karim TRIAL: rail + full-page scroll (one screen per part) + English line
//   bettounsi  → @ai.bettounsi: big talking face, one scene per phrase, docks
//   npx tsx scripts/style3-stage-v2.ts klifi|bettounsi
import "dotenv/config";
import * as si from "simple-icons";
import type { BrollProps, CaptionProps, Item, Project, SfxProps, Word } from "../src/lib/types";
import { BASE } from "../server/paths";

const V: string = process.argv[2] === "klifi" ? "klifi" : "bettounsi";
const ID = V === "klifi" ? "p_fRbrklif" : "p_fRbreSLZ";   // v3: the v2 voice ×1.168 (60 s), v2 timings /1.168   // klifi = disk copy (same voice + transcript)
const get = async <T>(u: string) => (await (await fetch(`${BASE}${u}`)).json()) as T;
const tw = await get<{ i: number; text: string; start: number; end: number }[]>(`/api/projects/${ID}/transcript`);
const { project: p0 } = await get<{ project: Project }>(`/api/projects/${ID}`);
const S = (i: number) => tw[i].start, E = (i: number) => tw[i].end;
const DUR = p0.source!.duration;
const svg = (i: { path: string; hex: string }) => `data:image/svg+xml;base64,${Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${i.hex}" d="${i.path}"/></svg>`).toString("base64")}`;
const LOGO = { claude: svg(si.siClaude), openai: svg(si.siOpenai), gemini: svg(si.siGooglegemini), gmail: svg(si.siGmail) };

// 1) captions
const KEY = /^(stage|prompt|AI|emails|email|ChatGPT|Claude|Gemini|recherche|web|CV|PFE|d'été|entreprise|12|site|postuli|Gmail|OK|STAGE|follow|شوفو|بلاش|Settings|Connectors|Apps|ISET|data|marketing|الكروشيات)$/;
const W = (a: number, b: number): [number, number] => [S(a), E(b)];
const phrases: [string, [number, number]][] = [
  ["شوفو!", W(0, 0)], ["تلوّج على stage و ما لقيتش؟", W(1, 5)], ["prompt واحد،", W(6, 7)], ["و الـ AI يلقالك الـ stage، و يكتبلك الـ emails!", W(8, 13)],
  ["يخدم في ChatGPT، Claude، ولا Gemini.", W(14, 19)], ["أوّل حاجة: شعّل الـ recherche web،", W(20, 24)], ["و حطّ الـ CV متاعك.", W(25, 27)],
  ["و توّا الـ prompt:", W(28, 29)], ["تبدّل كان الحاجات اللي بين الكروشيات.", W(30, 35)], ["وين تقرا: اسم الفاك ولا الـ ISET متاعك.", W(36, 42)],
  ["شنوّة تقرا، و في أنهو عام.", W(43, 47)], ["نوع الـ stage: PFE، ولا stage d'été متاع شهر.", W(48, 54)], ["التواريخ، و الجهة اللي تحب تخدم فيها.", W(55, 61)],
  ["و شنوّة يعجبك: web، data، ولا marketing.", W(62, 67)], ["و الـ AI يقلّب، و يعطيك 12 entreprise", W(68, 72)], ["حقيقية في جهتك!", W(73, 75)],
  ["لكل وحدة: الـ site، كيفاش تـ postuli، و علاش تناسبك.", W(76, 82)], ["تختار اللي عجبوك،", W(83, 85)], ["و يكتبلك email لكل entreprise،", W(86, 89)],
  ["فيه حاجة صحيحة عليها، و على الـ CV متاعك.", W(90, 96)], ["و باش يبعثهم وحدو، اربطو بالـ email متاعك.", W(97, 102)],
  ["في Claude: Settings، Connectors، و تختار Gmail.", W(103, 108)], ["في ChatGPT: Settings، Apps، و تزيد Gmail.", W(109, 115)],
  ["تعطيه الإذن مرّة وحدة،", W(116, 119)], ["و ولّى ينجم يخدم بالـ email متاعك.", W(120, 124)], ["تقولّو OK، و يبعثهم الكل وحدو!", W(125, 129)],
  ["أهم حاجة: الـ AI يلوّج، و انت تتثبّت.", W(130, 135)], ["تحب الـ prompt كامل؟", W(136, 138)], ["اكتب STAGE في commentaire،", W(139, 142)],
  ["و نبعثهولك بلاش! و اعمل follow!", W(143, 147)],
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
  const EN = ["Look!", "Looking for an internship and found nothing?", "One prompt,", "and AI finds your internship and writes your emails!",
    "Works in ChatGPT, Claude or Gemini.", "First: turn on web search,", "and add your CV.", "Now the prompt:", "only change what's between the brackets.",
    "Where you study: your faculty or ISET.", "What you study, and which year.", "Type: final-year project, or a 1-month summer internship.",
    "The dates, and the region you want to work in.", "And what you like: web, data or marketing.", "AI searches and gives you 12 companies", "real ones, in your region!",
    "For each: the website, how to apply, and why it fits.", "Pick the ones you like,", "and it writes an email for each company,", "with something true about them and your CV.",
    "To send them by itself, connect your email.", "In Claude: Settings, Connectors, then Gmail.", "In ChatGPT: Settings, Apps, then add Gmail.", "Give permission once,",
    "and it can work with your email.", "Say OK, and it sends them all!", "Most important: AI searches, you check.", "Want the full prompt?", "Comment STAGE,", "I'll send it free! And follow!"];
  if (EN.length !== phrases.length) throw new Error(`EN ${EN.length} vs ${phrases.length}`);
  phrases.forEach(([, [t0, t1]], k) => {
    const parts = EN[k].split(/\s+/), step = (t1 - t0) / parts.length;
    captions.push({ id: `en${k}`, start: captions[k].start, end: captions[k].end, props: { text: EN[k], lang: "en", hl: [], size: 38, y: 0.79,
      words: parts.map((w, i) => ({ text: w, start: +(t0 + i * step).toFixed(3), end: +(t0 + (i + 1) * step).toFixed(3) })) } as CaptionProps });
  });
}

// 2) the demo elements (f = when the element starts; times inside are relative to it)
let n = 0;
const B = (start: number, end: number, props: BrollProps): Item<BrollProps> => ({ id: `b${n++}`, start: +start.toFixed(2), end: +end.toFixed(2), props });
const at = (t: number, f: number) => +Math.max(0, t - f).toFixed(2);
const r = (i: number, f: number) => at(S(i), f);
const noReply = (f: number): BrollProps => ({ type: "vstamp", text: "Candidatures", subtitle: "Gmail · envoyées", emoji: LOGO.gmail, chip: "0 réponse ✗", textAt: r(5, f),
  uiItems: [{ label: "Stage d'été · envoyé", at: 0.05 }, { label: "PFE · envoyé", at: 0.1 }, { label: "Stage · envoyé", at: 0.15 }] });
const promise = (f: number): BrollProps => ({ type: "vtitle", text: "prompt *واحد*", uiItems: [
  { emoji: "🔎", label: "يلقى الـ stage", at: r(11, f) }, { emoji: "✉️", label: "يكتب الـ emails", at: r(13, f) }] });
const models = (f: number): BrollProps => ({ type: "vnetwork", text: "", emoji: "📝", chip: "AI",
  uiItems: [{ emoji: LOGO.openai, label: "ChatGPT", at: r(16, f) }, { emoji: LOGO.claude, label: "Claude", at: r(18, f) }, { emoji: LOGO.gemini, label: "Gemini", at: r(19, f) }] });
const modelsList = (f: number): BrollProps => ({ type: "vlist", text: "", uiItems: [
  { emoji: LOGO.openai, label: "ChatGPT", at: r(16, f) }, { emoji: LOGO.claude, label: "Claude", at: r(18, f) }, { emoji: LOGO.gemini, label: "Gemini", at: r(19, f) }] });
const webSearch = (f: number): BrollProps => ({ type: "vswitch", text: "Recherche web", emoji: "🌐", textAt: r(23, f), uiItems: [{ label: "Off" }, { emoji: "🌐", label: "On" }] });
const cvDrop = (f: number): BrollProps => ({ type: "vdrop", text: "Chat", subtitle: "Chat", emoji: "💬", uiItems: [{ emoji: "📄", label: "Mon_CV.pdf", at: r(26, f) }] });
// the prompt itself: the student only changes what is between [ ] (each line lands on the word that names it)
const promptCard = (f: number): BrollProps => ({ type: "vcode", text: "", subtitle: "prompt STAGE", chip: "COPIER", uiItems: [
  { label: "Tu es mon conseiller de stage. Je joins mon CV.", at: r(29, f) },
  { label: "Établissement : [ta fac / ISET]", sub: "hl", at: r(38, f) },
  { label: "Spécialité, année : [Génie logiciel, 2ème]", sub: "hl", at: r(43, f) },
  { label: "Stage : [PFE / stage d'été 1 mois]", sub: "hl", at: r(49, f) },
  { label: "Dates, région : [juillet 2027, Sousse]", sub: "hl", at: r(55, f) },
  { label: "Intérêts : [web, data, marketing]", sub: "hl", at: r(63, f) }] });
const list12 = (f: number): BrollProps => ({ type: "vlist", text: "", uiItems: [
  { emoji: "🏢", label: "Entreprise A · Sousse · web", at: r(71, f) }, { emoji: "🏢", label: "Entreprise B · Monastir · data", at: r(72, f) },
  { emoji: "🏢", label: "Entreprise C · Tunis · marketing", at: r(73, f) }, { emoji: "➕", label: "9 autres", at: r(75, f) }] });
const row = (f: number): BrollProps => ({ type: "vcard", text: "Entreprise A", subtitle: "Sousse · développement web", emoji: "🏢", cta: "Postuler", chip: "✓ correspond", textAt: r(80, f),
  uiItems: [{ label: "site", at: r(78, f) }, { label: "postuler", at: r(80, f) }, { label: "pourquoi", at: r(81, f) }] });
const choose = (f: number): BrollProps => ({ type: "vlist", text: "", uiItems: [
  { emoji: "✅", label: "Entreprise A", at: r(83, f) }, { emoji: "✅", label: "Entreprise C", at: r(84, f) }, { emoji: "✅", label: "Entreprise F", at: r(85, f) }] });
const email = (f: number): BrollProps => ({ type: "vcode", text: "", subtitle: "Email · Entreprise A", chip: "PERSO", uiItems: [
  { label: "Objet : Stage d'été · Génie logiciel · juillet", at: r(87, f) }, { label: "Bonjour, votre dernier projet web m'a marqué…", at: r(91, f) },
  { label: "2 projets de mon CV collent à votre activité", sub: "hl", at: r(95, f) }] });
const connect = (f: number): BrollProps => ({ type: "vcard", text: "Gmail", subtitle: "اربطو بالـ email متاعك", emoji: LOGO.gmail, cta: "Connecter", chip: "✓", textAt: r(101, f) });
const claudeSteps = (f: number): BrollProps => ({ type: "vcard", text: "Claude", subtitle: "Settings → Connectors → Gmail", emoji: LOGO.claude, cta: "Gmail", chip: "✓ connecté", textAt: r(108, f),
  uiItems: [{ label: "Settings", at: r(105, f) }, { label: "Connectors", at: r(106, f) }, { label: "Gmail", at: r(108, f) }] });
const gptSteps = (f: number): BrollProps => ({ type: "vcard", text: "ChatGPT", subtitle: "Settings → Apps → Gmail", emoji: LOGO.openai, cta: "Gmail", chip: "✓ ajouté", textAt: r(115, f),
  uiItems: [{ label: "Settings", at: r(112, f) }, { label: "Apps", at: r(113, f) }, { label: "Gmail", at: r(115, f) }] });
const permission = (f: number): BrollProps => ({ type: "vswitch", text: "Gmail · autorisation", emoji: LOGO.gmail, textAt: r(117, f),
  uiItems: [{ label: "Non" }, { label: "Autoriser" }, { label: "lire", at: r(121, f) }, { label: "écrire", at: r(122, f) }, { label: "envoyer", at: r(123, f) }] });
const confirm = (f: number): BrollProps => ({ type: "vcard", text: "Envoyer 3 emails ?", subtitle: "Gmail · CV joint", emoji: LOGO.gmail, cta: "OK", chip: "✓ OK", textAt: r(126, f) });
const sending = (f: number): BrollProps => ({ type: "vprogress", text: "Gmail", subtitle: "3 emails · CV joint", emoji: LOGO.gmail, cta: "Envoyé ✓", textAt: r(129, f) });
const punch: BrollProps = { type: "vtitle", text: "الـ AI يلوّج، *انت تتثبّت*", theme: "dark" };
const tiles = (f: number): BrollProps => ({ type: "vtiles", text: "STAGE", subtitle: "نبعثلك الـ prompt كامل", textAt: r(143, f) });
const profile = (f: number): BrollProps => ({ type: "vprofile", text: "Karim", handle: V === "klifi" ? "@klifi.karim" : "@ai.bettounsi", subtitle: V === "klifi" ? "AI & Web 🇹🇳" : "الـ AI بالتونسي 🇹🇳", cta: "Follow", textAt: r(147, f) });
const head = (chip: string, text: string) => (): BrollProps => ({ type: "vhead", chip, text });

const broll: Item<BrollProps>[] = [];
const page = (a: number, b: number, theme: string, items: [number, (f: number) => BrollProps][]) =>
  broll.push(B(a, b, { type: "vpage", text: "", theme, scenes: items.map(([t, mk]) => ({ ...mk(t), from: +(t - a).toFixed(2) })) }));
if (V === "klifi") {
  const chap: [number, string][] = [[0, "Stage"], [S(20), "CV"], [S(28), "Prompt"], [S(68), "Recherche"], [S(83), "Emails"], [S(97), "Gmail"], [S(116), "Envoyer"], [S(130), "أهم حاجة"], [S(136), "STAGE"]];
  chap.forEach(([t, text], i) => broll.push(B(t, chap[i + 1]?.[0] ?? DUR, { type: "vchapter", text })));
  broll.push(B(0, S(6), { type: "vshow", text: "تلوّج على *stage*؟", subtitle: "prompt واحد يكفي", scenes: [
    { type: "vstamp", text: "Candidatures", emoji: LOGO.gmail, chip: "0 réponse", textAt: 0.4, uiItems: [{ label: "Stage d'été · envoyé", at: 0 }, { label: "PFE · envoyé", at: 0 }] },
    { type: "vlist", text: "", uiItems: [{ emoji: "🏢", label: "12 entreprises", at: 0.3 }] },
    { type: "vprogress", text: "Gmail", subtitle: "3 emails", emoji: LOGO.gmail, cta: "Envoyé ✓", textAt: 0.55 }] }));
  page(S(6), S(130), "scroll-page", [
    [S(6), promise], [S(14), modelsList],
    [S(20), head("01 · CV", "شعّل الـ *recherche*")], [S(21), webSearch], [S(25), cvDrop],
    [S(28), head("02 · Le prompt", "بدّل اللي بين *[ ]*")], [S(29), promptCard],
    [S(68), head("03 · Recherche", "12 *entreprise*")], [S(69), list12], [S(76), row],
    [S(83), head("04 · Emails", "email لكل *وحدة*")], [S(83) + 0.2, choose], [S(86), email],
    [S(97), head("05 · Gmail", "اربطو بالـ *email*")], [S(103), claudeSteps], [S(109), gptSteps],
    [S(116), head("06 · Envoyer", "تقولّو *OK*")], [S(116) + 0.2, permission], [S(125), confirm], [S(127), sending]]);
  broll.push(B(S(130), S(136), punch));
  broll.push(B(S(136), S(146), tiles(S(136))));
  broll.push(B(S(146), DUR, profile(S(146))));
  for (const b of broll) if (b.props.type !== "vchapter") (b.props as BrollProps & { area?: object }).area = { top: 0.27, bottom: 0.745, left: 0.12, right: 0.94 };
} else {
  const chap: [number, string][] = [[0, "Stage"], [S(28), "Prompt"], [S(68), "Recherche"], [S(97), "Gmail"], [S(136), "STAGE"]];
  chap.forEach(([t, text], i) => broll.push(B(t, chap[i + 1]?.[0] ?? DUR, { type: "vchapter", text })));
  const heads: [number, number, string, string][] = [
    [0, S(6), "تلوّج على stage؟", "prompt واحد يكفي"], [S(6), S(20), "prompt واحد", "يلقى و يكتب"], [S(20), S(28), "حطّ الـ CV", "و شعّل الـ recherche"],
    [S(28), S(68), "الـ prompt", "بدّل اللي بين [ ]"], [S(68), S(83), "12 entreprise", "حقيقية في جهتك"], [S(83), S(97), "email لكل وحدة", "perso بالـ CV"],
    [S(97), S(116), "اربطو بـ Gmail", "Claude · ChatGPT"], [S(116), S(130), "تقولّو OK", "و يبعث الكل"], [S(130), S(136), "أهم حاجة", "انت تتثبّت"], [S(136), DUR, "اكتب STAGE", "نبعثلك الـ prompt"]];
  heads.forEach(([a, b, text, subtitle], i) => broll.push(B(a, b, { type: "vhead", text, subtitle, instant: i === 0, textAt: i === 0 ? 0 : 0.35 })));
  // big face: 0 → S(1) «شوفو!» and S(130) → S(136) the punchline; one scene per phrase otherwise
  const sc: [number, number, (f: number) => BrollProps][] = [
    [S(1), S(6), noReply], [S(6), S(14), promise], [S(14), S(20), models], [S(20), S(25), webSearch], [S(25), S(28), cvDrop], [S(28), S(68), promptCard],
    [S(68), S(76), list12], [S(76), S(83), row], [S(83), S(86), choose], [S(86), S(97), email], [S(97), S(103), connect], [S(103), S(109), claudeSteps],
    [S(109), S(116), gptSteps], [S(116), S(125), permission], [S(125), S(127), confirm], [S(127), S(130), sending], [S(136), S(146), tiles], [S(146), DUR, profile]];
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
addS(S(130) - 0.45, "riser_bass_01", 0.5);
addS(S(140), "typing_01", 0.6);
addS(S(143), "notification_01", 0.7);
if (V === "bettounsi") addS(S(130), "whoosh_rise_01", 0.5);   // the face comes back big
sfx.sort((a, b) => a.start - b.start);

const project: Project = {
  ...p0, name: V === "klifi" ? "STAGE_v3_klifi_trial" : "STAGE_v3_ai_bettounsi", layout: "voice", styleId: "style3", avatar: "cartoon",
  voiceMode: V === "klifi" ? "rail" : "headline", series: V === "klifi" ? "KARIM / AI WORKFLOWS" : "AI BETTOUNSI", igHandle: V === "klifi" ? "@klifi.karim" : "@ai.bettounsi", faceLight: 0,
  tracks: { ...p0.tracks, captions, broll, sfx, icons: [], zoom: [], effects: [] },
} as Project;
const res = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project, label: `STAGE v3 ${V}`, changed: ["captions", "broll", "sfx"] }) });
console.log(res.status, V, `captions ${captions.length} · broll ${broll.length} · sfx ${sfx.length} · ${DUR.toFixed(1)} s`);
