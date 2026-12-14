// Render an Instagram carousel deck (written by the carousel agent) to 1080x1350 JPEGs, ready to upload.
//   npx tsx scripts/carousel.ts <deck.json> [--only 3,5]
// deck.json: { account, date, slug, slides: Slide[] (src/remotion/Carousel.tsx), caption, hashtags, alt }
// Output: <exports>/carousels/<date>_<slug>/ = ONLY the post: "1 - cover.jpg", "3 - showcase (video).mp4"… + POST_NOTE.txt
//         <exports>/carousels/<date>_<slug>/_work/ (hidden) = renders 01.jpg/NN.mp4, sheet.jpg, captions, deck.json.
//   --only 0  → no render, just rebuild the post files + note (after a text-only change).
// A slide "photo" can be a file path to a real photo of Karim (no AI image): it is embedded as-is.
import fs from "node:fs";
import os from "node:os";
import "dotenv/config";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import type { Slide } from "../src/remotion/Carousel";
import { EXPORTS, FFMPEG, FFPROBE, ROOT } from "../server/paths";
import { run } from "../server/run";

interface Deck { account: string; date: string; slug: string; slides: Slide[]; caption?: string; hashtags?: string; alt?: string;
  theme?: "navy" | "pro" | "navypro"; brand?: { name: string; sub: string; avatar?: string } }

const file = process.argv[2];
if (!file) { console.error("usage: npx tsx scripts/carousel.ts <deck.json> [--only 3,5]"); process.exit(1); }
const deck: Deck = JSON.parse(fs.readFileSync(file, "utf8"));
const oi = process.argv.indexOf("--only");
const only = oi > 0 ? new Set(process.argv[oi + 1].split(",").map(Number)) : null;

const problems: string[] = [];
if (deck.slides.length < 5 || deck.slides.length > 12) problems.push(`${deck.slides.length} slides (keep 5 to 12)`);
deck.slides.forEach((s, i) => {
  const words = [s.title, s.body, s.sub, s.tip, ...((s.items ?? []) as unknown[]).map((x) => (typeof x === "string" ? x : (x as { text: string }).text))].join(" ").split(/\s+/).filter(Boolean).length;
  if (words > 45) problems.push(`slide ${i + 1}: ${words} words (max 45, split it)`);
});
if (problems.length) console.warn("⚠ " + problems.join("\n⚠ "));

const post = path.join(EXPORTS, "carousels", `${deck.date}_${deck.slug}`);
const out = path.join(post, "_work");
fs.mkdirSync(out, { recursive: true });
// older layout (renders at the top level): move them into _work
for (const f of fs.readdirSync(post)) if (/^(\d\d\.(jpg|mp4)|sheet\.jpg|caption(_en)?\.txt|alt\.txt|dm\.txt|deck\.json|UPLOAD_ORDER\.txt)$/.test(f)) fs.renameSync(path.join(post, f), path.join(out, f));
fs.rmSync(path.join(post, "READY_TO_POST"), { recursive: true, force: true });

