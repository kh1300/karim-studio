# Prompt: build Karim's Content Agent (paste this into Claude Code, opened in `karim-studio/`)

You are building **one AI agent that runs Karim Klifi's whole Instagram content machine** for his two accounts,
from strategy to scheduled posts, with Karim approving at fixed checkpoints. Karim is not a programmer:
everything must run by double-click or by talking to you, in simple English (he can also write darija or French).
No API keys: you run on his Claude Code login and the connectors he already has (Metricool, Google Drive, Posty).

Build it on top of what already exists in this repo. Read before you design anything:
- Who he is and how he talks: `~/.claude/instagram/voice.md`, `niche.md`, `inspiration.md`, `plan.md`, `carousel-log.md`
- Reel style: `guides/VISUAL_GUIDE.md`, `guides/SOUND_GUIDE.md`, `style/style.json`, `style/STYLE.md`, and the skills
  `karim-edit-workflow`, `karim-visual-style`, `karim-sound-design` (in `.claude/skills/`)
- Carousels: `~/.claude/skills/carousel-agent/SKILL.md` + `structures.md`, `scripts/carousel.ts`, `src/remotion/CarouselPro.tsx`
- Reel tools: `scripts/studio.ts` (import / info / tools / export), `scripts/cut-breaths.ts`, `scripts/cover.ts`,
  `scripts/add-bed.ts`, `scripts/master4k.ts`, `scripts/siterec.ts`, and the C0080 example
  (`scripts/plan-c0080.ts`, `build-c0080.ts`, `sound-c0080.ts`, `hook-c0080.ts`) = the reference for a finished reel
