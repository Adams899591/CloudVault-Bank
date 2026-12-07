import React from "react";
import Svg, {
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

/*
  The artwork of a bank card, drawn in code (viewBox 400 x 280).
  Text, logo and brand name are NOT here: they are laid on top by BankCard.

  theme 0: green and blue (the design)
  theme 1: black and white, with the same green / gold / blue light
  theme 2: gold and deep blue
*/
export const CARD_THEMES = [
  {
    base: [
      [0, "#0d7e26"],
      [0.3, "#0a6f50"],
      [0.6, "#0a4d58"],
      [1, "#093e7c"],
    ],
    shade: 0.65,
    sheen: 0.2,
    sheenColor: "#35e0a8",
    glowA: "#7dff4f", // bottom-left glow
    glowB: "#2f8cff", // right glow
    swoosh: [
      [0, "#d4ff3a"],
      [0.5, "#4cf27f"],
      [0.82, "#c6e64a"],
      [1, "#ffd23f"],
    ],
    band: "#33b5ff",
    edge: ["#ffffff", "#7fe9ff"],
    chip: ["#e4ddcc", "#b3ab98"],
  },
  {
    base: [
      [0, "#2b3238"],
      [0.35, "#14181c"],
      [0.7, "#0a0c0f"],
      [1, "#111a22"],
    ],
    shade: 0.35,
    sheen: 0.2,
    sheenColor: "#ffffff",
    glowA: "#5dff9a",
    glowB: "#3b7bff",
    swoosh: [
      [0, "#f5f7f8"],
      [0.45, "#7dffb0"],
      [0.8, "#ffe27a"],
      [1, "#ffd23f"],
    ],
    band: "#4aa8ff",
    edge: ["#ffffff", "#9fb4c4"],
    chip: ["#e8e8e8", "#a9adb0"],
  },
  {
    base: [
      [0, "#e0ac1f"],
      [0.38, "#a96f10"],
      [0.7, "#17356a"],
      [1, "#0a2152"],
    ],
    shade: 0.45,
    sheen: 0.22,
    sheenColor: "#ffffff",
    glowA: "#6dff7a",
    glowB: "#41a8ff",
    swoosh: [
      [0, "#fff3b0"],
      [0.45, "#6dffa0"],
      [0.8, "#6fd0ff"],
      [1, "#b7e8ff"],
    ],
    band: "#3aa6ff",
    edge: ["#fff2c2", "#7fd0ff"],
    chip: ["#f1e2b8", "#bfa66a"],
  },
];

/* the contactless waves, as arcs opening to the right */
function waves(cx, cy, radii, deg) {
  const a = (deg * Math.PI) / 180;
  return radii
    .map((r) => {
      const x = (cx + r * Math.cos(a)).toFixed(2);
      const yTop = (cy - r * Math.sin(a)).toFixed(2);
      const yBot = (cy + r * Math.sin(a)).toFixed(2);
      return `M${x},${yTop} A${r},${r} 0 0 1 ${x},${yBot}`;
    })
    .join(" ");
}

const WAVES = waves(110, 122, [7, 14, 21, 28], 40);

export default function CardBackground({ theme = 0 }) {
  const t = CARD_THEMES[theme % CARD_THEMES.length];
  const id = (n) => `c${theme}_${n}`;

  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 280" preserveAspectRatio="none">
      <Defs>
        <ClipPath id={id("clip")}>
          <Rect x="0" y="0" width="400" height="280" rx="24" ry="24" />
        </ClipPath>

        <LinearGradient id={id("base")} x1="0" y1="0.1" x2="1" y2="0.9">
          {t.base.map(([o, c]) => (
            <Stop key={o} offset={o} stopColor={c} />
          ))}
        </LinearGradient>

        <LinearGradient id={id("shade")} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.4" stopColor="#001c26" stopOpacity="0" />
          <Stop offset="1" stopColor="#001c26" stopOpacity={t.shade} />
        </LinearGradient>

        <RadialGradient id={id("sheen")} cx="170" cy="20" r="210" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={t.sheenColor} stopOpacity={t.sheen} />
          <Stop offset="1" stopColor={t.sheenColor} stopOpacity="0" />
        </RadialGradient>

        <RadialGradient id={id("glowA")} cx="30" cy="232" r="140" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={t.glowA} stopOpacity="0.45" />
          <Stop offset="1" stopColor={t.glowA} stopOpacity="0" />
        </RadialGradient>

        <RadialGradient id={id("glowB")} cx="400" cy="150" r="170" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={t.glowB} stopOpacity="0.4" />
          <Stop offset="1" stopColor={t.glowB} stopOpacity="0" />
        </RadialGradient>

        <LinearGradient id={id("swoosh")} x1="0" y1="0" x2="400" y2="0" gradientUnits="userSpaceOnUse">
          {t.swoosh.map(([o, c]) => (
            <Stop key={o} offset={o} stopColor={c} />
          ))}
        </LinearGradient>

        <LinearGradient id={id("band")} x1="120" y1="0" x2="400" y2="0" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={t.band} stopOpacity="0" />
          <Stop offset="0.6" stopColor={t.band} stopOpacity="0.55" />
          <Stop offset="1" stopColor={t.band} stopOpacity="0.9" />
        </LinearGradient>

        <LinearGradient id={id("edge")} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={t.edge[0]} stopOpacity="0.6" />
          <Stop offset="0.5" stopColor={t.edge[0]} stopOpacity="0.12" />
          <Stop offset="1" stopColor={t.edge[1]} stopOpacity="0.75" />
        </LinearGradient>

        <LinearGradient id={id("chip")} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={t.chip[0]} />
          <Stop offset="1" stopColor={t.chip[1]} />
        </LinearGradient>
      </Defs>

      <G clipPath={`url(#${id("clip")})`}>
        {/* colour */}
        <Rect x="0" y="0" width="400" height="280" fill={`url(#${id("base")})`} />
        <Rect x="0" y="0" width="400" height="280" fill={`url(#${id("shade")})`} />
        <Rect x="0" y="0" width="400" height="280" fill={`url(#${id("sheen")})`} />

        {/* soft glass sweep across the top */}
        <Path
          d="M0,118 C70,52 200,28 300,78 C355,106 390,150 400,190 L400,0 L0,0 Z"
          fill="#ffffff"
          fillOpacity="0.035"
        />
        <Path
          d="M0,118 C70,52 200,28 300,78 C355,106 390,150 400,190"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.09"
          strokeWidth="1.2"
        />

        <Rect x="0" y="0" width="400" height="280" fill={`url(#${id("glowA")})`} />
        <Rect x="0" y="0" width="400" height="280" fill={`url(#${id("glowB")})`} />

        {/* blue light band under the swoosh */}
        <Path
          d="M120,256 C210,252 320,208 400,138"
          fill="none"
          stroke={`url(#${id("band")})`}
          strokeWidth="16"
          strokeOpacity="0.45"
          strokeLinecap="round"
        />
        <Path
          d="M120,256 C210,252 320,208 400,138"
          fill="none"
          stroke={`url(#${id("band")})`}
          strokeWidth="5"
          strokeOpacity="0.85"
          strokeLinecap="round"
        />

        {/* the neon swoosh: stacked strokes make the glow */}
        <Path
          d="M6,190 C26,230 96,243 172,232 C262,218 336,176 380,118 C390,104 397,90 402,70"
          fill="none"
          stroke={`url(#${id("swoosh")})`}
          strokeWidth="30"
          strokeOpacity="0.07"
          strokeLinecap="round"
        />
        <Path
          d="M6,190 C26,230 96,243 172,232 C262,218 336,176 380,118 C390,104 397,90 402,70"
          fill="none"
          stroke={`url(#${id("swoosh")})`}
          strokeWidth="20"
          strokeOpacity="0.1"
          strokeLinecap="round"
        />
        <Path
          d="M6,190 C26,230 96,243 172,232 C262,218 336,176 380,118 C390,104 397,90 402,70"
          fill="none"
          stroke={`url(#${id("swoosh")})`}
          strokeWidth="10"
          strokeOpacity="0.22"
          strokeLinecap="round"
        />
        <Path
          d="M6,190 C26,230 96,243 172,232 C262,218 336,176 380,118 C390,104 397,90 402,70"
          fill="none"
          stroke={`url(#${id("swoosh")})`}
          strokeWidth="5"
          strokeOpacity="0.75"
          strokeLinecap="round"
        />
        <Path
          d="M6,190 C26,230 96,243 172,232 C262,218 336,176 380,118 C390,104 397,90 402,70"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.3"
          strokeOpacity="0.85"
          strokeLinecap="round"
        />
        {/* thin echo line above it */}
        <Path
          d="M14,178 C40,214 110,230 190,218 C270,206 340,166 386,104"
          fill="none"
          stroke={`url(#${id("swoosh")})`}
          strokeWidth="1.2"
          strokeOpacity="0.55"
          strokeLinecap="round"
        />

        {/* chip */}
        <Rect x="37.5" y="101" width="59.5" height="46" rx="8" fill={`url(#${id("chip")})`} />
        <Path
          d="M37.5,115 H56 M37.5,133 H56 M97,115 H78 M97,133 H78 M56,101 V147 M78,101 V147"
          stroke="#6f6a5a"
          strokeOpacity="0.55"
          strokeWidth="1.1"
          fill="none"
        />
        <Rect
          x="56"
          y="113"
          width="22"
          height="22"
          rx="5"
          fill={`url(#${id("chip")})`}
          stroke="#6f6a5a"
          strokeOpacity="0.6"
          strokeWidth="1.1"
        />
        <Rect
          x="37.5"
          y="101"
          width="59.5"
          height="46"
          rx="8"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.35"
          strokeWidth="1"
        />

        {/* contactless waves */}
        <Path
          d={WAVES}
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.88"
          strokeWidth="2.4"
          strokeLinecap="round"
        /> 

        {/* glass edge */}
        <Rect
          x="0.75"
          y="0.75"
          width="398.5"
          height="278.5"
          rx="23.5"
          fill="none"
          stroke={`url(#${id("edge")})`}
          strokeWidth="1.8"
        />
      </G>
    </Svg>
  );
}