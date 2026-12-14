// HyperFrames (HeyGen, HTML → video, installed 2026-11-02) with Karim Studio's own FFmpeg/FFprobe and the caches on D:.
//   node scripts/hf.mjs <any hyperframes command>     e.g.  node scripts/hf.mjs doctor
//   node scripts/hf.mjs render D:\KarimStudio\hyperframes\<project> -o out.mp4
// No system PATH change: the bundled ffmpeg-static / ffprobe-static folders are put first on PATH for this run only.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ffmpegDir = path.join(root, "node_modules", "ffmpeg-static");
const ffprobeDir = path.join(root, "node_modules", "ffprobe-static", "bin", process.platform, process.arch);
const cache = process.env.HYPERFRAMES_EXTRACT_CACHE_DIR ?? "D:\\KarimStudio\\hyperframes\\.cache";
fs.mkdirSync(cache, { recursive: true });

const env = {
  ...process.env,
  PATH: [ffmpegDir, ffprobeDir, process.env.PATH].join(path.delimiter),
  HYPERFRAMES_EXTRACT_CACHE_DIR: cache,
};
const cli = path.join(root, "node_modules", "hyperframes", "bin", "hyperframes.mjs");
const r = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], { stdio: "inherit", env });
process.exit(r.status ?? 1);