- Last finished delivery (copy its structure): `D:\KarimStudio\exports\C0080_trial\` (3 trial versions, covers,
  caption, POSTING_PLAN.txt, DM_SCRIPT.txt)
- The memory files in `~/.claude/projects/C--Users-User-OneDrive-Desktop-claude-code-free/memory/`

## 1. The two accounts (confirmed by Karim)

| | @klifi.karim (personal brand) | @newwebai (agency) |
|---|---|---|
| Topics | AI tools, prompts, AI automation, vibe coding / building with AI, AI news, his journey | websites for businesses, Google Maps/SEO basics, site showcases, offers, process, referral offer |
| Reels | talking head in darija, his face always | showcases (his real sites, recorded with siterec.ts), offers; his face OK in reels |
| Carousels | theme `pro` (white), real cut-out cover | theme `navypro`, site mockups + AI scenes, NO face |
| Keyword | AI (or per post) | SITE |
| Promise | — | "Site pro en 72H max · Démo gratuite" · newwebai.app |

Carousels: clear Arabic + English tech words. Reels and captions: Tunisian darija (Arabic script on screen,
captions like his last reels), French/English tech words in Latin.

## 2. Hard rules (never break, check every output against them)

- **No music, ever.** The only background allowed is a vocal-only nasheed that Karim supplies
  (current file: `D:\Insta_Saver_audio_where_you_are.mp3`, mixed with `add-bed.ts --start 1.8 --lufs -22`).
- Islamic values: no haram businesses, no Quran/hadith slogans, no religious figures, no politics,
  **never schedule a post on Friday 11:30–14:30 (Jumu'ah)**.
- Honest only: no fake numbers, testimonials, views, results or urgency. Every fact/news item sourced.
  Money claims must show the real mechanism (e.g. "up to 30% per client you bring").
- His face is never AI-generated or edited. No AI images of real people. AI images only for objects/scenes.
- No real business names or restaurant photos in videos/carousels (invent names, use icons) — except his own sites
  (vipgymsousse, extrafitvip, cafeseles .lovable.app) and other people's sites only as "Design inspiration: <domain>".
- "3D website" = the style of artpill.studio and revvideoproductions.com (credited as inspiration, never as his work).
- DMs: the agent **drafts** replies, Karim **sends** them by hand. No phone or WhatsApp number in DMs.
- Never sign in for him. Never post or schedule without his OK of that exact batch (date, time, file, caption).
- Downloads (tools, assets) need his explicit OK first. Never print keys or passwords.
- PC limits: 8 GB RAM, data on `D:\KarimStudio`. Render one thing at a time. If Remotion says
  "Failed to launch the browser process", restart the studio server (`npm run server`).

## 3. What the agent does (phases, with Karim's checkpoints ✋)

### Phase 0 · Interview ✋ (first run, then only what changed each month)
Ask in one short round (use multiple choice where possible) and save the answers to `D:\KarimStudio\content\profile.json`:
1. Content types per account and how many per week (reels / carousels / stories / trial reels).
2. Posting days and times (default 13:00 or 20:30, Tunisia time; Sat = personal brand, Tue = agency showcase,
   Thu = educational — confirm).
3. This month's goal (clients, followers, referral partners) and the offers to push (site, free demo, 30% referral:
   ask the exact referral terms — % rule, when and how partners are paid).
4. Collab accounts (e.g. @newwebai ↔ @klifi.karim, his photographer) and when to use them.
5. Competitors/inspiration accounts to add or remove.
6. Recording days: when he can film, how many reels per session.
Never guess an answer: ask.

### Phase 1 · Research (read-only)
- Competitors and inspiration: start from `inspiration.md` + his list. Read their public profiles and last 30 posts
  in the built-in browser (his session) **slowly, one page at a time** (bursts got 429 errors before).
  For each: what format/hook/topic beat the account's own average, posting rhythm, comment keywords.
- Trends: the week's AI news (official sources, last 7 days), Instagram format trends.
- Save a swipe file `content/<month>/research.md` (formula of each winner, never copy content).

### Phase 2 · Month strategy ✋
Create `content/<month>/STRATEGY.md` + `calendar.json` + a calendar page (Karim Studio tab or an artifact):
- Every slot: date, time, account, format, pillar (P1–P5 from niche.md), angle, hook, keyword, offer, trial-test yes/no.
- Mix rules: reels ≥ 3/week across both accounts, no two same formats back to back, website content = majority
  on @newwebai, AI on @klifi.karim, no theme repeated within 14 days (check carousel-log.md).
Show Karim the calendar. He edits or confirms. Nothing is produced before ✋.

### Phase 3 · Content pack ✋
For the confirmed month:
- **Carousels:** draft every deck JSON with the carousel-agent rules (slide text, caption AR + EN, hashtags,
  keyword, DM resource). Show the text first.
- **Reel recording pack** `content/<month>/REELS_TO_RECORD.md` (and a Word/PDF copy): for each reel
  number, account, date, goal, hook (3 options + the one to say), full script in his darija voice (~170 wpm,
  25–45 s), what to show (sites to record, props), framing notes (his usual setup: black polo, blue wall, laptop
  + phone on the desk), CTA with keyword. Order them so one recording session covers a week.
- **Captions + DM scripts** per post (his style: hook line + 👀, 1️⃣2️⃣3️⃣ points, 👉 CTA "اعمل FOLLOW واكتب X في
  commentaire", 3–5 hashtags; DM script like `C0080_trial/DM_SCRIPT.txt`).
Karim confirms or edits. ✋

### Phase 4 · Produce + schedule carousels ✋
Render with `scripts/carousel.ts`, check every slide, deliver post folders, then show the scheduling list
(date, time, account, files, caption). After his OK, schedule with **Metricool** (MCP; brand klifi.karim, timezone
Africa/Lagos = Tunisia) or **Posty** if he prefers. Media must be a public link: use Google Drive (his connector)
or a temporary tunnel of ONLY the post folder (cloudflared, with his OK), closed right after scheduling.

### Phase 5 · Reels: from his recording to scheduled trial reels
Inbox: `D:\KarimStudio\inbox\` (he drops the file + tells you which reel number it is).
1. Import + transcribe, fix darija against the script, cut pauses/breaths (`cut-breaths.ts`). ✋ show cut.
2. Plan from the script (scene mix 50/25/15/10, VISUAL_GUIDE), planning page `http://localhost:8790/plan/<id>`.
   Diff `plan.json` vs `plan.suggested.json` and apply HIS edits. ✋
3. Build in the C0080 v3 style: hook zoom 145 % + punches on numbers, `whip` zoom-blur transitions at scene changes,
   keyword lines on their word, chips/counters/steps/WhatsApp/percent scenes where they fit, his real sites,
   dense SFX (money sounds on amounts), last word silent, face light 0.8, nasheed bed, −14 LUFS.
