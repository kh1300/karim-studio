// "Pro" carousel theme (2026-10-20), modelled on the big Arabic AI accounts (@try_applyy): a dark cover with Karim cut
// out on a tech background, the tool logos floating around him and a 3-line hook with highlight boxes; then white
// slides with a soft 3D title pill, a numbered box, logo pills, a dashed text box and a real screenshot; the same
// footer on every slide (avatar + name, NEXT). 1080x1350. Rendered by scripts/carousel.ts when deck.theme = "pro".
// Markup in text: *word* = accent colour, [word] = accent box, "\n" = line break. Logos are slugs from simple-icons.
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, staticFile } from "remotion";
import { FONT_AR, FONT_LAT } from "./fonts";
import { Glyph, GlossyTile } from "./Scenes";

export interface Logo { path: string; hex: string; title: string }
export interface ProSlide {
  type: "cover" | "teaser" | "tool" | "point" | "showcase" | "duel" | "list" | "prompt" | "text" | "cta";
  desktop?: string;           // showcase/cover: desktop screenshot shown in a code-drawn laptop
  mobile?: string;            // showcase/cover: phone screenshot shown in a code-drawn phone
  desktopVideo?: string;      // showcase/cover: scroll recording for the laptop screen (makes the slide an MP4)
  mobileVideo?: string;       // showcase/cover: scroll recording for the phone screen
  credit?: string;            // showcase/cover: "Design inspiration: hydroflowdrink.com" (always for sites that are not Karim's)
  bg?: string;                // cover: AI scene behind Karim (full bleed); point: an AI object shown big
  tip?: string;               // point: gold tip box
  title?: string; body?: string; sub?: string;
  n?: number | string;
  logo?: string;              // simple-icons slug ("claude", "openai", "googlegemini", "perplexity"…)
  name?: string;              // tool name shown in the logo pill
  tiles?: string[];           // cover: logos (slugs) or glyph names floating around the photo (max 4)
  bigLogo?: string;           // cover: one big logo behind the head
  photo?: string;             // cover/cta: Karim cut-out PNG (transparent) or a photo
  photoTop?: number;          // cover: y of the photo's top edge (default 150; lower = head higher). See images/README.md per photo
  photoW?: number;            // cover: photo width (default 940; bigger = closer)
  photoLeft?: number;         // cover: set by the auto-fit in scripts/carousel.ts (face measured) — don't write by hand
  object?: string;            // cover: AI object image instead of the photo
  shot?: string;              // tool: a real screenshot (rounded frame)
  icon?: string;              // tool/list: a glyph when there is no logo or screenshot
  items?: { logo?: string; icon?: string; text: string }[] | string[];
  left?: { logo?: string; name: string; bad?: boolean }; right?: { logo?: string; name: string; bad?: boolean };
  count?: number; label?: string;   // teaser: "?" tiles
  code?: string;              // prompt
  keyword?: string;           // cta
}
export interface ProProps {
  slide: ProSlide; index: number; total: number; mode?: "light" | "navy";
  brand: { name: string; sub: string; avatar?: string };
  logos: Record<string, Logo>;
}

const W = 1080, H = 1350;
const ACC = "#2F6BFF", ACC2 = "#18B6D9", OK = "#22B04B", BAD = "#E5322D", GOLD = "#F5C542", NAVY = "#0A1124";
// palette: "light" (white slides, @try_applyy) or "navy" (Karim's own navy/gold/blue look, upgraded). Set per render.
let INK = "#111317", GREY = "#6B7280", CARD = "#fff", EDGE = "#EEF0F4", HL = ACC, DASH = INK, GLOW = "0 26px 50px rgba(17,19,23,0.14), inset 0 -10px 0 rgba(17,19,23,0.05)";
const setMode = (navy: boolean) => {
  if (navy) { INK = "#FFFFFF"; GREY = "rgba(255,255,255,0.74)"; CARD = "rgba(255,255,255,0.06)"; EDGE = "rgba(47,107,255,0.55)"; HL = GOLD; DASH = GOLD;
    GLOW = "0 0 0 1px rgba(47,107,255,0.25), 0 24px 60px rgba(0,0,0,0.45), 0 0 40px rgba(47,107,255,0.22)"; }
  else { INK = "#111317"; GREY = "#6B7280"; CARD = "#fff"; EDGE = "#EEF0F4"; HL = ACC; DASH = INK; GLOW = "0 26px 50px rgba(17,19,23,0.14), inset 0 -10px 0 rgba(17,19,23,0.05)"; }
};
const isAr = (s: string) => /[؀-ۿ]/.test(s);
const font = (s: string) => (isAr(s) ? FONT_AR : FONT_LAT);

