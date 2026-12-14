// 4K reel cover from a REAL frame of the video (no AI image): the 4K master frame at <time> + the hook title
// (src/remotion/Cover.tsx), rendered at 2160x3840 → exports/<project>_cover_4k.jpg.
//   npx tsx scripts/cover.ts <projectId> <source time s | photo file> [--face x,y,w] [--big "3 حاجات"] [--accent 3] [--line لازمك] [--pill SITE] [--sub "…"] [--steps 3]
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { smoothFaces } from "../src/lib/motion";
import type { Project } from "../src/lib/types";
import { BASE, EXPORTS, FFMPEG, PROJECTS, ROOT } from "../server/paths";
import { run } from "../server/run";

const [ID, T] = process.argv.slice(2);
const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const dir = path.join(PROJECTS, ID);
const p: Project = (await (await fetch(`${BASE}/api/projects/${ID}`)).json()).project;
const src = p.source!.master4k ?? p.source!.master;
const t = Number(T);

// the picture, full resolution (PNG, no compression): a frame of the 4K master, or a real photo of Karim
// (a photo is only resized to 2160x3840 with lanczos: no AI upscaling, no face editing)
const png = "cover_src.png";
const photo = Number.isNaN(t) && fs.existsSync(T);
if (photo) await run(FFMPEG, ["-y", "-v", "error", "-i", T, "-vf", "scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840", "-frames:v", "1", path.join(dir, png)]);
else await run(FFMPEG, ["-y", "-v", "error", "-ss", String(t), "-i", path.join(dir, src), "-frames:v", "1", path.join(dir, png)]);
const faces = smoothFaces(JSON.parse(fs.readFileSync(path.join(dir, "faces.json"), "utf8")));
const fa = arg("face", "").split(",").map(Number);
const face = fa.length === 3 && fa.every((v) => v > 0) ? { t: 0, x: fa[0], y: fa[1], w: fa[2] }
  : faces.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a), faces[0]);

const props = {
  image: `${BASE}/files/${ID}/${png}?v=${Date.now()}`, face,
  big: arg("big", "3 حاجات"), bigAccent: arg("accent", "3"), line: arg("line", "لازمك"), pill: arg("pill", "SITE"),
  sub: arg("sub", "لل projet متاعك"), steps: Number(arg("steps", "3")), bigSize: Number(arg("size", "250")),
};
const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src", "remotion", "index.ts"), onProgress: () => undefined });
const comp = await selectComposition({ serveUrl, id: "Cover", inputProps: props });
const name = `${p.name.replace(/[^\w؀-ۿ-]+/g, "_")}_cover_4k.jpg`;
const out = path.join(EXPORTS, name);
await renderStill({ serveUrl, composition: comp, inputProps: props, output: out, imageFormat: "jpeg", jpegQuality: 95, scale: 2, timeoutInMilliseconds: 120000 });
console.log(`${out} (${photo ? `photo ${path.basename(T)}` : `frame ${t}s of ${src}`})`);
