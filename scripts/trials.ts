// Trial Reels for Karim's first 4 videos (2026-11-02): per video 4 versions of the SAME voice + approved captions:
//   S1A / S1B = style 1 (his face full screen, his approved edit) with two different hook titles
//   S2        = style 2 (split: screen on top, face box below)
//   S3        = style 3 (voice only: headline layout + his cartoon avatar)
// Each gets the vocal nasheed bed (his file, same settings as C0080: −22 LUFS), a cover and the post caption, in
// D:\KarimStudio\styles\style-N\Exports\<video>\<version>\.
//   npx tsx scripts/trials.ts <C0080|karimchy|min8ir|story1|all> [--only S1A,S2] [--skip-covers]
import "dotenv/config";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { BrollProps, CaptionProps, Item, Project, Word } from "../src/lib/types";
import { BASE, EXPORTS, FFMPEG, PROJECTS, ROOT } from "../server/paths";
import { exportProject, still } from "../server/render";
import { POSTS, writePost } from "./trials-post";

const NASHEED = "D:\\KarimStudio\\styles\\style-1\\References\\Where you are (Vocals only) (Slowed).mp3";
const BED = ["--start", "0.1", "--lufs", "-22"];          // this file sings from 0.1 s; −22 LUFS like the C0080 v3 bed
const OUT = (style: number) => process.env.TRIALS_OUT ?? `D:\\KarimStudio\\styles\\style-${style}\\Exports`;   // TRIALS_OUT: test exports elsewhere
const SCREENS = `${BASE}/assets/screens`;
const AR = /[؀-ۿ]/;
const isLat = (s: string) => !AR.test(s) && /[\p{L}\d%]/u.test(s);
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
let n = 0;
const B = (start: number, end: number, props: BrollProps): Item<BrollProps> => ({ id: `t${n++}`, start: r3(start), end: r3(end), props });

interface Screen { start: number; end: number; text: string; media?: string; subtitle?: string }
interface Cover { photo?: string; t?: number; big: string; accent: string; line: string; pill?: string; sub?: string; size?: number }
interface Cfg {
  id: string; label: string;
  titles: [string, string];                 // S1A, S1B hook titles
  covers: [Cover, Cover];
  s1Fix?: (p: Project) => void;             // make room for the hook title (first half-screen panel after 1.6 s)
  s2: Screen[];
  s3: Item<BrollProps>[];
  series?: string;
  s3Cover: [string, string, string];        // style 3 cover: line 1, line 2 (blue), pill
}

const KC_PHOTO = path.join(ROOT, "assets", "app", "cover_karimchy_22_5.png");   // the frame Karim chose for the C0080 covers

