// Export one studio project with a preset (reel | small | max | 4k), from the command line.
//   npx tsx scripts/export-project.ts <projectId> [preset]
import "dotenv/config";
import { BASE } from "../server/paths";
import { exportProject, type ExportPreset } from "../server/render";

const [id, preset] = process.argv.slice(2);
const p = (await (await fetch(`${BASE}/api/projects/${id}`)).json()).project;
const r = await exportProject(p, (q) => process.stdout.write(`\r${Math.round(q * 100)}%   `), (preset as ExportPreset) || undefined);
console.log("\n" + JSON.stringify(r));
