# The 3 prompts (from the "EDITOR" workflow, adapted to Karim Studio)

Paste them in Claude Code (desktop app, Code tab, folder `karim-studio`). Replace what is in [brackets].

## Prompt 01: check the tools

```
Check that the 5 editing tools work in karim-studio and tell me what's missing, without installing anything yet:
Remotion (package.json), FFmpeg (node_modules/ffmpeg-static), Whisper (server/.venv faster-whisper),
yt-dlp (server/.venv/Scripts/yt-dlp.exe), HyperFrames (npm "hyperframes"). For each missing one tell me the size
and where it comes from, and wait for my OK.
```

## Prompt 02: learn my taste (redo a style with new references)

```
Learn my taste for style [1 / 2 / 3].
Download these [3 to 5] reels into D:\KarimStudio\styles\style-[N]\References with yt-dlp (+ their caption):
[link 1]
[link 2]
[link 3]
Study them: pacing (cuts per second, words per second), captions (font, size, place, colours, keywords),
colour and backgrounds, motion (zooms, transitions, how each element enters), layout, sound, hook, CTA.
Make it inspired by them, not a copy. Keep my face, my voice, my brand and my rules
(no music, real photos only, honest numbers, no real business names).
Update styles/style[N]/STYLE.md and tell me in 5 lines what changes in my edits.
```

## Prompt 03: edit a recording

```
Edit the new recording in D:\KarimStudio\styles\style-[N]\Raw Footage\[file] in style [N].
Account: [@klifi.karim / @newwebai]. Keyword for the comments: [SITE / …].
(Style 3: it's voice only, run scripts/voice2video.ts first.)
Read styles/style[N]/STYLE.md, cut the dead air and the breaths, fix the darija captions,
add the scenes and the sound effects (NO music), show me the plan page before building,
then export into style-[N]\Exports with the cover and the caption.
```

## Feedback: plain words

- "make the hook bigger"
- "the blur starts too early, start it on café"
- "louder SFX on the money"
- "this scene stays too long, cut it to 1.5 s"

Claude changes the project, re-exports, and adds the rule to the style's STYLE.md if it's a new taste rule.
