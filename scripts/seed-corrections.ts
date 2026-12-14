// Teach the studio from an approved edit: compare what Whisper heard with the final darija captions.
//   npx tsx scripts/seed-corrections.ts <words.json> <plan.json>
// words.json: [{i,text,start,end}] (Whisper), plan.json: {captions:[{from_word,to_word,text}]} (newwebai-editor plans)
import fs from "node:fs";
import { diffPairs, learn, load } from "../server/learn";

const [wordsFile, planFile] = process.argv.slice(2);
const raw = JSON.parse(fs.readFileSync(wordsFile, "utf8"));
const words: { text?: string; word?: string }[] = Array.isArray(raw) ? raw : raw.words;
const plan = JSON.parse(fs.readFileSync(planFile, "utf8")) as { captions: { from_word: number; to_word: number; text: string }[] };

const pairs = plan.captions.flatMap((c) => {
  const heard = words.slice(c.from_word, c.to_word + 1).map((w) => w.text ?? w.word ?? "").join(" ");
  return diffPairs(heard, c.text);
});
learn(pairs, "user");
const c = load();
console.log(`learned ${pairs.length} fixes -> ${Object.keys(c.words).length} words, ${Object.keys(c.phrases).length} phrases`);
for (const p of pairs) console.log(`  ${p.from}  →  ${p.to}`);
