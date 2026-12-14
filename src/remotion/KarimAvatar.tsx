// Karim's cartoon avatar (Karim asked for it on 2026-11-02, line-art look inspired by @mrcreates.ai's avatar, drawn
// from Karim's own features: short dark hair, thick brows, rectangular double-bridge glasses, short full beard +
// moustache, black polo). Hand-written vector, no image generator. mouth 0..1 opens it (talking), blink closes the eyes.
import React from "react";

export type AvatarMood = "smile" | "talk" | "wow";
export const KarimAvatar: React.FC<{ size: number; mouth?: number; blink?: boolean; mood?: AvatarMood; ring?: string; bg?: string; ink?: string }> = ({
  size, mouth = 0, blink = false, mood = "smile", ring, bg = "#FFFFFF", ink = "#0E1116",
}) => {
  const open = mood === "wow" ? 1 : Math.max(0, Math.min(1, mouth));
  const mh = 3 + open * 9;                     // mouth height
  const S = { stroke: ink, strokeWidth: 5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size * 1.1} viewBox="0 0 200 220" style={{ display: "block", overflow: "visible" }}>
      {ring ? <circle cx="100" cy="110" r="104" fill="none" stroke={ring} strokeWidth="6" /> : null}
      {/* shoulders: black polo */}
      <path d="M28,220 C32,190 62,176 100,176 C138,176 168,190 172,220 Z" fill={ink} />
      <path d="M84,178 L100,198 L116,178" fill="none" stroke={bg} strokeWidth="4" strokeLinejoin="round" />
      {/* neck */}
      <path d="M86,150 L86,180 Q100,188 114,180 L114,150 Z" fill={bg} {...S} />
      {/* ears */}
      <path d="M61,96 C47,90 46,120 62,124" fill={bg} {...S} />
      <path d="M139,96 C153,90 154,120 138,124" fill={bg} {...S} />
      {/* face */}
      <path d="M62,70 C58,106 60,131 72,150 C82,163 92,169 100,169 C108,169 118,163 128,150 C140,131 142,106 138,70 C131,52 117,44 100,44 C83,44 69,52 62,70 Z" fill={bg} {...S} />
      {/* beard (short, full) + moustache */}
      <path d="M62,112 C63,133 68,149 79,159 C88,167 95,171 100,171 C105,171 112,167 121,159 C132,149 137,133 138,112 L134,114 C132,127 128,136 121,141 C115,136 108,134 100,134 C92,134 85,136 79,141 C72,136 68,127 66,114 Z" fill={ink} />
      <path d="M83,138 C90,131 110,131 117,138 C111,136 89,136 83,138 Z" fill={ink} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
      {/* mouth (white teeth inside the beard) */}
      <path d={`M88,${143} C94,${143 + mh} 106,${143 + mh} 112,143 C106,${145 + mh * 0.2} 94,${145 + mh * 0.2} 88,143 Z`} fill={bg} stroke={bg} strokeWidth="2.5" strokeLinejoin="round" />
      {/* hair: short, a bit of volume on top, clean line */}
      <path d="M59,80 C54,52 70,30 100,28 C130,30 146,52 141,80 C138,70 133,62 125,58 C116,61 107,57 100,57 C92,57 84,61 75,58 C67,62 62,70 59,80 Z" fill={ink} />
      
      {/* brows */}
      <path d="M69,80 Q80,73 93,79" fill="none" {...S} strokeWidth={6} />
      <path d="M107,79 Q120,73 131,80" fill="none" {...S} strokeWidth={6} />
      {/* eyes */}
      {blink
        ? (<><path d="M76,99 L87,99" {...S} strokeWidth={3.5} /><path d="M113,99 L124,99" {...S} strokeWidth={3.5} /></>)
        : (<><circle cx="81.5" cy="99" r={mood === "wow" ? 4.5 : 3.8} fill={ink} /><circle cx="118.5" cy="99" r={mood === "wow" ? 4.5 : 3.8} fill={ink} />
            <circle cx="83" cy="97.5" r="1.2" fill={bg} /><circle cx="120" cy="97.5" r="1.2" fill={bg} /></>)}
      {/* glasses: rectangular, double bridge */}
      <rect x="65" y="87" width="32" height="24" rx="7" fill="none" {...S} strokeWidth={4} />
      <rect x="103" y="87" width="32" height="24" rx="7" fill="none" {...S} strokeWidth={4} />
      <path d="M97,97 Q100,94 103,97" fill="none" {...S} strokeWidth={3.5} />
      <path d="M95,88.5 L105,88.5" fill="none" {...S} strokeWidth={3} />
      <path d="M65,93 L59,91" {...S} strokeWidth={3.5} /><path d="M135,93 L141,91" {...S} strokeWidth={3.5} />
      {/* nose */}
      <path d="M101,104 Q97,117 102,119" fill="none" {...S} strokeWidth={3.5} />
    </svg>
  );
};