const mime = (f: string) => (/\.png$/i.test(f) ? "image/png" : /\.svg$/i.test(f) ? "image/svg+xml" : /\.webp$/i.test(f) ? "image/webp" : "image/jpeg");
const embed = (f?: string) => {
  if (!f || f.startsWith("data:")) return f;
  if (!fs.existsSync(f)) { problems.push(`image not found: ${f}`); console.warn(`⚠ image not found: ${f}`); return undefined; }
  return `data:${mime(f)};base64,${fs.readFileSync(f).toString("base64")}`;
};
const pro = deck.theme === "pro" || deck.theme === "navypro";
// cover photo auto-fit: measure the face, then scale/place it the same way for every photo (face ≈ 300 px wide,
// centred, face centre at y = 470 so the eyes stay above the hook). Manual photoTop/photoW still win if set.
if (pro) {
  const { execFileSync } = await import("node:child_process");
  const py = path.join(ROOT, "server", ".venv", "Scripts", "python.exe");
  for (const sl of deck.slides as unknown as Record<string, unknown>[]) {
    const ph = sl.photo as string | undefined;
    if (sl.type !== "cover" || !ph || sl.photoTop !== undefined || sl.photoW !== undefined || !fs.existsSync(ph)) continue;
    const src = ph.replace(/_cut\.png$/i, ".jpg");
    let box: { w?: number; h?: number; fx?: number; fy?: number; fw?: number; fh?: number } = {};
    for (const f of [src, ph]) {
      if (!fs.existsSync(f)) continue;
      try { box = JSON.parse(execFileSync(py, ["-I", path.join(ROOT, "server", "py", "facebox.py"), f]).toString() || "{}"); } catch { box = {}; }
      if (box.fw) break;
    }
    if (!box.fw || !box.w) { console.warn(`⚠ no face found in ${path.basename(ph)}: using the default placement`); continue; }
    const scale = 300 / box.fw;
    sl.photoW = Math.round(box.w * scale);
    sl.photoLeft = Math.round(540 - (box.fx! + box.fw / 2) * scale);
    sl.photoTop = Math.round(470 - (box.fy! + box.fh! / 2) * scale);
    console.log(`  cover photo auto-fit: ${path.basename(ph)} → width ${sl.photoW}, left ${sl.photoLeft}, top ${sl.photoTop}`);
  }
}
const slides = pro
  ? deck.slides.map((s) => ({ ...s, photo: embed(s.photo), object: embed(s.object), shot: embed((s as { shot?: string }).shot), bg: embed((s as { bg?: string }).bg), desktop: embed((s as { desktop?: string }).desktop), mobile: embed((s as { mobile?: string }).mobile) })) as unknown as Slide[]
  : deck.slides.map((s) => ({ ...s, photo: embed(s.photo), screen: embed(s.screen), object: embed(s.object), logos: s.logos?.map(embed).filter((x): x is string => !!x) }));

// pro theme: every logo slug used in the deck → { path, hex, title } from simple-icons (official brand SVGs, CC0)
const logos: Record<string, { path: string; hex: string; title: string }> = {};
if (pro) {
  const si = (await import("simple-icons")) as unknown as Record<string, { slug: string; path: string; hex: string; title: string }>;
  const bySlug = new Map(Object.values(si).filter((x) => x && typeof x === "object" && "slug" in x).map((x) => [x.slug, x]));
  const want = new Set<string>();
  JSON.stringify(deck.slides, (k, v) => { if ((k === "logo" || k === "bigLogo") && typeof v === "string") want.add(v); if (k === "tiles" && Array.isArray(v)) v.forEach((t) => want.add(t)); return v; });
  for (const k of want) {
    const x = bySlug.get(k);
    if (x) logos[k] = { path: x.path, hex: k === "openai" ? "000000" : x.hex, title: k === "openai" ? "ChatGPT" : x.title };
  }
}
const brand = deck.brand ?? (deck.account === "@newwebai"
  ? { name: "newwebai", sub: "Site pro en 72H · Sousse", avatar: path.join(os.homedir(), ".claude/instagram/images/newwebai_logo_300.png") }
  : { name: "Karim Klifi", sub: "AI & Web · newwebai", avatar: path.join(os.homedir(), ".claude/instagram/images/karim_profile_hd.png") });
const brandP = { ...brand, avatar: embed(brand.avatar) };