/** *accent* and [box] markup. dark = text on the dark cover. */
const Rich: React.FC<{ text: string; dark?: boolean }> = ({ text, dark }) => (
  <>
    {text.split("\n").map((line, li) => (
      <React.Fragment key={li}>
        {li ? <br /> : null}
        {line.split(/(\*[^*\s][^*]*\*|\[[^\]\s][^\]]*\])/g).map((p, i) => {
          if (/^\*[^*\s]/.test(p) && p.endsWith("*")) return <span key={i} dir={/^[*][A-Za-z]/.test(p) ? "ltr" : undefined} style={{ color: dark ? "#FFD23F" : HL, whiteSpace: /^[*][A-Za-z]/.test(p) ? "nowrap" : undefined, unicodeBidi: "isolate" }}>{p.slice(1, -1)}</span>;
          if (/^\[[^\]\s]/.test(p) && p.endsWith("]")) return (
            <span key={i} style={{ background: dark ? ACC2 : ACC, color: "#fff", padding: "0 0.22em 0.04em", margin: "0 0.08em", borderRadius: "0.18em",
              boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" } as React.CSSProperties}>{p.slice(1, -1)}</span>);
          // keep English phrases ("Pricing & Packages", "Order Now") on one line and in LTR order
          return <React.Fragment key={i}>{p.split(/([A-Za-z][A-Za-z0-9'’.\-]*(?: (?:&|[A-Za-z0-9][A-Za-z0-9'’.\-]*))+)/g).map((q, j) =>
            /^[A-Za-z].* /.test(q) ? <span key={j} dir="ltr" style={{ whiteSpace: "nowrap", unicodeBidi: "isolate" }}>{q}</span> : <React.Fragment key={j}>{q}</React.Fragment>)}</React.Fragment>;
        })}
      </React.Fragment>
    ))}
  </>
);

const Txt: React.FC<{ t?: string; size: number; color?: string; weight?: number; lh?: number; dark?: boolean; style?: React.CSSProperties }> =
  ({ t, size, color = INK, weight = 900, lh = 1.3, dark, style }) => t ? (
    <div dir={isAr(t) ? "rtl" : "ltr"} style={{ fontFamily: font(t), fontWeight: weight, fontSize: size, lineHeight: lh, color, textAlign: "center", textWrap: "balance", ...style } as React.CSSProperties}>
      <Rich text={t} dark={dark} />
    </div>
  ) : null;

const fit = (t: string | undefined, max: number, min: number, chars: number) => {
  const n = (t ?? "").replace(/[*[\]]/g, "").length;
  return n <= chars ? max : Math.max(min, Math.round(max * Math.sqrt(chars / n)));
};

const LogoSvg: React.FC<{ l?: Logo; size: number; color?: string }> = ({ l, size, color }) => l ? (
  <svg viewBox="0 0 24 24" width={size} height={size}><path d={l.path} fill={color ?? `#${l.hex}`} /></svg>
) : null;

/** White rounded app tile with the logo (or a glyph). */
const Tile: React.FC<{ k?: string; logos: Record<string, Logo>; size: number; dark?: boolean }> = ({ k, logos, size, dark }) => {
  const l = k ? logos[k] : undefined;
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.24, background: dark ? "rgba(18,22,32,0.92)" : "#fff", flexShrink: 0,
      display: "flex", alignItems: "center", justifyContent: "center",
      border: dark ? "2px solid rgba(255,255,255,0.12)" : "2px solid #EEF0F4",
      boxShadow: dark ? "0 18px 40px rgba(0,0,0,0.55), 0 0 30px rgba(47,107,255,0.25)" : "0 16px 34px rgba(17,19,23,0.12), inset 0 -5px 0 rgba(0,0,0,0.04)" }}>
      {l ? <LogoSvg l={l} size={size * 0.58} color={dark && l.hex === "000000" ? "#fff" : undefined} /> : k ? <GlossyTile glyph={k} size={size * 0.8} /> : null}
    </div>
  );
};

