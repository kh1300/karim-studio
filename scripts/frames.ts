// Render preview frames of a project and stitch them into one contact sheet (for the self-check).
//   npx tsx scripts/frames.ts <projectId> <outDir> <t1,t2,...>
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { BASE } from "../server/paths";
import { still } from "../server/render";

const [id, out, list] = process.argv.slice(2);
const project = (await (await fetch(`${BASE}/api/projects/${id}`)).json()).project;
fs.mkdirSync(out, { recursive: true });
for (const t of list.split(",").map(Number)) {
  fs.writeFileSync(path.join(out, `f_${t.toFixed(2).padStart(5, "0")}.jpg`), await still(project, t));
  process.stdout.write(`${t} `);
}
console.log("done");