const VIDEOS: Record<string, Cfg> = {
  C0080: {
    id: "p_rbIcibkz", label: "C0080 referral",
    s3Cover: ["كيفاش تدخل", "3 ملاين ؟", "من cafe ولا resto"],
    titles: ["كيفاش تدخل 3 ملاين من cafe ولا resto ؟", "كيفاش تربح 30% على كل client ؟"],
    covers: [
      { photo: KC_PHOTO, big: "3 ملاين؟", accent: "3", line: "كيفاش تدخلهم", sub: "من cafe ولا resto", size: 230 },
      { photo: KC_PHOTO, big: "حتى 30%", accent: "30%", line: "على كل CLIENT", sub: "", size: 230 },
    ],
    s2: [
      { start: 0, end: 2.8, text: "كيفاش تدخل **3 ملاين** ؟" },
      { start: 2.8, end: 4.6, text: "بطريقة **ساهلة**", subtitle: "مليون · زوز · 3" },
      { start: 4.6, end: 8.5, text: "**newwebai** · sites بالـ AI", media: `${SCREENS}/vipgym_desktop.mp4`, subtitle: "site démo newwebai" },
      { start: 8.5, end: 13.6, text: "تعرف **café** ولا resto؟", media: `${SCREENS}/coffee_phone.mp4`, subtitle: "café · resto · gym" },
      { start: 13.6, end: 17.4, text: "خليهم **يكنتكتينا**", subtitle: "WhatsApp · DM" },
      { start: 17.4, end: 19.6, text: "حتى **30%**", subtitle: "على كل client" },
      { start: 19.6, end: 23.7, text: "اكتب **SITE**", subtitle: "في commentaire" },
    ],
    s3: [
      B(0, 4.6, { type: "vchapter", text: "الفرصة" }), B(4.6, 8.5, { type: "vchapter", text: "شكون أنا" }), B(8.5, 13.6, { type: "vchapter", text: "شكون تعرف" }),
      B(13.6, 19.6, { type: "vchapter", text: "كيفاش تربح" }), B(19.6, 23.7, { type: "vchapter", text: "ابدا اليوم" }),
      B(0, 4.6, { type: "vhead", text: "مليون؟ زوز؟", subtitle: "حتى 3 ملايين", textAt: 1.9 }),
      B(4.6, 8.5, { type: "vhead", text: "شكون أنا؟", subtitle: "newwebai", textAt: 1.1 }),
      B(8.5, 13.6, { type: "vhead", text: "تعرف business", subtitle: "café · resto · gym", textAt: 1.4 }),
      B(13.6, 19.6, { type: "vhead", text: "كيفاش تربح", subtitle: "حتى 30%", textAt: 3.8 }),
      B(19.6, 23.7, { type: "vhead", text: "ابدا اليوم", subtitle: "Comment SITE", textAt: 1.2 }),
      B(1.9, 4.6, { type: "vtitle", text: "تنجم تدخلهم", count: 3000, chip: " DT" }),
      B(4.6, 5.9, { type: "vlevel", text: "newwebai", count: 1, subtitle: "Agence · sites web avec AI" }),
      B(5.9, 8.5, { type: "vcard", text: "newwebai", subtitle: "Agence · sites web avec AI", emoji: "🌐", cta: "SITE WEB", chip: "AI ✓", textAt: 1.6, uiItems: [{ label: "Design", at: 0.5 }, { label: "SEO", at: 1.0 }, { label: "AI", at: 1.6 }] }),
      B(8.5, 13.6, { type: "vnetwork", text: "", emoji: "🤝", chip: "clients", theme: "dark", uiItems: [{ emoji: "☕", label: "Café", at: 0.5 }, { emoji: "🍽️", label: "Resto", at: 1.45 }, { emoji: "🏋️", label: "Gym", at: 2.25 }, { emoji: "💼", label: "Business", at: 2.95 }] }),
      B(13.6, 16.8, { type: "vlist", text: "كيفاش تخدم", uiItems: [{ emoji: "📲", label: "تعرّفنا بالclient", at: 0.4 }, { emoji: "🌐", label: "نخدمولو الsite", at: 1.2 }, { emoji: "💸", label: "تاخو commission", at: 1.8 }] }),
      B(16.8, 19.6, { type: "vtitle", text: "على كل client", count: 30, chip: "%" }),
      B(20.85, 23.7, { type: "vtiles", text: "SITE", subtitle: "Karim بعثلك كيفاش تبدا", textAt: 1.6 }),
    ],
  },

  karimchy: {
    id: "p_SnR29j20", label: "karim chy (3 حاجات)",
    s3Cover: ["كيفاش تجيب", "clients من Google", "3 حاجات لازمك"],
    titles: ["كيفاش تجيب clients من Google ؟", "3 حاجات لازمك باش تجيب clients"],
    covers: [
      { photo: KC_PHOTO, big: "GOOGLE", accent: "GOOGLE", line: "كيفاش تجيب clients", sub: "", size: 200 },
      { photo: KC_PHOTO, big: "3 حاجات", accent: "3", line: "لازمك", pill: "SITE", sub: "لل projet متاعك", size: 250 },
    ],
    s2: [
      { start: 0, end: 3.5, text: "**3** حاجات لازمك SITE" },
      { start: 3.5, end: 7.27, text: "les clients يلوجو في **Google**", subtitle: "قبل ما يمشيو لأي بلاصة" },
      { start: 7.27, end: 9.8, text: "ما عندكش **SITE**؟", subtitle: "يمشيو لغيرك" },
      { start: 9.8, end: 14.85, text: "Instagram **وحدو** ما يكفيش", media: `${SCREENS}/coffee_phone.mp4`, subtitle: "menu · horaires · adresse" },
      { start: 14.85, end: 20.45, text: "الـ SITE يربحك **الوقت**", media: `${SCREENS}/coffee_desktop.mp4`, subtitle: "site démo newwebai" },
      { start: 20.45, end: 22.9, text: "تحب **أكثر** clients؟" },
      { start: 22.9, end: 25.4, text: "اكتب **GOOGLE**", subtitle: "في commentaire" },
    ],
    s3: [
      B(0, 3.5, { type: "vchapter", text: "3 حاجات" }), B(3.5, 9.8, { type: "vchapter", text: "Google" }), B(9.8, 14.85, { type: "vchapter", text: "Instagram" }),
      B(14.85, 22.05, { type: "vchapter", text: "الوقت" }), B(22.05, 25.4, { type: "vchapter", text: "ابدا" }),
      B(0, 3.5, { type: "vhead", text: "3 حاجات", subtitle: "علاش لازمك SITE", textAt: 1.4 }),
      B(3.5, 9.8, { type: "vhead", text: "Google", subtitle: "les clients يلوجو", textAt: 1.0 }),
      B(9.8, 14.85, { type: "vhead", text: "Instagram", subtitle: "وحدو ما يكفيش", textAt: 0.9 }),
      B(14.85, 22.05, { type: "vhead", text: "الوقت", subtitle: "يلقى كل شي", textAt: 2.7 }),
      B(22.05, 25.4, { type: "vhead", text: "ابدا اليوم", subtitle: "Comment GOOGLE", textAt: 1.2 }),
      B(1.4, 3.5, { type: "vtitle", text: "حاجات لازمك تعرفها", count: 3 }),
      B(3.6, 7.27, { type: "vcard", text: "café autour de moi", subtitle: "Google · recherche", emoji: "🔎", cta: "Rechercher", chip: "Sites ✓", textAt: 1.5, uiItems: [{ label: "Google Maps", at: 1.9 }, { label: "Sites", at: 2.4 }] }),
      B(7.27, 9.8, { type: "vlist", text: "عندك SITE؟", theme: "strike", chip: "لا", textAt: 0.7, uiItems: [{ emoji: "🌐", label: "SITE", at: 0.1 }, { emoji: "📍", label: "Adresse", at: 0.25 }, { emoji: "🍽️", label: "Menu", at: 0.4 }] }),
      B(9.83, 14.85, { type: "vnetwork", text: "", emoji: "📸", chip: "infos", theme: "dark", uiItems: [{ emoji: "🍽️", label: "Menu", at: 1.78 }, { emoji: "⏰", label: "الوقت", at: 2.37 }, { emoji: "📍", label: "Adresse", at: 3.5 }] }),
      B(14.88, 17.49, { type: "vcard", text: "SITE متاعك", subtitle: "menu · adresse · photos", emoji: "🌐", cta: "Voir le site", chip: "✓ trouvé", textAt: 1.0 }),
      B(17.49, 20.5, { type: "vsteps", text: "", uiItems: [{ label: "🍽️ Menu", at: 0.2 }, { label: "📍 Adresse", at: 0.6 }, { label: "📸 Photos", at: 1.0 }, { label: "⏰ الوقت", at: 1.4 }, { label: "🗺️ Google Maps", at: 2.0 }] }),
      B(20.5, 22.05, { type: "vtitle", text: "*أكثر* clients" }),
      B(22.96, 25.4, { type: "vtiles", text: "GOOGLE", subtitle: "Karim بعثلك الطريقة", textAt: 1.3 }),
    ],
  },

  min8ir: {
    id: "p_ygmsS--g", label: "min8ir (resto / café)",
    s3Cover: ["كيفاش تجيب", "clients أكثر", "لل resto متاعك"],
    titles: ["كيفاش تجيب clients أكثر لل resto ؟", "كيفاش resto متاعك يتميز على les concurrents ؟"],
    covers: [
      { t: 14.0, big: "clients أكثر", accent: "clients", line: "كيفاش تجيب", sub: "لل resto ولا café", size: 190 },
      { t: 14.0, big: "تتميز", accent: "تتميز", line: "على les concurrents", sub: "بـ SITE pro", size: 230 },
    ],
    // the trio half-screen starts at 0.90 s: start it after the 1.6 s hook title
    s1Fix: (p) => { const trio = p.tracks.broll.find((b) => b.props.type === "trio" && b.start < 1.6); if (trio) trio.start = 1.63; },
    s2: [
      { start: 0, end: 4.2, text: "عندك **resto** ولا café؟" },
      { start: 4.2, end: 7.96, text: "أنا كريم · **newwebai**", subtitle: "Agence web · AI" },
      { start: 7.96, end: 14.56, text: "SITE فيه **كل شي**", media: `${SCREENS}/coffee_desktop.mp4`, subtitle: "site démo newwebai" },
      { start: 14.56, end: 19.94, text: "حطو في **Insta** و Maps", media: `${SCREENS}/coffee_phone.mp4`, subtitle: "QR code" },
      { start: 19.94, end: 22.76, text: "تتميز على **les concurrents**" },
      { start: 22.76, end: 25.4, text: "اكتب **SITE**", subtitle: "ولا ابعثلي DM" },
    ],
    s3: [
      B(0, 4.2, { type: "vchapter", text: "resto؟" }), B(4.2, 7.96, { type: "vchapter", text: "شكون أنا" }), B(7.96, 14.56, { type: "vchapter", text: "الSITE" }),
      B(14.56, 19.94, { type: "vchapter", text: "وين تحطو" }), B(19.94, 25.4, { type: "vchapter", text: "ابدا" }),
      B(0, 4.2, { type: "vhead", text: "عندك resto ولا café", subtitle: "تحب أكثر clients", textAt: 2.38 }),
      B(4.2, 7.96, { type: "vhead", text: "أنا كريم", subtitle: "CEO · newwebai", textAt: 1.3 }),
      B(7.96, 14.56, { type: "vhead", text: "SITE كامل", subtitle: "فيه كل شي", textAt: 2.3 }),
      B(14.56, 19.94, { type: "vhead", text: "حط اللينك", subtitle: "Insta · Maps · QR", textAt: 1.9 }),
      B(19.94, 25.4, { type: "vhead", text: "تتميز", subtitle: "Comment SITE", textAt: 3.2 }),
      B(2.38, 4.2, { type: "vtitle", text: "*أكثر* clients", uiItems: [{ emoji: "💰", label: "Argent", at: 0.78 - 0.0 }, { emoji: "👥", label: "Clients", at: 1.16 }] }),
      B(4.96, 6.82, { type: "vlevel", text: "newwebai", count: 1, subtitle: "Agence web · AI" }),
      B(6.82, 7.96, { type: "vcard", text: "newwebai", subtitle: "Agence · Tunisie", emoji: "🌐", cta: "SITE", chip: "AI ✓", textAt: 0.6 }),
      B(9.3, 14.56, { type: "vlist", text: "SITE متاعك", uiItems: [{ emoji: "🍽️", label: "Menu", at: 2.04 }, { emoji: "🛍️", label: "Produits", at: 2.48 }, { emoji: "📍", label: "Adresse", at: 3.3 }, { emoji: "📸", label: "Photos", at: 3.82 }, { emoji: "🎬", label: "Vidéos", at: 4.26 }] }),
      B(14.56, 19.94, { type: "vnetwork", text: "", emoji: "🔗", chip: "liens", theme: "dark", uiItems: [{ emoji: "📸", label: "Instagram", at: 0.9 }, { emoji: "📍", label: "Google Maps", at: 1.9 }, { emoji: "▦", label: "QR code", at: 2.52 }] }),
      B(19.94, 22.5, { type: "vtitle", text: "تتميز على *les concurrents*" }),
      B(23.16, 25.4, { type: "vtiles", text: "SITE", subtitle: "Karim بعثلك في DM", textAt: 1.2 }),
    ],
  },

  story1: {
    id: "p_-6CPo2mr", label: "story_1 (intro)",
    s3Cover: ["بنيت agence", "بالـ AI", "وأنا étudiant"],
    titles: ["كيفاش بنيت agence بالـ AI وأنا étudiant ؟", "كيفاش تعمل site بالـ AI ؟"],
    covers: [
      { t: 11.0, big: "AI", accent: "AI", line: "agence وأنا étudiant", sub: "كيفاش بنيتها؟", size: 260 },
      { t: 11.0, big: "SITE", accent: "SITE", line: "بالـ AI", sub: "مش هكا… نقصد هكا", size: 250 },
    ],
    s2: [
      { start: 0, end: 3.24, text: "كان **étudiant** ولا عندك business", subtitle: "ولا مغروم بالـ AI" },
      { start: 3.24, end: 6.85, text: "أنا **كريم**", subtitle: "étudiant · مغروم بالـ AI" },
      { start: 6.85, end: 10.55, text: "أول **agence** · sites بالـ AI", media: `${SCREENS}/vipgym_desktop.mp4`, subtitle: "site démo newwebai" },
      { start: 10.55, end: 13.4, text: "SITE؟ مش **هكا** ❌", subtitle: "Page Facebook · template ممل" },
      { start: 13.4, end: 14.6, text: "نقصد **هكا**", media: `${SCREENS}/coffee_desktop.mp4`, subtitle: "site démo newwebai" },
      { start: 14.6, end: 17.5, text: "كيفاش **بنيتها**؟" },
      { start: 17.5, end: 20.8, text: "أعمل **FOLLOW**", subtitle: "واستنى الفيديو الجاي" },
    ],
    s3: [
      B(0, 3.24, { type: "vchapter", text: "إنت" }), B(3.24, 6.85, { type: "vchapter", text: "أنا كريم" }), B(6.85, 10.55, { type: "vchapter", text: "الagence" }),
      B(10.55, 14.6, { type: "vchapter", text: "SITE" }), B(14.6, 20.8, { type: "vchapter", text: "التالي" }),
      B(0, 3.24, { type: "vhead", text: "étudiant ولا business", subtitle: "ولا مغروم بالـ AI", textAt: 1.95 }),
      B(3.24, 6.85, { type: "vhead", text: "أنا كريم", subtitle: "étudiant · AI", textAt: 1.5 }),
      B(6.85, 10.55, { type: "vhead", text: "أول agence", subtitle: "sites بالـ AI", textAt: 2.2 }),
      B(10.55, 14.6, { type: "vhead", text: "كي نقول site", subtitle: "نقصد هكا", textAt: 3.3 }),
      B(14.6, 20.8, { type: "vhead", text: "كيفاش بنيتها؟", subtitle: "Follow", textAt: 3.1 }),
      B(1.5, 3.24, { type: "vnetwork", text: "", emoji: "🙋", chip: "إنت", uiItems: [{ emoji: "🎓", label: "Étudiant", at: 0.05 }, { emoji: "💼", label: "Business", at: 0.2 }, { emoji: "🤖", label: "AI", at: 1.09 }] }),
      B(4.65, 6.65, { type: "vprofile", text: "", handle: "@klifi.karim", subtitle: "Karim Klifi · étudiant · AI", textAt: 99 }),
      B(6.85, 8.0, { type: "vlevel", text: "newwebai", count: 1, subtitle: "agence web · AI" }),
      B(8.0, 10.45, { type: "vcard", text: "newwebai", subtitle: "sites web · AI · Tunisie", emoji: "🌐", cta: "SITE", chip: "AI ✓", textAt: 1.6 }),
      B(10.55, 12.85, { type: "vlist", text: "SITE؟", theme: "strike", chip: "مش هكا", textAt: 1.4, uiItems: [{ emoji: "📘", label: "Page Facebook", at: 1.3 }, { emoji: "📄", label: "Template ممل", at: 1.6 }] }),
      B(12.85, 14.5, { type: "vcard", text: "SITE pro", subtitle: "design · rapide · AI", emoji: "✨", cta: "Voir le site", chip: "✓", textAt: 0.9, theme: "dark" }),
      B(14.6, 17.5, { type: "vtitle", text: "كيفاش *بنيتها*؟" }),
      B(17.6, 20.8, { type: "vprofile", text: "", handle: "@klifi.karim", subtitle: "Karim Klifi · AI & Web", textAt: 0.6 }),
    ],
  },
};

