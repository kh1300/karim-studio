// Content Studio (2026-10-29): shared types + the rules every post is checked against.
// Used by the server (server/content.ts) and the page (src/ui/content/*), so both always agree.

export type Account = "klifi.karim" | "newwebai";
export type Format = "reel" | "trial" | "carousel" | "story";
export const STAGES = ["planned", "drafted", "approved", "produced", "scheduled", "posted", "reviewed"] as const;
export type Stage = (typeof STAGES)[number];

export interface Post {
  id: string;
  date: string;          // YYYY-MM-DD, Tunisia time
  time: string;          // HH:MM (a trial = 3 versions at time, +10, +20 min)
  account: Account;
  format: Format;
  pillar: string;        // P1..P5 from niche.md
  theme: string;         // short slug, used for the 14-day rule
  angle: string;
  hook: string;
  keyword: string;
  offer?: string;
  trial?: boolean;
  collab?: string[];
  reel?: number;         // reel number in REELS_TO_RECORD.md
  style?: 1 | 2 | 3;     // reels: editing style (karim-studio/styles/README.md): 1 full face · 2 screen + face · 3 voice only
  folder?: string;       // posts/<date>_<slug> or an exports folder
  notes?: string;
}

export interface Calendar { month: string; status: "draft" | "approved"; generated?: string; approvedAt?: string; posts: Post[] }

export interface Checkpoint {
  id: string; kind: string; title: string; detail?: string; postIds?: string[];
  link?: string; created: string; status: "open" | "done";
}
export interface Activity { at: string; text: string; postId?: string; link?: string }
export interface JobInfo { id: string; kind: string; label: string; status: "running" | "done" | "error" | "interrupted"; progress?: string; started: string; ended?: string; error?: string; result?: string }
export interface Status { stages: Record<string, Stage>; checkpoints: Checkpoint[]; activity: Activity[]; jobs: JobInfo[] }

export const ACCOUNTS: Record<Account, { handle: string; color: string; img: string }> = {
  "klifi.karim": { handle: "@klifi.karim", color: "#2F6BFF", img: "karim_profile_hd.png" },
  newwebai: { handle: "@newwebai", color: "#F5C542", img: "newwebai_logo_300.png" },
};
export const FORMAT_ICON: Record<Format, string> = { reel: "🎬", trial: "🧪", carousel: "🖼️", story: "⭕" };
export const FORMAT_NAME: Record<Format, string> = { reel: "Reel", trial: "Trial reel", carousel: "Carousel", story: "Story" };
/** The 3 editing styles (Karim, 2 Nov 2026): what he records and the editor layout. */
export const STYLES: Record<1 | 2 | 3, { name: string; icon: string; record: string; layout: "full" | "split" | "voice" }> = {
  1: { name: "Style 1 · Full face", icon: "📱", record: "your face, talking", layout: "full" },
  2: { name: "Style 2 · Screen + face", icon: "🪟", record: "your face + short screen clips of the tool", layout: "split" },
  3: { name: "Style 3 · Voice only", icon: "🎙️", record: "only your voice (phone voice memo)", layout: "voice" },
};
export const PILLARS: Record<string, string> = {
  P1: "Websites for businesses", P2: "AI tools for business", P3: "AI automation", P4: "Building with AI", P5: "AI news",
};

const mins = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + (m || 0); };
const pad = (n: number) => String(n).padStart(2, "0");
export const addMinutes = (hhmm: string, add: number) => { const t = mins(hhmm) + add; return `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`; };
export const weekday = (date: string) => new Date(`${date}T12:00:00`).getDay(); // 0 = Sunday, 5 = Friday
const dayNum = (date: string) => Math.round(new Date(`${date}T12:00:00`).getTime() / 86400000);

/** Times one post really goes out at (a trial test = 3 versions 10 min apart). */
export const slotTimes = (p: Pick<Post, "time" | "format">) => p.format === "trial" ? [p.time, addMinutes(p.time, 10), addMinutes(p.time, 20)] : [p.time];

