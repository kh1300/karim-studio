# Interview decisions (Phase 2 + 3), saved as we go

## 1. Captions (2026-10-14)

| Rule | Value |
|---|---|
| Arabic font | Cairo Black 900 |
| Latin words | Montserrat Black 900, UPPERCASE |
| Size | 90 px (at 1080 wide) |
| Position | centre at 62 % of the height (chest) |
| Words per caption | 1–3 |
| Colour | #FFFFFF |
| Active word (word being said) | #FFD600 |
| Outline | 6 px black (rgba 0,0,0,0.85) + shadow 0 6px 18px rgba(0,0,0,0.65) |
| Animation | pop-in, scale 80 → 100 % in 120 ms |
| Keyword line | 2nd line under the caption, 1.3× = 117 px |
| Keyword colours | #2F6BFF (blue) = newwebai / the offer; #FFD600 (yellow) = every other key word |
| Special-word display font | none |

## 2. Hook (0–3 s)

| Rule | Value |
|---|---|
| On screen | face + normal captions only, **no hook title** (changed 2026-10-29 after the C0080 trial test: hook title = money/result question with "كيفاش", see VISUAL_GUIDE §2) |
| Motion | punch zoom 130 % → 115 % in 0.3 s at 0 s, centred on the face |
| Sound | whoosh at 0.00 s + low hit at the punch |
| Speaker | face only for 0–1.5 s; B-roll allowed from 1.5 s |
| Promise word (the "keep watching" word) | coloured keyword line + its 3D icon under it |

## 3. The 4 scene types

| Scene type | Share of video time | When | Layout / length |
|---|---|---|---|
| Captions only | 50 % | default, opinions, story | face + captions |
| Captions + UI | 25 % | a tool/app is named (Instagram, Google Maps, WhatsApp, QR, a site) **and** proof (client messages, orders, stats, before/after) | UI card in the lower half (see topic 7) |
| Half screen | 15 % | explanations | visual in the top 50 %, Karim + captions in the bottom 50 % |
| Full screen | 10 % | wow moments only: reveal of the site, a result | 1.5–2.5 s |

## 4. Animation categories

| Category | Karim's choice | Examples |
|---|---|---|
| Text-centric | **like ig4** (confirmed): (a) **data chips**: small pills (👁 719K, 3.1M, +40 clients) floating around the keyword line, 28 px Montserrat 800, dark glass pill, pop-in staggered 4 frames; (b) **full-screen chapter card**: dark + glow background, next item name big (Cairo Black 140 px) for 1.0 s between points. **No wheel.** | list videos ("3 حاجات…"), numbers |
| Object-centric | phone with a client site (scrolling), laptop with the desktop site, 3D icons that matter (money bag, 48h calendar, QR, location pin) floating / turning | the café site reveal, "48 ساعة" |
| Graphic-centric | Google search typing, page not available, stats going up (counter / chart), Google Maps card (pin + reviews) | problem → "page not available", proof → stats |
| Person-centric | picture-in-picture, name card (Karim Klifi · CIO), Karim + screen side by side | intro, demo of a site |

## 5. Animation backgrounds (mix by category)

| Used for | Background | Build |
|---|---|---|
| Text-centric + graphic-centric (wheel, stats, chips) | **dark + glow** | fill #0B0D12 → radial glow #2F6BFF at 35 % opacity, 60 % radius, behind the main object; vignette 30 % |
| UI, sites, phone/laptop, Google, Maps | **white + grid + shadows** | fill #F7F7F8, grid lines 1 px #E6E7EB every 40 px, main object cast shadow 0 30px 60px rgba(20,30,60,0.18) |
| Accent glow colour (all animations) | **#2F6BFF** brand blue | outer glow 0 0 40px rgba(47,107,255,0.6) |

## 6. Composition: the 3-object rule (bold)

| Layer | Size (share of 1080 width) | Place | Look |
|---|---|---|---|
| Main object | ≈ 55 % | centre (x 50 %, y 45 %) | sharp, shadow / glow |
| Supporting elements | 2 × ≈ 20 % | left and right edges, slightly lower | sharp, enter 4 frames after the main object |
| Depth elements | 3–6 × ≈ 6 % | around the outside | blur 6–10 px, 60 % opacity, slow drift |

## 7. On-screen UI (Captions + UI scenes)

| Rule | Value |
|---|---|
| Background (Karim) | darken 40 % (black overlay 0.40) + blur 12 px |
| Card | lower half, centre at 66 % height, 80 % width = 864 px |
| Frame | corner radius 32 px, blue glow 0 0 40px rgba(47,107,255,0.6) |
| Captions during a UI scene | move up to 49 % height (just above the card, under the chin, never on the mouth) |
| UI kit | notifications + chat bubbles (WhatsApp / Instagram DM), glass cards + buttons ("Commander", "Voir le site"), progress bars + before/after slider, stats + counters (count-up, mini chart) |

## 8. Recurring elements

| Element | Value |
|---|---|
| Chapter circles | yes: small numbered circles 1/2/3 at the top (y 12 %), the current one fills with #2F6BFF; only in videos with points/steps |
| ig4 wheel as a recurring element | no |
| Progress bar | no |
| Same CTA card | no |
| Watermark newwebai.app | **removed** (no watermark) |

## 9. Zooms, effects, colour