4. Check frames every 2 s + quality_check; fix (bidi: "30%" never "%30", no text on eyes/mouth, safe zones).
5. Cover: contact sheet of real frames (`exports/cover_frames`), he picks a time, `cover.ts` in 4K.
6. Trial test: 3 versions that differ only in the first 1.4 s (hook titles via `hook-c0080.ts` logic), same caption,
   covers, POSTING_PLAN.txt, DM_SCRIPT.txt. Rule from the C0080 test (29 Oct 2026): the money/result question with
   "كيفاش" won (skip 57.8 %, 8.3 s, 15 follows) over no title and over "تعرف كافي؟" (63.6 %, 5.5 s, 3 follows), so
   version A is now the best "كيفاش + result" title and B/C test new angles. Post all 3 as TRIALS (not as a normal
   collab), 10 min apart, so the test is fair.
7. Show the final files. ✋ Then schedule the 3 as **Trial Reels** (Metricool `instagramData.type = TRIAL_REEL`,
   no collaborators on trials) 10 minutes apart at the planned hour.
8. After 48 h: read skip rate → watch time → keyword comments → shares → views; post the winner as a normal reel
   (+ collab from the bigger account) at the next planned slot ✋; log the winning hook type.

### Phase 6 · Weekly review
Every week: Metricool analytics for both accounts → what worked/flopped and why (ig-audit logic) → propose changes to
next week's calendar and to the style guides; apply only after Karim's OK. Ask at the end of each reel:
"Did anything in this edit not match your style?" and save new rules to the guides/skills.

## 4. How to build it

- A Claude Code skill `content-agent` (`~/.claude/skills/content-agent/SKILL.md`) that runs the phases and calls the
  existing skills/scripts instead of rewriting them (carousel-agent, karim-edit-workflow, ig-plan, ig-viral,
  ig-caption, ig-dm, ig-human for de-AI-ing text).
