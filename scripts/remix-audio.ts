// Re-render only the audio of a project and put it back on an existing export (picture copied, not re-rendered).
//   npx tsx scripts/remix-audio.ts <projectId> <out.wav>
import "dotenv/config";
import { BASE } from "../server/paths";
import { exportAudio } from "../server/render";

const [id, out] = process.argv.slice(2);
const p = (await (await fetch(`${BASE}/api/projects/${id}`)).json()).project;
console.log(await exportAudio(p, out));
