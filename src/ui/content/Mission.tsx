// 🏠 Mission Control: what needs Karim, where every post is, this week, what the agent did, the next recording session.
import { useState } from "react";
import { ACCOUNTS, FORMAT_ICON, STAGES, todayTunisia, type Checkpoint, type Stage } from "../../lib/content";
import { AccountChip, PostCard, STAGE_COLOR, STAGE_NAME, toast } from "./bits";
import { ago, call, fmtDay } from "./data";
import type { Ctx } from "./Studio";

export function Mission(ctx: Ctx) {
  const { state } = ctx;
  return (
    <div className="flex flex-col gap-6">
      <NeedsYou {...ctx} />
      {state.calendar && <Pipeline {...ctx} />}
      {state.calendar && <ThisWeek {...ctx} />}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Feed {...ctx} />
        <div className="flex flex-col gap-4"><NextSession {...ctx} /><Alerts /></div>
      </div>
    </div>
  );
}

function NeedsYou(ctx: Ctx) {
  const { state } = ctx;
  if (!state.needs.length) return (
    <section className="card flex items-center gap-3 p-5"><span className="text-3xl">✅</span>
      <div><div className="font-bold">Nothing needs you right now</div><div className="text-sm dim">The agent will put a gold card here when it needs your OK.</div></div></section>
  );
  return (
    <section>
      <h2 className="mb-3 text-sm font-bold tracking-wider uppercase" style={{ color: "var(--cs-gold)" }}>✋ Needs you · {state.needs.length}</h2>
      <div className="grid gap-4 md:grid-cols-2">{state.needs.map((c) => <NeedCard key={c.id} c={c} {...ctx} />)}</div>
    </section>
  );
}