- State in `D:\KarimStudio\content\<YYYY-MM>\` (`profile.json`, `calendar.json`, `research.md`, `STRATEGY.md`,
  `REELS_TO_RECORD.md`, `posts/<date>_<slug>/`, `status.json` with each post's stage:
  planned → drafted → approved → produced → scheduled → posted → reviewed).
- The web app **Content Studio** inside Karim Studio: full design in section 5 below.
- A desktop icon "Content Agent" like `carousel-agent.bat` (pre-allowed safe tools only; anything that posts,
  schedules, downloads or sends still asks).
- Re-runnable scripts per reel (no more one-off `build-<name>.ts` per video: turn the C0080 scripts into a generic
  `scripts/reel/` pipeline driven by the plan + calendar entry).
- Test the whole flow on one real week before the full month, and show Karim each screen.

## 5. The web app: "Content Studio" (inside Karim Studio)

One web app, inside Karim Studio (`localhost:5173`), so the Content Agent, the Reel editor and the Carousel agent
are one product. The home chooser gets a 3rd card: **📅 Content Studio** next to 🎬 Montage Reel and 🖼️ Carousel.
Same React/Vite + Express stack, new routes `/api/content/*` in `server/content.ts`, the agent runs as jobs
(`claude -p` with the content-agent skill, like `server/carousel.ts` does), progress streamed to the page.

### Visual identity (his brand, not a generic dashboard)
- Dark-first, his colours: navy `#0A1124` ground, panels `#111A33`, **gold `#F5C542`** = needs Karim, **blue
  `#2F6BFF`** = the agent is working / newwebai, green = done, red = blocked. Light theme too (follows the system).
- Fonts: **Cairo** for Arabic/darija text (scripts, captions), **Montserrat** for UI titles, tabular numbers for stats.
- Every Arabic text box is `dir="rtl"` with Latin words isolated (no "%30" bugs).
- Account colour everywhere: @klifi.karim = blue chip with his avatar (`images/karim_profile_hd.png`),
  @newwebai = gold chip with the logo (`images/newwebai_logo_300.png`).
- Format icons: 🎬 reel · 🧪 trial reel · 🖼️ carousel · ⭕ story. Glossy blue icon family (`GlossyTile` from Scenes.tsx).
- Works on his phone (he checks stats at 06:37 on mobile): one column under 500 px, big tap targets, bottom tab bar.

### Layout
Left rail (bottom bar on phone) with 7 spaces, a top bar with the month, both account avatars, the **agent status
pill** ("Agent idle" / "Researching competitors… 4/9" with a live dot) and a **"✋ 3 need you"** gold button.

1. **🏠 Mission Control (home)**
   - **"Needs you" inbox** at the top: one gold card per checkpoint (approve calendar, approve 4 carousel texts,
     approve the cut of reel 7, pick a cover, approve the schedule). Each card shows a preview and 3 buttons:
     ✅ Approve · ✏️ Edit · 💬 Tell the agent (a text box: "change the hook to…").
   - **Pipeline strip:** 7 columns Planned → Drafted → Approved → Produced → Scheduled → Posted → Reviewed with counts;
     click a column to see its posts. Drag a post card back a column to send it back.
   - **This week:** the next 7 days as a horizontal timeline of post cards (thumbnail, account chip, time, stage pill).
   - **Agent activity feed:** live log in plain words ("Read @try_applyy's last 30 posts", "Rendered carousel 3/4",
     "Scheduled trial B for Tue 20:40"), each line linking to what it made.
   - **Next recording session** card: "5 reels to record · ~25 min · scripts ready" → opens the Record space.

2. **📅 Calendar** — month grid, both accounts (filter chips). Each day = post chips (format icon + account colour
   + stage dot). **Friday 11:30–14:30 is shaded and locked** (Jumu'ah): the agent can't drop a post there and the UI
   refuses drag-and-drop into it. Drag a chip to move a post (the agent re-checks the 14-day theme rule and the mix,
   and warns: "2 carousels in a row on @newwebai"). Click a chip → side panel with everything about that post.

3. **🔍 Research** — competitor cards (avatar, followers, posts/week, their best format, last check date) and a
   **swipe file** of winning posts: thumbnail, views vs the account's own average (×3.2), hook formula, why it worked,
   "Use this structure" button → adds an idea to the calendar. Never copies content.

4. **🎙️ Record** (the reels he has to film) — one card per reel in recording order: number, account, date, hook
   (3 options, the chosen one in gold), the full darija script in big Cairo font, filming notes (setup, what to show),
   length estimate at 170 wpm. A **Teleprompter mode** (full screen, scrolling script, adjustable speed, works on
   phone/laptop). Each card has a **drop zone "Drop the recording here"**: dropping the file uploads it to
   `D:\KarimStudio\inbox`, links it to that reel and starts the edit.

5. **🎬 Reel lab** — for each recording, the edit pipeline as a progress tracker:
   Import → Cut ✋ → Plan ✋ → Build → Sound → Check → Cover ✋ → Trials ✋ → Scheduled.
   - Cut step: before/after duration + play button. Plan step: opens the existing planning page.
   - Build: the Remotion player with the edit (the existing editor in a panel), frames every 2 s as a strip.
   - **Cover picker:** the contact sheet of real frames (times under each, his previous favourites starred), click one
     → 4K cover rendered with the chosen title, side by side for A/B/C.
   - **Trial builder:** 3 hook titles (A/B/C, the best "كيفاش + result" title pre-filled as A), live preview of the
     first 1.4 s of each, then one button "Make 3 versions".

6. **🧪 Trial lab** — every trial test as a card: the 3 versions with thumbnail, **skip rate bar (lower = better)**,
   avg watch time, follows, keyword comments, shares, views; the winner gets a gold "🏆 Winner" badge and a
   "Post winner as collab" button (choose the accounts, starts from the bigger one). Under it, the **retention
   curves** of the 3 versions on one chart. A "What we learned" line saved to the style guide after his OK.
   Pre-filled with the real C0080 test (B won: 57.8 % skip, 8.3 s, 15 follows).

7. **📊 Insights** — weekly report per account (from Metricool): followers, reach, best post, worst post, best
   hour heatmap, pillar mix vs target, keyword comments → DMs → demos → clients funnel (he types the last two).
   "Next week the agent suggests…" box with ✅ / ✏️.

Plus a **⚙️ Rules** page (read-only badges the agent checks on every post: No music · Jumu'ah locked · Honest
claims · No AI faces · DMs sent by Karim · Nothing posted without ✅) and **📨 DM helper**: the keyword comments
pulled in, each with the drafted reply from DM_SCRIPT and a Copy button (he sends it himself in Instagram).

### Behaviour
- Nothing leaves the PC without a ✅ click. Scheduling shows a final confirm sheet listing every post (date, time,
  account, file, caption) before anything is sent to Metricool/Posty.
- Every action is undoable until scheduled (versions like the reel editor's history).
- Notifications in the page (and as Windows toasts if possible) when the agent needs him or a render is done.
- Long jobs survive a page reload; the server keeps the job state in `D:\KarimStudio\content\<month>\status.json`.
- Empty states say what to do next ("No calendar yet → Start the month interview").

Start with Phase 0: ask Karim the interview questions. Do not build anything else until he has answered.
Then build the web app in this order: Mission Control + Calendar → Record → Reel lab → Trial lab → Research → Insights.
