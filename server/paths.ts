import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegStatic from "ffmpeg-static";
import ffprobeStatic from "ffprobe-static";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Videos are big: keep projects + exports on the data drive set in .env (STUDIO_DATA), default next to the app.
export const DATA = process.env.STUDIO_DATA ? path.resolve(process.env.STUDIO_DATA) : ROOT;
export const PROJECTS = path.join(DATA, "projects");
export const ASSETS = path.join(ROOT, "assets");
export const STYLE = path.join(ROOT, "style");
export const EXPORTS = path.join(DATA, "exports");
export const PY = path.join(ROOT, "server", ".venv", "Scripts", "python.exe");
export const PYDIR = path.join(ROOT, "server", "py");
export const FFMPEG = ffmpegStatic as unknown as string;
export const FFPROBE = ffprobeStatic.path;
export const PORT = Number(process.env.STUDIO_PORT ?? 8790);
export const BASE = `http://localhost:${PORT}`;

export const projectDir = (id: string) => path.join(PROJECTS, id);
