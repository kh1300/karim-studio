// Style 3 edit of Karim's voice recording 31 (2026-11-13, "an AI tool that tests your project on 1,000 AI people":
// MiroFish, github.com/666ghj/MiroFish, 85,486 stars on 13 Nov 2026). Project p_IysVaVgp (voice layout, smart trim done).
// Captions = his words written correctly in darija (Whisper misheard several); scenes = one per beat.
//   npx tsx scripts/build-rec31.ts            saves the edit into the project (one undoable version)
//   npx tsx scripts/build-rec31.ts frames <dir>   preview stills only
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import type { BrollProps, CaptionProps, Item, Project, Word } from "../src/lib/types";
import { BASE, PROJECTS } from "../server/paths";
import { still } from "../server/render";

const ID = "p_IysVaVgp";
// official Reddit logo (simple-icons, brand orange #FF4500), Karim 2026-11-13: "change the reddit logo"
const REDDIT = "data:image/svg+xml;base64,PHN2ZyBmaWxsPSIjRkY0NTAwIiByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+UmVkZGl0PC90aXRsZT48cGF0aCBkPSJNMTIgMEM1LjM3MyAwIDAgNS4zNzMgMCAxMmMwIDMuMzE0IDEuMzQzIDYuMzE0IDMuNTE1IDguNDg1bC0yLjI4NiAyLjI4NkMuNzc1IDIzLjIyNSAxLjA5NyAyNCAxLjczOCAyNEgxMmM2LjYyNyAwIDEyLTUuMzczIDEyLTEyUzE4LjYyNyAwIDEyIDBabTQuMzg4IDMuMTk5YzEuMTA0IDAgMS45OTkuODk1IDEuOTk5IDEuOTk5IDAgMS4xMDUtLjg5NSAyLTEuOTk5IDItLjk0NiAwLTEuNzM5LS42NTctMS45NDctMS41Mzl2LjAwMmMtMS4xNDcuMTYyLTIuMDMyIDEuMTUtMi4wMzIgMi4zNDF2LjAwN2MxLjc3Ni4wNjcgMy40LjU2NyA0LjY4NiAxLjM2My40NzMtLjM2MyAxLjA2NC0uNTggMS43MDctLjU4IDEuNTQ3IDAgMi44MDIgMS4yNTQgMi44MDIgMi44MDIgMCAxLjExNy0uNjU1IDIuMDgxLTEuNjAxIDIuNTMxLS4wODggMy4yNTYtMy42MzcgNS44NzYtNy45OTcgNS44NzYtNC4zNjEgMC03LjkwNS0yLjYxNy03Ljk5OC01Ljg3LS45NTQtLjQ0Ny0xLjYxNC0xLjQxNS0xLjYxNC0yLjUzOCAwLTEuNTQ4IDEuMjU1LTIuODAyIDIuODAzLTIuODAyLjY0NSAwIDEuMjM5LjIxOCAxLjcxMi41ODUgMS4yNzUtLjc5IDIuODgxLTEuMjkxIDQuNjQtMS4zNjV2LS4wMWMwLTEuNjYzIDEuMjYzLTMuMDM0IDIuODgtMy4yMDcuMTg4LS45MTEuOTkzLTEuNTk1IDEuOTU5LTEuNTk1Wm0tOC4wODUgOC4zNzZjLS43ODQgMC0xLjQ1OS43OC0xLjUwNiAxLjc5Ny0uMDQ3IDEuMDE2LjY0IDEuNDI5IDEuNDI2IDEuNDI5Ljc4NiAwIDEuMzcxLS4zNjkgMS40MTgtMS4zODUuMDQ3LTEuMDE3LS41NTMtMS44NDEtMS4zMzgtMS44NDFabTcuNDA2IDBjLS43ODYgMC0xLjM4NS44MjQtMS4zMzggMS44NDEuMDQ3IDEuMDE3LjYzNCAxLjM4NSAxLjQxOCAxLjM4NS43ODUgMCAxLjQ3My0uNDEzIDEuNDI2LTEuNDI5LS4wNDYtMS4wMTctLjcyMS0xLjc5Ny0xLjUwNi0xLjc5N1ptLTMuNzAzIDQuMDEzYy0uOTc0IDAtMS45MDcuMDQ4LTIuNzcuMTM1LS4xNDcuMDE1LS4yNDEuMTY4LS4xODMuMzA1LjQ4MyAxLjE1NCAxLjYyMiAxLjk2NCAyLjk1MyAxLjk2NCAxLjMzIDAgMi40Ny0uODEgMi45NTMtMS45NjQuMDU3LS4xMzctLjAzNy0uMjktLjE4NC0uMzA1LS44NjMtLjA4Ny0xLjc5NS0uMTM1LTIuNzY5LS4xMzVaIi8+PC9zdmc+";
const p0: Project = (await (await fetch(`${BASE}/api/projects/${ID}`)).json()).project;
const src: { text: string; start: number; end: number }[] = JSON.parse(fs.readFileSync(path.join(PROJECTS, ID, "transcript.json"), "utf8"));

