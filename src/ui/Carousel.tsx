// Carousel page (2026-10-21): the carousel agent with buttons. Create (AI draft) → review/edit the text → confirm →
// render → see the post (images + videos) + POST_NOTE, open the folder. Backend: server/carousel.ts.
import { useEffect, useRef, useState } from "react";
import { BASE } from "../lib/api";

type Item = string | { logo?: string; icon?: string; text: string };
interface Slide { type: string; title?: string; body?: string; sub?: string; tip?: string; keyword?: string; items?: Item[]; [k: string]: unknown }
interface Deck { account: string; date: string; slug: string; keyword?: string; slides: Slide[]; caption?: string; caption_en?: string; hashtags?: string; alt?: string; dm?: string; post?: { day?: string; time?: string }; [k: string]: unknown }
interface DeckRef { path: string; deck: Deck }
interface Job { id: string; kind: string; status: "running" | "done" | "error"; log: string[]; result?: unknown; error?: string; seconds: number }
interface Past { path: string; account: string; date: string; slug: string; title: string; folder: string; files: string[] }

const post = (url: string, body: unknown, method = "POST") =>
  fetch(`${BASE}${url}`, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(async (r) => {
    const j = await r.json(); if (!r.ok) throw new Error(j.error ?? r.statusText); return j;
  });
const clean = (t?: string) => (t ?? "").replace(/[*[\]]/g, "");

export function CarouselPage({ onBack }: { onBack: () => void }) {
  const [account, setAccount] = useState("@newwebai");
  const [count, setCount] = useState(1);
  const [topic, setTopic] = useState("");
  const [boost, setBoost] = useState<"normal" | "logo" | "person">("normal");
  const [who, setWho] = useState("");
  const [job, setJob] = useState<Job | null>(null);
  const [decks, setDecks] = useState<DeckRef[]>([]);
  const [done, setDone] = useState<Record<string, { folder: string; files: string[] }>>({});
  const [past, setPast] = useState<Past[]>([]);
  const [error, setError] = useState("");
  const timer = useRef<number | undefined>(undefined);

  const loadPast = () => fetch(`${BASE}/api/carousel/list`).then((r) => r.json()).then(setPast).catch(() => undefined);
  useEffect(() => { loadPast(); return () => window.clearInterval(timer.current); }, []);

  const follow = (id: string, onDone: (j: Job) => void) => {
    window.clearInterval(timer.current);
    timer.current = window.setInterval(async () => {
      const j: Job = await fetch(`${BASE}/api/carousel/jobs/${id}`).then((r) => r.json());
      setJob(j);
      if (j.status !== "running") { window.clearInterval(timer.current); if (j.status === "done") onDone(j); else setError(j.error ?? "Error"); }
    }, 1500);
  };

  const create = async () => {
    setError(""); setDecks([]); setDone({});
    try {
      const { job: id } = await post("/api/carousel/draft", { account, count, topic, boost, who });
      follow(id, (j) => setDecks(j.result as DeckRef[]));
    } catch (e) { setError((e as Error).message); }
  };
  const saveDeck = async (d: DeckRef) => {
    const r: DeckRef = await post("/api/carousel/deck", d, "PUT");
    setDecks((all) => all.map((x) => (x.path === r.path ? r : x)));
  };
  const aiEdit = async (d: DeckRef, instruction: string) => {
    setError("");
    await saveDeck(d);
    const { job: id } = await post("/api/carousel/edit", { path: d.path, instruction });
    follow(id, (j) => { const r = (j.result as DeckRef[])[0]; setDecks((all) => all.map((x) => (x.path === r.path ? r : x))); });
  };
  const render = async (d: DeckRef) => {
    setError("");
    await saveDeck(d);
    const { job: id } = await post("/api/carousel/render", { path: d.path });
    follow(id, (j) => { setDone((m) => ({ ...m, [d.path]: j.result as { folder: string; files: string[] } })); loadPast(); });
  };
  const openPast = async (p: Past) => {
    const r: DeckRef = await fetch(`${BASE}/api/carousel/deck?path=${encodeURIComponent(p.path)}`).then((x) => x.json());
    setDecks([r]);
    setDone(p.files.length ? { [p.path]: { folder: p.folder, files: p.files } } : {});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const busy = job?.status === "running";
  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <div className="mb-6 flex items-center gap-4">
        <button onClick={onBack} className="rounded-lg border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 hover:border-cyan-500">← Home</button>
        <h1 className="text-3xl font-black tracking-tight text-white">🖼️ Carousel Agent</h1>
        <span className="text-sm text-zinc-500">@newwebai · @klifi.karim · Arabic + English · no music</span>
      </div>

      {/* 1. choose */}
      <div className="panel rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center gap-6">
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">Account</div>
            <div className="flex gap-2">
              {[["@newwebai", "@newwebai · websites"], ["@klifi.karim", "@klifi.karim · AI"], ["both", "Both"]].map(([v, l]) => (
                <button key={v} onClick={() => setAccount(v)} className={`rounded-lg px-4 py-2 text-sm font-semibold ${account === v ? "bg-cyan-500 text-black" : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"}`}>{l}</button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">How many</div>
            <div className="flex gap-2">
              {[1, 2, 3].map((n) => (
                <button key={n} disabled={account === "both"} onClick={() => setCount(n)} className={`h-10 w-10 rounded-lg text-sm font-bold ${account !== "both" && count === n ? "bg-cyan-500 text-black" : "bg-zinc-800 text-zinc-300"} disabled:opacity-40`}>{n}</button>
              ))}
            </div>
          </div>
        </div>
        <div className="mb-4">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">First slide boost</div>
          <div className="flex flex-wrap items-center gap-2">
            {([["normal", "Normal"], ["logo", "⭐ Famous logo"], ["person", "👤 Famous person"]] as const).map(([v, l]) => (
              <button key={v} onClick={() => setBoost(v)} className={`rounded-lg px-4 py-2 text-sm font-semibold ${boost === v ? "bg-amber-400 text-black" : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"}`}>{l}</button>
            ))}
            {boost !== "normal" && (
              <input value={who} onChange={(e) => setWho(e.target.value)}
                placeholder={boost === "logo" ? "Which logos? e.g. ChatGPT, Google — empty = the agent picks" : "Who? e.g. Sam Altman — empty = the agent picks"}
                className="min-w-[300px] flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-amber-400" />
            )}
          </div>
          {boost === "person" && <div className="mt-2 text-xs text-zinc-500">Real photos only, free license from Wikimedia Commons, credited in the note. Never AI, never politicians or religious figures, only when the post is about them or their company.</div>}
        </div>
        <textarea value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic (optional): leave empty and the agent chooses. Example: 5 mistakes on café websites"
          className="h-20 w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-200 outline-none focus:border-cyan-500" />
        <button onClick={create} disabled={busy} className="mt-3 rounded-xl bg-cyan-500 px-6 py-3 font-bold text-black hover:bg-cyan-400 disabled:opacity-50">
          {busy && job?.kind === "draft" ? "Creating…" : "✨ Create"}
        </button>
      </div>

      {/* progress */}
      {job && (busy || job.status === "error") && (
        <div className="panel mt-4 rounded-2xl p-4">
          <div className="mb-2 text-sm font-semibold text-white">
            {job.kind === "draft" ? "The agent is writing your carousel" : job.kind === "edit" ? "The agent is applying your change" : "Rendering images and videos"}
            {busy ? ` · ${job.seconds}s` : ""}
          </div>
          <pre className="max-h-48 overflow-auto whitespace-pre-wrap text-xs text-zinc-400">{job.log.slice(-14).join("\n") || "starting…"}</pre>
        </div>
      )}
      {error && <div className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}

      {/* 2. review / edit / 3. confirm */}
      {decks.map((d) => <DeckCard key={d.path} d={d} busy={busy} result={done[d.path]} onChange={(nd) => setDecks((all) => all.map((x) => (x.path === nd.path ? nd : x)))}
        onSave={saveDeck} onAi={aiEdit} onRender={render} />)}

      {/* past */}
      <h2 className="mt-10 mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-500">My carousels</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {past.map((p) => (
          <button key={p.path} onClick={() => openPast(p)} className="panel overflow-hidden rounded-xl text-left hover:border-cyan-500">
            <div className="aspect-[4/5] bg-black">
              {p.files[0] ? <img src={`${BASE}/exports/carousels/${encodeURIComponent(p.folder)}/${encodeURIComponent(p.files[0])}`} className="h-full w-full object-cover" /> :
                <div className="flex h-full items-center justify-center text-xs text-zinc-600">not rendered yet</div>}
            </div>
            <div className="p-3">
              <div className="truncate text-sm font-semibold text-white" dir="auto">{clean(p.title).replace(/\n/g, " ")}</div>
              <div className="text-xs text-zinc-500">{p.account} · {p.date} · {p.files.length ? `${p.files.length} files` : "draft"}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function DeckCard({ d, busy, result, onChange, onSave, onAi, onRender }: {
  d: DeckRef; busy: boolean; result?: { folder: string; files: string[] };
  onChange: (d: DeckRef) => void; onSave: (d: DeckRef) => void; onAi: (d: DeckRef, i: string) => void; onRender: (d: DeckRef) => void;
}) {
  const [instruction, setInstruction] = useState("");
  const [note, setNote] = useState("");
  const deck = d.deck;
  const set = (patch: Partial<Deck>) => onChange({ ...d, deck: { ...deck, ...patch } });
  const setSlide = (i: number, patch: Partial<Slide>) => set({ slides: deck.slides.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  useEffect(() => { if (result) fetch(`${BASE}/api/carousel/note/${encodeURIComponent(result.folder)}`).then((r) => r.text()).then(setNote); }, [result]);
  const field = "w-full rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-sm text-zinc-200 outline-none focus:border-cyan-500";

  return (
    <div className="panel mt-6 rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="rounded-md bg-cyan-500/15 px-2 py-1 text-xs font-bold text-cyan-300">{deck.account}</span>
        <span className="text-sm text-zinc-400">post: {deck.post?.day ?? deck.date} · {deck.post?.time ?? "20:30"}</span>
        <span className="text-sm text-zinc-400">keyword:</span>
        <input value={deck.keyword ?? ""} onChange={(e) => set({ keyword: e.target.value.toUpperCase() })} className="w-28 rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 text-sm font-bold text-amber-300" />
        <span className="text-xs text-zinc-600">{deck.slug}</span>
      </div>

      {!result && (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            {deck.slides.map((s, i) => (
              <div key={i} className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-500">{i + 1} · {s.type}</div>
                {s.title !== undefined && <textarea dir="auto" value={s.title} onChange={(e) => setSlide(i, { title: e.target.value })} className={`${field} h-16 font-bold`} />}
                {s.body !== undefined && <textarea dir="auto" value={s.body} onChange={(e) => setSlide(i, { body: e.target.value })} className={`${field} mt-2 h-20`} />}
                {s.sub !== undefined && <textarea dir="auto" value={s.sub} onChange={(e) => setSlide(i, { sub: e.target.value })} className={`${field} mt-2 h-14`} />}
                {s.tip !== undefined && <input dir="auto" value={s.tip} onChange={(e) => setSlide(i, { tip: e.target.value })} className={`${field} mt-2`} />}
                {s.items?.map((it, k) => (
                  <input key={k} dir="auto" value={typeof it === "string" ? it : it.text} className={`${field} mt-1`}
                    onChange={(e) => setSlide(i, { items: s.items!.map((x, n) => (n !== k ? x : typeof x === "string" ? e.target.value : { ...x, text: e.target.value })) })} />
                ))}
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <label className="text-xs text-zinc-500">Caption (Arabic)<textarea dir="auto" value={deck.caption ?? ""} onChange={(e) => set({ caption: e.target.value })} className={`${field} mt-1 h-36`} /></label>
            <label className="text-xs text-zinc-500">Caption (English)<textarea value={deck.caption_en ?? ""} onChange={(e) => set({ caption_en: e.target.value })} className={`${field} mt-1 h-36`} /></label>
            <label className="text-xs text-zinc-500">Hashtags<input value={deck.hashtags ?? ""} onChange={(e) => set({ hashtags: e.target.value })} className={`${field} mt-1`} /></label>
            <label className="text-xs text-zinc-500">DM reply (sent to people who comment the keyword)<textarea dir="auto" value={deck.dm ?? ""} onChange={(e) => set({ dm: e.target.value })} className={`${field} mt-1 h-24`} /></label>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <input value={instruction} onChange={(e) => setInstruction(e.target.value)} placeholder="Ask the AI to change something: e.g. make slide 3 shorter, change the topic of slide 5…"
              className="min-w-[320px] flex-1 rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-200 outline-none focus:border-cyan-500" />
            <button disabled={busy || !instruction.trim()} onClick={() => { onAi(d, instruction); setInstruction(""); }} className="rounded-xl bg-zinc-800 px-4 py-3 text-sm font-semibold text-white hover:bg-zinc-700 disabled:opacity-40">🤖 AI edit</button>
            <button disabled={busy} onClick={() => onSave(d)} className="rounded-xl bg-zinc-800 px-4 py-3 text-sm font-semibold text-white hover:bg-zinc-700 disabled:opacity-40">💾 Save my edits</button>
            <button disabled={busy} onClick={() => onRender(d)} className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-black hover:bg-emerald-400 disabled:opacity-40">✅ Confirm & render</button>
          </div>
        </>
      )}

      {result && (
        <>
          <div className="mb-3 flex items-center gap-3">
            <span className="text-lg font-bold text-emerald-400">✅ Ready to post</span>
            <button onClick={() => fetch(`${BASE}/api/carousel/open/${encodeURIComponent(result.folder)}`, { method: "POST" })} className="rounded-lg bg-zinc-800 px-3 py-1.5 text-sm text-white hover:bg-zinc-700">📂 Open folder</button>
            <span className="text-xs text-zinc-500">D:\KarimStudio\exports\carousels\{result.folder}</span>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {result.files.map((f) => {
              const url = `${BASE}/exports/carousels/${encodeURIComponent(result.folder)}/${encodeURIComponent(f)}`;
              return (
                <div key={f} className="w-56 shrink-0">
                  {f.endsWith(".mp4") ? <video src={url} controls muted loop className="aspect-[4/5] w-full rounded-lg bg-black object-cover" />
                    : <img src={url} className="aspect-[4/5] w-full rounded-lg object-cover" />}
                  <a href={url} download={f} className="mt-1 block truncate text-xs text-cyan-400 hover:underline">{f}</a>
                </div>
              );
            })}
          </div>
          {note && <pre dir="auto" className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-xs text-zinc-300">{note}</pre>}
        </>
      )}
    </div>
  );
}