/** Friday 11:30-14:30 (Jumu'ah) is locked: nothing goes out there. */
export const JUMUAH = { from: "11:30", to: "14:30" };
export const inJumuah = (date: string, time: string) => weekday(date) === 5 && mins(time) >= mins(JUMUAH.from) && mins(time) < mins(JUMUAH.to);
export const hitsJumuah = (p: Pick<Post, "date" | "time" | "format">) => slotTimes(p).some((t) => inJumuah(p.date, t));

export interface Warning { postId?: string; level: "block" | "warn"; text: string }

const isReel = (f: Format) => f === "reel" || f === "trial";
const sortKey = (p: Post) => `${p.date} ${p.time}`;

/** Every rule from the content-agent skill that can be checked on the calendar alone. */
export function checkCalendar(posts: Post[]): Warning[] {
  const out: Warning[] = [];
  const sorted = [...posts].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  for (const p of sorted) if (hitsJumuah(p)) out.push({ postId: p.id, level: "block", text: `${p.date} ${p.time}: inside Friday ${JUMUAH.from}-${JUMUAH.to} (Jumu'ah)` });

  // no two same formats back to back on one grid: a collab sits on both grids; trials (non-followers only) and stories don't count
  for (const acc of Object.keys(ACCOUNTS) as Account[]) {
    const mine = sorted.filter((p) => (p.account === acc || (p.collab ?? []).includes(acc)) && p.format !== "story" && p.format !== "trial");
    for (let i = 1; i < mine.length; i++) {
      const a = mine[i - 1], b = mine[i];
      if (a.format === b.format) out.push({ postId: b.id, level: "warn", text: `2 ${FORMAT_NAME[b.format].toLowerCase()}s in a row on ${ACCOUNTS[acc].handle} (${a.date} → ${b.date})` });
    }
  }

  // no theme repeated within 14 days
  for (let i = 0; i < sorted.length; i++) for (let k = 0; k < i; k++) {
    const a = sorted[k], b = sorted[i];
    if (a.theme && a.theme === b.theme && a.format !== "story" && dayNum(b.date) - dayNum(a.date) < 14 && !(b.notes ?? "").includes("winner"))
      out.push({ postId: b.id, level: "warn", text: `Theme "${b.theme}" again within 14 days (${a.date} and ${b.date})` });
  }

  // two posts on the same account at the same time
  const seen = new Map<string, string>();
  for (const p of sorted) for (const t of slotTimes(p)) {
    const k = `${p.account} ${p.date} ${t}`;
    if (seen.has(k) && seen.get(k) !== p.id) out.push({ postId: p.id, level: "warn", text: `${ACCOUNTS[p.account].handle} already posts at ${p.date} ${t}` });
    seen.set(k, p.id);
  }

  // weekly mix: reels >= 3/week across both accounts; website = majority on @newwebai
  const weeks = new Map<string, Post[]>();
  for (const p of sorted) { const w = weekStart(p.date); weeks.set(w, [...(weeks.get(w) ?? []), p]); }
  for (const [w, list] of weeks) {
    const reels = list.filter((p) => isReel(p.format)).length;
    const full = list.length >= 4; // don't nag on a half week at the month edge
    if (full && reels < 3) out.push({ level: "warn", text: `Week of ${w}: only ${reels} reel${reels === 1 ? "" : "s"} (rule: at least 3 across both accounts)` });
  }
  const nw = sorted.filter((p) => p.account === "newwebai" && p.format !== "story");
  if (nw.length >= 4 && nw.filter((p) => p.pillar === "P1").length * 2 <= nw.length)
    out.push({ level: "warn", text: "Website content (P1) is not the majority on @newwebai this month" });
  const kk = sorted.filter((p) => p.account === "klifi.karim" && p.format !== "story");
  for (const p of kk) if (p.pillar === "P1" && !(p.collab ?? []).includes("newwebai")) out.push({ postId: p.id, level: "warn", text: `${p.date}: website topic on @klifi.karim (AI belongs there; websites ride on @newwebai)` });
  return out;
}

/** Monday of the week (YYYY-MM-DD). */
export function weekStart(date: string) {
  const d = new Date(`${date}T12:00:00`);
  const back = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - back);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export const todayTunisia = () => {
  const d = new Date(Date.now() + 60 * 60000); // UTC+1, no DST in Tunisia
  return d.toISOString().slice(0, 10);
};
export const monthOf = (date: string) => date.slice(0, 7);
