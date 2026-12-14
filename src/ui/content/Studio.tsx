// Content Studio (2026-10-29): the 3rd space of Karim Studio. Left rail (bottom bar on phone), top bar with the month,
// both accounts, the agent status pill and the "✋ need you" button. Backend: server/content.ts.
import { useEffect, useRef, useState } from "react";
import { CalendarSpace, PostPanel } from "./Calendar";
import { Mission } from "./Mission";
import { DmSpace, InsightsSpace, RecordSpace, ReelSpace, ResearchSpace, RulesSpace, TrialSpace } from "./Spaces";
import { Avatar, Toasts, notify, toast } from "./bits";
import { useContent } from "./data";

export type Space = "home" | "calendar" | "research" | "record" | "reels" | "trials" | "insights" | "rules" | "dm";
const SPACES: { id: Space; icon: string; name: string; main?: boolean }[] = [
  { id: "home", icon: "🏠", name: "Mission", main: true },
  { id: "calendar", icon: "📅", name: "Calendar", main: true },
  { id: "research", icon: "🔍", name: "Research", main: true },
  { id: "record", icon: "🎙️", name: "Record", main: true },
  { id: "reels", icon: "🎬", name: "Reel lab", main: true },
  { id: "trials", icon: "🧪", name: "Trial lab", main: true },
  { id: "insights", icon: "📊", name: "Insights", main: true },
  { id: "dm", icon: "📨", name: "DM helper" },
  { id: "rules", icon: "⚙️", name: "Rules" },
];
const savedSpace = (): Space => { try { return (localStorage.getItem("cs-space") as Space) || "home"; } catch { return "home"; } };

