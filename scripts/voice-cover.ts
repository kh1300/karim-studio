// Style 3 cover (voice-only reels): npx tsx scripts/voice-cover.ts <out.jpg> "<line 1>" "<line 2 (blue)>" ["<pill>"] [--dark] [--handle @x] [--label "X"]
// Renders the VoiceCover still at 2160x3840 (no photo, no AI image: the stage + Karim's hand-drawn cartoon avatar).
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { ROOT } from "../server/paths";

const flag = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const [out, line1, line2, sub] = process.argv.slice(2).filter((a, i, all) => a !== "--dark" && !a.startsWith("--handle") && !a.startsWith("--label") && !["--handle", "--label"].includes(all[i - 1]));
if (!out || !line1 || !line2) { console.log('usage: voice-cover.ts <out.jpg> "<line 1>" "<line 2>" ["<pill>"] [--dark]'); process.exit(1); }
const inputProps = { line1, line2, sub: sub || undefined, dark: process.argv.includes("--dark"), handle: flag("--handle"), label: flag("--label") };   // --handle @ai.bettounsi --label "AI BETTOUNSI"
const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src", "remotion", "index.ts"), onProgress: () => undefined });
const composition = await selectComposition({ serveUrl, id: "VoiceCover", inputProps });
await renderStill({ serveUrl, composition, inputProps, output: out, imageFormat: "jpeg", jpegQuality: 92, scale: 2, timeoutInMilliseconds: 120000 });
console.log(out);
