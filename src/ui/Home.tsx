import { useEffect, useState } from "react";
import { api, BASE } from "../lib/api";
import { useStudio } from "../state";

export function Home({ onBack }: { onBack?: () => void } = {}) {
  const open = useStudio((s) => s.open);
  const [projects, setProjects] = useState<Awaited<ReturnType<typeof api.list>>>([]);
  const [prompt, setPrompt] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);

  useEffect(() => {
    api.list().then(setProjects).catch(() => setError("The server is not running. Start it with start.bat."));
  }, []);

  const send = async (file: File) => {
    setError("");
    setProgress(0);
    try {
      const { id } = await api.upload(file, prompt, setProgress);
      await open(id);
    } catch (e) {
      setError(String((e as Error).message));
      setProgress(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8 flex items-baseline gap-3">
        {onBack && <button onClick={onBack} className="self-center rounded-lg border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 hover:border-cyan-500">← Home</button>}
        <h1 className="text-3xl font-black tracking-tight text-white">Karim Studio</h1>
        <span className="text-sm text-zinc-500">AI reel editor · 1080×1920 · no music</span>
      </div>

      <label
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) send(f); }}
        className={`panel flex cursor-pointer flex-col items-center justify-center rounded-2xl border-dashed px-6 py-14 text-center transition ${drag ? "border-cyan-400 bg-cyan-400/5" : ""}`}
      >
        <input type="file" accept="video/*" className="hidden" onChange={(e) => e.target.files?.[0] && send(e.target.files[0])} />
        <div className="text-5xl">🎬</div>
        <div className="mt-3 text-lg font-semibold text-white">Drop your raw video here</div>
        <div className="text-sm text-zinc-500">or click to choose a file · any orientation, it is cropped to 9:16 on your face</div>
        {progress !== null && (
          <div className="mt-5 h-2 w-72 overflow-hidden rounded-full bg-zinc-800">
            <div className="h-full bg-cyan-400 transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        )}
      </label>

      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Optional: tell the agent what this video is about (e.g. Tuesday showcase for a café in Sousse, CTA commenti SITE)"
        className="panel mt-4 h-24 w-full resize-none rounded-xl p-4 text-sm outline-none focus:border-cyan-500"
      />
      {error && <div className="mt-3 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}

      <h2 className="mt-10 mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-500">Projects</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {projects.map((p) => (
          <button key={p.id} onClick={() => open(p.id)} className="panel overflow-hidden rounded-xl text-left hover:border-cyan-500">
            <div className="aspect-[9/16] bg-black">
              <img src={`${BASE}/files/${p.id}/thumb.jpg`} className="h-full w-full object-cover" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} />
            </div>
            <div className="p-3">
              <div className="truncate text-sm font-semibold text-white">{p.name}</div>
              <div className="text-xs text-zinc-500">{p.duration ? `${p.duration.toFixed(1)} s · ` : ""}{new Date(p.updatedAt).toLocaleString()}</div>
            </div>
          </button>
        ))}
        {projects.length === 0 && !error && <div className="text-sm text-zinc-500">No projects yet.</div>}
      </div>
    </div>
  );
}