// ---------- variant builders ----------
const norm = (s: string) => s.replace(/[؟?!,.،]/g, "").toLowerCase();
const isHook = (c: Item<CaptionProps>) => !!(c.props as { hook?: boolean }).hook;
const isCtaOverlay = (c: Item<CaptionProps>) => /COMMENTI|wala ab3athli/i.test(c.props.text);

function hookTitle(p: Project, text: string) {
  p.tracks.captions = p.tracks.captions.filter((c) => !isHook(c));
  const half = p.tracks.broll.filter((b) => b.props.layout === "half").sort((a, b) => a.start - b.start)[0];
  const end = Math.min(1.6, (half?.start ?? 1.6) - 0.03);
  p.tracks.captions.push({ id: `hk${n++}`, start: 0, end, props: { text, words: [], lang: "ar", size: text.length > 30 ? 62 : 72, y: 0.115, hook: true } as CaptionProps });
  p.tracks.captions.sort((a, b) => a.start - b.start);
}

/** caption words incl. the keyword-line words (said Latin words live there in style 1) */
function wordsOf(c: Item<CaptionProps>): Word[] {
  const ws: Word[] = c.props.words.length ? clone(c.props.words) : [{ text: c.props.text, start: c.start, end: c.end }];
  const kl = c.props.keywordLine;
  if (kl && !ws.some((w) => norm(w.text) === norm(kl.text))) {
    const at = kl.at ?? Math.max(c.start, c.end - 0.4);
    kl.text.split(/\s+/).forEach((t, k) => ws.push({ text: t, start: r3(at + k * 0.15), end: r3(Math.min(c.end, at + (k + 1) * 0.15 + 0.1)) }));
  }
  return ws.sort((a, b) => a.start - b.start);
}