| Rule | Value |
|---|---|
| Sentence zooms | alternate 100 % / 115 % on each new sentence (jump cut), anchored on the face, follow the face |
| Keyword punch | 130 % punch, smooth spring, max 1 per 3 s |
| Allowed effects | **punch zoom only** (no shake, no white flash, no light leak) |
| Colour grade | natural: contrast +8 %, warmth +5 %, saturation +5 % |
| Camera inside animations | slow push-in 100 % → 106 % over the scene length (linear) |

## Sound design (Phase 3)

| Rule | Value |
|---|---|
| Music | never |
| Philosophy | sound follows **motion first**, plus **one** sound on the hook's promise word |
| Volume | every SFX at −18 dB relative to the voice (voice −14 LUFS, true peak ≤ −1 dBTP) |
| Density | 3–5 SFX per 10 s |
| Never a sound on | normal caption changes; the last word of the CTA |
| Stressed words | the SFX plays but ducks −6 dB while Karim speaks (no time shift) |

Mapping (event → file):

| On-screen event | Sound |
|---|---|
| Scene / B-roll in, < 1 s | whoosh_short_01 |
| Scene / B-roll in, 1–2 s | whoosh_med_01 |
| Full-screen scene in | whoosh_long_01 |
| UI card / icon / data chip appears | pop_01 or ui_click_01 (alternate) |
| Phone / laptop scene | swipe_01 on entry + click_mech_01 on the tap |
| Google search | typing_01 while it types |
| Notification card | notification_01 |
| Money / result / stats up | cash_01 |
| Page not available | ui_fail_01 |
| Reveal (site, result) | riser_bass_01 ending on the reveal + hit_bass_01 on it |
| 130 % punch zoom | hit_heavy_01 |
| Chapter circle fills | ui_success_01 |
| Hook promise word | cash_01 (money), ui_success_01 (time / result), pop_02 (other) |

Library: `assets/sfx/` (25 named files + 9 originals; sources and licences in `assets/sfx/LICENSE.txt`).

Nasheed bed (added 2026-10-14):

| Rule | Value |
|---|---|
| What is allowed | **voices + effects**: vocal nasheed, humming, vocal percussion, plus our SFX. **No instruments, no music** |
| Level | −28 dB under the voice, whole video, fade in 0.5 s / out 1.0 s, extra dip while Karim speaks |
| Source | **added in Instagram** when posting (trending, licensed, boosts reach). The studio exports a clean voice + SFX mix; it does not embed copyrighted nasheeds |

## CTA

**Both**: "Commenti SITE wala ab3athli DM" (comment SITE or send me a DM) + 3D Instagram icon, no handle.

## Pauses

0.5 s (kept from the earlier feedback "natural pace"; the prompt's 0.3 s was not chosen).

## 10. Inspiration board

`references/inspiration/board_01.jpg` (18 frames, Tunisian darija + French creator). What I take from it:

| Frames | What it shows | Use in Karim's style |
|---|---|---|
| Row 1, 1–4 | Dark navy background, dark glass phone/app cards (Canva, Gemini, Notion, Spotify, Creative Cloud), pill labels "100% GRATUIT", "−54% DISCOUNT", "−50%" slider, hand cursor tapping, small blurred app icons around | **Graphic-centric on dark + glow**: main card in the centre, 2 side cards ("MONTEUR", "DESIGNER"), depth icons blurred = the 3-object rule exactly |
| Row 1, 1–4 (captions) | One word of the caption line in a **white box with dark text** ("Canva", "يفوت", "discount") | Option for the keyword (see question below) |
| Row 1, 5 | Glossy 3D purple numbered circles **1 2 3 B** on the chest + small chip "Lycée" | **Chapter circles** look: glossy, 3D, numbered |
| Row 1, 6 / Row 3, 15 | Big white words + a **small red pill** label ("ما يفوت الوقت"); Latin "meme probleme" heavy italic white with red | **Data chips / labels**; red only for the problem |
| Row 2, 7–8 | Glossy 3D icon (purple "?") with label chips; **picture-in-picture in a white rounded frame** | Icons are one consistent 3D glossy family; PiP with a white 12 px frame |
| Row 2, 9–10 | Bright room, white captions with French words inline, a 3D yellow coins icon in the corner | Icon in a corner, not in the middle of the chest |
| Row 2, 11–12, Row 3, 13–14 | **Business-type scenes**: light grey-white background, big 3D italic dark title ("Parapharmacie", "Agence De Voyage", "Concession Auto", "Marque"), 4–5 real objects of that business around it, soft shadows, slight blur on the outside | **Replaces the flat-lay**: white + shadows, title in the centre, objects of the business around (3-object rule) |
| Row 3, 16–17 | Minimal Google search pill with a cursor on a lavender gradient; dark "This webpage is not available" with a globe-x icon | Modernise the Google and not-found scenes: minimal, dark / gradient, cursor |
| Row 3, 18 | "Concurrent" big white Latin + 3D purple people icon above it | Latin keyword + icon above it |

Decisions from the board:

| Question | Decision |
|---|---|
| Boxed word vs keyword line | keep the **keyword line** (no boxed words) |
| 3D icon family | **glossy brand blue #2F6BFF** for all 3D icons and chapter circles |
| Business-type scenes | **replace the flat-lay**: light grey-white #EEF0F3, big 3D italic dark title (#1B1E27, Montserrat Black Italic), 4–5 objects of that business around with soft shadows, outer objects blurred 6 px. Needs object images (PNG with transparency) per business: listed in "Missing assets" |
