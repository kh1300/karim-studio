// Small shared pieces of Content Studio: account chip, stage pill, post card, toasts.
import { useEffect, useState } from "react";
import { ACCOUNTS, FORMAT_ICON, FORMAT_NAME, type Account, type Stage } from "../../lib/content";
import { fmtDay, imgUrl, type PostS } from "./data";

export const STAGE_COLOR: Record<Stage, string> = {
  planned: "#8A96B3", drafted: "#F5C542", approved: "#2F6BFF", produced: "#7C5CFF", scheduled: "#06B6D4", posted: "#22C55E", reviewed: "#16A34A",
};
export const STAGE_NAME: Record<Stage, string> = {
  planned: "Planned", drafted: "Drafted", approved: "Approved", produced: "Produced", scheduled: "Scheduled", posted: "Posted", reviewed: "Reviewed",
};

export function Avatar({ account, size = 28 }: { account: Account; size?: number }) {
  const a = ACCOUNTS[account];
  return <img src={imgUrl(a.img)} alt={a.handle} width={size} height={size}
    style={{ width: size, height: size, borderRadius: size, objectFit: "cover", boxShadow: `0 0 0 2px ${a.color}` }} />;
}

export function AccountChip({ account, small }: { account: Account; small?: boolean }) {
  const a = ACCOUNTS[account];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full font-semibold"
      style={{ background: `${a.color}22`, color: a.color, padding: small ? "1px 8px 1px 2px" : "2px 10px 2px 2px", fontSize: small ? 11 : 12 }}>
      <Avatar account={account} size={small ? 16 : 20} />{a.handle}
    </span>
  );
}

export function StagePill({ stage }: { stage: Stage }) {
  const c = STAGE_COLOR[stage];
  return <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: `${c}22`, color: c }}>
    <span style={{ width: 6, height: 6, borderRadius: 6, background: c }} />{STAGE_NAME[stage]}</span>;
}

/** One post as a card (Mission Control timeline, pipeline lists, the calendar side list). */
export function PostCard({ p, onOpen, draggable, compact }: { p: PostS; onOpen?: () => void; draggable?: boolean; compact?: boolean }) {
  const color = ACCOUNTS[p.account].color;
  return (
    <button onClick={onOpen} draggable={draggable}
      onDragStart={(e) => { e.dataTransfer.setData("text/post", p.id); e.dataTransfer.effectAllowed = "move"; }}
      className="card2 block w-full text-left transition hover:-translate-y-0.5" style={{ borderLeft: `4px solid ${color}`, padding: compact ? 8 : 12 }}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold">{FORMAT_ICON[p.format]} {FORMAT_NAME[p.format]}</span>
        <span className="ltr text-xs dim">{fmtDay(p.date, { weekday: "short", day: "numeric" })} · {p.time}</span>
      </div>
      <div className="ar mt-1.5 line-clamp-2 text-sm font-semibold" dir="auto">{p.hook || p.angle || p.theme}</div>
      {!compact && <div className="mt-2 flex flex-wrap items-center gap-1.5"><AccountChip account={p.account} small /><StagePill stage={p.stage} /><span className="text-[11px] dim">{p.pillar}</span></div>}
    </button>
  );
}

export interface Toast { id: number; text: string; tone: "gold" | "blue" | "red" | "green" }
let push: ((t: Omit<Toast, "id">) => void) | null = null;
export const toast = (text: string, tone: Toast["tone"] = "blue") => push?.({ text, tone });
export function Toasts() {
  const [list, setList] = useState<Toast[]>([]);
  useEffect(() => {
    push = (t) => {
      const id = Date.now() + Math.random();
      setList((l) => [...l, { ...t, id }]);
      window.setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 5000);
    };
    return () => { push = null; };
  }, []);
  const bg = { gold: "var(--cs-gold)", blue: "var(--cs-blue)", red: "var(--cs-red)", green: "var(--cs-green)" };
  return (
    <div className="pointer-events-none fixed right-4 bottom-20 z-50 flex flex-col gap-2 sm:bottom-4">
      {list.map((t) => <div key={t.id} className="pointer-events-auto max-w-sm rounded-xl px-4 py-3 text-sm font-semibold shadow-xl"
        style={{ background: bg[t.tone], color: t.tone === "gold" ? "var(--cs-gold-ink)" : "#fff" }}>{t.text}</div>)}
    </div>
  );
}

/** Windows toast through the browser, only if Karim allowed notifications. */
export function notify(text: string) {
  try { if ("Notification" in window && Notification.permission === "granted") new Notification("Content Studio", { body: text, icon: imgUrl("newwebai_logo_300.png") }); } catch { /* not supported */ }
}

export function Empty({ icon, title, text, action }: { icon: string; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <div className="text-5xl">{icon}</div>
      <div className="mt-3 text-lg font-bold">{title}</div>
      <div className="mt-1 max-w-md text-sm dim">{text}</div>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