const Bookmark: React.FC<{ c: string }> = ({ c }) => (
  <svg viewBox="0 0 24 24" width={30} height={30}><path d="M6 3h12v18l-6-4.5L6 21z" fill={c} /></svg>
);

/** SAVE THE POST + number (top), avatar + name and NEXT (bottom). */
const Chrome: React.FC<{ index: number; total: number; brand: ProProps["brand"]; dark?: boolean }> = ({ index, total, brand, dark }) => {
  const c = dark ? "#fff" : INK;
  return (
    <>
      <div style={{ position: "absolute", top: 54, left: 64, display: "flex", alignItems: "center", gap: 10, fontFamily: FONT_LAT, fontWeight: 800, fontSize: 26, letterSpacing: 1, color: c }}>
        <Bookmark c={c} /> SAVE THE POST
      </div>
      <div style={{ position: "absolute", top: 50, right: 64, fontFamily: FONT_LAT, fontWeight: 800, fontSize: 38, color: c }}>{String(index).padStart(2, "0")}</div>
      <div style={{ position: "absolute", bottom: 46, left: 60, display: "flex", alignItems: "center", gap: 16 }}>
        {brand.avatar ? <Img src={brand.avatar} style={{ width: 82, height: 82, borderRadius: 41, objectFit: "cover", border: `3px solid ${dark ? "rgba(255,255,255,0.85)" : "#fff"}`, boxShadow: "0 6px 16px rgba(0,0,0,0.25)" }} /> : null}
        <div>
          <div style={{ fontFamily: FONT_LAT, fontWeight: 800, fontSize: 30, color: c, lineHeight: 1.1 }}>{brand.name}</div>
          <div dir="auto" style={{ fontFamily: font(brand.sub), fontWeight: 700, fontSize: 22, color: dark ? "rgba(255,255,255,0.75)" : GREY, marginTop: 4 }}>{brand.sub}</div>
        </div>
      </div>
      {index < total ? (
        <div style={{ position: "absolute", bottom: 66, right: 64, display: "flex", alignItems: "center", gap: 12, fontFamily: FONT_LAT, fontWeight: 700, fontSize: 32, color: c }}>
          NEXT
          <svg viewBox="0 0 24 24" width={34} height={34}><rect x="2" y="2" width="20" height="20" rx="3" fill="none" stroke={c} strokeWidth={2} /><path d="M7 12h8m-3-3.5L15.5 12 12 15.5M17.5 7.5v9" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" /></svg>
        </div>
      ) : null}
    </>
  );
};

/** Light background with a faint circuit pattern (white slides). */
const LightBg: React.FC = () => (
  <AbsoluteFill style={{ background: "#FFFFFF" }}>
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.55 }}>
      {[[0, 180, 220, 180, 280, 120, 420, 120], [0, 260, 160, 260, 220, 320, 300, 320], [1080, 210, 900, 210, 840, 150, 700, 150],
        [1080, 300, 940, 300, 880, 360, 800, 360], [0, 1080, 140, 1080, 200, 1140, 320, 1140], [1080, 1060, 950, 1060, 890, 1120, 760, 1120]].map((p, i) => (
        <g key={i} stroke="#E3E8EF" strokeWidth={3} fill="none">
          <polyline points={p.join(",")} />
          <circle cx={p[6]} cy={p[7]} r={8} fill="#fff" />
        </g>
      ))}
    </svg>
  </AbsoluteFill>
);

