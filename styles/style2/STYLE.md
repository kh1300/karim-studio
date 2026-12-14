# Style 2: education + AI news (v3 "stack", 2026-11-12: motion panel on top, face below)

## v3 "stack" (default since 2026-11-12), what Karim asked for

He sent @salmanalfares00, @trabelsi.omaar, @kraiem.ai, @moujtabakhalifa and @sferro21 DfANcs9SxqJ: "update style 2 like
this, inspired not copied: I give you the raw footage and you edit it, in full 4K".
**Research (12 Nov, his Chrome):** the reels that beat their account the most:

| Reel | Views | What it does |
|---|---|---|
| @moujtabakhalifa DeMnGfZlSQ7 "Gemini shortcuts" | 3.9M (account 208K) | Top half: a Gemini-like app mock, a picture → `/command` → result every 4 s. Face full width below. CTA: comment pill "جيميناي" + "I send you a file with 50 shortcuts". 74K comments. |
| @moujtabakhalifa DfC1_aWmu5A "MiroFish" | 590K | Free open-source tool, the benefit in line 1 ("test your idea on 1,000 clients before you spend 1 riyal"). |
| @trabelsi.omaar DfXrYgtOrAe "Claude + Instagram" | 436K (account 11.8K) | Navy stage, glowing blue UI panels on top, face below; caption with ONE word in a solid blue box; full-face beats between; CTA comment GROW. 60 fps. |
| @trabelsi.omaar DfcsDcLO16X "AI company" | 269K | Same look + a small English line under the darija caption. Pixel office of agents, checklist card, level bars. |
| @moujtabakhalifa DfE3IlxDTdp "Claude killed web designers" | 324K | Light cards on dark: a designer price card with a red stamp, GitHub pages, rules as tiles, Figma MCP. |
| @salmanalfares00 DfMy4I2k5kj | 239K | Claude Code windows on a light top half, big counter "10,000", list of 11 skills highlighted one by one. |
| @kraiem.ai DfFVvtrIvBL "UI UX Pro Max" | 82K | Full-screen scenes (face only at start/end): less face, fewer views than the others. |

