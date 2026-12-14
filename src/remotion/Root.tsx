import React from "react";
import { Composition, Still } from "remotion";
import { emptyTracks, projectDuration, type Project } from "../lib/types";
import { CarouselSlide, type SlideProps } from "./Carousel";
import { CarouselPro, type ProProps } from "./CarouselPro";
import { SiteFrame, type SiteProps } from "./SiteFrame";
import { Cover, type CoverProps } from "./Cover";
import { Main, type MainProps } from "./Main";
import { KarimAvatar, type AvatarMood } from "./KarimAvatar";
import { VoiceCover, type VoiceCoverProps } from "./VoiceCover";

const AvatarStill: React.FC<{ mood?: AvatarMood; mouth?: number; blink?: boolean }> = (p) => (
  <div style={{ width: 600, height: 600, background: "#FAFAFB", display: "flex", alignItems: "center", justifyContent: "center" }}>
    <KarimAvatar size={480} {...p} />
  </div>
);

const placeholder: Project = {
  id: "none", name: "empty", fps: 30, width: 1080, height: 1920, tracks: emptyTracks(),
  createdAt: "", updatedAt: "",
};

const SERVER = "http://localhost:8790";

type ReelProps = MainProps & { projectId?: string };

// Used by the export renderer (server/render.ts) with the full project in the props, and by Remotion Studio
// (`npx remotion studio`): there it loads a Karim Studio project from the running studio server. Leave projectId
// empty for the most recent project, or paste one (e.g. p_d5Ol1Mm4) in the Studio's props panel.
export const Root: React.FC = () => (
  <>
  <Composition
    id="Reel"
    component={Main as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{ project: placeholder, base: SERVER, style: {} as MainProps["style"], preview: false, projectId: "" } as ReelProps as unknown as Record<string, unknown>}
    calculateMetadata={async ({ props }) => {
      let p = props as unknown as ReelProps;
      if (p.project.id === "none") {
        // Remotion Studio: fetch the project, the style and the voice envelope from Karim Studio (start.bat)
        try {
          const id = p.projectId || (await (await fetch(`${SERVER}/api/projects`)).json())[0]?.id;
          if (id) {
            const [{ project }, style, voiceEnv, faces] = await Promise.all([
              fetch(`${SERVER}/api/projects/${id}`).then((r) => r.json()),
              fetch(`${SERVER}/api/style`).then((r) => r.json()).then((s) => s.json),
              fetch(`${SERVER}/api/projects/${id}/waveform`).then((r) => r.json()).catch(() => []),
              fetch(`${SERVER}/api/projects/${id}/faces`).then((r) => r.json()).catch(() => []),
            ]);
            p = { ...p, project, style, voiceEnv, faces, base: SERVER, preview: true };
          }
        } catch {
          // studio server not running: show the empty placeholder
        }
      }
      return {
        durationInFrames: Math.max(1, Math.round(projectDuration(p.project) * p.project.fps)), fps: p.project.fps,
        width: p.project.width, height: p.project.height, props: p as unknown as Record<string, unknown>,
      };
    }}
  />
  {/* Karim's cartoon avatar (style 3): npx remotion still src/remotion/index.ts Avatar out.png --props='{"mood":"talk"}' */}
  <Still id="Avatar" component={AvatarStill as unknown as React.FC<Record<string, unknown>>} width={600} height={600}
    defaultProps={{ mood: "smile", mouth: 0, blink: false } as Record<string, unknown>} />
  {/* reel cover (scripts/cover.ts renders it at scale 2 = 2160x3840) */}
  <Still id="Cover" component={Cover as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920}
    defaultProps={{ image: "", big: "3 حاجات", bigAccent: "3", line: "لازمك", pill: "SITE", sub: "لل projet متاعك", steps: 3 } as CoverProps as unknown as Record<string, unknown>} />
  {/* style 3 reel cover: grid stage + 2-line hook + cartoon avatar (scripts/voice-cover.ts, scale 2) */}
  <Still id="VoiceCover" component={VoiceCover as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920}
    defaultProps={{ line1: "كيفاش تجيب", line2: "clients أكثر", sub: "لل resto متاعك" } as VoiceCoverProps as unknown as Record<string, unknown>} />
  {/* one Instagram carousel slide, 1080x1350 (scripts/carousel.ts renders a whole deck) */}
  <Still id="Slide" component={CarouselSlide as unknown as React.FC<Record<string, unknown>>} width={1080} height={1350}
    defaultProps={{ slide: { type: "cover", kicker: "SITE WEB", title: "Page Facebook *مش* [SITE]", sub: "7 فروقات يخسروك clients" }, index: 1, total: 8, handle: "@newwebai" } as SlideProps as unknown as Record<string, unknown>} />
  {/* a "pro"/"navypro" slide with scroll videos in its devices → MP4 (duration set by scripts/carousel.ts) */}
  <Composition id="SlideProVideo" component={CarouselPro as unknown as React.FC<Record<string, unknown>>} width={1080} height={1350} fps={30} durationInFrames={180}
    defaultProps={{ slide: { type: "text", title: "video" }, index: 1, total: 2, brand: { name: "Karim Klifi", sub: "AI & Web" }, logos: {} } as ProProps as unknown as Record<string, unknown>} />
  {/* website capture: still + scroll video (scripts/sitecap.ts) */}
  <Still id="SiteShot" component={SiteFrame as unknown as React.FC<Record<string, unknown>>} width={1440} height={900}
    defaultProps={{ url: "https://example.com", vw: 1440, vh: 900 } as SiteProps as unknown as Record<string, unknown>} />
  <Composition id="SiteScroll" component={SiteFrame as unknown as React.FC<Record<string, unknown>>} width={1440} height={900} fps={30} durationInFrames={240}
    defaultProps={{ url: "https://example.com", vw: 1440, vh: 900, scrollTo: 2500 } as SiteProps as unknown as Record<string, unknown>} />
  {/* "pro" theme slide (white slides + dark cut-out cover, deck.theme = "pro") */}
  <Still id="SlidePro" component={CarouselPro as unknown as React.FC<Record<string, unknown>>} width={1080} height={1350}
    defaultProps={{ slide: { type: "text", title: "Karim Studio", body: "pro theme" }, index: 1, total: 2, brand: { name: "Karim Klifi", sub: "AI & Web" }, logos: {} } as ProProps as unknown as Record<string, unknown>} />
  </>
);
