# Karim's visual guide

Vertical Instagram Reels, 1080×1920, 30 fps, 30–60 s. Talking to the camera in Tunisian darija (Arabic letters)
with French/English words (Latin letters). Niche: AI-built websites for Tunisian small businesses.
Numbers live in `style/style.json`. Decisions and their dates are in `guides/INTERVIEW.md`; references are in
`guides/REFERENCE-ANALYSIS.md`.

## 0. Never

- **Music** (vocal nasheed is added in Instagram, see SOUND_GUIDE).
- **Fonts:** default or system fonts.
- **Text over the eyes or the mouth.**
- **Effects:** watermark, logo intro, white flash, light leak, shake, glitch.
- **Captions:** two captions on screen at once (except a title at another height).
- **Safe zones:** anything important in the bottom 18 %, the right 12 % or the top 8 %.
- **Rhythm:** more than 2.0 s without a visual change.

## 1. Captions

| Rule | Value |
|---|---|
| Arabic font | Cairo Black 900 (fallback Tajawal ExtraBold) |
| Latin words | Montserrat Black 900, UPPERCASE, in their own chunk; bidi isolation so the word order never breaks |
| Size | 90 px |
| Position | centre at 62 % of the height (chest); 49 % during a Captions + UI scene |
| Words per caption | 1–3 |
| Colour | #FFFFFF |
| Active word | #FFD600 |
| Outline + shadow | 6 px rgba(0,0,0,0.85) + 0 6px 18px rgba(0,0,0,0.65) |
| Animation | pop-in, scale 0.80 → 1.00 in 120 ms |
| Punctuation | none at the end of a caption (keep ? and !) |

**Keyword line:** for important words, a 2nd line sits 10 px under the caption at 1.3× (117 px).
- **#2F6BFF blue** = newwebai or the offer (site web, 48 ساعة, newwebai).
- **#FFD600 yellow** = every other key word (clients, ريستو, Google…).
- No boxed words, no special display font.

Good / bad:

| ✅ Good | ❌ Bad |
|---|---|
| `كان عندك` + keyword line `RESTO` (yellow) | `إذا كان لديك` (formal Arabic) |
| `نعملو` + keyword line `SITE WEB` (blue) | `نعملو site web في` (Latin inside an Arabic chunk) |
| 2 words, under the chin | 5 words on two lines covering the mouth |

## 2. Hook (0–3 s)

| Rule | Value |
|---|---|
| On screen | face + captions + a **hook title above the head from frame 0** (Karim 2026-10-29, C0080 trial test: the money-question title won). The title is a **money/result question with "كيفاش"** (ex. "كيفاش تدخل 3 ملاين من cafe ولا resto ؟"), one line, size 64–88, y 0.115, never on the eyes; it leaves when the first half-screen panel comes in |
| Testing | every reel: 2–3 hook titles as **Trial Reels** (same video, same caption, only the first 1.4 s differ). Winner = lowest skip rate, then watch time, then keyword comments. Simple curiosity questions ("تعرف كافي؟") lost: skip 63.6 % vs 57.8 %, 3 follows vs 15 |
| Motion | punch zoom 145 % → 115 % in 0.3 s at 0.00 s, centred on the face, + punches on the numbers (C0080 v3) |
| Sound | whoosh at 0.00 s + hit_heavy_01 on the punch |
| B-roll | not before 1.5 s |
| Promise word (the reason to keep watching) | keyword line + its 3D icon under it, + one sound (SOUND_GUIDE §4) |
| Proof | a number / result / client in the first 5 s when the script has one |

## 3. The 4 scene types

| Type | Share of video time | When | Layout |
|---|---|---|---|
| Captions | 50 % | default: opinions, story, transitions | face + captions |
| Captions + UI | 25 % | a tool/app is named (Instagram, Maps, WhatsApp, QR, a site) and proof (messages, orders, stats, before/after) | §7 |
| Half screen | 15 % | explanations; also in the hook | visual panel = **top 40 %** of the height (35–45 % allowed; rounded bottom corners 48 px). The full-width video **slides down 20 %** (spring, 8 frames) so the face is fully under the panel, never covered and never shrunk. Captions move to 66.5 % (under the moved chin). Each element of the visual appears **on the word that names it** |
| Full screen | 10 % | wow moments: the site reveal, a result | 1.5–2.5 s |

Tolerance: ±10 points per type per video. The self-check reports the real mix.

## 4. Animation categories

| Category | Use | Look |
|---|---|---|
| **Text-centric** | numbers, lists | **Data chips:** pills 28 px Montserrat 800 on rgba(15,17,24,0.72), radius 999, staggered pop-in 4 frames, around the keyword line (👁 719K, +40 clients). **Chapter card:** full-screen dark background, the next point in Cairo Black 140 px for 1.0 s between points |
| **Object-centric** | the offer, the result | phone with a client site scrolling; laptop with the desktop site; glossy blue 3D icons (money bag, 48h calendar, QR, location pin) floating / turning |
| **Graphic-centric** | problem, proof | Google search typing (minimal pill + cursor); page not available (dark, globe-x icon); stats going up (counter + mini chart); Google Maps card (pin + rating) |
| **Person-centric** | intro, demo | picture-in-picture (rounded 60 px, white 12 px frame); name card "Karim Klifi · CIO · newwebai.app"; Karim + screen side by side |