// source seconds -> output seconds (through the kept clips)
const clips = [...p0.tracks.video].sort((a, b) => a.start - b.start);
const out = (s: number) => {
  for (const c of clips) if (s >= c.props.in - 0.02 && s <= c.props.out + 0.02) return c.start + Math.min(Math.max(s - c.props.in, 0), c.props.out - c.props.in);
  const next = clips.find((c) => c.props.in > s);            // inside a cut pause: snap to the next kept clip
  return next ? next.start : clips[clips.length - 1].end;
};
const total = clips[clips.length - 1].end;
const r3 = (x: number) => Math.round(x * 1000) / 1000;

// phrases: [first source word index, last source word index, correct darija text, highlighted words]
const PH: [number, number, string, string[]][] = [
  [0, 8, "قبل ما تحلّ مشروعك تنجم تعرضو على 1000 عميل", ["1000"]],
  [9, 12, "ولا واحد منهم حقيقي", ["حقيقي"]],
  [13, 22, "فمّا أداة مجانية تبنيلك مجتمع كامل من الشخصيات بالذكاء الاصطناعي", ["مجانية"]],
  [23, 29, "كل وحدة عندها عمرها ورايها وطريقة تفكيرها", []],
  [30, 34, "تعطيهم الفكرة متاعك وتخليهم يتناقشو فيها", ["الفكرة"]],
  [35, 39, "فيها منصّات كيما X و Reddit", ["X", "Reddit"]],
  [40, 43, "ناس تعجبهم وناس يهاجموها", []],
  [44, 48, "وفي الآخر يطلع التقرير كامل", ["التقرير"]],
  [49, 55, "شنوّة الاعتراضات اللي ممكن تقتل المشروع متاعك", ["تقتل"]],
  [56, 59, "وشكون يشري وشكون لا", ["يشري"]],
  [60, 62, "هي مش كورة سحرية", ["سحرية"]],
  [63, 70, "هي كأنها بروفا للمشروع متاعك قبل ما تحلّو", ["بروفا"]],
  [71, 78, "تعرف الغلطة وين قبل ما تصرف حتى فرنك", ["الغلطة"]],
  [79, 82, "اسمها MiroFish هي مفتوحة المصدر", ["MiroFish"]],
  [83, 91, "وعليها أكثر من 80 ألف نجمة على GitHub", ["80", "GitHub"]],
  [92, 97, "كومونتي كلمة التوقّع في الكومنتار", ["التوقّع"]],
  [98, 102, "ونبعثلك الدليل خطوة بخطوة", ["الدليل"]],
];
const captions: Item<CaptionProps>[] = PH.map(([a, b, text, hlw], k) => {
  const s = out(src[a].start), e = Math.max(s + 0.4, out(src[b].end));
  const toks = text.split(/\s+/);
  // spread the words over the phrase, weighted by length (the spoken words don't map 1:1 to the corrected text)
  const w = toks.map((t) => 2 + t.length), sum = w.reduce((x, y) => x + y, 0);
  let t = s;
  const words: Word[] = toks.map((tx, i) => { const d = ((e - s) * w[i]) / sum; const it = { text: tx, start: r3(t), end: r3(t + d) }; t += d; return it; });
  const hl = toks.map((tx, i) => (hlw.includes(tx) ? i : -1)).filter((i) => i >= 0);
  return { id: `c31_${k}`, start: r3(s), end: r3(e), props: { text, words, lang: "ar", hl } };
});
const at = (i: number) => out(src[i].start);          // output time of source word i

