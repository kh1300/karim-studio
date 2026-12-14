// 📅 Calendar: month grid of both accounts. Drag a chip to move a post (rules re-checked), Friday 11:30-14:30 is
// shaded and refuses drops (Jumu'ah). Click a chip → side panel with everything about the post.
import { useState } from "react";
import {
  ACCOUNTS, FORMAT_ICON, FORMAT_NAME, JUMUAH, PILLARS, STYLES, hitsJumuah, slotTimes, todayTunisia, weekday,
  type Account, type Format, type Post,
} from "../../lib/content";
import { AccountChip, Empty, STAGE_COLOR, StagePill, toast } from "./bits";
import { call, fmtDay, type CState, type PostS } from "./data";
import type { Ctx } from "./Studio";

type Filter = "both" | Account;

export function CalendarSpace({ state, reload, openPost, go }: Ctx) {
  const [filter, setFilter] = useState<Filter>("both");
  const [over, setOver] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const cal = state.calendar;
  if (!cal) return <Empty icon="📅" title="No calendar yet" text="Start the month from Mission Control: the agent researches, then drafts the calendar here for you to approve."
    action={<button onClick={() => go("home")} className="tap b-gold">🏠 Go to Mission Control</button>} />;

  const [y, m] = state.month.split("-").map(Number);
  const first = new Date(y, m - 1, 1, 12);
  const lead = (first.getDay() + 6) % 7; // Monday first
  const daysIn = new Date(y, m, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => `${state.month}-${String(i + 1).padStart(2, "0")}`)];
  while (cells.length % 7) cells.push(null);
  const shown = state.posts.filter((p) => filter === "both" || p.account === filter);
  const today = todayTunisia();

  const move = async (id: string, date: string) => {
    setOver(null);
    const p = state.posts.find((x) => x.id === id);
    if (!p || p.date === date) return;
    if (hitsJumuah({ ...p, date })) { toast(`⛔ ${p.time} on a Friday is inside Jumu'ah (${JUMUAH.from}-${JUMUAH.to}). Change the time first.`, "red"); return; }
    try {
      const r = await call<{ ok: boolean; warnings: { text: string }[] }>("PUT", `/api/content/post/${id}`, { month: state.month, patch: { date } });
      if (r.warnings.length) for (const w of r.warnings) toast(`⚠️ ${w.text}`, "gold"); else toast(`Moved to ${fmtDay(date)} ✅`, "green");
      await reload();
    } catch (e) { toast((e as Error).message, "red"); }
  };
  const act = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try { await fn(); toast(ok, "green"); await reload(); } catch (e) { toast((e as Error).message, "red"); } finally { setBusy(false); }
  };
  const blocks = state.warnings.filter((w) => w.level === "block");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-2 text-2xl font-extrabold">{first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h1>
        <span className="rounded-full px-2.5 py-1 text-xs font-bold" style={cal.status === "approved" ? { background: "#22C55E22", color: "var(--cs-green)" } : { background: "#F5C54222", color: "var(--cs-gold)" }}>
          {cal.status === "approved" ? "✅ Approved" : "✋ Draft: needs your OK"}</span>
        <div className="ml-auto flex flex-wrap gap-2">
          {(["both", "klifi.karim", "newwebai"] as Filter[]).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className="tap b-ghost text-xs" style={filter === f ? { borderColor: f === "both" ? "var(--cs-text)" : ACCOUNTS[f].color, boxShadow: `0 0 0 1px ${f === "both" ? "var(--cs-text)" : ACCOUNTS[f].color} inset` } : undefined}>
              {f === "both" ? "Both accounts" : ACCOUNTS[f].handle}</button>
          ))}
          <button disabled={!state.canUndo || busy} onClick={() => act(() => call("POST", "/api/content/undo", { month: state.month }), "Undone")} className="tap b-ghost text-xs">↶ Undo</button>
          {cal.status === "draft" && <button disabled={busy || blocks.length > 0 || !!state.job} onClick={() => {
            const warns = state.warnings.filter((w) => w.level === "warn");
            if (warns.length && !window.confirm(`${warns.length} thing(s) to check:\n\n• ${warns.map((w) => w.text).join("\n• ")}\n\nApprove anyway?`)) return;
            act(() => call("POST", "/api/content/checkpoint/calendar/approve", { month: state.month }), "Calendar approved ✅");
          }} className="tap b-gold text-xs">✅ Approve calendar</button>}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_280px]">
        <div className="card overflow-hidden">
          <div className="grid grid-cols-7 border-b text-center text-[11px] font-bold tracking-wider uppercase dim" style={{ borderColor: "var(--cs-line)" }}>
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="py-2">{d}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((d, i) => {
              if (!d) return <div key={i} className="min-h-24 border-r border-b sm:min-h-32" style={{ borderColor: "var(--cs-line)", opacity: 0.4 }} />;
              const list = shown.filter((p) => p.date === d).sort((a, b) => a.time.localeCompare(b.time));
              const fri = weekday(d) === 5;
              return (
                <div key={d} onDragOver={(e) => { e.preventDefault(); setOver(d); }} onDragLeave={() => setOver((o) => (o === d ? null : o))}
                  onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/post"); if (id) move(id, d); }}
                  className="flex min-h-24 flex-col gap-1 border-r border-b p-1 sm:min-h-32 sm:p-1.5"
                  style={{ borderColor: "var(--cs-line)", background: over === d ? "color-mix(in srgb, var(--cs-blue) 14%, transparent)" : d < today ? "color-mix(in srgb, var(--cs-bg) 50%, transparent)" : undefined }}>
                  <div className="text-xs font-bold" style={{ color: d === today ? "var(--cs-blue)" : "var(--cs-dim)" }}>{Number(d.slice(8))}</div>
                  {list.filter((p) => !fri || p.time < JUMUAH.from).map((p) => <Chip key={p.id} p={p} onOpen={() => openPost(p.id)} warn={state.warnings.some((w) => w.postId === p.id)} />)}
                  {fri && (
                    <div title="Jumu'ah: nothing is posted Friday 11:30-14:30" className="locked rounded-md px-1 py-1 text-center text-[10px] font-semibold"
                      style={{ color: "var(--cs-gold)", cursor: "not-allowed" }}
                      onDragOver={(e) => { e.stopPropagation(); e.dataTransfer.dropEffect = "none"; }}
                      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); toast(`⛔ Friday ${JUMUAH.from}-${JUMUAH.to} is locked (Jumu'ah)`, "red"); }}>
                      🕌 <span className="hidden sm:inline">{JUMUAH.from}-{JUMUAH.to} </span>locked</div>
                  )}
                  {fri && list.filter((p) => p.time >= JUMUAH.from).map((p) => <Chip key={p.id} p={p} onOpen={() => openPost(p.id)} warn={state.warnings.some((w) => w.postId === p.id)} />)}
                </div>
              );
            })}
          </div>
        </div>

        <aside className="flex flex-col gap-4">
          <div className="card p-4">
            <div className="text-sm font-bold">Checks</div>
            {!state.warnings.length ? <div className="mt-2 text-sm" style={{ color: "var(--cs-green)" }}>✅ All rules pass</div> : (
              <ul className="mt-2 flex flex-col gap-2 text-xs">
                {state.warnings.map((w, i) => (
                  <li key={i}><button disabled={!w.postId} onClick={() => w.postId && openPost(w.postId)} className="text-left hover:underline"
                    style={{ color: w.level === "block" ? "var(--cs-red)" : "var(--cs-gold)" }}>{w.level === "block" ? "⛔" : "⚠️"} {w.text}</button></li>
                ))}
              </ul>
            )}
          </div>
          <Totals posts={state.posts} />
          <div className="card p-4 text-xs dim">
            <div className="mb-1 font-bold" style={{ color: "var(--cs-text)" }}>Legend</div>
            {(Object.keys(FORMAT_ICON) as Format[]).map((f) => <div key={f}>{FORMAT_ICON[f]} {FORMAT_NAME[f]}</div>)}
            <div className="mt-1">Left colour = account · dot = stage · 🧪 = 3 versions 10 min apart</div>
            <div className="mt-1">S1 face full screen · S2 screen + face · S3 voice only</div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Chip({ p, onOpen, warn }: { p: PostS; onOpen: () => void; warn: boolean }) {
  const c = ACCOUNTS[p.account].color;
  return (
    <button draggable onDragStart={(e) => { e.dataTransfer.setData("text/post", p.id); e.dataTransfer.effectAllowed = "move"; }} onClick={onOpen}
      title={`${ACCOUNTS[p.account].handle} · ${FORMAT_NAME[p.format]} · ${p.time} · ${p.theme}`}
      className="flex w-full items-center gap-1 rounded-md px-1 py-0.5 text-left text-[11px] font-semibold"
      style={{ background: `${c}22`, borderLeft: `3px solid ${c}`, outline: warn ? "1px dashed var(--cs-gold)" : undefined }}>
      <span>{FORMAT_ICON[p.format]}</span>
      {p.style && <span className="text-[9px] font-extrabold" style={{ color: "var(--cs-blue)" }}>S{p.style}</span>}
      <span className="ltr hidden sm:inline">{p.time}</span>
      <span className="hidden min-w-0 flex-1 truncate lg:inline">{p.theme}</span>
      <span className="ml-auto shrink-0" style={{ width: 7, height: 7, borderRadius: 7, background: STAGE_COLOR[p.stage] }} />
    </button>
  );
}