**Business-type scenes** replace the old flat-lay (inspiration board, row 2–3):
- background #EEF0F3
- big 3D title in Montserrat Black Italic #1B1E27 ("Parapharmacie", "Café", "Resto")
- 4–5 real objects of that business around it with soft shadows; the outer ones blurred 6 px

## 5. Backgrounds of animations

| For | Background | Build (step by step) |
|---|---|---|
| Text + graphic-centric | **dark + glow** | 1. fill #0B0D12 · 2. radial gradient #2F6BFF at 35 % opacity, radius 60 %, centred behind the main object · 3. vignette 30 % |
| UI, sites, phone/laptop, Google, Maps | **light + grid** | 1. fill #F7F7F8 · 2. grid 1 px #E6E7EB every 40 px · 3. main object shadow 0 30px 60px rgba(20,30,60,0.18) |
| Business scenes | **business light** | fill #EEF0F3, objects with soft shadows, outer blur 6 px |

Accent glow everywhere: #2F6BFF, `0 0 40px rgba(47,107,255,0.6)`.

## 6. Composition: the 3-object rule (bold)

| Layer | Size (share of width) | Place | Look |
|---|---|---|---|
| Main object | 55 % | centre (x 50 %, y 45 %) | sharp, shadow / glow, enters first |
| Supporting × 2 | 20 % | left and right edges, a bit lower | sharp, enter 4 frames after the main object |
| Depth × 3–6 | 6 % | around the outside | blur 6–10 px, 60 % opacity, slow drift 10 px/s |

Inside every animation the camera slowly pushes in from 100 % to 106 % over the scene (linear).

## 7. On-screen UI (Captions + UI)

| Rule | Value |
|---|---|
| Karim behind the card | black overlay 40 % + blur 12 px |
| Card | centre at 66 % of the height, 80 % width (864 px), radius 32 px, glow 0 0 40px rgba(47,107,255,0.6) |
| Captions | move up to 49 % (just above the card, never on the mouth) |
| Entry | card scales 0.92 → 1.00 + fades in over 8 frames (spring) |
| UI kit | iOS notification, WhatsApp / Instagram DM bubbles, glass info card, buttons ("Commander", "Voir le site"), progress bar 0 → 100 %, before/after slider, stats counter + mini chart |

## 8. Recurring elements

- **Chapter circles 1 / 2 / 3** (only in videos with points or steps):
  - glossy 3D circles, 72 px, at 12 % of the height, 24 px apart
  - the current one fills with #2F6BFF + ui_success_01
- **Glossy blue 3D icons** (#2F6BFF family) for every icon.
- No watermark, no progress bar, no fixed CTA card.

## 9. Zooms, effects, colour

| Rule | Value |
|---|---|
| Sentence zooms | alternate 100 % / 115 % on each new sentence (jump cut), anchored on the smoothed face, follow the face |
| Keyword punch | 130 %, smooth spring, max 1 per 3 s |
| Effects allowed | **punch zoom only** |
| Colour grade | contrast +8 %, warmth +5 %, saturation +5 % |

## 10. Ending (CTA, last 3–5 s)

- Text: "Commenti SITE wala ab3athli DM" as the keyword line (SITE in blue).
- A 3D Instagram icon under it, no handle.
- No sound on the last word.

## 11. Inspiration

| File | What we take |
|---|---|
| `references/inspiration/board_01.jpg` | dark glass app cards + pill labels (graphic-centric), glossy numbered circles, business-type scenes, minimal Google / not-found, PiP in a white frame |
| `references/ig4_*.mp4` | 2-line captions with a coloured keyword line, data chips, full-screen chapter card |
| `references/ig6_*.mp4`, `ig7_*.mp4` | Captions + UI: card in the lower half with glow, background blurred + darkened |

## 12. Worked example: 30 s café reel

| Time | Script (darija) | Scene | Animation | Details |
|---|---|---|---|---|
| 0.0–1.5 | كان عندك ريستو ولا كافي؟ | Captions | — | punch 130→115 %, keyword line RESTO (yellow) |
| 1.5–3.0 | تحب تدخل أكثر كليونات؟ | Captions | object (icon) | keyword line CLIENTS (yellow) + glossy blue 👥 icon = promise word |
| 3.0–5.5 | الكليون يلوج عليك في Google… | Half screen | graphic | Google search typing "café Sousse" in the top half |
| 5.5–7.0 | …وما يلقاش | Full screen | graphic | page not available, dark |
| 7.0–9.0 | أنا كريم، CIO متاع NEWWEBAI | Captions | person | PiP + name card |
| 9.0–12.5 | نعملولك سيت في 48 ساعة | Captions + UI | object | phone with the café site, keyword line SITE WEB (blue), data chip "48H" |
| 12.5–16.0 | فيه المنيو، الأدراس، الفوتو | Captions + UI | UI | glass cards appearing one by one |
| 16.0–20.0 | والكليونات يكوموندو مالسيت | Captions + UI | UI | WhatsApp order notifications |
| 20.0–22.0 | — reveal — | Full screen | object | laptop + phone with the finished site |
| 22.0–27.0 | كان عندك مشروع… | Captions | — | 100/115 % zooms |
| 27.0–30.0 | Commenti SITE wala ab3athli DM | Captions | object | keyword line + 3D Instagram icon |

Mix for this example: captions 46 %, captions + UI 35 %, half 8 %, full 12 %. Captions + UI is 10 points over the
target (and half 7 under); the self-check would flag it, so move one UI moment to a half-screen scene.