let n = 0;
const B = (start: number, end: number, props: BrollProps): Item<BrollProps> => ({ id: `b31_${n++}`, start: r3(start), end: r3(Math.min(end, total)), props });
const rel = (sceneStart: number, i: number) => r3(Math.max(0.1, at(i) - sceneStart));
const T = { idea: at(13), how: at(30), report: at(44), tool: at(79), cta: at(92) };
const broll: Item<BrollProps>[] = [
  B(0, T.how, { type: "vchapter", text: "الفكرة" }),
  B(T.how, T.report, { type: "vchapter", text: "كيفاش تخدم" }),
  B(T.report, T.tool, { type: "vchapter", text: "التقرير" }),
  B(T.tool, total, { type: "vchapter", text: "الأداة" }),
  // headlines: bold line + blue line on its word
  B(0, at(13), { type: "vhead", text: "قبل ما تحلّ مشروعك", subtitle: "ولا واحد حقيقي", textAt: rel(0, 9) }),
  B(at(13), at(30), { type: "vhead", text: "مجتمع AI", subtitle: "أداة مجانية", textAt: rel(at(13), 15) }),
  B(at(30), at(44), { type: "vhead", text: "يتناقشو في فكرتك", subtitle: "X · Reddit", textAt: rel(at(30), 38) }),
  B(at(44), at(60), { type: "vhead", text: "التقرير", subtitle: "شكون يشري؟", textAt: rel(at(44), 56) }),
  B(at(60), at(79), { type: "vhead", text: "مش سحر", subtitle: "بروفا قبل ما تحلّ", textAt: rel(at(60), 65) }),
  B(at(79), at(92), { type: "vhead", text: "MiroFish", subtitle: "open source", textAt: rel(at(79), 81) }),
  B(at(92), total, { type: "vhead", text: "اكتب", subtitle: "التوقّع", textAt: rel(at(92), 95) }),
  // scenes (0 → first number: no scene, the avatar talks big for the hook)
  B(at(4), at(13), { type: "vtitle", text: "تعرض مشروعك على", count: 1000, chip: " عميل", uiItems: [{ emoji: "🤖", label: "الكل AI", at: rel(at(4), 9) }] }),
  B(at(13), at(23), { type: "vnetwork", text: "", emoji: "🧠", chip: "شخصيات", uiItems: [
    { emoji: "👩‍🎓", label: "طالبة · 22", at: rel(at(13), 17) }, { emoji: "👨‍💼", label: "مدير · 45", at: rel(at(13), 18) },
    { emoji: "👵", label: "أم · 60", at: rel(at(13), 20) }, { emoji: "🧑‍💻", label: "مطوّر · 30", at: rel(at(13), 21) }] }),
  B(at(23), at(30), { type: "vlist", text: "كل شخصية عندها", uiItems: [
    { emoji: "🎂", label: "عمرها", at: rel(at(23), 26) }, { emoji: "💬", label: "رايها", at: rel(at(23), 27) }, { emoji: "🧠", label: "طريقة تفكيرها", at: rel(at(23), 28) }] }),
  B(at(30), at(35), { type: "vcode", text: "", subtitle: "idea.txt", chip: "الفكرة متاعك", uiItems: [
    { label: "# الفكرة", at: 0.1 }, { label: "café صغير في سوسة", at: 0.5 }, { label: "قهوة + خدمة سريعة", sub: "hl", at: 0.9 }, { label: "→ ناقشوها", sub: "add", at: rel(at(30), 33) }] }),
  B(at(35), at(44), { type: "vnetwork", text: "", emoji: "💡", chip: "نقاش", theme: "dark", uiItems: [
    { emoji: "𝕏", label: "X", at: rel(at(35), 38) }, { emoji: REDDIT, label: "Reddit", at: rel(at(35), 39) },
    { emoji: "👍", label: "تعجبهم", at: rel(at(35), 41) }, { emoji: "👎", label: "يهاجموها", at: rel(at(35), 43) }] }),
  B(at(44), at(60), { type: "vlist", text: "التقرير", uiItems: [
    { emoji: "📄", label: "التقرير كامل", at: rel(at(44), 47) }, { emoji: "⚠️", label: "الاعتراضات", at: rel(at(44), 50) },
    { emoji: "🛒", label: "شكون يشري", at: rel(at(44), 57) }, { emoji: "🚫", label: "شكون لا", at: rel(at(44), 58) }] }),
  B(at(60), at(71), { type: "vtitle", text: "مش *كورة سحرية*", subtitle: "بروفا قبل ما تحلّ", uiItems: [{ emoji: "🎭", label: "بروفا", at: rel(at(60), 65) }] }),
  B(at(71), at(79), { type: "vtitle", text: "تعرف الغلطة *وين*", subtitle: "قبل ما تصرف حتى فرنك" }),
  B(at(79), at(92), { type: "vcard", text: "MiroFish", subtitle: "github.com/666ghj/MiroFish", emoji: "🐟", cta: "⭐ Star", chip: "85K+ ⭐", theme: "dark", textAt: rel(at(79), 86),
    uiItems: [{ label: "open source", at: rel(at(79), 81) }, { label: "AI agents", at: rel(at(79), 82) }, { label: "GitHub", at: rel(at(79), 91) }] }),
  B(at(92), total, { type: "vcomment", text: "التوقّع", subtitle: "اكتب في الكومنتار 👇" }),
];

const p: Project = { ...p0, layout: "voice", styleId: "style3", avatar: "cartoon", voiceMode: "headline", series: "KARIM / AI TOOLS", faceLight: 0,
  tracks: { ...p0.tracks, captions, broll, icons: [], zoom: [], effects: [] } };

const [mode, dir] = process.argv.slice(2);
if (mode === "frames") {
  fs.mkdirSync(dir, { recursive: true });
  const ts = (process.env.PT ?? "0.8,3.6,7.5,12,16,20,26,31,35.5,39.5").split(",").map(Number);
  for (const t of ts) { fs.writeFileSync(path.join(dir, `r31_${String(t).padStart(4, "0")}.jpg`), await still(p, t)); process.stdout.write(`${t} `); }
  console.log("\ntotal", total.toFixed(2));
} else {
  const r = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ project: p, label: "Style 3 edit (rec 31)", changed: [] }) });
  console.log(r.status, "saved; total", total.toFixed(2), "s,", captions.length, "captions,", broll.length, "scenes");
}