function NeedCard({ c, state, reload, go, openPost }: Ctx & { c: Checkpoint }) {
  const [talk, setTalk] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const posts = state.posts.filter((p) => c.postIds?.includes(p.id));
  const blocks = state.warnings.filter((w) => w.level === "block");
  const warns = state.warnings.filter((w) => w.level === "warn");
  const working = !!state.job;

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try { await fn(); toast(ok, "green"); setTalk(false); setText(""); await reload(); }
    catch (e) { toast((e as Error).message, "red"); }
    finally { setBusy(false); }
  };
  const approve = () => {
    if (c.kind === "calendar" && warns.length && !window.confirm(`The agent found ${warns.length} thing(s) to check:\n\n• ${warns.map((w) => w.text).join("\n• ")}\n\nApprove anyway?`)) return;
    run(() => call("POST", `/api/content/checkpoint/${c.id}/approve`, { month: state.month }), "Approved ✅");
  };
  const tell = () => run(() => call("POST", "/api/content/agent", { month: state.month, kind: "message", text, context: c.title }), "Sent to the agent");
  const start = () => run(() => call("POST", "/api/content/agent", { month: state.month, kind: "strategy", text }), "The agent started the month");

  return (
    <div className="card overflow-hidden" style={{ borderColor: "var(--cs-gold)", boxShadow: "0 0 0 1px var(--cs-gold) inset" }}>
      <div className="p-4">
        <div className="text-base font-bold">{c.kind === "start" ? "📅" : "✋"} {c.title}</div>
        {c.detail && <div className="mt-1 text-sm dim">{c.detail}</div>}

        {c.kind === "calendar" && (
          <div className="mt-3 flex flex-col gap-2 text-sm">
            {(Object.keys(ACCOUNTS) as (keyof typeof ACCOUNTS)[]).map((a) => {
              const mine = posts.filter((p) => p.account === a);
              const by = (f: string) => mine.filter((p) => p.format === f).length;
              return <div key={a} className="flex flex-wrap items-center gap-2"><AccountChip account={a} small />
                <span className="dim">{FORMAT_ICON.reel} {by("reel")} · {FORMAT_ICON.trial} {by("trial")} · {FORMAT_ICON.carousel} {by("carousel")}{by("story") ? ` · ${FORMAT_ICON.story} ${by("story")}` : ""}</span></div>;
            })}
            {blocks.length > 0 && <div className="rounded-lg p-2 text-xs" style={{ background: "#EF444422", color: "var(--cs-red)" }}>⛔ {blocks.map((b) => b.text).join(" · ")}</div>}
            {warns.length > 0 && <div className="rounded-lg p-2 text-xs" style={{ background: "#F5C54222", color: "var(--cs-gold)" }}>⚠️ {warns.length} to check: {warns.slice(0, 2).map((w) => w.text).join(" · ")}{warns.length > 2 ? " …" : ""}</div>}
          </div>
        )}
        {c.kind !== "calendar" && posts.length > 0 && (
          <div className="mt-3 flex flex-col gap-2">{posts.slice(0, 3).map((p) => <PostCard key={p.id} p={p} compact onOpen={() => openPost(p.id)} />)}
            {posts.length > 3 && <div className="text-xs dim">+ {posts.length - 3} more</div>}</div>
        )}
        {c.kind === "start" && (
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} className="mt-3 w-full text-sm"
            placeholder="Optional: anything the agent should know this month (an event, a new offer, a topic you want)…" />
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-t p-3" style={{ borderColor: "var(--cs-line)" }}>
        {c.kind === "start"
          ? <button disabled={busy || working} onClick={start} className="tap b-gold">🚀 Start the month</button>
          : <>
            <button disabled={busy || working || (c.kind === "calendar" && blocks.length > 0)} onClick={approve} className="tap b-gold">✅ Approve</button>
            <button onClick={() => (c.link === "calendar" || c.kind === "calendar" ? go("calendar") : posts[0] ? openPost(posts[0].id) : c.link && go(c.link as never))} className="tap b-ghost">✏️ Edit</button>
            <button onClick={() => setTalk((t) => !t)} className="tap b-ghost">💬 Tell the agent</button>
          </>}
        {working && <span className="self-center text-xs dim">The agent is working…</span>}
      </div>
      {talk && (
        <div className="flex gap-2 border-t p-3" style={{ borderColor: "var(--cs-line)" }}>
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && text.trim() && tell()} className="ar min-w-0 flex-1 text-sm" dir="auto"
            placeholder="e.g. move the AI news carousel to Sunday, change the hook to…" autoFocus />
          <button disabled={busy || working || !text.trim()} onClick={tell} className="tap b-blue">Send</button>
        </div>
      )}
    </div>
  );
}

function Pipeline({ state, reload, openPost }: Ctx) {
  const [col, setCol] = useState<Stage | null>(null);
  const [over, setOver] = useState<Stage | null>(null);
  const drop = async (stage: Stage, id: string) => {
    setOver(null);
    try { await call("POST", `/api/content/post/${id}/stage`, { month: state.month, stage }); toast(`Sent back to ${STAGE_NAME[stage]}`, "blue"); await reload(); }
    catch (e) { toast((e as Error).message, "red"); }
  };
  const list = col ? state.posts.filter((p) => p.stage === col).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)) : [];
  return (
    <section>
      <h2 className="mb-3 text-sm font-bold tracking-wider uppercase dim">Pipeline · drag a post back a column to send it back</h2>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
        {STAGES.map((s) => {
          const n = state.posts.filter((p) => p.stage === s).length;
          return (
            <button key={s} onClick={() => setCol(col === s ? null : s)}
              onDragOver={(e) => { e.preventDefault(); setOver(s); }} onDragLeave={() => setOver(null)}
              onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/post"); if (id) drop(s, id); }}
              className="card2 px-2 py-3 text-center transition"
              style={{ borderColor: col === s || over === s ? STAGE_COLOR[s] : undefined, boxShadow: over === s ? `0 0 0 2px ${STAGE_COLOR[s]}` : undefined }}>
              <div className="text-2xl font-extrabold" style={{ color: n ? STAGE_COLOR[s] : "var(--cs-dim)" }}>{n}</div>
              <div className="text-[11px] font-semibold dim">{STAGE_NAME[s]}</div>
            </button>
          );
        })}
      </div>
      {col && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {list.length ? list.map((p) => <PostCard key={p.id} p={p} draggable onOpen={() => openPost(p.id)} />) : <div className="text-sm dim">No post is {STAGE_NAME[col].toLowerCase()}.</div>}
        </div>
      )}
    </section>
  );
}