function s1(base: Project, cfg: Cfg, k: 0 | 1, key: string): Project {
  const p = clone(base);
  p.name = `${key}_S1${"AB"[k]}`; p.layout = "full";
  cfg.s1Fix?.(p);
  hookTitle(p, cfg.titles[k]);
  return p;
}

function s2(base: Project, cfg: Cfg, key: string): Project {
  const p = clone(base);
  p.name = `${key}_S2`; p.layout = "split"; p.styleId = "style2";
  p.tracks.captions = p.tracks.captions.filter((c) => !isHook(c) && !isCtaOverlay(c)).map((c) => {
    const words = wordsOf(c);
    const props = { ...c.props, text: words.map((w) => w.text).join(" "), words, keywordLine: undefined };
    delete (props as { y?: number }).y;
    return { ...c, props };
  });
  // style 2 v2 (like the reels Karim picked 2026-11-02): face beats with the headline + card above his head, and the
  // style 3 motion scenes in between, alternately full screen (face away) and over his face; hook and CTA stay on his face
  const end = Math.max(...p.tracks.video.map((v) => v.end));
  const scenes = cfg.s3.filter((b) => !/^v(chapter|head)$/.test(b.props.type) && b.start >= 2.4 && b.end < end - 0.6)
    .map((b, i) => ({ ...clone(b), id: `e${n++}`, props: { ...clone(b.props), layout: i % 2 ? "half" as const : "full" as const } }));
  p.tracks.broll = [...cfg.s2.map((s) => B(s.start, s.end, { type: "screen", text: s.text, media: s.media, subtitle: s.subtitle, mediaFit: "cover" })), ...scenes];
  // stack look (2026-11-12): the last screen card (the CTA) becomes the comment bar typing the keyword, on his full face
  const cta = p.tracks.broll.find((b) => b.props.type === "screen" && b.start === Math.max(...cfg.s2.map((x) => x.start)));
  if (cta) cta.props = { type: "vcomment", text: POSTS[key].keyword, subtitle: "اكتب في commentaire 👇" };
  p.tracks.icons = []; p.tracks.effects = [];
  p.faceLight = base.faceLight;
  return p;
}

