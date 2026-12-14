// Style 3 (voice only): turn a voice recording (.m4a .mp3 .wav .ogg .opus) into a plain 1080x1920 MP4 so the normal
// studio import works (transcript, cuts, captions). The picture is never shown in the voice layout.
//   npx tsx scripts/voice2video.ts "D:\KarimStudio\styles\style-3\Raw Footage\voice.m4a"   → voice.mp4 next to it
//   then: npx tsx scripts/studio.ts import "<that .mp4>"  and set the layout to "voice" (Style 3).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import ffmpeg from "ffmpeg-static";

const input = process.argv[2];
if (!input || !fs.existsSync(input)) { console.log("usage: voice2video.ts <audio file>"); process.exit(1); }
const out = path.join(path.dirname(input), `${path.parse(input).name}.mp4`);
execFileSync(ffmpeg as unknown as string, [
  "-y", "-v", "error",
  "-f", "lavfi", "-i", "color=c=0xFAFAFB:s=1080x1920:r=30",
  "-i", input,
  "-map", "0:v", "-map", "1:a", "-shortest",
  "-c:v", "libx264", "-preset", "veryfast", "-tune", "stillimage", "-crf", "30", "-pix_fmt", "yuv420p",
  "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
  out,
], { stdio: "inherit" });
console.log(out);
