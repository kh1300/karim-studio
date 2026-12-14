// The other spaces of Content Studio. Build order (from the prompt): Mission + Calendar → Record → Reel lab →
// Trial lab → Research → Insights. Until a space is built it says what to do next instead of showing nothing.
import { ACCOUNTS, FORMAT_ICON, FORMAT_NAME, STYLES } from "../../lib/content";
import { AccountChip, Empty, StagePill } from "./bits";
import { fmtDay } from "./data";
import type { Ctx } from "./Studio";

export function RecordSpace({ state, openPost, go }: Ctx) {
  const reels = state.posts.filter((p) => (p.format === "reel" || p.format === "trial") && !(p.notes ?? "").includes("winner"))
    .sort((a, b) => (a.reel ?? 99) - (b.reel ?? 99) || a.date.localeCompare(b.date));
  if (!reels.length) return <Empty icon="🎙️" title="No reels to record yet" text="Reels appear here once the month calendar exists. Scripts, hooks and the teleprompter come with the content pack."
    action={<button onClick={() => go("home")} className="tap b-gold">🏠 Mission Control</button>} />;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold">🎙️ Record</h1>
      <div className="card2 p-3 text-sm dim">Recording order for your weekly session. Full darija scripts, 3 hooks each, filming notes, the teleprompter and the "drop the recording here" zone arrive with the content pack (next build step).</div>
      <div className="grid gap-3 md:grid-cols-2">
        {reels.map((p, i) => (
          <button key={p.id} onClick={() => openPost(p.id)} className="card p-4 text-left">
            <div className="flex items-center gap-2"><span className="text-2xl font-extrabold" style={{ color: "var(--cs-gold)" }}>#{p.reel ?? i + 1}</span>
              <AccountChip account={p.account} small /><StagePill stage={p.stage} /><span className="ml-auto text-xs dim">{fmtDay(p.date)} · {p.time}</span></div>
            <div className="mt-2 text-xs dim">{FORMAT_ICON[p.format]} {FORMAT_NAME[p.format]} · {p.pillar} · keyword {p.keyword}</div>
            {p.style && <div className="mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: "#2F6BFF22", color: "var(--cs-blue)" }}>
              {STYLES[p.style].icon} {STYLES[p.style].name} · you record {STYLES[p.style].record}</div>}
            <div className="ar mt-2 text-xl font-bold leading-relaxed" dir="auto">{p.hook}</div>
            <div className="ar mt-1 text-sm dim" dir="auto">{p.angle}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function ReelSpace({ go }: Ctx) {
  return <Empty icon="🎬" title="Reel lab: next build step" text="Each recording will show its edit pipeline here: Import → Cut ✋ → Plan ✋ → Build → Sound → Check → Cover ✋ → Trials ✋ → Scheduled. Until then, edits run in 🎬 Montage Reel."
    action={<button onClick={() => go("record")} className="tap b-ghost">🎙️ See the reels to record</button>} />;
}

export function TrialSpace(_: Ctx) {
  // the real C0080 test (read 28 Oct 2026, ~55 h): full Trial lab with retention curves comes in its build step
  const rows = [
    { v: "A", name: "no title (posted as normal collab, not a trial)", skip: 72.3, watch: 6.5, follows: 2, views: 2442, note: true },
    { v: "B", name: "كيفاش تدخل 3 ملاين من cafe ولا resto ؟", skip: 57.8, watch: 8.3, follows: 15, views: 1524, win: true },
    { v: "C", name: "تعرف cafe ولا resto ؟", skip: 63.6, watch: 5.5, follows: 3, views: 587 },
  ];
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold">🧪 Trial lab</h1>
      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-2"><span className="font-bold">C0080 · Referral offer</span><AccountChip account="klifi.karim" small /><span className="text-xs dim">posted Tue 27 Oct · read 28 Oct</span></div>
        <div className="mt-4 flex flex-col gap-3">
          {rows.map((r) => (
            <div key={r.v} className="card2 p-3" style={r.win ? { borderColor: "var(--cs-gold)" } : undefined}>
              <div className="flex flex-wrap items-center gap-2"><span className="text-lg font-extrabold">{r.v}</span><span className="ar text-sm font-semibold" dir="auto">{r.name}</span>
                {r.win && <span className="ml-auto rounded-full px-2 py-0.5 text-xs b-gold">🏆 Winner</span>}</div>
              <div className="mt-2 flex items-center gap-2 text-xs"><span className="w-20 dim">Skip rate ↓</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full" style={{ background: "var(--cs-line)" }}><div className="h-full rounded-full" style={{ width: `${r.skip}%`, background: r.win ? "var(--cs-gold)" : "var(--cs-dim)" }} /></div>
                <span className="w-12 text-right font-bold">{r.skip} %</span></div>
              <div className="mt-2 text-xs dim">{r.watch} s avg watch · {r.follows} follows · {r.views.toLocaleString("en-GB")} views{r.note ? " · reached followers too: not comparable 1:1" : ""}</div>
            </div>
          ))}
        </div>
        <div className="ar mt-4 text-sm" dir="auto">📌 What we learned: the money/result question with «كيفاش» wins. Next tests: A = best «كيفاش + result» title, B and C try new angles.</div>
      </div>
    </div>
  );
}

export function ResearchSpace(_: Ctx) {
  return <Empty icon="🔍" title="Research: coming in its build step" text="Competitor cards and the swipe file of winning posts (views vs the account's own average, hook formula, 'Use this structure'). The month research is written to research.md when the agent starts the month." />;
}
export function InsightsSpace(_: Ctx) {
  return <Empty icon="📊" title="Insights: coming in its build step" text="Weekly report per account from Metricool (only @klifi.karim is connected today), best hours, pillar mix, and the keyword → DM → demo → client funnel." />;
}
export function DmSpace(_: Ctx) {
  return <Empty icon="📨" title="DM helper" text="Keyword comments with the drafted reply and a Copy button. You send every DM yourself in Instagram. No phone or WhatsApp number in DMs." />;
}

const RULES = [
  ["🔇", "No music", "Only the vocal-only nasheed you supply."],
  ["🕌", "Jumu'ah locked", "Nothing goes out on Friday 11:30-14:30 (all 3 trial versions included)."],
  ["✅", "Honest claims", "No fake numbers, testimonials or urgency; every fact sourced; money claims show the real mechanism."],
  ["🙂", "No AI faces", "Your face is never AI-made or edited; no AI images of real people."],
  ["🏷️", "No real business names", "Invented names and icons, except your own sites; others only as \"Design inspiration\"."],
  ["📨", "DMs sent by Karim", "The agent drafts, you send by hand."],
  ["✋", "Nothing posted without ✅", "Every schedule shows date, time, account, file and caption before it is sent."],
  ["⬇️", "Downloads ask first", "No tool or asset is downloaded without your OK."],
] as const;
export function RulesSpace(_: Ctx) {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold">⚙️ Rules</h1>
      <div className="text-sm dim">The agent checks every post against these. They can't be switched off here.</div>
      <div className="grid gap-3 sm:grid-cols-2">
        {RULES.map(([icon, name, text]) => (
          <div key={name} className="card flex gap-3 p-4"><span className="text-2xl">{icon}</span>
            <div><div className="font-bold">{name} <span className="ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: "#22C55E22", color: "var(--cs-green)" }}>ON</span></div><div className="text-sm dim">{text}</div></div></div>
        ))}
      </div>
      <div className="text-xs dim">Accounts: {Object.values(ACCOUNTS).map((a) => a.handle).join(" · ")}</div>
    </div>
  );
}