export function ContentStudio({ onBack }: { onBack: () => void }) {
  const [month, setMonth] = useState<string | null>(null);
  const { state, offline, reload } = useContent(month);
  const [space, setSpaceState] = useState<Space>(savedSpace);
  const [openId, setOpenId] = useState<string | null>(null);
  const setSpace = (s: Space) => { setSpaceState(s); try { localStorage.setItem("cs-space", s); } catch { /* private mode */ } window.scrollTo({ top: 0 }); };

  // tell Karim when the agent needs him or finishes (page toast + Windows toast)
  const seen = useRef<{ needs: Set<string>; job: string | null } | null>(null);
  useEffect(() => {
    if (!state) return;
    const ids = new Set(state.needs.map((n) => n.id));
    const prev = seen.current;
    if (prev) {
      for (const n of state.needs) if (!prev.needs.has(n.id) && n.kind !== "start") { toast(`✋ ${n.title}`, "gold"); notify(`Needs you: ${n.title}`); }
      if (prev.job && !state.job && state.lastJob?.id === prev.job) {
        const ok = state.lastJob.status === "done";
        toast(ok ? `✅ Agent finished: ${state.lastJob.label}` : `⚠️ ${state.lastJob.error ?? "Agent stopped"}`, ok ? "green" : "red");
        notify(ok ? `Agent finished: ${state.lastJob.label}` : "The agent stopped");
      }
    }
    seen.current = { needs: ids, job: state.job?.id ?? null };
  }, [state]);

  const needs = state?.needs.filter((n) => n.kind !== "start").length ?? 0;
  const job = state?.job;
  const open = state?.posts.find((p) => p.id === openId) ?? null;
  const ctx = { state: state!, reload, go: setSpace, openPost: setOpenId };

  return (
    <div className="cs flex min-h-screen">
      {/* left rail (desktop) */}
      <nav className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col gap-1 border-r p-3 sm:flex" style={{ borderColor: "var(--cs-line)", background: "var(--cs-panel)" }}>
        <button onClick={onBack} className="mb-3 rounded-lg px-2 py-1 text-left text-xs dim hover:underline">← Karim Studio</button>
        <div className="mb-4 px-2"><div className="text-lg font-extrabold">📅 Content Studio</div><div className="text-xs dim">@klifi.karim · @newwebai</div></div>
        {SPACES.map((s, i) => (
          <button key={s.id} onClick={() => setSpace(s.id)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${i === 7 ? "mt-auto" : ""}`}
            style={space === s.id ? { background: "var(--cs-blue)", color: "#fff" } : { color: "var(--cs-text)" }}>
            <span className="text-lg">{s.icon}</span>{s.name}
            {s.id === "home" && needs > 0 && <span className="ml-auto rounded-full px-1.5 text-[11px] b-gold">{needs}</span>}
          </button>
        ))}
      </nav>

      <div className="min-w-0 flex-1 pb-24 sm:pb-8">
        {/* top bar */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b px-4 py-3 backdrop-blur sm:px-6" style={{ borderColor: "var(--cs-line)", background: "color-mix(in srgb, var(--cs-bg) 85%, transparent)" }}>
          <button onClick={onBack} className="text-sm dim sm:hidden">←</button>
          <select value={state?.month ?? ""} onChange={(e) => setMonth(e.target.value)} className="font-bold" aria-label="Month">
            {[...new Set([...(state?.months ?? []), state?.month ?? ""])].filter(Boolean).map((m) => (
              <option key={m} value={m}>{new Date(`${m}-15`).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</option>
            ))}
          </select>
          <div className="flex items-center -space-x-1.5"><Avatar account="klifi.karim" /><Avatar account="newwebai" /></div>
          <div className="ml-auto flex items-center gap-2">
            <span className="card2 inline-flex max-w-[52vw] items-center gap-2 truncate px-3 py-1.5 text-xs font-semibold sm:max-w-md">
              <span className={job ? "live" : ""} style={{ width: 8, height: 8, borderRadius: 8, flexShrink: 0, background: offline ? "var(--cs-red)" : job ? "var(--cs-blue)" : "var(--cs-green)" }} />
              <span className="truncate">{offline ? "Server off: run start.bat" : job ? `${job.label}: ${job.progress ?? "working…"}` : "Agent idle"}</span>
            </span>
            {needs > 0 && <button onClick={() => { setSpace("home"); }} className="tap b-gold">✋ {needs} need{needs === 1 ? "s" : ""} you</button>}
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
          {!state ? <div className="py-20 text-center dim">{offline ? "The Karim Studio server is not running. Double-click start.bat." : "Loading…"}</div>
            : space === "home" ? <Mission {...ctx} />
            : space === "calendar" ? <CalendarSpace {...ctx} />
            : space === "record" ? <RecordSpace {...ctx} />
            : space === "reels" ? <ReelSpace {...ctx} />
            : space === "trials" ? <TrialSpace {...ctx} />
            : space === "research" ? <ResearchSpace {...ctx} />
            : space === "insights" ? <InsightsSpace {...ctx} />
            : space === "dm" ? <DmSpace {...ctx} />
            : <RulesSpace {...ctx} />}
        </main>
      </div>

      {/* bottom tab bar (phone) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex overflow-x-auto border-t sm:hidden" style={{ borderColor: "var(--cs-line)", background: "var(--cs-panel)" }}>
        {SPACES.map((s) => (
          <button key={s.id} onClick={() => setSpace(s.id)} className="flex min-w-[64px] flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold"
            style={{ color: space === s.id ? "var(--cs-blue)" : "var(--cs-dim)" }}>
            <span className="relative text-xl">{s.icon}{s.id === "home" && needs > 0 && <span className="absolute -top-1 -right-2 rounded-full px-1 text-[9px] b-gold">{needs}</span>}</span>{s.name}
          </button>
        ))}
      </nav>

      {open && state && <PostPanel post={open} state={state} reload={reload} onClose={() => setOpenId(null)} />}
      <Toasts />
    </div>
  );
}

export type Ctx = { state: NonNullable<ReturnType<typeof useContent>["state"]>; reload: () => Promise<unknown>; go: (s: Space) => void; openPost: (id: string) => void };
