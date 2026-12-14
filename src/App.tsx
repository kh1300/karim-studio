import { useState } from "react";
import { CarouselPage } from "./ui/Carousel";
import { ContentStudio } from "./ui/content/Studio";
import { Editor } from "./ui/Editor";
import { Home } from "./ui/Home";
import { useStudio } from "./state";

type Mode = "choose" | "reel" | "carousel" | "content";
const saved = (): Mode => { try { return (localStorage.getItem("ks-mode") as Mode) || "choose"; } catch { return "choose"; } };

export function App() {
  const project = useStudio((s) => s.project);
  const [mode, setModeState] = useState<Mode>(saved);
  const setMode = (m: Mode) => { setModeState(m); try { localStorage.setItem("ks-mode", m); } catch { /* private mode */ } };
  if (project) return <Editor />;
  if (mode === "reel") return <Home onBack={() => setMode("choose")} />;
  if (mode === "carousel") return <CarouselPage onBack={() => setMode("choose")} />;
  if (mode === "content") return <ContentStudio onBack={() => setMode("choose")} />;
  return <Chooser onPick={setMode} />;
}

/** Start screen: what are we making today? */
function Chooser({ onPick }: { onPick: (m: Mode) => void }) {
  const card = "panel group flex flex-1 flex-col items-center justify-center rounded-3xl px-8 py-14 text-center transition hover:-translate-y-1 hover:border-cyan-400";
  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-6 py-10">
      <h1 className="text-center text-4xl font-black tracking-tight text-white">Karim Studio</h1>
      <p className="mt-2 text-center text-zinc-500">What are we making today?</p>
      <div className="mt-10 flex flex-col gap-6 sm:flex-row">
        <button onClick={() => onPick("reel")} className={card}>
          <div className="text-6xl transition group-hover:scale-110">🎬</div>
          <div className="mt-4 text-2xl font-bold text-white">Montage Reel</div>
          <div className="mt-2 text-sm text-zinc-500">Drop a raw video → captions, cuts, zooms, b-roll, 4K export. No music.</div>
        </button>
        <button onClick={() => onPick("carousel")} className={card}>
          <div className="text-6xl transition group-hover:scale-110">🖼️</div>
          <div className="mt-4 text-2xl font-bold text-white">Carousel</div>
          <div className="mt-2 text-sm text-zinc-500">Pick the account and how many → the agent writes, you confirm → images + videos + post note.</div>
        </button>
        <button onClick={() => onPick("content")} className={card}>
          <div className="text-6xl transition group-hover:scale-110">📅</div>
          <div className="mt-4 text-2xl font-bold text-white">Content Studio</div>
          <div className="mt-2 text-sm text-zinc-500">The month for both accounts: calendar, scripts to record, trials, what needs your ✅.</div>
        </button>
      </div>
    </div>
  );
}
