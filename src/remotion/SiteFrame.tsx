// Website capture (2026-10-20): a live site in an iframe at a real device size, for carousel screenshots and
// scroll recordings. scripts/sitecap.ts renders it. Only sites whose headers allow framing work (check with curl -I).
// Real sites of other companies are shown as credited "design inspiration", never as newwebai work.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

export interface SiteProps {
  url: string;
  vw: number;            // CSS viewport width (1440 desktop, 390 phone)
  vh: number;            // CSS viewport height
  scroll?: number;       // still: px scrolled (the iframe is made taller and moved up)
  scrollTo?: number;     // video: px scrolled at the end
  waitMs?: number;       // time for the site's intro animations before the capture
}

export const SiteFrame: React.FC<SiteProps> = ({ url, vw, vh, scroll = 0, scrollTo = 0, waitMs = 4000 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const [handle] = useState(() => delayRender("site intro animations", { timeoutInMilliseconds: waitMs + 60000 }));
  useEffect(() => { const t = setTimeout(() => continueRender(handle), waitMs); return () => clearTimeout(t); }, [handle, waitMs]);
  const y = scrollTo > 0
    ? interpolate(frame, [0, durationInFrames - 1], [0, scrollTo], { extrapolateRight: "clamp", easing: (t) => t * t * (3 - 2 * t) })
    : scroll;
  const tall = vh + Math.max(scroll, scrollTo);
  return (
    <AbsoluteFill style={{ background: "#fff", overflow: "hidden" }}>
      {/* plain iframe: heavy sites never fire "load" in time, so we only wait waitMs */}
      <iframe src={url} style={{ position: "absolute", left: 0, top: 0, width: vw, height: tall, border: 0, transform: `translateY(${-y}px)` }} />
    </AbsoluteFill>
  );
};