// scroll videos (desktopVideo / mobileVideo): copied into a temp public dir and served with staticFile()
const pub = fs.mkdtempSync(path.join(os.tmpdir(), "carousel-pub-"));
const vidLen: Record<number, number> = {};
for (let i = 0; i < slides.length; i++) {
  const sl = slides[i] as unknown as Record<string, string>;
  for (const k of ["desktopVideo", "mobileVideo"]) {
    const f = sl[k];
    if (!f) continue;
    if (!fs.existsSync(f)) { console.warn(`⚠ video not found: ${f}`); delete sl[k]; continue; }
    const n = `v${i}_${k}${path.extname(f)}`;
    fs.copyFileSync(f, path.join(pub, n));
    sl[k] = `static:${n}`;
    const d = Number((await run(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f])).trim()) || 6;
    vidLen[i] = Math.max(vidLen[i] ?? 0, Math.min(d, 15));
  }
}
const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src", "remotion", "index.ts"), publicDir: pub, onProgress: () => undefined });
for (let i = 0; i < slides.length; i++) {
  if (only && !only.has(i + 1)) continue;
  const inputProps = pro ? { slide: slides[i], index: i + 1, total: slides.length, brand: brandP, logos, mode: deck.theme === "navypro" ? "navy" : "light" }
    : { slide: slides[i], index: i + 1, total: slides.length, handle: deck.account };
  const comp = await selectComposition({ serveUrl, id: pro ? "SlidePro" : "Slide", inputProps });
  const name = `${String(i + 1).padStart(2, "0")}.jpg`;
  if (vidLen[i]) {
    // video slide: NN.mp4 (silent, 1080x1350) + NN.jpg poster (used by the contact sheet)
    const vcomp = await selectComposition({ serveUrl, id: "SlideProVideo", inputProps });
    const frames = Math.round(vidLen[i] * 30);
    await renderMedia({ serveUrl, composition: { ...vcomp, durationInFrames: frames }, inputProps, codec: "h264", crf: 18, muted: true,
      outputLocation: path.join(out, name.replace(".jpg", ".mp4")), concurrency: 1, timeoutInMilliseconds: 120000 });
    await renderStill({ serveUrl, composition: { ...vcomp, durationInFrames: frames }, frame: Math.min(frames - 1, 20), inputProps, output: path.join(out, name), imageFormat: "jpeg", jpegQuality: 90 });
    console.log(`  ${name.replace(".jpg", ".mp4")}  ${slides[i].type} (video ${vidLen[i].toFixed(1)}s)`);
  } else {
    if (fs.existsSync(path.join(out, name.replace(".jpg", ".mp4")))) fs.unlinkSync(path.join(out, name.replace(".jpg", ".mp4")));
    await renderStill({ serveUrl, composition: comp, inputProps, output: path.join(out, name), imageFormat: "jpeg", jpegQuality: 95, timeoutInMilliseconds: 60000 });
    console.log(`  ${name}  ${slides[i].type}`);
  }
}
// remove slides left over from a longer earlier version
for (const f of fs.readdirSync(out)) if (/^\d\d\.jpg$/.test(f) && Number(f.slice(0, 2)) > slides.length) fs.unlinkSync(path.join(out, f));

// contact sheet (to check the whole deck at once)
const cols = Math.min(5, slides.length), rows = Math.ceil(slides.length / cols);
await run(FFMPEG, ["-y", "-v", "error", "-framerate", "1", "-i", path.join(out, "%02d.jpg"), "-vf", `scale=270:338,tile=${cols}x${rows}:padding=8:color=0x222222`, "-frames:v", "1", path.join(out, "sheet.jpg")]);

fs.writeFileSync(path.join(out, "caption.txt"), [deck.caption ?? "", "", deck.hashtags ?? ""].join("\n").trim() + "\n");
fs.writeFileSync(path.join(out, "alt.txt"), (deck.alt ?? "") + "\n");
const extra = deck as { dm?: string; keyword?: string };
if (extra.dm) fs.writeFileSync(path.join(out, "dm.txt"), `keyword: ${extra.keyword ?? ""}\n\n${extra.dm}\n`);
fs.writeFileSync(path.join(out, "deck.json"), JSON.stringify(deck, null, 2));
// upload order (a video slide = its .mp4, not the poster .jpg)
const order = slides.map((_, i) => { const n = String(i + 1).padStart(2, "0"); return fs.existsSync(path.join(out, `${n}.mp4`)) ? `${n}.mp4` : `${n}.jpg`; });
fs.writeFileSync(path.join(out, "UPLOAD_ORDER.txt"), order.join("\n") + "\n");

