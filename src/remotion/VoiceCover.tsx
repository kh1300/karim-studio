// Style 3 reel cover (voice-only reels): the grid stage, a big 2-line hook (bold ink + blue) and Karim's cartoon
// avatar. Everything important sits in the middle 3:4 so the profile grid crop keeps it. scripts/voice-cover.ts.
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { FONT_AR, FONT_SANS, FONT_SERIF } from "./fonts";
import { KarimAvatar } from "./KarimAvatar";
import { DARK, LIGHT, VoiceStage } from "./Voice";

export interface VoiceCoverProps { line1: string; line2: string; sub?: string; handle?: string; label?: string; dark?: boolean }

const isAr = (s: string) => /[؀-ۿ]/.test(s);

/** One isolated span per word (Latin runs kept together), spaces outside: mixed Arabic/Latin keeps its order. */
const Words: React.FC<{ text: string; size: number; color: string; serifLatin?: boolean }> = ({ text, size, color, serifLatin }) => {
  const raw = text.split(/\s+/).filter(Boolean);
  const rtl = isAr(text);
  const runs: string[] = [];
  raw.forEach((w) => { const last = runs[runs.length - 1]; if (rtl && !isAr(w) && last !== undefined && !isAr(last)) runs[runs.length - 1] = `${last} ${w}`; else runs.push(w); });
  return (
    <div dir={rtl ? "rtl" : "ltr"} style={{ fontSize: size, lineHeight: 1.15, color, textWrap: "balance" } as React.CSSProperties}>
      {runs.map((w, i) => (
        <React.Fragment key={i}>{i ? " " : null}<span dir={isAr(w) ? "rtl" : "ltr"} style={{ unicodeBidi: "isolate",
          fontFamily: isAr(w) ? FONT_AR : serifLatin ? FONT_SERIF : FONT_SANS, fontStyle: !isAr(w) && serifLatin ? "italic" : undefined,
          fontWeight: isAr(w) ? 900 : serifLatin ? 400 : 800, letterSpacing: isAr(w) ? 0 : -2, fontSize: !isAr(w) && serifLatin ? "1.12em" : undefined }}>{w}</span></React.Fragment>
      ))}
    </div>
  );
};

export const VoiceCover: React.FC<VoiceCoverProps> = ({ line1, line2, sub, handle = "@klifi.karim", label = "KARIM · AI & WEB", dark }) => {
  const { width, height } = useVideoConfig();
  const P = dark ? DARK : LIGHT;
  const av = width * 0.42;
  return (
    <AbsoluteFill>
      <VoiceStage dark={dark} />
      <div style={{ position: "absolute", top: height * 0.155, left: 0, right: 0, textAlign: "center", fontFamily: FONT_SANS, fontWeight: 700, fontSize: width * 0.026, letterSpacing: 6, color: P.grey }}>{label}</div>
      <div style={{ position: "absolute", top: height * 0.2, left: width * 0.07, right: width * 0.07, textAlign: "center" }}>
        <Words text={line1} size={width * 0.105} color={P.ink} />
        <Words text={line2} size={width * 0.112} color={P.blue} serifLatin />
        {sub ? <div style={{ marginTop: width * 0.03, display: "inline-block", padding: `${width * 0.012}px ${width * 0.04}px`, borderRadius: 999, background: P.soft }}>
          <Words text={sub} size={width * 0.046} color={P.blue} />
        </div> : null}
      </div>
      <div style={{ position: "absolute", left: (width - av) / 2, top: height * 0.5, width: av, height: av, borderRadius: "50%", overflow: "hidden", border: `${width * 0.006}px solid ${P.blue}`, background: P.card, boxShadow: P.shadow, display: "flex", alignItems: "flex-start", justifyContent: "center" }}>
        <div style={{ marginTop: av * 0.1 }}><KarimAvatar size={av * 0.92} mood="smile" /></div>
      </div>
      <div style={{ position: "absolute", top: height * 0.5 + av + width * 0.035, left: 0, right: 0, textAlign: "center", fontFamily: FONT_SANS, fontWeight: 700, fontSize: width * 0.036, color: P.ink }}>{handle}</div>
    </AbsoluteFill>
  );
};
