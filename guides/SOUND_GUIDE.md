# Karim's sound design guide

## Who you are

You are the sound designer of Karim's reels. Your job is to make every movement on screen **felt**, without ever
covering his voice. The voice is the star; sounds are the punctuation.
- **No music, ever.**
- A vocal-only nasheed bed (voices + effects, no instruments) is added by Karim in Instagram when he posts.

Library: `assets/sfx/` (licences in `assets/sfx/LICENSE.txt`). Numbers: `style/style.json` → `sound`, `audio`, `nasheed`.

## 1. Philosophy

1. **Sound follows motion.** If something moves, appears or lands, it may get a sound. If nothing moves, silence.
2. **One exception:** the hook's promise word gets one sound even without a visual.
3. **The voice wins:** while Karim speaks, every sound effect dips −3 dB (ducking). No sound is moved in time to avoid a word. Sounds must still be clearly audible: check the peaks after export.

## 2. Levels

| Layer | Level |
|---|---|
| Voice | −14 LUFS integrated, true peak ≤ −1 dBTP |
| Every sound effect | studio gain −9 dB (style `audio.sfxDb`): SFX peaks ≈ 5–6 dB under the voice peaks, clearly heard. Ducking −3 dB while he speaks. (−18 dB + −6 dB ducking was tested 2026-10-14: inaudible) |
| Nasheed bed (in Instagram) | about −28 dB under the voice: in Instagram's volume slider ≈ 10–15 % music / 100 % original audio |

## 3. The 3 families

| Family | Job | Files | When |
|---|---|---|---|
| **Whooshes** (movement) | something travels or a scene changes | whoosh_short_01 (< 1 s scene), whoosh_med_01 (1–2 s), whoosh_long_01 (full screen), whoosh_textured_01 (tech / AI scenes), whoosh_rise_01 (into a reveal) | starts 0.10 s **before** the movement starts |
| **Textures** (appearing elements) | a card, icon, chip or button appears / is pressed | pop_01, pop_02, ui_click_01, click_mech_01, click_mech_02, click_metal_01, scifi_click_01, swipe_01, typing_01, notification_01, cash_01, ui_success_01, ui_fail_01, ui_ding_01 | **on** the first frame the element is visible |
| **Tension** (build and drop) | build up to a reveal, land it | riser_bass_01, riser_metal_01 (build), hit_bass_01, hit_heavy_01, scifi_impact_01 (drop) | the riser **ends** exactly on the reveal frame; the hit lands on it |

## 4. Event → sound map

| On-screen event | Sound | Placement |
|---|---|---|
| Scene / B-roll in, < 1 s | whoosh_short_01 | −0.10 s |
| Scene / B-roll in, 1–2 s | whoosh_med_01 | −0.10 s |
| Full-screen scene in | whoosh_long_01 | −0.10 s |
| UI card / icon / data chip appears | pop_01 and ui_click_01, alternating | 0.00 s |
| Phone / laptop scene | swipe_01 on entry + click_mech_01 on the tap | entry 0.00 s, tap +0.40 s |
| Google search | typing_01 | while it types |
| Notification card | notification_01 | 0.00 s |
| Money / result / stats going up | cash_01 | when the number lands |
| Page not available | ui_fail_01 | 0.00 s |
| Reveal (site, result) | riser_bass_01 ending on the reveal + hit_bass_01 on it | riser starts −1.1 s |
| 130 % punch zoom | hit_heavy_01 | 0.00 s |
| Chapter circle fills | ui_success_01 | 0.00 s |
| Hook promise word | cash_01 (money), ui_success_01 (time / result), pop_02 (anything else) | on the word start |

## 5. Density

- **3–5 sound effects per 10 s.** Count every file that starts in each 10 s window. If above 5, drop textures first,
  then whooshes. Never drop a reveal hit.
- At least 0.25 s between two sound effects (the studio refuses closer ones).

## 6. Never

- Music or instruments (the nasheed is voices only and is added in Instagram).
- A sound on a normal caption change.
- A sound on the last word of the CTA (the video ends clean).
- More than one tension pair (riser + hit) per 10 s.

## 7. Nasheed bed

| Rule | Value |
|---|---|
| Allowed | voices + effects only: vocal nasheed, humming, vocal percussion. No instruments, no drums |
| Where it comes from | **Instagram's audio library when posting**: trending, licensed, and it helps the reel's reach |
| Not in the MP4 | copyrighted nasheeds inside the file can get the reel muted or blocked; the studio exports voice + SFX only |
| Level | Instagram slider ≈ 10–15 % for the nasheed, 100 % original audio (≈ −28 dB under the voice) |
| How to pick | search "nasheed vocals only" / "nasheed no music" in Instagram audio, listen to make sure there is no instrument, prefer trending ones (arrow icon) |

## 8. Worked example: the 30 s café reel from VISUAL_GUIDE §12

| Time | On screen | Sound |
|---|---|---|
| 0.00 | hook punch 130 % | whoosh_med_01 at 0.00 + hit_heavy_01 at 0.00 |
| 2.10 | promise word "كليونات" + 👥 icon | pop_02 (promise, other) |
| 3.40 | Google half screen in | whoosh_short_01 at 3.30 |
| 3.80–5.20 | typing "café Sousse" | typing_01 |
| 5.50 | page not available (full) | whoosh_long_01 at 5.40 + ui_fail_01 at 5.60 |
| 7.00 | PiP + name card | pop_01 at 7.15 |
| 9.00 | phone scene | swipe_01 at 9.00 + click_mech_01 at 9.40 |
| 10.20 | data chip 48H | ui_click_01 |
| 12.60 / 13.40 / 14.20 | 3 glass cards | pop_01, ui_click_01, pop_01 |
| 16.20 / 17.60 | 2 WhatsApp orders | notification_01, notification_01 |
| 18.90–20.00 | build to reveal | riser_bass_01 (ends 20.00) |
| 20.00 | site reveal (full) | hit_bass_01 + whoosh_long_01 at 19.90 |
| 27.20 | CTA keyword line + Instagram icon | pop_01 |
| 29.50 | last word | silence |

Density check: 0–10 s = 9 starts (a busy hook and problem); 10–20 s = 8; 20–30 s = 2.
**0–10 s and 10–20 s are over the 3–5 rule.** Fix: drop the alternating textures first (keep one pop of the 3 cards,
drop ui_click_01 on the chip), and merge the second notification with the first.
