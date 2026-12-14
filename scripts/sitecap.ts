// Capture a website for carousels/reels: sharp screenshots (desktop + phone) and an optional scroll video.
//   npx tsx scripts/sitecap.ts <url> <name> [--phone] [--scrolls 0,900,1800] [--video 8 --to 3000] [--wait 4000]
// Output: ~/.claude/instagram/images/sites/<name>_<desktop|phone>_<scroll>.jpg  (+ <name>_<device>_scroll.mp4)
// Desktop = 1440×900 CSS px rendered ×1.5; phone = 390×844 rendered ×2.5. Only sites that allow framing (curl -I).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { ROOT } from "../server/paths";

const [url, name] = process.argv.slice(2);
if (!url || !name) { console.error("usage: npx tsx scripts/sitecap.ts <url> <name> [--phone] [--scrolls 0,900] [--video 8 --to 3000]"); process.exit(1); }
const arg = (k: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : undefined; };
const phone = process.argv.includes("--phone");
const dev = phone ? { vw: 390, vh: 844, scale: 2.5, tag: "phone" } : { vw: 1440, vh: 900, scale: 1.5, tag: "desktop" };
const scrolls = (arg("scrolls") ?? "0").split(",").map(Number);
const waitMs = Number(arg("wait") ?? 4000);
const out = path.join(os.homedir(), ".claude", "instagram", "images", "sites");
fs.mkdirSync(out, { recursive: true });

const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src", "remotion", "index.ts"), onProgress: () => undefined });
for (const sc of scrolls) {
  const inputProps = { url, vw: dev.vw, vh: dev.vh, scroll: sc, waitMs };
  const comp = await selectComposition({ serveUrl, id: "SiteShot", inputProps });
  const file = path.join(out, `${name}_${dev.tag}_${sc}.jpg`);
  await renderStill({ serveUrl, composition: { ...comp, width: dev.vw, height: dev.vh }, inputProps, output: file, imageFormat: "jpeg", jpegQuality: 92, scale: dev.scale, timeoutInMilliseconds: waitMs + 90000 });
  console.log(file);
}
const secs = Number(arg("video") ?? 0);
if (secs > 0) {
  const to = Number(arg("to") ?? 2500);
  const inputProps = { url, vw: dev.vw, vh: dev.vh, scrollTo: to, waitMs };
  const comp = await selectComposition({ serveUrl, id: "SiteScroll", inputProps });
  const file = path.join(out, `${name}_${dev.tag}_scroll.mp4`);
  await renderMedia({ serveUrl, composition: { ...comp, width: dev.vw, height: dev.vh, durationInFrames: Math.round(secs * 30) }, inputProps, codec: "h264",
    outputLocation: file, scale: phone ? 2 : 1, concurrency: 1, timeoutInMilliseconds: waitMs + 120000 });
  console.log(file);
}
