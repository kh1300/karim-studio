// Instagram carousel slide (2026-10-20): 1080x1350 (4:5), dark navy + gold #F5C542 + blue #2F6BFF, the reels' look.
// One Still per slide; scripts/carousel.ts renders a whole deck (decks are written by the carousel agent,
// ~/.claude/skills/carousel-agent). Text is Tunisian darija in Arabic script with French/English words kept in
// Latin letters, so every block is dir="rtl" and the browser's bidi handles the mixed words.
// Markup inside any text: *word* = gold, [word] = blue pill, a line break = "\n".
// Safe zone: nothing important within 96px of the edges (the profile grid crops the cover to 3:4).
import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { FONT_AR, FONT_LAT } from "./fonts";
import { Glyph, GlossyTile } from "./Scenes";

export type SlideType = "cover" | "stake" | "point" | "list" | "compare" | "prompt" | "news" | "recap" | "cta";

export interface Slide {
  type: SlideType;
  kicker?: string;            // small chip above the title ("SITE WEB", "AI NEWS · 20/10")
  title?: string;
  body?: string;
  sub?: string;
  icon?: string;              // glyph name (website, ai, chat, maps, clock, search, check, …) or an emoji
  n?: number | string;        // point: the big number
  tip?: string;               // point/news: the "💡" box at the bottom
  items?: string[];           // list / recap
  left?: { label: string; items: string[] };   // compare: the bad side
  right?: { label: string; items: string[] };  // compare: the good side
  code?: string;              // prompt: the text to copy (LTR box)
  source?: string;            // news: "Source: OpenAI blog, 18/10/2026"
  keyword?: string;           // cta: the comment keyword
  // cover images (only when they earn the swipe, see the agent's "Cover image" rules). All real, never AI images:
  photo?: string;             // cover/cta: a real photo of Karim (file path → data: URI in scripts/carousel.ts), top 2/3
  photoPos?: string;          // object-position of the photo, default "50% 20%" (move the face into frame)
  screen?: string;            // cover: a real screenshot (Karim's own site / demo / a tool UI he captured) in a phone frame
  object?: string;            // cover: an AI-generated OBJECT/scene (robot, phone, coffee…), never a person or a logo; floats in the top 2/3
  badges?: string[];          // cover: up to 3 floating name chips over the image ("ChatGPT", "Claude"): text, no logos
  logos?: string[];           // cover: up to 3 logo files Karim supplied himself (official press kits), as glossy tiles
}

export interface SlideProps {
  slide: Slide;
  index: number;              // 1-based
  total: number;
  handle: string;             // "@newwebai"
}

export const NAVY = "#0A1124", NAVY2 = "#111C3A", GOLD = "#F5C542", BLUE = "#2F6BFF", MUTED = "rgba(255,255,255,0.72)";
const W = 1080, H = 1350, PAD = 96;
const isAr = (s: string) => /[؀-ۿ]/.test(s);

/** *gold* and [pill] markup → spans. */
const Rich: React.FC<{ text: string; pill?: number }> = ({ text, pill = 1 }) => {
  const out: React.ReactNode[] = [];
  text.split("\n").forEach((line, li) => {
    if (li) out.push(<br key={`br${li}`} />);
    line.split(/(\*[^*\s][^*]*\*|\[[^\]\s][^\]]*\])/g).forEach((part, i) => {
      if (!part) return;
      const k = `${li}-${i}`;
      if (/^\*[^*\s]/.test(part) && part.endsWith("*") && part.length > 2) out.push(<span key={k} style={{ color: GOLD }}>{part.slice(1, -1)}</span>);
      else if (/^\[[^\]\s]/.test(part) && part.endsWith("]")) out.push(
        <span key={k} dir="ltr" style={{ display: "inline-block", fontFamily: FONT_LAT, background: BLUE, color: "#fff", padding: `0 ${0.28 * pill}em 0.06em`,
          margin: "0 0.12em", borderRadius: "0.28em", lineHeight: 1.18, boxShadow: "0 0 34px rgba(47,107,255,0.6)" }}>{part.slice(1, -1)}</span>);
      else out.push(<React.Fragment key={k}>{part}</React.Fragment>);
    });
  });
  return <>{out}</>;
};

