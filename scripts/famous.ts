// Find a REAL, freely licensed photo of a famous person on Wikimedia Commons (no AI images, no copyrighted press photos),
// download it with its credit, and cut the person out for a carousel cover.
//   npx tsx scripts/famous.ts "Sam Altman" [--pick 2] [--list]
// Output: ~/.claude/instagram/images/famous/<slug>.jpg + <slug>.json (title, author, license, source URL, credit line)
//         + <slug>_cut.png (cut-out via server/py/cutout.py) — use it as the cover `photo`, put `credit` on the slide.
// Only CC0 / public domain / CC BY / CC BY-SA files are accepted.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ROOT } from "../server/paths";
import { run } from "../server/run";

const name = process.argv[2];
if (!name) { console.error('usage: npx tsx scripts/famous.ts "Full Name" [--pick N] [--list]'); process.exit(1); }
const arg = (k: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : undefined; };
const slug = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
const dir = path.join(os.homedir(), ".claude", "instagram", "images", "famous");
fs.mkdirSync(dir, { recursive: true });
const UA = { "User-Agent": "KarimStudio-carousel/1.0 (newwebai.app; personal use)" };
const strip = (h = "") => h.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const FREE = /^(cc0|public domain|pd|cc by(-sa)? ?[0-9.]*)/i;

interface Cand { title: string; url: string; thumb: string; w: number; h: number; license: string; author: string; page: string }
const api = "https://commons.wikimedia.org/w/api.php?" + new URLSearchParams({
  action: "query", format: "json", generator: "search", gsrnamespace: "6", gsrlimit: "25",
  gsrsearch: `${name} filetype:bitmap`, prop: "imageinfo", iiprop: "url|size|extmetadata", iiurlwidth: "1600",
});
const data = await (await fetch(api, { headers: UA })).json() as { query?: { pages?: Record<string, { title: string; imageinfo?: { url: string; thumburl: string; width: number; height: number; descriptionurl: string; extmetadata: Record<string, { value: string }> }[] }> } };
const words = name.toLowerCase().split(/\s+/);
const cands: Cand[] = Object.values(data.query?.pages ?? {}).flatMap((p) => {
  const ii = p.imageinfo?.[0];
  if (!ii) return [];
  const m = ii.extmetadata;
  const license = strip(m.LicenseShortName?.value);
  if (!FREE.test(license)) return [];
  const t = p.title.toLowerCase();
  if (!words.every((w) => t.includes(w))) return [];                 // the file must be about this person
  if (ii.width < 500 || ii.height < 500) return [];                   // too small for a cover
  return [{ title: p.title, url: ii.url, thumb: ii.thumburl, w: ii.width, h: ii.height, license, author: strip(m.Artist?.value) || "unknown", page: ii.descriptionurl }];
}).sort((a, b) => {
  const portrait = (c: Cand) => (c.h >= c.w ? 1 : 0);                  // portraits first, then the biggest
  return portrait(b) - portrait(a) || b.w * b.h - a.w * a.h;
});

if (!cands.length) { console.error(`No freely licensed photo of "${name}" found on Wikimedia Commons.`); process.exit(2); }
if (process.argv.includes("--list")) {
  cands.forEach((c, i) => console.log(`${i + 1}. ${c.title} · ${c.w}x${c.h} · ${c.license} · ${c.author}`));
  process.exit(0);
}
const c = cands[Math.max(0, Number(arg("pick") ?? 1) - 1)] ?? cands[0];
const jpg = path.join(dir, `${slug}.jpg`);
const buf = Buffer.from(await (await fetch(c.thumb, { headers: UA })).arrayBuffer());
fs.writeFileSync(jpg, buf);
const credit = `Photo: ${c.author} · Wikimedia Commons · ${c.license}`;
fs.writeFileSync(path.join(dir, `${slug}.json`), JSON.stringify({ name, ...c, credit, downloaded: new Date().toISOString() }, null, 2));
console.log(jpg);
console.log(`credit: ${credit}`);
console.log(`source: ${c.page}`);

// cut-out for the cover (OpenCV GrabCut, local)
try {
  const py = path.join(ROOT, "server", ".venv", "Scripts", "python.exe");
  const cut = path.join(dir, `${slug}_cut.png`);
  await run(py, ["-I", path.join(ROOT, "server", "py", "cutout.py"), jpg, cut]);
  console.log(cut);
  const check = cut.replace(".png", "_check.jpg");
  console.log(`check the cut-out: ${check}`);
} catch (e) {
  console.warn(`cut-out failed (${(e as Error).message.slice(0, 120)}): use the photo as is`);
}