function ThisWeek({ state, openPost }: Ctx) {
  const today = todayTunisia();
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(`${today}T12:00:00`); d.setDate(d.getDate() + i); return d.toISOString().slice(0, 10); });
  const any = state.posts.some((p) => days.includes(p.date));
  return (
    <section>
      <h2 className="mb-3 text-sm font-bold tracking-wider uppercase dim">Next 7 days</h2>
      {!any ? <div className="card p-4 text-sm dim">Nothing planned in the next 7 days{state.calendar?.posts.length ? ` (the ${state.month} calendar starts on ${fmtDay([...state.posts].sort((a, b) => a.date.localeCompare(b.date))[0]?.date ?? today)})` : ""}.</div> : (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {days.map((d) => {
            const list = state.posts.filter((p) => p.date === d).sort((a, b) => a.time.localeCompare(b.time));
            return (
              <div key={d} className="w-52 shrink-0">
                <div className="mb-2 text-xs font-bold" style={{ color: d === today ? "var(--cs-blue)" : undefined }}>{d === today ? "Today · " : ""}{fmtDay(d)}</div>
                <div className="flex flex-col gap-2">{list.length ? list.map((p) => <PostCard key={p.id} p={p} draggable onOpen={() => openPost(p.id)} />) : <div className="card2 p-3 text-xs dim">No post</div>}</div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function Feed({ state, openPost, go }: Ctx) {
  return (
    <section className="card p-4">
      <h2 className="mb-3 text-sm font-bold tracking-wider uppercase dim">Agent activity</h2>
      {!state.activity.length ? <div className="text-sm dim">Nothing yet. What the agent reads, writes and finishes shows up here.</div> : (
        <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto">
          {state.activity.map((a, i) => (
            <li key={i} className="flex gap-3 text-sm">
              <span className="w-20 shrink-0 text-xs dim">{ago(a.at)}</span>
              {a.postId || a.link
                ? <button className="ar text-left hover:underline" dir="auto" onClick={() => (a.postId ? openPost(a.postId) : go(a.link as never))}>{a.text}</button>
                : <span className="ar" dir="auto">{a.text}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function NextSession({ state, go }: Ctx) {
  const today = todayTunisia();
  const reels = state.posts.filter((p) => (p.format === "reel" || p.format === "trial") && p.date >= today && ["planned", "drafted", "approved"].includes(p.stage) && !(p.notes ?? "").includes("winner"))
    .sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  const ready = reels.filter((p) => p.stage !== "planned").length;
  return (
    <button onClick={() => go("record")} className="card p-4 text-left transition hover:-translate-y-0.5">
      <div className="text-sm font-bold tracking-wider uppercase dim">🎙️ Next recording session</div>
      {reels.length ? <>
        <div className="mt-2 text-xl font-extrabold">{reels.length} reel{reels.length > 1 ? "s" : ""} to record · ~{reels.length * 5} min</div>
        <div className="mt-1 text-sm dim">{ready === reels.length ? "Scripts ready ✅" : `${ready}/${reels.length} scripts ready (the content pack writes them)`}</div>
        <div className="mt-2 text-xs dim">First one: {fmtDay(reels[0].date)} · {ACCOUNTS[reels[0].account].handle}</div>
      </> : <div className="mt-2 text-sm dim">No reel to record yet.</div>}
    </button>
  );
}

function Alerts() {
  const [perm, setPerm] = useState(() => ("Notification" in window ? Notification.permission : "denied"));
  if (perm !== "default") return null;
  return (
    <button onClick={() => Notification.requestPermission().then(setPerm)} className="card p-4 text-left text-sm">
      <div className="font-bold">🔔 Turn on Windows alerts</div><div className="dim">Get a toast when the agent needs you or a render is done.</div>
    </button>
  );
}