/** Font size from text length: long titles shrink, never below min. */
const fit = (text: string | undefined, max: number, min: number, perLine: number, lines: number) => {
  const n = (text ?? "").replace(/[*[\]]/g, "").length;
  if (n <= perLine * lines) return max;
  return Math.max(min, Math.round(max * Math.sqrt((perLine * lines) / n)));
};

const T: React.FC<{ text?: string; size: number; weight?: number; color?: string; align?: "center" | "right"; lh?: number; mt?: number }> =
  ({ text, size, weight = 900, color = "#fff", align = "right", lh = 1.25, mt = 0 }) => text ? (
    <div dir={isAr(text) ? "rtl" : "ltr"} style={{ fontFamily: isAr(text) ? FONT_AR : FONT_LAT, fontWeight: weight, fontSize: size, lineHeight: lh, color,
      textAlign: align === "center" ? "center" : isAr(text) ? "right" : "left", marginTop: mt, textWrap: "balance" } as React.CSSProperties}>
      <Rich text={text} />
    </div>
  ) : null;

const Chip: React.FC<{ text: string; color?: string }> = ({ text, color = GOLD }) => (
  <div dir="auto" style={{ alignSelf: "flex-end", fontFamily: isAr(text) ? FONT_AR : FONT_LAT, fontWeight: 900, fontSize: 34, letterSpacing: isAr(text) ? 0 : 2,
    color, border: `3px solid ${color}`, borderRadius: 40, padding: "6px 26px 8px" }}>{text}</div>
);

