# Style 3: voice only (motion explainer)

**For:** @klifi.karim: AI tools, workflows, "how I built …", setups, Instagram tips. Use it when there's nothing to
film, or when a screen recording would be too small to read.
**Record:** **only your voice** (phone voice memo, .m4a/.mp3/.wav), 30–80 s, about 3.5 words per second. Speak like in
your reels: darija, Latin words as they are.
**Layout:** `voice` (editor menu "🎙️ Style 3 · Voice only"). Code: `src/remotion/Voice.tsx` + `src/remotion/KarimAvatar.tsx`.
**References:** `D:\KarimStudio\styles\style-3\References\mrcreates\`. All 19 reels of @mrcreates.ai (+ their
captions) were downloaded and watched on 2026-11-02.
**Demo:** `scripts/style3-demo.ts` (the C0080 voice re-edited in style 3) → `style-3\Exports\`.

## What the @mrcreates.ai account teaches (19 reels)

**The pivot is the lesson.**
- Before (Aug 2026): 6 selfie reels "Dear algorithm, please show this to…". They got 1–7 likes.
- From Oct 25: a faceless motion-explainer format + a comment keyword. 13 reels in 9 days:
  - "EDITOR" workflow: 11.2k likes, 8.0k comments
  - "Most people pay for a course…": 3.6k likes, 7.2k comments
  - "90 % of your editing": 3.2k likes, 2.5k comments
  - the rest: 100–500 likes, with comments ≥ likes
- **The comment keyword drives the reach.** Every reel promises a free resource (prompts, links, a checklist) for one word.

**Topics** (all "free resource for creators who use AI"):
- the AI video-editing setup with Claude (5 versions of it)
- 5 MCPs for Claude
- 3 sound-design tools
- a "motion stack"
- an Instagram agent skill pack
- 6 Instagram settings before posting
- a prompt library for motion
- "this video was edited by AI"

**Script shape** (the same every time):
1. **Hook (0–3 s):** a pain or a contrast + a promise of speed. Examples: "Sound design takes HOURS → MINUTES", "Everyone is editing with Claude, but most people lock the setup behind a course. Give me 60 seconds", "Forget hashtags".
2. **Name the thing:** "It's called the motion stack" / "Here are the 5 MCPs", with the count shown as a number.
3. **Numbered steps** (3–6). Each step = one chapter tab + one headline + one UI scene. A tool's real name and logo.
4. **The key line:** "The most important line is…" / "One small catch" (honesty).
5. **Recap:** the whole flow as a checklist or a path.
6. **CTA:**
   - "Comment KEYWORD and I'll send you all three links" (the keyword typed as tiles or in a comment box)
   - then the follow card ("follow, next I'll show …")
   - sometimes "Save this."

**On screen** (the newer template, Oct 28+; the first reels used a left rail instead):

| Element | What it does |
|---|---|
| Header | tiny caps label left ("MR / SOUND DESIGN", "MR / CREATE WITH AI") + handle or "02/07" right, thin line |
| Chapter tabs | 3–7 segments under the header ("01 FIND · 02 PLACE · 03 CHECK"); the current one fills blue |
| Headline | 2 lines per beat: **bold sans** + *blue italic serif* ("Three tools. / *One better edit.*", "Right sound. / *Wrong place?*"); words blur in; it changes every 3–6 s, it is **not** the spoken text |
| Scene | one clean white card in the middle: a real tool UI recreated (search, settings toggles, GitHub repo, chat), a flow of tool icons, a checklist, a waveform, a big number ("78 UI sounds", "HOURS → MINUTES" grey → blue) |
| Spoken caption | small, at the bottom, words appear as said, the keyword in blue |
| Avatar | a black-and-white line drawing of the creator: big in the middle for the hook and CTA, small in the corner during scenes. It **acts as the mouse** (clicks buttons, drags files) and talks |
| Dark scenes | the stage turns dark (#111) for the "star" tool of the video, then back to white |
| Game layer (some reels) | "LEVEL 1 · *Workspace* ★" blue ribbons, a countdown timer HUD, a "taste 0 %" gauge |
| CTA | "Comment / **SOUND**" big, the tool icons in a row, @handle Follow → Following, "I'll send you all 3 links" |

**Pace:** a visual change every 0.5–1 s, nothing still. 3.5 words/s, 24–84 s. Light sound: soft clicks, pops, whooshes.
Some reels have background music; **Karim: no music.**

## Karim's version (built 2026-11-02): inspired, never copied

| Rule | Value |
|---|---|
| Look | `voiceMode: "headline"` (default) = the template above. `"rail"` = the older EDITOR-reel look (top kinetic caption + left rail) |
| Avatar | **Karim's own line-art avatar** (`KarimAvatar.tsx`), drawn in code from his real features: short dark hair, thick brows, rectangular double-bridge glasses, short full beard, black polo. Karim asked for it on 2026-11-02; it's a hand-written vector, no AI image generator. The mouth moves with his voice, it blinks, and it bounces when a scene comes in. It's big in the middle when there is no scene (hook, punchline, CTA) and small bottom-left otherwise. Bottom-left keeps it clear of Instagram's buttons on the right |
| Header | `series` left (default "KARIM / AI WORKFLOWS"), `igHandle` right (default @klifi.karim) |
| Chapters | `vchapter` b-rolls → tabs "01 …"; 3–6 per video |
| Headline | `vhead` b-roll per beat: `text` = bold line, `subtitle` = blue italic line (Arabic in Cairo blue), `textAt` = when line 2 appears (on its word) |
| Caption | one phrase (4–8 words) per caption item, bottom (y 78.5 %), 40 px; `hl` words + the word being said in blue |
| Scenes | `vtitle` (big line, or a big counter with `count` + `chip` like "3000 DT", "30%") · `vcard` · `vlist` (theme "strike" = the old way) · `vtree` · `vnetwork` · `vcode` · `vsteps` · `vtiles` (CTA keyword) · `vprofile` (follow card with his avatar) · `vlevel` ("LEVEL n · name ★" ribbon) |
| Dark | any scene with `theme: "dark"` turns the whole stage dark while it's on: use it for the main tool / the big reveal, once per video |
| Hook | no scene for the first 1.5–2 s: the big avatar talks + the hook headline; then a number or the result |
| CTA | `vtiles` with the keyword, then the avatar big or `vprofile`; the DM resource must exist before posting |
| Sound | no music; pop / click on each element, whoosh between scenes, typing under `vcode` / `vtiles`; nasheed only from his own file |
| Honesty | real tools, real numbers (GitHub stars, prices) with the source in the caption; credit other creators' tools |

## How to make one

1. Record your voice and save it in `D:\KarimStudio\styles\style-3\Raw Footage\`.
2. `npx tsx scripts/voice2video.ts "<the audio file>"` makes a plain MP4 next to it (the studio imports video files).
3. `npx tsx scripts/studio.ts import "<the .mp4>"`, then set the Layout to "🎙️ Style 3 · Voice only".
4. Paste prompt 03 from [../PROMPTS.md](../PROMPTS.md) with "style 3". Claude does the rest:
   - groups the captions into phrases and marks the keywords
   - writes the chapters and one headline + one scene per beat
   - adds the SFX
   - shows you the plan, then exports to `style-3\Exports\`
