# Style 1: agency (face full screen + motion graphics)

**For:** @newwebai, the agency: offers, the referral offer, client sites, process, "why you need a site".
**Record:** your face, talking to the camera, as in C0080.
**Layout:** `full` (editor menu "📱 Style 1 · Full face").
**References:** `D:\KarimStudio\styles\style-1\References\` = Karim's own reels: C0080 referral (+ the B trial winner), karim chy "3 حاجات", min8ir.

## 1. Everything from the old style stays

The full rules are in [guides/VISUAL_GUIDE.md](../../guides/VISUAL_GUIDE.md) and `style/style.json`:
- Cairo Black captions at the chest, keyword line (blue = the offer, yellow = other).
- Hook title "كيفاش …" from frame 0, tested as 2–3 Trial Reels.
- Hook zoom 145 → 115 % with punches on the numbers.
- Whip transitions, dense SFX.
- Scene mix: captions 50 % · UI 25 % · half screen 15 % · full screen 10 %.
- CTA "Commenti SITE".

## 2. New: pro motion graphics (2026-11-02)

The style 3 motion scenes can now be used in style 1 as **full-screen cutaways**: white grid stage, clean cards, the
blue of the brand. They fill the "full screen 10 %" slot (wow moments, 1.5–2.5 s each) and make the agency look like a
product company, not a talking head.

Use them like this:

| Moment in an agency script | Scene | Example |
|---|---|---|
| The offer / the process | `vsteps` | Brief → Design → Site live → Clients |
| What's included | `vlist` | Design, Google Maps, WhatsApp button, menu, SEO (ticks one by one) |
| Who it's for | `vnetwork` | ☕ Café · 🍽️ Resto · 🏋️ Gym · 💼 Business around 🤝 |
| The agency card | `vcard` | 🌐 newwebai · "Agence · sites web avec AI" · button SITE WEB → ✓ |
| A number / a result | `vtitle` | "حتى *30%*" / "على كل client" |
| The CTA | `vtiles` | S·I·T·E typed in a comment + the DM notification |

Rules:
- At most one cutaway per 4–5 s, never in the first 1.5 s (the hook is his face + the title).
- During a cutaway the captions move to the top band (y 0.15), like the devices reveal.
- Each element appears on the word that names it (`uiItems[].at`).
- A whoosh on the way in, a pop or click on each element (SOUND_GUIDE).
- No fake numbers: counters and percents only what Karim really offers.

Add one with `add_broll` (types `vsteps`, `vlist`, `vnetwork`, `vcard`, `vtitle`, `vtiles`), the same as in style 3.