const Background: React.FC<{ variant?: number }> = ({ variant = 0 }) => (
  <>
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${NAVY2} 0%, ${NAVY} 55%, #070C1A 100%)` }} />
    {/* faint grid, the "tech" texture */}
    <AbsoluteFill style={{ opacity: 0.07, backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)", backgroundSize: "54px 54px" }} />
    <AbsoluteFill style={{ background: variant % 2
      ? "radial-gradient(70% 45% at 0% 100%, rgba(47,107,255,0.30), transparent 70%)"
      : "radial-gradient(70% 45% at 100% 0%, rgba(47,107,255,0.32), transparent 70%)" }} />
    <AbsoluteFill style={{ background: "radial-gradient(50% 30% at 50% 50%, rgba(245,197,66,0.05), transparent 70%)" }} />
  </>
);

/** Handle (top right), counter (top left), progress bar + swipe chevron. */
const Chrome: React.FC<{ index: number; total: number; handle: string }> = ({ index, total, handle }) => (
  <>
    <div style={{ position: "absolute", top: 56, right: PAD, display: "flex", alignItems: "center", gap: 14, fontFamily: FONT_LAT, fontWeight: 800, fontSize: 30, color: "#fff" }}>
      {handle}
      <div style={{ width: 16, height: 16, borderRadius: 8, background: BLUE, boxShadow: "0 0 16px rgba(47,107,255,0.9)" }} />
    </div>
    <div style={{ position: "absolute", top: 56, left: PAD, fontFamily: FONT_LAT, fontWeight: 800, fontSize: 30, color: MUTED }}>{index}/{total}</div>
    <div style={{ position: "absolute", bottom: 52, left: PAD, right: PAD, display: "flex", gap: 8 }}>
      {Array.from({ length: total }, (_, i) => (
        <div key={i} style={{ flex: 1, height: 8, borderRadius: 4, background: i < index ? GOLD : "rgba(255,255,255,0.16)" }} />
      ))}
    </div>
    {index < total && (
      <div style={{ position: "absolute", right: 30, top: H / 2 - 36, width: 72, height: 72, borderRadius: 36, background: "rgba(255,255,255,0.10)",
        display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg viewBox="0 0 24 24" width={40} height={40}><path d="m9 5 7 7-7 7" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
    )}
  </>
);

const Box: React.FC<{ children: React.ReactNode; color?: string; style?: React.CSSProperties }> = ({ children, color = BLUE, style }) => (
  <div style={{ background: "rgba(255,255,255,0.06)", border: `2px solid ${color}55`, borderRadius: 32, padding: "34px 40px", ...style }}>{children}</div>
);

const Row: React.FC<{ i: number | string; text: string; mark?: "num" | "check" | "x"; size: number }> = ({ i, text, mark = "num", size }) => (
  <div dir="rtl" style={{ display: "flex", alignItems: "center", gap: 30 }}>
    {mark === "num" ? (
      <div style={{ position: "relative", width: 84, height: 84, flexShrink: 0 }}>
        <GlossyTile glyph="" size={84} round />
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_LAT, fontWeight: 900, fontSize: 44, color: "#fff" }}>{i}</div>
      </div>
    ) : (
      <div style={{ width: 70, height: 70, borderRadius: 35, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
        background: mark === "check" ? BLUE : "rgba(255,90,90,0.18)", border: mark === "x" ? "3px solid #FF6B6B" : "none" }}>
        <Glyph name={mark} size={40} />
      </div>
    )}
    <div style={{ flex: 1 }}><T text={text} size={size} weight={700} lh={1.3} /></div>
  </div>
);

export const CarouselSlide: React.FC<SlideProps> = ({ slide: s, index, total, handle }) => {
  const body = (
    <div style={{ position: "absolute", top: 150, bottom: 110, left: PAD, right: PAD + 30, display: "flex", flexDirection: "column", justifyContent: "center", gap: 34 }}>
      {render(s)}
    </div>
  );
  return (
    <AbsoluteFill style={{ background: NAVY, overflow: "hidden" }}>
      <Background variant={index} />
      {s.photo && (s.type === "cover" || s.type === "cta") ? (
        <>
          <Img src={s.photo} style={{ position: "absolute", left: 0, top: 0, width: W, height: H * 0.68, objectFit: "cover", objectPosition: s.photoPos ?? "50% 20%" }} />
          <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(10,17,36,0.55) 0%, rgba(10,17,36,0) 16%, rgba(10,17,36,0) 34%, rgba(10,17,36,0.75) 52%, ${NAVY} 66%, ${NAVY} 100%)` }} />
          <AbsoluteFill style={{ background: "radial-gradient(60% 25% at 50% 70%, rgba(47,107,255,0.25), transparent 70%)" }} />
        </>
      ) : null}
      {s.screen && s.type === "cover" ? <Phone src={s.screen} /> : null}
      {s.object && s.type === "cover" ? (
        <Img src={s.object} style={{ position: "absolute", left: W / 2 - 400, top: 110, width: 800, height: 800, objectFit: "cover",
          WebkitMaskImage: "radial-gradient(circle at 50% 50%, #000 52%, transparent 71%)", maskImage: "radial-gradient(circle at 50% 50%, #000 52%, transparent 71%)" } as React.CSSProperties} />
      ) : null}
      {s.type === "cover" && (s.badges?.length || s.logos?.length) ? <Floaters badges={s.badges ?? []} logos={s.logos ?? []} /> : null}
      {body}
      <Chrome index={index} total={total} handle={handle} />
    </AbsoluteFill>
  );
};

/** A real screenshot inside a phone frame, tilted, in the top 2/3 of the cover. */
const Phone: React.FC<{ src: string }> = ({ src }) => {
  const w = 360, h = 720;
  return (
    <div style={{ position: "absolute", left: PAD + 50, top: 140, width: w, height: h, transform: "rotate(-7deg)", borderRadius: 64, background: "#05070d",
      padding: 16, boxShadow: "0 0 0 3px rgba(255,255,255,0.18), 0 40px 90px rgba(0,0,0,0.6), 0 0 120px rgba(47,107,255,0.45)" }}>
      <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 0%", borderRadius: 50 }} />
      <div style={{ position: "absolute", top: 30, left: w / 2 - 60, width: 120, height: 32, borderRadius: 16, background: "#05070d" }} />
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(10,17,36,0) 50%, rgba(10,17,36,0.85) 80%, ${NAVY} 96%)`, borderRadius: 64 }} />
    </div>
  );
};