// READY_TO_POST: only the files to upload, renamed in order ("1 - cover.jpg", "3 - showcase (video).mp4"…) + POST_NOTE.txt
const ready = post;
for (const f of fs.readdirSync(ready)) if (/^\d+ - .*\.(jpg|mp4)$/.test(f) || f === "POST_NOTE.txt") fs.unlinkSync(path.join(ready, f));
const meta = deck as { keyword?: string; dm?: string; post?: { day?: string; time?: string }; structure?: string; pillar?: string };
const sources = new Set<string>();
const lines: string[] = [];
order.forEach((f, i) => {
  const sl = deck.slides[i] as unknown as { type: string; credit?: string };
  const label = `${i + 1} - ${sl.type}${f.endsWith(".mp4") ? " (video)" : ""}${path.extname(f)}`;
  fs.copyFileSync(path.join(out, f), path.join(ready, label));
  lines.push(`  ${label}`);
  if (sl.credit) sources.add(sl.credit);
});
const note = [
  `POST NOTE — ${deck.account} — ${deck.slug}`,
  `==================================================`,
  ``,
  `WHEN: ${meta.post?.day ?? deck.date} at ${meta.post?.time ?? "20:30"} (Tunisia time). Never during Friday Jumu'a.`,
  `ACCOUNT: ${deck.account}    KEYWORD: ${meta.keyword ?? "-"}    FORMAT: carousel 4:5, ${order.length} slides (${order.filter((f) => f.endsWith(".mp4")).length} videos, silent)`,
  ``,
  `UPLOAD IN THIS ORDER (Instagram: + → Post → Select multiple → keep 4:5):`,
  ...lines,
  ``,
  `CAPTION (copy everything between the lines):`,
  `--------------------------------------------------`,
  (deck.caption ?? "").trim(),
  ``,
  (deck.hashtags ?? "").trim(),
  `--------------------------------------------------`,
  ``,
  ...((deck as { caption_en?: string }).caption_en ? [
    `ENGLISH TRANSLATION of the caption:`,
    `--------------------------------------------------`,
    (deck as { caption_en?: string }).caption_en!.trim(),
    `--------------------------------------------------`,
    ``,
    `BILINGUAL CAPTION (optional: Arabic + English, reaches English speakers too):`,
    `--------------------------------------------------`,
    (deck.caption ?? "").trim(), ``, `— English —`, (deck as { caption_en?: string }).caption_en!.trim(), ``, (deck.hashtags ?? "").trim(),
    `--------------------------------------------------`,
    ``,
  ] : []),
  `HASHTAGS ONLY: ${(deck.hashtags ?? "").trim()}`,
  ``,
  `ALT TEXT (Advanced settings → Accessibility → Alt text, on slide 1):`,
  (deck.alt ?? "").trim(),
  ``,
  `WHEN SOMEONE COMMENTS "${meta.keyword ?? ""}" → send this DM (or let the DM agent send it):`,
  `--------------------------------------------------`,
  (meta.dm ?? "(no DM for this post)").trim(),
  `--------------------------------------------------`,
  ``,
  ...(sources.size ? [`CREDITS SHOWN ON THE SLIDES (sites used as inspiration, not newwebai work):`, ...[...sources].map((c) => `  - ${c}`), ``] : []),
  `AFTER POSTING: pin a reply "اكتب ${meta.keyword ?? "SITE"} 👇" · answer every comment in the first hour · share it to your story with a poll.`,
  `Tag: ${meta.structure ?? ""} ${meta.pillar ?? ""} · made ${new Date().toISOString().slice(0, 10)} by /carousel-agent`,
].join("\n");
fs.writeFileSync(path.join(ready, "POST_NOTE.txt"), note + "\n");
fs.rmSync(pub, { recursive: true, force: true });
try { await run("attrib", ["+h", out]); } catch { /* not Windows */ }
console.log(post);