function s3(base: Project, cfg: Cfg, key: string): Project {
  const p = clone(base);
  // phrases of 4–7 words (bottom caption), Latin words / numbers as keywords
  const caps = p.tracks.captions.filter((c) => !isHook(c) && !isCtaOverlay(c)).sort((a, b) => a.start - b.start);
  const phrases: Item<CaptionProps>[] = [];
  for (const c of caps) {
    const ws = wordsOf(c);
    const cur = phrases[phrases.length - 1];
    if (!cur || cur.props.words.length + ws.length > 7 || c.end - cur.start > 3.0 || c.start - cur.end > 0.35) {
      phrases.push({ id: `ph${n++}`, start: c.start, end: c.end, props: { text: "", words: ws, lang: "ar" } });
    } else { cur.props.words.push(...ws); cur.end = Math.max(cur.end, c.end); }
  }
  for (const ph of phrases) {
    ph.props.text = ph.props.words.map((w) => w.text).join(" ");
    ph.props.hl = ph.props.words.map((w, i) => (isLat(w.text) ? i : -1)).filter((i) => i >= 0);
  }
  return {
    ...p, name: `${key}_S3`, layout: "voice", styleId: "style3", avatar: "cartoon", voiceMode: "headline", series: cfg.series ?? "KARIM / AI · WEB", faceLight: 0,
    tracks: { ...p.tracks, captions: phrases, broll: clone(cfg.s3), icons: [], zoom: [], effects: [], sfx: p.tracks.sfx.filter((s) => !/whoosh/.test(s.props.name)) },
  };
}