/** Floating chips (tool names as text) or logo tiles Karim supplied, around the top of an image cover. */
const Floaters: React.FC<{ badges: string[]; logos: string[] }> = ({ badges, logos }) => {
  const spots = [{ left: 70, top: 190, r: -6 }, { left: 640, top: 150, r: 5 }, { left: 110, top: 560, r: 4 }];
  return (
    <>
      {logos.slice(0, 3).map((l, i) => (
        <div key={`l${i}`} style={{ position: "absolute", left: spots[i].left, top: spots[i].top, transform: `rotate(${spots[i].r}deg)`, width: 170, height: 170, borderRadius: 44,
          background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 24px 50px rgba(0,0,0,0.45), 0 0 50px rgba(47,107,255,0.35)" }}>
          <Img src={l} style={{ width: 120, height: 120, objectFit: "contain" }} />
        </div>
      ))}
      {badges.slice(0, 3 - Math.min(3, logos.length)).map((b, j) => {
        const sp = spots[logos.length + j];
        return (
          <div key={`b${j}`} dir="ltr" style={{ position: "absolute", left: sp.left, top: sp.top, transform: `rotate(${sp.r}deg)`, fontFamily: FONT_LAT, fontWeight: 900, fontSize: 46,
            color: "#fff", padding: "14px 30px 16px", borderRadius: 26, background: "rgba(10,17,36,0.72)", border: `3px solid ${BLUE}`,
            boxShadow: "0 18px 40px rgba(0,0,0,0.45), 0 0 40px rgba(47,107,255,0.5)" }}>{b}</div>
        );
      })}
    </>
  );
};

function render(s: Slide): React.ReactNode {
  switch (s.type) {
    case "cover": {
      const img = !!(s.photo || s.screen || s.object);   // image covers: the image takes the top, the hook sits in the bottom third
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: img ? 18 : 30, justifyContent: img ? "flex-end" : "center", height: "100%" }}>
          {s.kicker ? <Chip text={s.kicker} /> : null}
          {s.icon && !img && !s.logos?.length && !s.badges?.length ? <div style={{ alignSelf: "flex-end" }}><GlossyTile glyph={s.icon} size={150} /></div> : null}
          <div style={{ textShadow: img ? "0 4px 24px rgba(0,0,0,0.6)" : undefined }}>
            <T text={s.title} size={fit(s.title, img ? 112 : 128, 76, 11, img ? 2 : 3)} lh={1.15} />
          </div>
          <T text={s.sub} size={img ? 42 : 46} weight={700} color={MUTED} />
          <div dir="rtl" style={{ marginTop: img ? 6 : 30, fontFamily: FONT_AR, fontWeight: 700, fontSize: 36, color: GOLD }}>اسحب ←</div>
        </div>
      );
    }
    case "stake":
      return (
        <>
          {s.kicker ? <Chip text={s.kicker} /> : null}
          <T text={s.title} size={fit(s.title, 96, 64, 14, 4)} lh={1.3} />
          <div style={{ alignSelf: "flex-end", width: 180, height: 10, borderRadius: 5, background: GOLD }} />
          <T text={s.body} size={46} weight={700} color={MUTED} lh={1.4} />
        </>
      );
    case "point":
      return (
        <>
          <div dir="rtl" style={{ display: "flex", alignItems: "center", gap: 34 }}>
            {s.n !== undefined ? (
              <div style={{ fontFamily: FONT_LAT, fontWeight: 900, fontSize: 210, lineHeight: 0.9, color: "transparent", WebkitTextStroke: `5px ${GOLD}` }}>{s.n}</div>
            ) : null}
            {s.icon ? <GlossyTile glyph={s.icon} size={130} /> : null}
          </div>
          <T text={s.title} size={fit(s.title, 86, 60, 16, 2)} />
          <T text={s.body} size={fit(s.body, 48, 38, 30, 4)} weight={700} color={MUTED} lh={1.45} />
          {s.tip ? <Box color={GOLD}><T text={`💡 ${s.tip}`} size={40} weight={700} lh={1.4} /></Box> : null}
        </>
      );
    case "list": {
      const items = s.items ?? [];
      const size = items.length > 4 ? 42 : 48;
      return (
        <>
          {s.kicker ? <Chip text={s.kicker} /> : null}
          <T text={s.title} size={fit(s.title, 80, 58, 16, 2)} />
          <div style={{ display: "flex", flexDirection: "column", gap: items.length > 4 ? 26 : 36, marginTop: 10 }}>
            {items.map((it, i) => <Row key={i} i={i + 1} text={it} size={size} />)}
          </div>
        </>
      );
    }
    case "compare": {
      const col = (c: { label: string; items: string[] } | undefined, good: boolean) => c ? (
        <Box color={good ? BLUE : "#FF6B6B"} style={{ flex: 1, display: "flex", flexDirection: "column", gap: 24, padding: "30px 26px", background: good ? "rgba(47,107,255,0.14)" : "rgba(255,255,255,0.04)" }}>
          <T text={c.label} size={46} color={good ? "#fff" : "rgba(255,255,255,0.6)"} align="center" />
          {c.items.map((it, i) => <Row key={i} i={i} text={it} mark={good ? "check" : "x"} size={34} />)}
        </Box>
      ) : null;
      return (
        <>
          <T text={s.title} size={fit(s.title, 80, 58, 16, 2)} />
          <div dir="rtl" style={{ display: "flex", gap: 24, marginTop: 8 }}>{col(s.left, false)}{col(s.right, true)}</div>
        </>
      );
    }
    case "prompt":
      return (
        <>
          {s.kicker ? <Chip text={s.kicker} /> : null}
          <T text={s.title} size={fit(s.title, 76, 56, 16, 2)} />
          <Box style={{ background: "#050914", border: `2px solid ${BLUE}`, position: "relative", paddingTop: 70 }}>
            <div style={{ position: "absolute", top: 20, left: 30, display: "flex", gap: 10 }}>
              {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <div key={c} style={{ width: 18, height: 18, borderRadius: 9, background: c }} />)}
            </div>
            <div style={{ position: "absolute", top: 14, right: 26, fontFamily: FONT_LAT, fontWeight: 800, fontSize: 26, color: GOLD }}>COPY</div>
            <div dir={isAr(s.code ?? "") ? "rtl" : "ltr"} style={{ fontFamily: isAr(s.code ?? "") ? FONT_AR : "Consolas, 'Courier New', monospace", fontWeight: 700,
              fontSize: fit(s.code, 38, 30, 34, 7), lineHeight: 1.45, color: "#E6EDFF", whiteSpace: "pre-wrap" }}>{s.code}</div>
          </Box>
          <T text={s.body} size={40} weight={700} color={MUTED} lh={1.4} />
        </>
      );
    case "news":
      return (
        <>
          <div dir="rtl" style={{ display: "flex", alignItems: "center", gap: 24 }}>
            {s.icon ? <GlossyTile glyph={s.icon} size={110} /> : null}
            {s.kicker ? <Chip text={s.kicker} /> : null}
          </div>
          <T text={s.title} size={fit(s.title, 76, 54, 18, 2)} />
          <T text={s.body} size={fit(s.body, 44, 36, 32, 4)} weight={700} color={MUTED} lh={1.45} />
          {s.tip ? <Box color={GOLD}><T text={`علاش يهمّك؟ ${s.tip}`} size={38} weight={700} lh={1.4} /></Box> : null}
          {s.source ? <div dir="ltr" style={{ fontFamily: FONT_LAT, fontWeight: 800, fontSize: 26, color: "rgba(255,255,255,0.5)" }}>{s.source}</div> : null}
        </>
      );
    case "recap": {
      const items = s.items ?? [];
      return (
        <>
          <div dir="rtl" style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <Chip text={s.kicker ?? "SAVE 📌"} />
          </div>
          <T text={s.title} size={fit(s.title, 76, 56, 16, 2)} />
          <Box style={{ display: "flex", flexDirection: "column", gap: items.length > 5 ? 20 : 28 }}>
            {items.map((it, i) => <Row key={i} i={i} text={it} mark="check" size={items.length > 5 ? 36 : 42} />)}
          </Box>
        </>
      );
    }
    case "cta": {
      const top = !!s.photo;
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 34, justifyContent: top ? "flex-start" : "center", height: "100%", alignItems: "center" }}>
          {!top ? <GlossyTile glyph={s.icon ?? "chat"} size={150} /> : null}
          <T text={s.title} size={fit(s.title, 80, 58, 16, 2)} align="center" />
          {s.keyword ? (
            <div dir="ltr" style={{ fontFamily: FONT_LAT, fontWeight: 900, fontSize: 130, color: "#fff", background: BLUE, padding: "4px 60px 14px", borderRadius: 40,
              boxShadow: "0 0 60px rgba(47,107,255,0.75), 0 18px 40px rgba(0,0,0,0.45)" }}>{s.keyword}</div>
          ) : null}
          <T text={s.sub} size={44} weight={700} color={MUTED} align="center" lh={1.4} />
        </div>
      );
    }
  }
}
