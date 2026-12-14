// Trial Reels test for C0080 (2026-10-26): same edit, only the hook title changes (A = none, B / C = a title above the head).
// The title stays until the half-screen money counter comes in (it would sit on the panel otherwise).
//   npx tsx scripts/hook-c0080.ts <projectId> "<title>" | none
import "dotenv/config";
import { newId } from "../src/lib/ops";
import type { Project } from "../src/lib/types";
import { BASE } from "../server/paths";

const [ID, TEXT, SIZE] = process.argv.slice(2);
const p: Project = (await (await fetch(`${BASE}/api/projects/${ID}`)).json()).project;
p.tracks.captions = p.tracks.captions.filter((c) => !(c.props as { hook?: boolean }).hook);
if (TEXT && TEXT !== "none") {
  const half = p.tracks.broll.find((b) => b.props.layout === "half");
  const end = Math.min(1.6, (half?.start ?? 1.6) - 0.03);
  p.tracks.captions.push({ id: newId("ca"), start: 0, end, props: { text: TEXT, words: [], lang: /[؀-ۿ]/.test(TEXT) ? "ar" : "lat", size: Number(SIZE ?? 88), y: 0.115, hook: true } as never });
  p.tracks.captions.sort((a, b) => a.start - b.start);
}
const put = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project: p, label: TEXT && TEXT !== "none" ? `Hook title: ${TEXT}` : "Hook title: none", changed: [] }) });
console.log(put.status, TEXT ?? "none");