// ---------- run ----------
const tsx = (args: string[]) => {
  const r = spawnSync(process.execPath, [path.join(ROOT, "node_modules", "tsx", "dist", "cli.mjs"), ...args], { cwd: ROOT, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`${args[0]} failed: ${(r.stderr || r.stdout).slice(-800)}`);
  return r.stdout;
};
const ffmpeg = (args: string[]) => { const r = spawnSync(FFMPEG, ["-y", "-v", "error", ...args]); if (r.status !== 0) throw new Error(String(r.stderr)); };

const [which] = process.argv.slice(2);
const only = (() => { const i = process.argv.indexOf("--only"); return i > 0 ? process.argv[i + 1].split(",") : null; })();
const skipCovers = process.argv.includes("--skip-covers");
const preview = (() => { const i = process.argv.indexOf("--preview"); return i > 0 ? process.argv[i + 1] : null; })();   // dir: 3 stills per version instead of exporting
const keys = which === "all" ? Object.keys(VIDEOS) : [which];
if (!keys.every((k) => VIDEOS[k])) { console.log("usage: trials.ts <C0080|karimchy|min8ir|story1|all> [--only S1A,S1B,S2,S3] [--skip-covers]"); process.exit(1); }
if (!fs.existsSync(KC_PHOTO)) fs.copyFileSync(path.join(PROJECTS, "p_rbIcibkz", "cover_src.png"), KC_PHOTO);

for (const key of keys) {
  const cfg = VIDEOS[key];
  const base: Project = (await (await fetch(`${BASE}/api/projects/${cfg.id}`)).json()).project;
  const variants: { v: string; style: number; title: string; build: () => Project }[] = [
    { v: "S1A", style: 1, title: cfg.titles[0], build: () => s1(base, cfg, 0, key) },
    { v: "S1B", style: 1, title: cfg.titles[1], build: () => s1(base, cfg, 1, key) },
    { v: "S2", style: 2, title: cfg.titles[0], build: () => s2(base, cfg, key) },
    { v: "S3", style: 3, title: cfg.titles[0], build: () => s3(base, cfg, key) },
  ];
  for (const { v, style, title, build } of variants) {
    if (only && !only.includes(v)) continue;
    if (preview) {
      fs.mkdirSync(preview, { recursive: true });
      const pv = build();
      for (const t of (process.env.PT ?? "0.5,6,15").split(",").map(Number)) fs.writeFileSync(path.join(preview, `${key}_${v}_${t}.jpg`), await still(pv, t));
      console.log(`preview ${key} ${v}`);
      continue;
    }
    const dir = path.join(OUT(style), key, v);
    fs.mkdirSync(dir, { recursive: true });
    const t0 = Date.now();
    process.stdout.write(`\n[${key} ${v}] export… `);
    // 8 GB PC: "No frame found at position" when RAM runs low -> retry (it passes on a later try, as in Oct)
    // resume: reuse today's export of this version if it is already there (exportProject returns a web path: use EXPORTS)
    const today = new Date().toISOString().slice(0, 10);
    const done = process.argv.includes("--fresh") ? undefined : fs.readdirSync(EXPORTS).filter((f) => f.startsWith(`${key}_${v}_${today}`) && f.endsWith(".mp4") && !/nasheed|cover|_lufs/.test(f)).sort().pop();
    let mp4 = done ? path.join(EXPORTS, done) : "";
    if (done) console.log(`\n[${key} ${v}] reusing ${done}`);
    for (let attempt = 1; !mp4; attempt++) {
      try { const r = await exportProject(build(), (q) => process.stdout.write(`\r[${key} ${v}] export ${Math.round(q * 100)}% (try ${attempt})   `)); mp4 = path.join(EXPORTS, path.basename(r.mp4)); }
      catch (e) {
        console.log(`\n[${key} ${v}] try ${attempt} failed: ${String(e).slice(0, 160)}`);
        spawnSync("powershell", ["-NoProfile", "-Command", "Get-Process chrome-headless-shell -ErrorAction SilentlyContinue | Stop-Process -Force"]);
        if (attempt >= 4) throw e;
        await new Promise((r) => setTimeout(r, 15000));
      }
    }
    tsx(["scripts/add-bed.ts", mp4, NASHEED, ...BED]);
    const bedded = mp4.replace(/\.mp4$/, "_nasheed.mp4");
    const final = path.join(dir, `${key}_${v}.mp4`);
    fs.copyFileSync(bedded, final);
    // cover: style 1 = 4K cover (real frame + title); style 2 = the reel's own first frame with the title on screen;
    // style 3 = VoiceCover (scripts/voice-cover.ts)
    const cover = path.join(dir, `${key}_${v}_cover.jpg`);
    if (style === 1 && !skipCovers) {
      const c = cfg.covers[v === "S1A" ? 0 : 1];
      const args = ["scripts/cover.ts", cfg.id, c.photo ?? String(c.t), "--big", c.big, "--accent", c.accent, "--line", c.line, "--pill", c.pill ?? "", "--sub", c.sub ?? "", "--steps", "0", "--size", String(c.size ?? 230)];
      const out = tsx(args).trim().split(/\r?\n/).pop()!.split(" (")[0];
      fs.copyFileSync(out, cover);
    } else if (style === 3 && !skipCovers) {
      tsx(["scripts/voice-cover.ts", cover, ...cfg.s3Cover]);   // grid stage + hook + cartoon avatar
    } else if (style === 2) {
      ffmpeg(["-ss", "0.6", "-i", final, "-frames:v", "1", "-q:v", "2", cover]);
    }
    writePost(dir, key);   // title.txt ("comment KEYWORD 👇"), caption.txt (title, dots, Arabic, English, hashtags), reply_dm.txt
    console.log(`\n[${key} ${v}] done in ${Math.round((Date.now() - t0) / 1000)} s → ${final}`);
  }
}
console.log("\nall done");