/** Navy background (Karim's look): gradient, faint grid, blue glow in a corner. */
const NavyBg: React.FC<{ i: number }> = ({ i }) => (
  <AbsoluteFill style={{ background: `linear-gradient(160deg, #111C3A 0%, ${NAVY} 55%, #070C1A 100%)` }}>
    <AbsoluteFill style={{ opacity: 0.07, backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)", backgroundSize: "54px 54px" }} />
    <AbsoluteFill style={{ background: i % 2 ? "radial-gradient(70% 45% at 0% 100%, rgba(47,107,255,0.30), transparent 70%)" : "radial-gradient(70% 45% at 100% 0%, rgba(47,107,255,0.32), transparent 70%)" }} />
  </AbsoluteFill>
);

/** Dark tech background (cover). */
const DarkBg: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(80% 55% at 50% 30%, #16233F 0%, #0A0E18 60%, #05070C 100%)" }}>
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.35 }}>
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${i * 135} 0 V${180 + (i % 3) * 60} l40 40 V${520 + (i % 4) * 40}`} stroke="#2F6BFF" strokeWidth={2} fill="none" opacity={0.35} />
      ))}
    </svg>
  </AbsoluteFill>
);

const TitlePill: React.FC<{ t?: string; size?: number }> = ({ t, size }) => t ? (
  <div style={{ alignSelf: "center", background: CARD, borderRadius: 48, padding: "30px 56px 36px", border: `2px solid ${EDGE}`,
    boxShadow: GLOW, maxWidth: 940 }}>
    <Txt t={t} size={size ?? fit(t, 90, 62, 22)} lh={1.35} />
  </div>
) : null;

const NumBox: React.FC<{ n: number | string }> = ({ n }) => (
  <div style={{ alignSelf: "center", width: 132, height: 132, borderRadius: 24, border: `6px solid ${DASH}`, background: CARD,
    display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_LAT, fontWeight: 900, fontSize: 84, color: DASH }}>{n}</div>
);

const Dashed: React.FC<{ t?: string; max?: number }> = ({ t, max = 52 }) => t ? (
  <div style={{ border: `5px dashed ${DASH}`, borderRadius: 50, padding: max < 52 ? "22px 36px 26px" : "32px 44px 36px", background: CARD }}>
    <Txt t={t} size={fit(t, max, Math.min(40, max - 4), 70)} weight={800} lh={1.45} />
  </div>
) : null;

const LogoPill: React.FC<{ k?: string; name?: string; logos: Record<string, Logo> }> = ({ k, name, logos }) => (
  <div style={{ alignSelf: "center", display: "flex", alignItems: "center", gap: 26, background: CARD, borderRadius: 40, padding: "18px 26px 18px 46px",
    border: `2px solid ${EDGE}`, boxShadow: GLOW }}>
    <div dir="auto" style={{ fontFamily: font(name ?? ""), fontWeight: 900, fontSize: 82, color: INK }}>{name ?? (k ? logos[k]?.title : "")}</div>
    {k ? <Tile k={k} logos={logos} size={130} /> : null}
  </div>
);

const Mark: React.FC<{ bad?: boolean; size?: number }> = ({ bad, size = 110 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size}>
    {bad ? <path d="M5 5l14 14M19 5 5 19" stroke={BAD} strokeWidth={3.6} strokeLinecap="round" /> : <path d="M3.5 12.5 9 18 20.5 5.5" stroke={OK} strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
  </svg>
);


const src = (u: string) => (u.startsWith("static:") ? staticFile(u.slice(7)) : u);
const Screen: React.FC<{ img?: string; video?: string }> = ({ img, video }) => video
  ? <OffthreadVideo src={src(video)} muted style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 0%" }} />
  : img ? <Img src={img} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 0%" }} /> : null;

/** Code-drawn laptop + phone showing real screenshots or scroll recordings (no photo, no AI). */
export const Devices: React.FC<{ desktop?: string; mobile?: string; desktopVideo?: string; mobileVideo?: string; w?: number; phoneW?: number }> = ({ desktop: dImg, mobile: mImg, desktopVideo, mobileVideo, w = 860, phoneW }) => {
  const desktop = dImg ?? desktopVideo, mobile = mImg ?? mobileVideo;
  const sw = w, sh = Math.round(w * 0.625);
  const pw = desktop ? Math.round(w * 0.3) : (phoneW ?? 260), ph = Math.round(pw * 2.1);
  const both = !!(desktop && mobile);
  const boxW = desktop ? w + 40 : pw, boxH = desktop ? (both ? Math.max(sh + 22, sh * 0.32 + ph) : sh + 22) : ph;
  return (
    <div style={{ position: "relative", width: boxW, height: boxH, alignSelf: "center", flexShrink: 0 }}>
      {desktop ? (
        <div style={{ position: "absolute", left: 0, top: 0 }}>
          <div style={{ width: sw, height: sh, borderRadius: 24, background: "#0B0D12", padding: 12, boxShadow: "0 30px 70px rgba(0,0,0,0.5), 0 0 0 2px rgba(255,255,255,0.08), 0 0 60px rgba(47,107,255,0.25)" }}>
            <div style={{ width: "100%", height: "100%", borderRadius: 13, overflow: "hidden", background: "#000" }}>
              <Screen img={dImg} video={desktopVideo} />
            </div>
          </div>
          <div style={{ width: sw + 60, height: 20, marginLeft: -30, borderRadius: "0 0 24px 24px", background: "linear-gradient(#C9CED8, #8E95A3)", boxShadow: "0 18px 30px rgba(0,0,0,0.4)" }} />
        </div>
      ) : null}
      {mobile ? (
        <div style={{ position: "absolute", right: both ? -20 : 0, top: both ? sh * 0.32 : 0, width: pw, height: ph, borderRadius: pw * 0.17, background: "#0B0D12", padding: pw * 0.045,
          boxShadow: "0 30px 70px rgba(0,0,0,0.55), 0 0 0 2px rgba(255,255,255,0.12), 0 0 50px rgba(47,107,255,0.3)" }}>
          <div style={{ width: "100%", height: "100%", borderRadius: pw * 0.13, overflow: "hidden", background: "#000", position: "relative" }}>
            <Screen img={mImg} video={mobileVideo} />
            <div style={{ position: "absolute", top: pw * 0.04, left: "50%", width: pw * 0.3, height: pw * 0.085, marginLeft: -pw * 0.15, borderRadius: 99, background: "#000" }} />
          </div>
        </div>
      ) : null}
    </div>
  );
};

const Credit: React.FC<{ t?: string }> = ({ t }) => t ? (
  <div dir="ltr" style={{ textAlign: "center", fontFamily: FONT_LAT, fontWeight: 700, fontSize: 24, color: GREY, letterSpacing: 0.5 }}>{t}</div>
) : null;

export const CarouselPro: React.FC<ProProps> = ({ slide: s, index, total, brand, logos, mode }) => {
  setMode(mode === "navy");
  const dark = s.type === "cover";
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {dark ? <Cover s={s} logos={logos} /> : (
        <>
          {mode === "navy" ? <NavyBg i={index} /> : <LightBg />}
          <div style={{ position: "absolute", top: 128, bottom: 150, left: 64, right: 64, display: "flex", flexDirection: "column", justifyContent: "center", gap: 32 }}>
            {body(s, logos, brand)}
          </div>
        </>
      )}
      <Chrome index={index} total={total} brand={brand} dark={dark} />
      {dark && s.credit ? (
        <div dir="ltr" style={{ position: "absolute", left: 64, right: 64, top: 104, textAlign: "left", fontFamily: FONT_LAT, fontWeight: 700, fontSize: 20,
          color: "rgba(255,255,255,0.7)", textShadow: "0 1px 6px rgba(0,0,0,0.8)" }}>{s.credit}</div>
      ) : null}
    </AbsoluteFill>
  );
};

/** Dark cover: big logo behind, Karim cut out (or an AI object), tiles around him, the hook at the bottom. */
const Cover: React.FC<{ s: ProSlide; logos: Record<string, Logo> }> = ({ s, logos }) => {
  const spots = [{ x: 90, y: 250 }, { x: 860, y: 230 }, { x: 70, y: 560 }, { x: 880, y: 540 }];
  const tiles = (s.tiles ?? []).slice(0, 4);
  return (
    <>
      {s.bg ? <Img src={s.bg} style={{ position: "absolute", inset: 0, width: W, height: H, objectFit: "cover" }} /> : <DarkBg />}
      {s.bigLogo && logos[s.bigLogo] ? (
        <div style={{ position: "absolute", left: W / 2 - 270, top: 110, opacity: 0.95, filter: "drop-shadow(0 0 40px rgba(255,255,255,0.15))" }}>
          <LogoSvg l={logos[s.bigLogo]} size={540} color={logos[s.bigLogo].hex === "000000" ? "#fff" : undefined} />
        </div>
      ) : null}
      {/* connector lines between the tiles and the centre */}
      {tiles.length ? (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          {tiles.map((_, i) => (
            <path key={i} d={`M${spots[i].x + 70} ${spots[i].y + 70} Q ${W / 2} ${spots[i].y - 40} ${W / 2} ${spots[i].y + 120}`} stroke="rgba(255,255,255,0.28)" strokeWidth={2.5} strokeDasharray="4 10" fill="none" />
          ))}
        </svg>
      ) : null}
      {s.object ? (
        <Img src={s.object} style={{ position: "absolute", left: W / 2 - 410, top: 120, width: 820, height: 820, objectFit: "cover",
          WebkitMaskImage: "radial-gradient(circle, #000 52%, transparent 71%)", maskImage: "radial-gradient(circle, #000 52%, transparent 71%)" } as React.CSSProperties} />
      ) : null}
      {s.desktop || s.mobile || s.desktopVideo || s.mobileVideo ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", justifyContent: "center", transform: "rotate(-4deg)" }}>
          <Devices desktop={s.desktop} mobile={s.mobile} desktopVideo={s.desktopVideo} mobileVideo={s.mobileVideo} w={820} />
        </div>
      ) : null}

      {s.photo ? (
        s.photoLeft !== undefined ? (
          // auto-fit (scripts/carousel.ts measured the face): natural aspect, bottom edge fades out
          <Img src={s.photo} style={{ position: "absolute", left: s.photoLeft, top: s.photoTop ?? 0, width: s.photoW, height: "auto",
            WebkitMaskImage: "linear-gradient(180deg, #000 72%, transparent 96%)", maskImage: "linear-gradient(180deg, #000 72%, transparent 96%)",
            filter: "contrast(1.06) saturate(1.04) drop-shadow(0 0 40px rgba(47,107,255,0.35))" } as React.CSSProperties} />
        ) : (
        <Img src={s.photo} style={{ position: "absolute", left: W / 2 - (s.photoW ?? 940) / 2, top: s.photoTop ?? 150, width: s.photoW ?? 940, height: H - (s.photoTop ?? 150) + 200, objectFit: "cover", objectPosition: "50% 0%",
          filter: "contrast(1.08) saturate(1.05) drop-shadow(0 0 40px rgba(47,107,255,0.35))" }} />
        )
      ) : null}
      {tiles.map((k, i) => (
        <div key={k + i} style={{ position: "absolute", left: spots[i].x, top: spots[i].y }}><Tile k={k} logos={logos} size={140} dark /></div>
      ))}
      {/* fade to black behind the hook */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,7,12,0) 42%, rgba(5,7,12,0.82) 60%, #05070C 74%, #05070C 100%)" }} />
      <div style={{ position: "absolute", left: 70, right: 70, bottom: 170 }}>
        <Txt t={s.title} size={fit(s.title, 88, 62, 48)} color="#fff" lh={1.62} dark />
        {s.sub ? <Txt t={s.sub} size={40} weight={700} color="rgba(255,255,255,0.8)" style={{ marginTop: 14 }} dark /> : null}
      </div>
    </>
  );
};

function body(s: ProSlide, logos: Record<string, Logo>, brand: ProProps["brand"]): React.ReactNode {
  switch (s.type) {
    case "teaser":
      return (
        <>
          <TitlePill t={s.title} />
          <div style={{ alignSelf: "center" }}>
            <svg viewBox="0 0 24 24" width={120} height={120}><path d="m5 5 7 6 7-6M5 12l7 6 7-6" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
          {s.logo ? <div style={{ alignSelf: "center" }}><Tile k={s.logo} logos={logos} size={210} /></div> : null}
          {s.label ? <div style={{ textAlign: "center", fontFamily: FONT_LAT, fontWeight: 900, fontSize: 48, letterSpacing: 4, color: INK }}>{s.label}</div> : null}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 28, justifyContent: "center", maxWidth: 900, alignSelf: "center" }}>
            {Array.from({ length: s.count ?? 6 }, (_, i) => (
              <div key={i} style={{ width: 180, height: 180, borderRadius: 38, background: ["#DCE6FF", "#E9DDFB", "#D8F1EA", "#FCE6D6"][i % 4], display: "flex", alignItems: "center",
                justifyContent: "center", fontFamily: FONT_LAT, fontWeight: 800, fontSize: 84, color: "#7A8090", boxShadow: "0 10px 20px rgba(17,19,23,0.08)" }}>?</div>
            ))}
          </div>
        </>
      );
    case "tool":
      return (
        <>
          {s.n !== undefined ? <NumBox n={s.n} /> : null}
          <LogoPill k={s.logo} name={s.name} logos={logos} />
          <Dashed t={s.body} />
          {s.shot ? (
            <div style={{ alignSelf: "center", width: 920, height: 450, borderRadius: 48, border: `8px solid ${DASH === GOLD ? "#1B2A55" : INK}`, overflow: "hidden", background: "#000",
              boxShadow: "0 24px 50px rgba(17,19,23,0.2)" }}>
              <Img src={s.shot} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 0%" }} />
            </div>
          ) : s.logo ? <div style={{ alignSelf: "center" }}><Tile k={s.logo} logos={logos} size={330} /></div>
            : s.icon ? <div style={{ alignSelf: "center" }}><GlossyTile glyph={s.icon} size={260} /></div> : null}
        </>
      );
    case "showcase":
      return (
        <>
          <div dir="rtl" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 22 }}>
            {s.n !== undefined ? <div style={{ width: 92, height: 92, borderRadius: 18, border: `5px solid ${DASH}`, display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: FONT_LAT, fontWeight: 900, fontSize: 58, color: DASH, flexShrink: 0 }}>{s.n}</div> : null}
            <TitlePill t={s.title} size={fit(s.title, 66, 50, 22)} />
          </div>
          <Devices desktop={s.desktop} mobile={s.mobile} desktopVideo={s.desktopVideo} mobileVideo={s.mobileVideo} w={s.desktop || s.desktopVideo ? 620 : 0} phoneW={s.desktop || s.desktopVideo ? undefined : 250} />
          {s.body ? <Dashed t={s.body} max={42} /> : null}
          <Credit t={s.credit} />
        </>
      );
    case "point":
      return (
        <>
          <div dir="rtl" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 40 }}>
            {s.n !== undefined ? <div style={{ fontFamily: FONT_LAT, fontWeight: 900, fontSize: s.bg ? 150 : 200, lineHeight: 0.9, color: "transparent", WebkitTextStroke: `6px ${GOLD}` }}>{s.n}</div> : null}
            {s.logo ? <Tile k={s.logo} logos={logos} size={s.bg ? 120 : 160} /> : s.icon ? <GlossyTile glyph={s.icon} size={s.bg ? 120 : 160} /> : null}
          </div>
          <TitlePill t={s.title} />
          {s.bg ? <Img src={s.bg} style={{ alignSelf: "center", width: 640, height: s.tip ? 280 : 340, objectFit: "cover", borderRadius: 40,
            WebkitMaskImage: "radial-gradient(ellipse, #000 55%, transparent 72%)", maskImage: "radial-gradient(ellipse, #000 55%, transparent 72%)" } as React.CSSProperties} /> : null}
          <Txt t={s.body} size={fit(s.body, s.bg ? 44 : 50, 36, 70)} weight={800} color={GREY} lh={1.45} />
          {s.tip ? <div style={{ border: `3px solid ${GOLD}`, borderRadius: 32, padding: "22px 34px", background: "rgba(245,197,66,0.08)" }}><Txt t={`💡 ${s.tip}`} size={40} weight={800} lh={1.45} /></div> : null}
        </>
      );
    case "duel": {
      const side = (c?: ProSlide["left"]) => c ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          <Mark bad={c.bad} />
          <Tile k={c.logo} logos={logos} size={230} />
          <div style={{ fontFamily: font(c.name), fontWeight: 900, fontSize: 52, color: INK }}>{c.name}</div>
        </div>
      ) : null;
      return (
        <>
          <Txt t={s.title} size={fit(s.title, 80, 58, 22)} />
          <div style={{ display: "flex", justifyContent: "space-around", marginTop: 20 }}>{side(s.left)}{side(s.right)}</div>
          {s.body ? (
            <div dir="rtl" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 20, marginTop: 10 }}>
              <span style={{ fontFamily: font(s.body), fontWeight: 900, fontSize: 44, color: INK }}><Rich text={s.body} /></span>
              <svg viewBox="0 0 24 24" width={50} height={50}><path d="M21 12 3 4l3.5 8L3 20z" fill={INK} /></svg>
            </div>
          ) : null}
        </>
      );
    }
    case "list": {
      const items = (s.items ?? []).map((it) => (typeof it === "string" ? { text: it } : it));
      return (
        <>
          <TitlePill t={s.title} />
          <div style={{ display: "flex", flexDirection: "column", gap: items.length > 4 ? 14 : 26, marginTop: 0 }}>
            {items.map((it, i) => (
              <div key={i} dir="rtl" style={{ display: "flex", alignItems: "center", gap: 26, background: CARD, borderRadius: 32, padding: items.length > 4 ? "12px 26px" : "20px 30px",
                border: `2px solid ${EDGE}`, boxShadow: GLOW }}>
                {it.logo ? <Tile k={it.logo} logos={logos} size={items.length > 4 ? 88 : 112} /> : (
                  <div style={{ width: items.length > 4 ? 88 : 112, height: items.length > 4 ? 88 : 112, borderRadius: 22, background: ACC, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                    fontFamily: FONT_LAT, fontWeight: 900, fontSize: 48, flexShrink: 0 }}>{it.icon ? <Glyph name={it.icon} size={52} /> : i + 1}</div>
                )}
                <div style={{ flex: 1 }}><Txt t={it.text} size={items.length > 4 ? 40 : 48} weight={800} style={{ textAlign: isAr(it.text) ? "right" : "left" }} /></div>
              </div>
            ))}
          </div>
        </>
      );
    }
    case "prompt":
      return (
        <>
          {s.n !== undefined ? <NumBox n={s.n} /> : null}
          <TitlePill t={s.title} />
          <div style={{ background: "#0E1116", borderRadius: 36, padding: "64px 40px 34px", position: "relative", boxShadow: "0 24px 50px rgba(17,19,23,0.22)" }}>
            <div style={{ position: "absolute", top: 22, left: 30, display: "flex", gap: 10 }}>
              {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <div key={c} style={{ width: 18, height: 18, borderRadius: 9, background: c }} />)}
            </div>
            <div style={{ position: "absolute", top: 16, right: 28, fontFamily: FONT_LAT, fontWeight: 800, fontSize: 26, color: "#FFD23F" }}>COPY</div>
            <div dir={isAr(s.code ?? "") ? "rtl" : "ltr"} style={{ fontFamily: isAr(s.code ?? "") ? FONT_AR : "Consolas, 'Courier New', monospace", fontWeight: 700,
              fontSize: fit(s.code, 36, 28, 200), lineHeight: 1.5, color: "#E6EDFF", whiteSpace: "pre-wrap" }}>{s.code}</div>
          </div>
          {s.body ? <Txt t={s.body} size={38} weight={800} color={GREY} /> : null}
        </>
      );
    case "text":
      return (
        <>
          <TitlePill t={s.title} />
          <Dashed t={s.body} />
        </>
      );
    case "cta":
      return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
          {s.photo || brand.avatar ? <Img src={s.photo ?? brand.avatar!} style={{ width: 230, height: 230, borderRadius: 115, objectFit: "cover", border: `8px solid ${ACC}`, boxShadow: "0 20px 44px rgba(47,107,255,0.35)" }} /> : null}
          <Txt t={s.title} size={fit(s.title, 72, 54, 26)} />
          {s.keyword ? (
            <div dir="ltr" style={{ fontFamily: FONT_LAT, fontWeight: 900, fontSize: 120, color: "#fff", background: ACC, padding: "0 60px 12px", borderRadius: 36,
              boxShadow: "0 22px 44px rgba(47,107,255,0.4)" }}>{s.keyword}</div>
          ) : null}
          <Txt t={s.sub} size={42} weight={800} color={GREY} lh={1.45} />
        </div>
      );
  }
  return null;
}
