// Smoke test: render one frame with an Arabic caption + icon + punch zoom, to check preview == export rendering.
// usage: npx tsx scripts/render-test.ts <projectId> <out.jpg>
import fs from "node:fs";
import { addItem } from "../src/lib/ops";
import { still } from "../server/render";
import * as store from "../server/store";

const [id, out] = process.argv.slice(2);
let p = store.load(id);
p = addItem(p, "captions", { start: 0, end: 2, props: { text: "كان عندك ريستو", lang: "ar",
  words: [{ text: "كان", start: 0, end: 0.4 }, { text: "عندك", start: 0.4, end: 1.2 }, { text: "ريستو", start: 1.2, end: 2 }] } });
p = addItem(p, "captions", { start: 0, end: 2, props: { text: "SITE WEB EN 48H", lang: "lat", words: [], size: 110, y: 0.2 } });
p = addItem(p, "icons", { start: 0.5, end: 2, props: { name: "48h", label: "48H" } });
p = addItem(p, "zoom", { start: 0, end: 2, props: { scale: 1.15, ax: 0.47, ay: 0.31 } });
const t0 = Date.now();
fs.writeFileSync(out, await still(p, 1.0));
console.log(`ok in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
