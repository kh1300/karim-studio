import { Player, type PlayerRef } from "@remotion/player";
import { forwardRef, memo, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import { BASE } from "../lib/api";
import { projectDuration } from "../lib/types";
import { Main, type MainProps } from "../remotion/Main";
import { useStudio } from "../state";

export interface PlayerHandle { seek: (frame: number) => void; toggle: () => void; isPlaying: () => boolean }

/** Live 9:16 preview of project.json. Re-renders only when the project or style changes, never per frame. */
export const PlayerView = memo(forwardRef<PlayerHandle>(function PlayerView(_, ref) {
  const project = useStudio((s) => s.project)!;
  const style = useStudio((s) => s.style) as MainProps["style"] | null;
  const player = useRef<PlayerRef>(null);
  const duration = Math.max(1, Math.round(projectDuration(project) * project.fps));
  const waveform = useStudio((s) => s.waveform);
  const faces = useStudio((s) => s.faces);
  const inputProps = useMemo(() => ({ project, base: BASE, style: style!, preview: true, voiceEnv: waveform, faces }), [project, style, waveform, faces]);

  useImperativeHandle(ref, () => ({
    seek: (f) => player.current?.seekTo(Math.max(0, Math.min(duration - 1, Math.round(f)))),
    toggle: () => player.current?.toggle(),
    isPlaying: () => player.current?.isPlaying() ?? false,
  }), [duration]);

  // Tell the timeline where the playhead is: at most ~8 times a second while playing (keeps playback smooth),
  // immediately on a seek or pause.
  useEffect(() => {
    const p = player.current;
    if (!p) return;
    let last = 0;
    const push = (f: number) => useStudio.getState().setFrame(f);
    const onFrame = (e: { detail: { frame: number } }) => {
      const now = performance.now();
      if (now - last > 120) { last = now; push(e.detail.frame); }
    };
    const onSeek = (e: { detail: { frame: number } }) => push(e.detail.frame);
    const onPause = () => push(p.getCurrentFrame());
    p.addEventListener("frameupdate", onFrame);
    p.addEventListener("seeked", onSeek);
    p.addEventListener("pause", onPause);
    return () => {
      p.removeEventListener("frameupdate", onFrame);
      p.removeEventListener("seeked", onSeek);
      p.removeEventListener("pause", onPause);
    };
  }, []);

  if (!style) return null;
  return (
    <Player
      ref={player}
      component={Main}
      inputProps={inputProps}
      durationInFrames={duration}
      compositionWidth={project.width}
      compositionHeight={project.height}
      fps={project.fps}
      controls
      clickToPlay
      spaceKeyToPlayOrPause={false}
      acknowledgeRemotionLicense
      allowFullscreen={false}
      style={{ height: "100%", aspectRatio: "9 / 16", maxWidth: "100%", borderRadius: 12, overflow: "hidden", background: "#000" }}
    />
  );
}));