function Totals({ posts }: { posts: PostS[] }) {
  return (
    <div className="card p-4 text-sm">
      <div className="mb-2 font-bold">This month</div>
      {(Object.keys(ACCOUNTS) as Account[]).map((a) => {
        const mine = posts.filter((p) => p.account === a);
        const pill = Object.keys(PILLARS).map((k) => [k, mine.filter((p) => p.pillar === k).length] as const).filter(([, n]) => n);
        return <div key={a} className="mb-3"><AccountChip account={a} small />
          <div className="mt-1 text-xs dim">{(["reel", "trial", "carousel", "story"] as Format[]).map((f) => `${FORMAT_ICON[f]} ${mine.filter((p) => p.format === f).length}`).join("  ")}</div>
          <div className="mt-0.5 text-xs dim">{pill.map(([k, n]) => `${k} ${n}`).join(" · ") || "no pillar yet"}</div></div>;
      })}
    </div>
  );
}

// ---------- side panel: everything about one post ----------
export function PostPanel({ post, state, reload, onClose }: { post: PostS; state: CState; reload: () => Promise<unknown>; onClose: () => void }) {
  const [d, setD] = useState<Post>(post);
  const [ask, setAsk] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = ["scheduled", "posted", "reviewed"].includes(post.stage);
  const dirty = JSON.stringify(d) !== JSON.stringify(Object.fromEntries(Object.entries(post).filter(([k]) => k !== "stage")));
  const jum = hitsJumuah(d);
  const warns = state.warnings.filter((w) => w.postId === post.id);
  const set = <K extends keyof Post>(k: K, v: Post[K]) => setD((x) => ({ ...x, [k]: v }));

  const save = async () => {
    setBusy(true);
    try {
      const { stage: _s, ...clean } = d as PostS;
      const r = await call<{ warnings: { text: string }[] }>("PUT", `/api/content/post/${post.id}`, { month: state.month, patch: clean });
      if (r.warnings.length) r.warnings.forEach((w) => toast(`⚠️ ${w.text}`, "gold")); else toast("Saved ✅", "green");
      await reload();
    } catch (e) { toast((e as Error).message, "red"); } finally { setBusy(false); }
  };
  const tell = async () => {
    setBusy(true);
    try { await call("POST", "/api/content/agent", { month: state.month, kind: "message", text: ask, context: `post ${post.id} (${post.date} ${ACCOUNTS[post.account].handle} ${post.format} "${post.theme}")` }); setAsk(""); toast("Sent to the agent", "blue"); await reload(); }
    catch (e) { toast((e as Error).message, "red"); } finally { setBusy(false); }
  };
  const field = "flex flex-col gap-1 text-xs font-semibold dim";

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose} style={{ background: "rgba(0,0,0,.45)" }}>
      <div onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-md flex-col overflow-y-auto p-5" style={{ background: "var(--cs-panel)", color: "var(--cs-text)" }}>
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="text-lg font-extrabold">{FORMAT_ICON[post.format]} {FORMAT_NAME[post.format]}</div>
            <div className="mt-1 flex flex-wrap items-center gap-2"><AccountChip account={post.account} /><StagePill stage={post.stage} /></div>
          </div>
          <button onClick={onClose} className="tap b-ghost" aria-label="Close">✕</button>
        </div>
        {warns.map((w, i) => <div key={i} className="mt-3 rounded-lg p-2 text-xs" style={{ background: w.level === "block" ? "#EF444422" : "#F5C54222", color: w.level === "block" ? "var(--cs-red)" : "var(--cs-gold)" }}>{w.level === "block" ? "⛔" : "⚠️"} {w.text}</div>)}
        {locked && <div className="mt-3 rounded-lg p-2 text-xs dim card2">Already {post.stage}: change it in Metricool, or ask the agent.</div>}

        <fieldset disabled={locked} className="mt-4 grid grid-cols-2 gap-3">
          <label className={field}>Date<input type="date" value={d.date} min={`${state.month}-01`} onChange={(e) => set("date", e.target.value)} /></label>
          <label className={field}>Time (Tunisia)<input type="time" value={d.time} onChange={(e) => set("time", e.target.value)} /></label>
          {d.format === "trial" && <div className="col-span-2 text-xs dim ltr">3 versions at {slotTimes(d).join(" · ")}</div>}
          {jum && <div className="col-span-2 rounded-lg p-2 text-xs" style={{ background: "#EF444422", color: "var(--cs-red)" }}>⛔ Friday {JUMUAH.from}-{JUMUAH.to} is locked (Jumu'ah). Pick another time.</div>}
          <label className={field}>Account<select value={d.account} onChange={(e) => set("account", e.target.value as Account)}>{(Object.keys(ACCOUNTS) as Account[]).map((a) => <option key={a} value={a}>{ACCOUNTS[a].handle}</option>)}</select></label>
          <label className={field}>Format<select value={d.format} onChange={(e) => set("format", e.target.value as Format)}>{(Object.keys(FORMAT_NAME) as Format[]).map((f) => <option key={f} value={f}>{FORMAT_ICON[f]} {FORMAT_NAME[f]}</option>)}</select></label>
          <label className={field}>Pillar<select value={d.pillar} onChange={(e) => set("pillar", e.target.value)}>{Object.entries(PILLARS).map(([k, v]) => <option key={k} value={k}>{k} · {v}</option>)}</select></label>
          <label className={field}>Keyword<input value={d.keyword} onChange={(e) => set("keyword", e.target.value)} /></label>
          {(d.format === "reel" || d.format === "trial") && (
            <label className={`${field} col-span-2`}>Editing style
              <select value={d.style ?? ""} onChange={(e) => set("style", (Number(e.target.value) || undefined) as Post["style"])}>
                <option value="">—</option>
                {([1, 2, 3] as const).map((n) => <option key={n} value={n}>{STYLES[n].icon} {STYLES[n].name} · you record {STYLES[n].record}</option>)}
              </select>
            </label>
          )}
          <label className={`${field} col-span-2`}>Hook<textarea dir="auto" rows={2} className="ar text-base" value={d.hook} onChange={(e) => set("hook", e.target.value)} /></label>
          <label className={`${field} col-span-2`}>Angle<textarea dir="auto" rows={3} className="ar text-sm" value={d.angle} onChange={(e) => set("angle", e.target.value)} /></label>
          <label className={field}>Theme (14-day rule)<input value={d.theme} onChange={(e) => set("theme", e.target.value)} /></label>
          <label className={field}>Offer<input value={d.offer ?? ""} onChange={(e) => set("offer", e.target.value)} /></label>
          <label className={`${field} col-span-2`}>Collab (comma separated)<input value={(d.collab ?? []).join(", ")} onChange={(e) => set("collab", e.target.value.split(",").map((s) => s.trim().replace(/^@/, "")).filter(Boolean))} /></label>
          <label className={`${field} col-span-2`}>Notes<textarea dir="auto" rows={3} className="ar text-sm" value={d.notes ?? ""} onChange={(e) => set("notes", e.target.value)} /></label>
        </fieldset>
        {post.folder && <div className="mt-3 text-xs dim ltr">📁 {post.folder}</div>}

        <div className="mt-4 flex gap-2">
          <button disabled={!dirty || busy || jum || locked} onClick={save} className="tap b-blue flex-1 justify-center">Save</button>
          <button disabled={!dirty} onClick={() => setD(post)} className="tap b-ghost">Reset</button>
        </div>
        <div className="mt-6 text-xs font-semibold dim">💬 Tell the agent about this post</div>
        <div className="mt-1 flex gap-2">
          <input dir="auto" className="ar min-w-0 flex-1 text-sm" value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="e.g. find a stronger كيفاش hook" onKeyDown={(e) => e.key === "Enter" && ask.trim() && tell()} />
          <button disabled={!ask.trim() || busy || !!state.job} onClick={tell} className="tap b-ghost">Send</button>
        </div>
        <div className="mt-2 text-[11px] dim">Planned for {fmtDay(post.date, { weekday: "long", day: "numeric", month: "long" })}</div>
      </div>
    </div>
  );
}
