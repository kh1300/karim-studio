// Style 3 (voice layout) demo: the C0080 referral voice, re-edited as a voice-only motion explainer. Nothing is saved
// into the C0080 project; the demo project lives in memory.
//   npx tsx scripts/style3-demo.ts frames <outDir>      → preview frames + a scene gallery
//   npx tsx scripts/style3-demo.ts export               → MP4 in exports (needs the studio server running)
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import type { BrollProps, CaptionProps, Item, Project, Word } from "../src/lib/types";
import { PROJECTS } from "../server/paths";
import { exportProject, still } from "../server/render";

const ID = "p_rbIcibkz";
const [mode, out] = process.argv.slice(2);
const p0: Project = JSON.parse(fs.readFileSync(path.join(PROJECTS, ID, "project.json"), "utf8"));
const caps = p0.tracks.captions;

// 1) phrases: several caption chunks joined into one kinetic line; the Latin keyword lines become boxed words
const groups = [[0, 3], [4, 5], [6, 8], [9, 9], [10, 13], [14, 14], [15, 16], [17, 19], [20, 21], [22, 24], [25, 27]];
const HL = /^(3|ملايين|تدخلهم|30%|AGENCE|SITE|WEB|AI|CAFÉ|RESTO|GYM|BUSINESS|COMMISSION|CLIENT|FOLLOW)$/;
const captions: Item<CaptionProps>[] = groups.map(([a, b], gi) => {
  const words: Word[] = [];
  for (const c of caps.slice(a, b + 1)) {
    const ws = c.props.words.length ? c.props.words : [{ text: c.props.text, start: c.start, end: c.end }];
    words.push(...ws);
    const kl = c.props.keywordLine;
    if (kl && !ws.some((w) => w.text.replace(/[؟?!,.]/g, "") === kl.text)) {   // the keyword line repeats a said word: skip it
      const at = kl.at ?? (ws.at(-1)?.end ?? c.start);
      kl.text.split(/\s+/).forEach((t, k, all) => words.push({ text: t, start: at + k * 0.18, end: Math.min(c.end, at + (k + 1) * 0.18 + 0.1) }));
    }
  }
  words.sort((x, y) => x.start - y.start);
  const hl = words.map((w, i) => (HL.test(w.text.replace(/[؟?!,.]/g, "")) ? i : -1)).filter((i) => i >= 0);
  return { id: `vc${gi}`, start: caps[a].start, end: caps[b].end, props: { text: words.map((w) => w.text).join(" "), words, lang: "ar", hl } };
});

// 2) one scene per beat (times = output seconds; at = seconds from the scene start)
let n = 0;
const B = (start: number, end: number, props: BrollProps): Item<BrollProps> => ({ id: `vb${n++}`, start, end, props });
const broll: Item<BrollProps>[] = [
  B(0, 4.6, { type: "vchapter", text: "الفرصة" }),
  B(4.6, 8.5, { type: "vchapter", text: "شكون أنا" }),
  B(8.5, 13.6, { type: "vchapter", text: "شكون تعرف" }),
  B(13.6, 19.6, { type: "vchapter", text: "كيفاش تربح" }),
  B(19.6, 23.6, { type: "vchapter", text: "ابدا اليوم" }),
  // headlines (one per beat): line 1 bold, line 2 blue on the word that says it
  B(0, 4.6, { type: "vhead", text: "مليون؟ زوز؟", subtitle: "حتى 3 ملايين", textAt: 1.9 }),
  B(4.6, 8.5, { type: "vhead", text: "شكون أنا؟", subtitle: "newwebai", textAt: 1.1 }),
  B(8.5, 13.6, { type: "vhead", text: "تعرف business؟", subtitle: "café · resto · gym", textAt: 1.4 }),
  B(13.6, 19.6, { type: "vhead", text: "كيفاش تربح", subtitle: "حتى 30%", textAt: 3.8 }),
  B(19.6, 23.6, { type: "vhead", text: "ابدا اليوم", subtitle: "Comment SITE", textAt: 1.2 }),
  // scenes (0-1.9 and 19.6-20.85: no scene = Karim's avatar big in the middle)
  B(1.9, 4.6, { type: "vtitle", text: "تنجم تدخلهم", count: 3000, chip: " DT" }),
  B(4.6, 5.9, { type: "vlevel", text: "newwebai", count: 1, subtitle: "Agence · sites web avec AI" }),
  B(5.9, 8.5, { type: "vcard", text: "newwebai", subtitle: "Agence · sites web avec AI", emoji: "🌐", cta: "SITE WEB", chip: "AI ✓", textAt: 1.6,
    uiItems: [{ label: "Design", at: 0.5 }, { label: "SEO", at: 1.0 }, { label: "AI", at: 1.6 }] }),
  B(8.5, 13.6, { type: "vnetwork", text: "", emoji: "🤝", chip: "clients", theme: "dark",
    uiItems: [{ emoji: "☕", label: "Café", at: 0.5 }, { emoji: "🍽️", label: "Resto", at: 1.45 }, { emoji: "🏋️", label: "Gym", at: 2.25 }, { emoji: "💼", label: "Business", at: 2.95 }] }),
  B(13.6, 16.8, { type: "vlist", text: "كيفاش تخدم", uiItems: [{ emoji: "📲", label: "تعرّفنا بالclient", at: 0.4 }, { emoji: "🌐", label: "نخدمولو الsite", at: 1.2 }, { emoji: "💸", label: "تاخو commission", at: 1.8 }] }),
  B(16.8, 19.6, { type: "vtitle", text: "على كل client", count: 30, chip: "%" }),
  B(20.85, 23.6, { type: "vtiles", text: "SITE", subtitle: "Karim بعثلك كيفاش تبدا", textAt: 1.6 }),
];