**The format they share:** face almost always visible (bottom half); the top half changes every ~2 s (app mock, repo card,
counter, list, terminal); one caption line on the seam with one boxed word; 2–3 full-face beats (hook payoff, "the best
part", CTA); 35–55 s; one comment keyword → link / repo / file in DM. Instagram serves all of them at 1080x1920 and
0.7–2 Mbps.

**How it is built (`src/remotion/Edu.tsx` STACK…, `Main.tsx`):**
- `StackFace`: his real video, only moved down (eyes at 73.5 %), top edge faded into `StackStage` (navy #070B16, blue glow,
  faint grid). Nothing in the panel → it slides back to full screen (`stackK`, gaps under 0.7 s stay stacked).
- Top panel `STACK.area` (5–41.5 % of the height): every `screen` item (`StackHead`: title + dark window card with his clip)
  and every v* scene (dark palette; `theme: "light"` for light cards).
- `StackCaption` on the seam (y 0.475) or the chest (0.765) when full face: words as said, ONE word in a solid blue box
  (`hl`, else the Latin word, else the longest), `en` = small English line under it.
- `vcomment` b-roll (text = KEYWORD, subtitle = label): a comment bar typing the keyword on his chest. Use it for the CTA.
- `eduLook: "v2"` on a project brings back the v2 pastel look below.

**4K:** style 2 exports default to the `4k` preset (2160x3840, CRF 14). The first 4K export makes `master4k.mp4` from his
4K original (same crop) automatically (`ensureMaster4k` in server/render.ts). His originals are 4K 60 fps ~150 Mbps.

**Raw footage workflow:** he drops the video (+ screen recordings / links) in `D:\KarimStudio\styles\style-2\Raw Footage\`,
Claude uploads it to the studio, cuts the silences, writes the panel beats from the script, previews stills, exports 4K.
Scripts to record: `D:\KarimStudio\styles\style-2\SCRIPTS_30.md`.

---

# v2 (2026-11-02, kept as `eduLook: "v2"`)

**For:** @klifi.karim: one AI tool, one resource, one piece of AI news, one workflow you show on screen.
**Record:**
- your face talking (phone or camera)
- a screen recording of the tool, or screenshots
**Layout:** `split` (editor menu "Style 2"). **v2, 2026-11-02:** `src/remotion/Edu.tsx`. Karim rejected v1 ("not just a window with my face"); v1 was `Split.tsx`.
**References:** `D:\KarimStudio\styles\style-2\References\` (4 reels), plus `References\v2\`, the 3 reels Karim chose for v2:
@kraiem.ai DfK27I2BKpo, @salmanalfares00 De_cd3siPzh, @sferro21 DfANcs9SxqJ.

## What the 4 references have in common (the taste)

| Reel | What it does well |
|---|---|
| @salmanalfares00, "IBKR MCP" (45 s) | **Light pastel stage** (peach → lavender → blue). His face fills the bottom half and fades into the background. Clean white UI cards float on top: a portfolio card, the logo chain Claude ◦ MCP ◦ broker, a counter "161+ → 175+ global markets" with pills. Full-screen UI moments with no face: the connector search typing, "Connecting…", the chat answer with a donut chart. Captions are **one word** in a small grey pill at the chest. |
| @kraiem.ai, "Karpathy skills" (63 s) | Light grey stage, then **dark stage with an orange · blue · purple glow** at the bottom. The face sits in a rounded box. Arabizi captions in bold, with the Latin keyword in **blue italic serif** ("fi *GitHub*", "*ligne de code*"). Big counter on a dark pill: "132,650 → 225,269 ⭐ stars 3al GitHub". Cards: the GitHub "About", an X profile card, a terminal with ✗ lines, a table with the active row highlighted, a blue boxed title "Rule 1 / *Think Before Coding*". |
| @ouerfelli_raed, "Arduino 3D" (34 s) | Red pill hook title "هذا كنز Website" over the app window, face box below. **Green chalkboard stage** for the tool scenes, the creator credited under each window ("Dilum Sanjaya @…"). Captions in a dark glass pill with one underlined Latin word. Counter "11 → 16 leçons" with an icon grid that fills. CTA "اكتب ARDUINO". |
| @moujtabakhalifa, "15 AI employees" (49 s) | Dark stage, the product (a pixel office) in a window on top, face box below with a green rim. **Bilingual captions**: Arabic in a white pill + a small English line under it. Small emoji label pills on the screen ("📋 أعطيها المهمة"). Big "15 موظف" number at frame 0, an "8:00 ص" checklist card, a level bar chart. |

**The common format:**
- 3 zones: the visual on top (≈ 40 %), one caption line in the middle, his face in a box below (≈ 30 %).
- The hook is the result on screen at frame 0: a big number, the product, or a title pill.
- A new screen state every 1–2 s.
- 30–40 % of the time is full-screen tool with no face.
- Every tool or creator shown is credited.
- One comment keyword at the end.

## Rules for Karim's style 2 (inspired, not a copy)

1. v2 uses a light pastel stage with Karim's blue #2F6BFF; dark scenes use the dark stage. (v1 used navy.) The green
   chalkboard is someone else's brand, never use it.
2. Hook: a `screen` title card with ONE `**word**` highlighted, or the product window at frame 0, never a black start.
3. **One caption line between the screen and the face; no keyword line.** The screen title's `**word**` does that job.
   Latin words stay in their own chunk.
4. One `screen` b-roll per beat of the script. `media` is his screen clip (.mp4) or a screenshot, `subtitle` is the
   address in the window bar.
5. Big numbers only when they are true and sourced (stars on GitHub, version, price). The source goes in the caption.
6. AI news: the source and the date are on screen or in the caption. Unverifiable news is dropped.
7. CTA: the last `screen` card «اكتب **KEYWORD**», and the DM resource is written before posting.

## v2 (2026-11-02): what Karim asked for, and how it is built

He showed 3 reels and said "that style, not just a window with my face". What they share:
- **Face beats:** the face fills the bottom half with no box, its top edge fading into a soft stage. A headline and a
  card (the tool, the site) float above the head.
- **Scene beats:** the face goes away and the voice runs over full-screen motion graphics: UI windows that fill in,
  big counters, lists, typing, code, phones. The caption sits under the scene.
- **The rhythm:** face for the hook (≈ 3–4 s) → scene → face + scene → scene → … → face for the CTA.

**How it is built:**
- `EduFace`: his real video, never edited, only moved down so the eyes sit at 69 % of the height, with a top fade into
  `EduStage`. The stage is a light pastel glow that slowly changes colour, or dark for `theme: "dark"` scenes.
- `screen` b-roll becomes `EduHead`: a headline (`**word**` in a blue pill, Latin words in blue italic serif) plus a
  light window card with `media`. It is hidden while a v* scene is on.
- v* scenes (vcard, vlist, vtitle counter, vnetwork, vcode, vsteps, vtiles, vlevel…):
  - full screen by default, with the caption under them (y 0.765);
  - `layout: "half"` draws the scene over his face, in the top band.
- Captions: the style 3 bottom-caption look in a frosted white pill between the card and his head (y 0.43).
- `scripts/trials.ts` s2() takes the style 3 scenes of a video (no vchapter or vhead, none in the first 2.4 s, none in
  the CTA) and alternates full and half.

## Not built yet (ask Karim before building)

- Bilingual captions: a small English line under the darija caption, like @moujtabakhalifa.
- A big counter inside the split layout ("132,650 → 225,269 stars"). Today the counter is a style 1 half-screen scene.