const demo: Project = {
  ...p0, name: "C0080_style3_demo", layout: "voice", styleId: "style3", avatar: "cartoon", voiceMode: "headline", series: "KARIM / AI · WEB", faceLight: 0,
  tracks: { ...p0.tracks, captions, broll, icons: [], zoom: [], effects: [], sfx: p0.tracks.sfx.filter((s) => !/whoosh/.test(s.props.name)) },
};

if (mode === "frames") {
  fs.mkdirSync(out, { recursive: true });
  const only = process.env.DEMO_T ? process.env.DEMO_T.split(",").map(Number) : null;   // render a few frames at a time on a busy PC
  for (const t of only ?? [0.8, 2.6, 5.2, 7.6, 11.6, 15.5, 18.5, 20.3, 23.0]) {
    fs.writeFileSync(path.join(out, `demo_${t.toFixed(1).padStart(4, "0")}.jpg`), await still(demo, t));
    process.stdout.write(`${t} `);
  }
  // gallery of the scenes the demo does not use
  const gallery: Project = { ...demo, voiceMode: "rail", tracks: { ...demo.tracks, captions: [], broll: [
    B(0, 3, { type: "vchapter", text: "One folder" }),
    B(0, 3, { type: "vtree", text: "Karim Studio", subtitle: "D:\\KarimStudio", emoji: "📁",
      uiItems: [{ emoji: "🎬", label: "Raw Footage", at: 0.3 }, { emoji: "⭐", label: "References", at: 0.6 }, { emoji: "📤", label: "Exports", at: 0.9 }] }),
    B(3, 6, { type: "vcode", text: "", subtitle: "prompt-02.md", chip: "PROMPT 02", uiItems: [
      { label: "# Learn my taste", at: 0 }, { label: "Study these 5 videos: pacing,", at: 0.3 }, { label: "captions, color and motion.", at: 0.6 },
      { label: "Make it inspired by them, not a copy.", sub: "hl", at: 0.9 }, { label: "Keep my face, my voice, my brand.", at: 1.2 }] }),
    B(6, 9, { type: "vsteps", text: "", uiItems: ["Empty folder", "Claude Code", "One folder", "Five tools", "One prompt", "Your taste", "Film & drop", "Claude edits", "Feedback", "Finished reel"].map((label, i) => ({ label, at: 0.2 + i * 0.15 })) }),
    B(9, 12, { type: "vlist", text: "Manual setup", theme: "strike", chip: "not needed", textAt: 1.2, uiItems: ["Install Remotion", "Install FFmpeg", "Install Whisper", "Install yt-dlp"].map((label, i) => ({ label, at: 0.1 + i * 0.15 })) }),
  ] } };
  if (process.env.DEMO_GALLERY !== "0") for (const t of [2.5, 5.5, 8.6, 11.6]) {
    fs.writeFileSync(path.join(out, `gallery_${t.toFixed(1).padStart(4, "0")}.jpg`), await still(gallery, t));
    process.stdout.write(`g${t} `);
  }
  console.log("done");
} else if (mode === "export") {
  const r = await exportProject(demo, (q) => process.stdout.write(`\r${Math.round(q * 100)}%  `));
  console.log("\n", r.mp4);
} else {
  console.log("usage: style3-demo.ts frames <outDir> | export");
}
