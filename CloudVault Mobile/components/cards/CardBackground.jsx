// import React from "react";
// import Svg, {
//   ClipPath,
//   Defs,
//   G,
//   LinearGradient,
//   Path,
//   RadialGradient,
//   Rect,
//   Stop,
// } from "react-native-svg";

// /*
//   The artwork of a bank card, drawn in code (viewBox 400 x 280).
//   Text, logo and brand name are NOT here: they are laid on top by BankCard.

//   theme 0: green and blue (the design)
//   theme 1: black and white, with the same green / gold / blue light
//   theme 2: gold and deep blue
// */
// export const CARD_THEMES = [
//   {
//     base: [
//       [0, "#0d7e26"],
//       [0.3, "#0a6f50"],
//       [0.6, "#0a4d58"],
//       [1, "#093e7c"],
//     ],
//     shade: 0.65,
//     sheen: 0.2,
//     sheenColor: "#35e0a8",
//     glowA: "#7dff4f", // bottom-left glow
//     glowB: "#2f8cff", // right glow
//     swoosh: [
//       [0, "#d4ff3a"],
//       [0.5, "#4cf27f"],
//       [0.82, "#c6e64a"],
//       [1, "#ffd23f"],
//     ],
//     band: "#33b5ff",
//     edge: ["#ffffff", "#7fe9ff"],
//     chip: ["#e4ddcc", "#b3ab98"],
//   },
//   {
//     base: [
//       [0, "#2b3238"],
//       [0.35, "#14181c"],
//       [0.7, "#0a0c0f"],
//       [1, "#111a22"],
//     ],
//     shade: 0.35,
//     sheen: 0.2,
//     sheenColor: "#ffffff",
//     glowA: "#5dff9a",
//     glowB: "#3b7bff",
//     swoosh: [
//       [0, "#f5f7f8"],
//       [0.45, "#7dffb0"],
//       [0.8, "#ffe27a"],
//       [1, "#ffd23f"],
//     ],
//     band: "#4aa8ff",
//     edge: ["#ffffff", "#9fb4c4"],
//     chip: ["#e8e8e8", "#a9adb0"],
//   },
//   {
//     base: [
//       [0, "#e0ac1f"],
//       [0.38, "#a96f10"],
//       [0.7, "#17356a"],
//       [1, "#0a2152"],
//     ],
//     shade: 0.45,
//     sheen: 0.22,
//     sheenColor: "#ffffff",
//     glowA: "#6dff7a",
//     glowB: "#41a8ff",
//     swoosh: [
//       [0, "#fff3b0"],
//       [0.45, "#6dffa0"],
//       [0.8, "#6fd0ff"],
//       [1, "#b7e8ff"],
//     ],
//     band: "#3aa6ff",
//     edge: ["#fff2c2", "#7fd0ff"],
//     chip: ["#f1e2b8", "#bfa66a"],
//   },
// ];

// /* the contactless waves, as arcs opening to the right */
// function waves(cx, cy, radii, deg) {
//   const a = (deg * Math.PI) / 180;
//   return radii
//     .map((r) => {
//       const x = (cx + r * Math.cos(a)).toFixed(2);
//       const yTop = (cy - r * Math.sin(a)).toFixed(2);
//       const yBot = (cy + r * Math.sin(a)).toFixed(2);
//       return `M${x},${yTop} A${r},${r} 0 0 1 ${x},${yBot}`;
//     })
//     .join(" ");
// }

// const WAVES = waves(110, 122, [7, 14, 21, 28], 40);

// export default function CardBackground({ theme = 0 }) {
//   const t = CARD_THEMES[theme % CARD_THEMES.length];
//   const id = (n) => `c${theme}_${n}`;

//   return (
//     <Svg width="100%" height="100%" viewBox="0 0 400 280" preserveAspectRatio="none">
//       <Defs>
//         <ClipPath id={id("clip")}>
//           <Rect x="0" y="0" width="400" height="280" rx="24" ry="24" />
//         </ClipPath>

//         <LinearGradient id={id("base")} x1="0" y1="0.1" x2="1" y2="0.9">
//           {t.base.map(([o, c]) => (
//             <Stop key={o} offset={o} stopColor={c} />
//           ))}
//         </LinearGradient>

//         <LinearGradient id={id("shade")} x1="0" y1="0" x2="0" y2="1">
//           <Stop offset="0.4" stopColor="#001c26" stopOpacity="0" />
//           <Stop offset="1" stopColor="#001c26" stopOpacity={t.shade} />
//         </LinearGradient>

//         <RadialGradient id={id("sheen")} cx="170" cy="20" r="210" gradientUnits="userSpaceOnUse">
//           <Stop offset="0" stopColor={t.sheenColor} stopOpacity={t.sheen} />
//           <Stop offset="1" stopColor={t.sheenColor} stopOpacity="0" />
//         </RadialGradient>

//         <RadialGradient id={id("glowA")} cx="30" cy="232" r="140" gradientUnits="userSpaceOnUse">
//           <Stop offset="0" stopColor={t.glowA} stopOpacity="0.45" />
//           <Stop offset="1" stopColor={t.glowA} stopOpacity="0" />
//         </RadialGradient>

//         <RadialGradient id={id("glowB")} cx="400" cy="150" r="170" gradientUnits="userSpaceOnUse">
//           <Stop offset="0" stopColor={t.glowB} stopOpacity="0.4" />
//           <Stop offset="1" stopColor={t.glowB} stopOpacity="0" />
//         </RadialGradient>

//         <LinearGradient id={id("swoosh")} x1="0" y1="0" x2="400" y2="0" gradientUnits="userSpaceOnUse">
//           {t.swoosh.map(([o, c]) => (
//             <Stop key={o} offset={o} stopColor={c} />
//           ))}
//         </LinearGradient>

//         <LinearGradient id={id("band")} x1="120" y1="0" x2="400" y2="0" gradientUnits="userSpaceOnUse">
//           <Stop offset="0" stopColor={t.band} stopOpacity="0" />
//           <Stop offset="0.6" stopColor={t.band} stopOpacity="0.55" />
//           <Stop offset="1" stopColor={t.band} stopOpacity="0.9" />
//         </LinearGradient>

//         <LinearGradient id={id("edge")} x1="0" y1="0" x2="1" y2="1">
//           <Stop offset="0" stopColor={t.edge[0]} stopOpacity="0.6" />
//           <Stop offset="0.5" stopColor={t.edge[0]} stopOpacity="0.12" />
//           <Stop offset="1" stopColor={t.edge[1]} stopOpacity="0.75" />
//         </LinearGradient>

//         <LinearGradient id={id("chip")} x1="0" y1="0" x2="1" y2="1">
//           <Stop offset="0" stopColor={t.chip[0]} />
//           <Stop offset="1" stopColor={t.chip[1]} />
//         </LinearGradient>
//       </Defs>

//       <G clipPath={`url(#${id("clip")})`}>
//         {/* colour */}
//         <Rect x="0" y="0" width="400" height="280" fill={`url(#${id("base")})`} />
//         <Rect x="0" y="0" width="400" height="280" fill={`url(#${id("shade")})`} />
//         <Rect x="0" y="0" width="400" height="280" fill={`url(#${id("sheen")})`} />

//         {/* soft glass sweep across the top */}
//         <Path
//           d="M0,118 C70,52 200,28 300,78 C355,106 390,150 400,190 L400,0 L0,0 Z"
//           fill="#ffffff"
//           fillOpacity="0.035"
//         />
//         <Path
//           d="M0,118 C70,52 200,28 300,78 C355,106 390,150 400,190"
//           fill="none"
//           stroke="#ffffff"
//           strokeOpacity="0.09"
//           strokeWidth="1.2"
//         />

//         <Rect x="0" y="0" width="400" height="280" fill={`url(#${id("glowA")})`} />
//         <Rect x="0" y="0" width="400" height="280" fill={`url(#${id("glowB")})`} />

//         {/* blue light band under the swoosh */}
//         <Path
//           d="M120,256 C210,252 320,208 400,138"
//           fill="none"
//           stroke={`url(#${id("band")})`}
//           strokeWidth="16"
//           strokeOpacity="0.45"
//           strokeLinecap="round"
//         />
//         <Path
//           d="M120,256 C210,252 320,208 400,138"
//           fill="none"
//           stroke={`url(#${id("band")})`}
//           strokeWidth="5"
//           strokeOpacity="0.85"
//           strokeLinecap="round"
//         />

//         {/* the neon swoosh: stacked strokes make the glow */}
//         <Path
//           d="M6,190 C26,230 96,243 172,232 C262,218 336,176 380,118 C390,104 397,90 402,70"
//           fill="none"
//           stroke={`url(#${id("swoosh")})`}
//           strokeWidth="30"
//           strokeOpacity="0.07"
//           strokeLinecap="round"
//         />
//         <Path
//           d="M6,190 C26,230 96,243 172,232 C262,218 336,176 380,118 C390,104 397,90 402,70"
//           fill="none"
//           stroke={`url(#${id("swoosh")})`}
//           strokeWidth="20"
//           strokeOpacity="0.1"
//           strokeLinecap="round"
//         />
//         <Path
//           d="M6,190 C26,230 96,243 172,232 C262,218 336,176 380,118 C390,104 397,90 402,70"
//           fill="none"
//           stroke={`url(#${id("swoosh")})`}
//           strokeWidth="10"
//           strokeOpacity="0.22"
//           strokeLinecap="round"
//         />
//         <Path
//           d="M6,190 C26,230 96,243 172,232 C262,218 336,176 380,118 C390,104 397,90 402,70"
//           fill="none"
//           stroke={`url(#${id("swoosh")})`}
//           strokeWidth="5"
//           strokeOpacity="0.75"
//           strokeLinecap="round"
//         />
//         <Path
//           d="M6,190 C26,230 96,243 172,232 C262,218 336,176 380,118 C390,104 397,90 402,70"
//           fill="none"
//           stroke="#ffffff"
//           strokeWidth="1.3"
//           strokeOpacity="0.85"
//           strokeLinecap="round"
//         />
//         {/* thin echo line above it */}
//         <Path
//           d="M14,178 C40,214 110,230 190,218 C270,206 340,166 386,104"
//           fill="none"
//           stroke={`url(#${id("swoosh")})`}
//           strokeWidth="1.2"
//           strokeOpacity="0.55"
//           strokeLinecap="round"
//         />

//         {/* chip */}
//         <Rect x="37.5" y="101" width="59.5" height="46" rx="8" fill={`url(#${id("chip")})`} />
//         <Path
//           d="M37.5,115 H56 M37.5,133 H56 M97,115 H78 M97,133 H78 M56,101 V147 M78,101 V147"
//           stroke="#6f6a5a"
//           strokeOpacity="0.55"
//           strokeWidth="1.1"
//           fill="none"
//         />
//         <Rect
//           x="56"
//           y="113"
//           width="22"
//           height="22"
//           rx="5"
//           fill={`url(#${id("chip")})`}
//           stroke="#6f6a5a"
//           strokeOpacity="0.6"
//           strokeWidth="1.1"
//         />
//         <Rect
//           x="37.5"
//           y="101"
//           width="59.5"
//           height="46"
//           rx="8"
//           fill="none"
//           stroke="#ffffff"
//           strokeOpacity="0.35"
//           strokeWidth="1"
//         />

//         {/* contactless waves */}
//         <Path
//           d={WAVES}
//           fill="none"
//           stroke="#ffffff"
//           strokeOpacity="0.88"
//           strokeWidth="2.4"
//           strokeLinecap="round"
//         /> 

//         {/* glass edge */}
//         <Rect
//           x="0.75"
//           y="0.75"
//           width="398.5"
//           height="278.5"
//           rx="23.5"
//           fill="none"
//           stroke={`url(#${id("edge")})`}
//           strokeWidth="1.8"
//         />
//       </G>
//     </Svg>
//   );
// }



import React from "react";
import Svg, {
  Circle,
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

  theme 0: green, blue and gold (the My Cards design)
  theme 1: black, with the same green / gold / blue light
  theme 2: deep emerald, with the same green / gold / blue light
*/
export const CARD_THEMES = [
  {
    base: [
      [0, "#13821e"],
      [0.26, "#177e33"],
      [0.5, "#167866"],
      [0.64, "#0e6a62"],
      [0.8, "#0a4c56"],
      [1, "#0a384f"],
    ],
    shade: 0.46,
    sheen: 0.2,
    sheenColor: "#35e0a8",
    glowA: "#7dff4f", // bottom-left glow
    glowB: "#1f8cf2", // right glow
    swoosh: [
      [0, "#d4ff3a"],
      [0.5, "#4cf27f"],
      [0.82, "#c6e64a"],
      [1, "#ffd23f"],
    ],
    band: "#33b5ff",
    edge: ["#ffffff", "#7fe9ff"],
    chip: ["#ddd9cc", "#a8a493"],
    // new in this version
    lobe: ["#7dffc0", 0.03],
    loop: { core: "#f8ffd0", mid: "#cbf53a", glow: "#62f04c", tail: "#4fe4ff" },
    gold: ["#ffd23f", "#ffb400"],
    blue: ["#2f9cf0", "#1569c0", "#0a4aa6"],
    ribbon: null,
    rim: "glow",
    rimColors: ["#6bffae", "#3fe0b8", "#3ea9ff", "#2f86e8"],
  },
  {
    base: [
      [0, "#12161a"],
      [0.4, "#161b20"],
      [0.7, "#10161a"],
      [1, "#0c1216"],
    ],
    shade: 0.25,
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
    chip: ["#e0ddd2", "#a7a698"],
    lobe: ["#d5e4ea", 0.075],
    loop: { core: "#f2fff0", mid: "#a4f58a", glow: "#4ddc5c", tail: "#4fd2ff" },
    gold: ["#ffd23f", "#e8a800"],
    blue: null,
    ribbon: ["#c0cccc", "#b6e0dc", "#c0f0dc", "#d8f4e0", "#f0ecc0"],
    rim: "gray",
    rimColors: ["#ffffff", "#ffffff", "#ffffff", "#ffffff"],
  },
  {
    base: [
      [0, "#0e5c47"],
      [0.3, "#0d4c43"],
      [0.55, "#0b3b3f"],
      [0.8, "#072a35"],
      [1, "#051c29"],
    ],
    shade: 0.3,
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
    edge: ["#d8fff0", "#7fd0ff"],
    chip: ["#e0ddd2", "#a7a698"],
    lobe: ["#7fe8d0", 0.05],
    loop: { core: "#f2fff0", mid: "#a4f58a", glow: "#4de07c", tail: "#4fe4e0" },
    gold: ["#ffd23f", "#e8a800"],
    blue: null,
    ribbon: ["#c0d4d0", "#b6e0dc", "#c0f0dc", "#d8f4e0", "#f0ecc0"],
    rim: "teal",
    rimColors: ["#d8fff0", "#d8fff0", "#d8fff0", "#d8fff0"],
  },
];

/* ---------- small drawing helpers (run once, when the file loads) ---------- */

const R = 24; // corner radius, same as BankCard (24 * s)
const f1 = (n) => Math.round(n * 10) / 10;

/* smooth curve through points (Catmull-Rom), returned as a dense list of points */
function spline(pts, per = 10) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, n - 1)];
    for (let s = 0; s < per; s++) {
      const t = s / per;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push([
        0.5 *
          (2 * p1[0] +
            (-p0[0] + p2[0]) * t +
            (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
            (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 *
          (2 * p1[1] +
            (-p0[1] + p2[1]) * t +
            (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
            (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(pts[n - 1]);
  return out;
}

const poly = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${f1(p[0])},${f1(p[1])}`).join("");

function normalAt(pts, i) {
  const a = pts[Math.max(i - 1, 0)];
  const b = pts[Math.min(i + 1, pts.length - 1)];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  return [-dy / l, dx / l];
}

/* a closed shape that follows a curve and gets thicker / thinner along it */
function ribbonPath(pts, half) {
  const left = [];
  const right = [];
  pts.forEach((p, i) => {
    const t = i / (pts.length - 1);
    const [nx, ny] = normalAt(pts, i);
    const w = half(t);
    left.push([p[0] + nx * w, p[1] + ny * w]);
    right.push([p[0] - nx * w, p[1] - ny * w]);
  });
  return poly(left) + poly(right.reverse()).replace("M", "L") + "Z";
}

/* the fine wave lines: a twisted ribbon of thin lines that all pinch together at one point */
const SPINE = spline(
  [
    [-30, 150],
    [20, 190],
    [80, 222],
    [145, 228],
    [205, 208],
    [245, 190],
    [272, 152],
    [298, 108],
    [330, 78],
    [370, 64],
    [430, 58],
  ],
  14
);

function waveLines(count) {
  const n = SPINE.length;
  let wi = 0;
  let best = 1e9;
  SPINE.forEach((p, i) => {
    const d = Math.hypot(p[0] - 214, p[1] - 205);
    if (d < best) {
      best = d;
      wi = i;
    }
  });
  const uw = wi / (n - 1);
  const A = 40;
  const B = 46;
  const groups = ["", "", ""];
  let topLine = "";
  for (let k = 0; k < count; k++) {
    const lam = (k / (count - 1)) * 1.5 - 0.5;
    const ph = uw + lam * 0.05;
    const pts = SPINE.map((p, i) => {
      const u = i / (n - 1);
      const w = u < ph ? (A * (ph - u)) / ph : (-B * (u - ph)) / (1 - ph);
      const [nx, ny] = normalAt(SPINE, i);
      return [p[0] + nx * w * lam, p[1] + ny * w * lam];
    });
    const a = Math.abs(lam - 0.2);
    groups[a < 0.3 ? 0 : a < 0.6 ? 1 : 2] += poly(pts);
    if (k === 0) topLine = poly(pts);
  }
  groups.push(topLine);
  return groups;
}
const WAVES_FINE = waveLines(40);
const SPINE_D = poly(SPINE.filter((p) => p[0] > 140 && p[0] < 400));

/* the green loop at the bottom-left, the long cyan tail, the gold arc and the bright streak */
const LOOP_PTS = spline(
  [
    [38, 192],
    [18, 205],
    [14, 223],
    [32, 237],
    [68, 244],
    [110, 241],
    [150, 230],
    [187, 216],
    [208, 208],
  ],
  10
);
const LOOP_D = poly(LOOP_PTS);
const LOOP_SHAPE = ribbonPath(LOOP_PTS, (t) => 0.2 + 2.5 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), 1.1));
const TAIL_D = poly(
  spline(
    [
      [187, 216],
      [208, 208],
      [236, 199],
      [262, 188],
    ],
    10
  )
);

const GOLD_PTS = spline(
  [
    [412, 52],
    [401, 66],
    [386, 96],
    [362, 124],
    [335, 150],
    [305, 172],
    [262, 193],
    [222, 207],
    [190, 215],
  ],
  10
);
const GOLD_D = poly(GOLD_PTS);
const GOLD_SHAPE = ribbonPath(GOLD_PTS, (t) => 0.2 + 2.0 * Math.pow(1 - t, 0.9));

/* a soft band of lighter glass just below the gold arc (black and emerald) */
const GLASS_BAND =
  poly(GOLD_PTS.filter((p) => p[0] >= 290)) +
  poly(
    GOLD_PTS.filter((p) => p[0] >= 290)
      .map((p, i, a) => {
        const [nx, ny] = normalAt(a, i);
        return [p[0] - nx * 17, p[1] - ny * 17];
      })
      .reverse()
  ).replace("M", "L") +
  "Z";

const STREAK_PTS = spline(
  [
    [205, 209],
    [230, 202],
    [252, 188],
    [270, 166],
    [284, 140],
    [297, 114],
    [310, 88],
  ],
  10
);
const STREAK_D = poly(STREAK_PTS);
const STREAK_SHAPE = ribbonPath(STREAK_PTS, (t) => 0.1 + 0.75 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.04)));

/* the blue glass band at the right (theme 0): between the gold line and a lower edge */
const BLUE_LOW = spline(
  [
    [401, 140],
    [388, 156],
    [364, 172],
    [330, 188],
    [292, 201],
    [256, 208],
    [226, 207],
  ],
  10
);
const BLUE_SHAPE =
  poly(GOLD_PTS.filter((p) => p[0] >= 226)) + poly(BLUE_LOW.slice().reverse()).replace("M", "L") + "Z";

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

/* the chip's contact lines, drawn in the chip's own 0..1 box */
const CHIP_LINES = (() => {
  const X = (u) => f1(37.5 + u * 59.5);
  const Y = (v) => f1(101 + v * 46);
  const P = (u, v) => `${X(u)},${Y(v)}`;
  return [
    `M${P(0, 0.32)}H${X(0.41)}Q${P(0.45, 0.32)} ${P(0.45, 0.27)}L${P(0.333, 0)}`,
    `M${P(0.535, 0.3)}V${Y(0.19)}L${P(0.667, 0)}`,
    `M${P(1, 0.33)}H${X(0.68)}Q${P(0.66, 0.33)} ${P(0.66, 0.36)}V${Y(0.67)}`,
    `M${P(0.66, 0.67)}H${X(1)}`,
    `M${P(0.345, 0.335)}V${Y(0.67)}`,
    `M${P(0, 0.67)}H${X(0.4)}Q${P(0.455, 0.67)} ${P(0.46, 0.71)}L${P(0.47, 0.84)}L${P(0.333, 1)}`,
    `M${P(0.56, 0.67)}H${X(0.66)}`,
    `M${P(0.56, 0.67)}Q${P(0.535, 0.67)} ${P(0.535, 0.72)}L${P(0.535, 0.84)}L${P(0.667, 1)}`,
  ].join("");
})();

/* rounded-rectangle ring (outer minus inner) used for the raised edge */
const ringPath = (o, i) => {
  const rect = (m, r) =>
    `M${m + r},${m}H${400 - m - r}A${r},${r} 0 0 1 ${400 - m},${m + r}V${280 - m - r}A${r},${r} 0 0 1 ${
      400 - m - r
    },${280 - m}H${m + r}A${r},${r} 0 0 1 ${m},${280 - m - r}V${m + r}A${r},${r} 0 0 1 ${m + r},${m}Z`;
  return rect(o, R - o) + rect(i, Math.max(R - i, 1));
};
const RING = ringPath(0, 4);

export default function CardBackground({ theme = 0 }) {
  const t = CARD_THEMES[theme % CARD_THEMES.length];
  const id = (n) => `c${theme}_${n}`;
  const url = (n) => `url(#${id(n)})`;
  const isDesign = !t.ribbon;

  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 280" preserveAspectRatio="none">
      <Defs>
        <ClipPath id={id("clip")}>
          <Rect x="0" y="0" width="400" height="280" rx={R} ry={R} />
        </ClipPath>

        <LinearGradient id={id("base")} x1="0" y1="0.08" x2="1" y2="0.55">
          {t.base.map(([o, c]) => (
            <Stop key={o} offset={o} stopColor={c} />
          ))}
        </LinearGradient>

        <LinearGradient id={id("shade")} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.12" stopColor="#00140e" stopOpacity="0" />
          <Stop offset="0.3" stopColor="#00140e" stopOpacity={t.shade * 0.25} />
          <Stop offset="0.55" stopColor="#00140e" stopOpacity={t.shade * 0.7} />
          <Stop offset="1" stopColor="#00140e" stopOpacity={t.shade} />
        </LinearGradient>

        {/* soft light on the upper middle of the glass */}
        <RadialGradient id={id("lobe")} cx="215" cy="-10" r="210" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={t.lobe[0]} stopOpacity={t.lobe[1]} />
          <Stop offset="1" stopColor={t.lobe[0]} stopOpacity="0" />
        </RadialGradient>

        {/* the card is a little domed: lighter in the middle, darker toward the edges */}
        <RadialGradient id={id("dome")} cx="200" cy="118" r="250" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#000000" stopOpacity="0" />
          <Stop offset="0.55" stopColor="#000000" stopOpacity="0" />
          <Stop offset="1" stopColor="#000000" stopOpacity={isDesign ? 0.22 : 0.3} />
        </RadialGradient>

        <RadialGradient id={id("hot")} cx="95" cy="40" r="170" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={isDesign ? 0.02 : 0.05} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </RadialGradient>

        <LinearGradient id={id("loopStroke")} gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="215" y2="0">
          <Stop offset="0" stopColor={t.loop.mid} />
          <Stop offset="0.3" stopColor={t.loop.mid} />
          <Stop offset="0.62" stopColor={t.loop.glow} />
          <Stop offset="0.9" stopColor={t.loop.tail} stopOpacity="0.35" />
          <Stop offset="1" stopColor={t.loop.tail} stopOpacity="0" />
        </LinearGradient>

        <LinearGradient id={id("loopFill")} gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="215" y2="0">
          <Stop offset="0" stopColor={t.loop.mid} />
          <Stop offset="0.35" stopColor={t.loop.core} />
          <Stop offset="0.7" stopColor={t.loop.glow} />
          <Stop offset="1" stopColor={t.loop.tail} stopOpacity="0.2" />
        </LinearGradient>

        <LinearGradient id={id("tail")} gradientUnits="userSpaceOnUse" x1="187" y1="0" x2="262" y2="0">
          <Stop offset="0" stopColor={t.loop.tail} stopOpacity="0.9" />
          <Stop offset="1" stopColor={t.loop.tail} stopOpacity="0" />
        </LinearGradient>

        <LinearGradient id={id("gold")} gradientUnits="userSpaceOnUse" x1="190" y1="215" x2="401" y2="66">
          <Stop offset="0" stopColor={t.gold[0]} stopOpacity="0" />
          <Stop offset="0.45" stopColor={t.gold[0]} stopOpacity="0.55" />
          <Stop offset="1" stopColor={t.gold[1]} stopOpacity="1" />
        </LinearGradient>

        <LinearGradient id={id("streak")} gradientUnits="userSpaceOnUse" x1="205" y1="209" x2="310" y2="88">
          <Stop offset="0" stopColor={t.loop.tail} stopOpacity="0.15" />
          <Stop offset="0.4" stopColor="#5fe9ff" stopOpacity="0.95" />
          <Stop offset="0.8" stopColor="#a8ff6a" />
          <Stop offset="1" stopColor="#f4ffd8" />
        </LinearGradient>

        <RadialGradient id={id("spark")} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <Stop offset="0.35" stopColor="#d8fff0" stopOpacity="0.45" />
          <Stop offset="1" stopColor="#9ff0ff" stopOpacity="0" />
        </RadialGradient>

        {t.ribbon && (
          <LinearGradient id={id("fine")} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="400" y2="0">
            <Stop offset="0" stopColor={t.ribbon[0]} stopOpacity="0.45" />
            <Stop offset="0.38" stopColor={t.ribbon[1]} stopOpacity="0.75" />
            <Stop offset="0.6" stopColor={t.ribbon[2]} stopOpacity="1" />
            <Stop offset="0.8" stopColor={t.ribbon[3]} stopOpacity="0.9" />
            <Stop offset="1" stopColor={t.ribbon[4]} stopOpacity="0.8" />
          </LinearGradient>
        )}

        {t.ribbon && (
          <LinearGradient id={id("haze")} gradientUnits="userSpaceOnUse" x1="120" y1="0" x2="400" y2="0">
            <Stop offset="0" stopColor="#3fdcb0" stopOpacity="0" />
            <Stop offset="0.5" stopColor="#3fdcb0" stopOpacity="1" />
            <Stop offset="1" stopColor="#7ceaa8" stopOpacity="0.6" />
          </LinearGradient>
        )}

        {t.blue && (
          <LinearGradient id={id("blue")} gradientUnits="userSpaceOnUse" x1="226" y1="205" x2="401" y2="90">
            <Stop offset="0" stopColor={t.blue[1]} stopOpacity="0" />
            <Stop offset="0.35" stopColor={t.blue[1]} stopOpacity="0.4" />
            <Stop offset="0.75" stopColor={t.blue[1]} stopOpacity="0.65" />
            <Stop offset="1" stopColor={t.blue[0]} stopOpacity="0.7" />
          </LinearGradient>
        )}

        <RadialGradient id={id("glowA")} cx="40" cy="232" r="120" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={t.glowA} stopOpacity={isDesign ? 0.2 : 0.2} />
          <Stop offset="1" stopColor={t.glowA} stopOpacity="0" />
        </RadialGradient>

        <RadialGradient id={id("glowB")} cx="385" cy="276" r="190" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={t.glowB} stopOpacity={isDesign ? 1 : 0} />
          <Stop offset="0.45" stopColor={t.glowB} stopOpacity={isDesign ? 0.42 : 0} />
          <Stop offset="1" stopColor={t.glowB} stopOpacity="0" />
        </RadialGradient>

        <LinearGradient id={id("glass")} gradientUnits="userSpaceOnUse" x1="290" y1="200" x2="401" y2="70">
          <Stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <Stop offset="1" stopColor="#ffffff" stopOpacity="0.09" />
        </LinearGradient>

        <LinearGradient id={id("rimHi")} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={t.rimColors[0]} stopOpacity={t.rim === "glow" ? 0.95 : 0.34} />
          <Stop offset="0.35" stopColor={t.rimColors[1]} stopOpacity={t.rim === "glow" ? 0.8 : 0.2} />
          <Stop offset="0.7" stopColor={t.rimColors[2]} stopOpacity={t.rim === "glow" ? 0.95 : 0.18} />
          <Stop offset="1" stopColor={t.rimColors[3]} stopOpacity={t.rim === "glow" ? 1 : 0.34} />
        </LinearGradient>

        <LinearGradient id={id("rimBody")} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
          <Stop offset="0.5" stopColor="#ffffff" stopOpacity="0.02" />
          <Stop offset="1" stopColor="#000000" stopOpacity="0.3" />
        </LinearGradient>

        <LinearGradient id={id("floor")} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={isDesign ? 0 : 0.085} />
          <Stop offset="0.6" stopColor="#ffffff" stopOpacity={isDesign ? 0 : 0.03} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </LinearGradient>

        <LinearGradient id={id("chip")} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={t.chip[0]} />
          <Stop offset="1" stopColor={t.chip[1]} />
        </LinearGradient>
      </Defs>

      <G clipPath={`url(#${id("clip")})`}>
        {/* colour */}
        <Rect x="0" y="0" width="400" height="280" fill={url("base")} />
        <Rect x="0" y="0" width="400" height="280" fill={url("lobe")} />

        {/* the big curved glass edges across the top */}
        <Path
          d="M221,-2 C196,40 150,88 96,128 C60,154 24,172 -4,186"
          fill="none"
          stroke="#ffffff"
          strokeOpacity={isDesign ? 0.14 : 0.1}
          strokeWidth="0.9"
        />
        <Path
          d="M306,-2 C292,44 262,92 226,128 C200,152 168,170 138,182"
          fill="none"
          stroke="#ffffff"
          strokeOpacity={isDesign ? 0.1 : 0.08}
          strokeWidth="0.9"
        />
        <Path
          d="M221,-2 C196,40 150,88 96,128 C60,154 24,172 -4,186 L-4,-2 Z"
          fill="#000000"
          fillOpacity={isDesign ? 0.07 : 0.1}
        />
        <Path
          d="M306,-2 C292,44 262,92 226,128 C200,152 168,170 138,182 C176,160 230,120 262,84 C290,52 306,24 322,-2 Z"
          fill="#ffffff"
          fillOpacity={isDesign ? 0.03 : 0.035}
        />

        <Rect x="0" y="0" width="400" height="280" fill={url("shade")} />
        <Rect x="0" y="0" width="400" height="280" fill={url("glowA")} />
        <Rect x="0" y="0" width="400" height="280" fill={url("glowB")} />

        {!isDesign && <Path d={GLASS_BAND} fill={url("glass")} />}

        {/* light sweep along the bottom-left (black and emerald) */}
        {!isDesign && (
          <Path d="M0,246 C46,240 100,238 150,252 C180,261 206,274 226,282 L0,282 Z" fill={url("floor")} />
        )}

        {/* blue glass band (theme 0) */}
        {t.blue && (
          <>
            <Path d={BLUE_SHAPE} fill={url("blue")} />
            <Path d={poly(BLUE_LOW)} fill="none" stroke="#bfeeff" strokeOpacity="0.5" strokeWidth="1" />
            <Path d={poly(BLUE_LOW)} fill="none" stroke="#7fd4ff" strokeOpacity="0.18" strokeWidth="5" />
            <Path
              d={poly(BLUE_LOW.map((p) => [p[0] + 4, p[1] + 5]))}
              fill="none"
              stroke="#7fd4ff"
              strokeOpacity="0.2"
              strokeWidth="0.7"
            />
          </>
        )}

        {/* fine wave lines (black and emerald) */}
        {t.ribbon && (
          <>
            <Path d={SPINE_D} fill="none" stroke={url("haze")} strokeOpacity="0.06" strokeWidth="44" strokeLinecap="round" />
            <Path d={WAVES_FINE[2]} fill="none" stroke={url("fine")} strokeOpacity="0.3" strokeWidth="0.4" />
            <Path d={WAVES_FINE[1]} fill="none" stroke={url("fine")} strokeOpacity="0.45" strokeWidth="0.4" />
            <Path d={WAVES_FINE[0]} fill="none" stroke={url("fine")} strokeOpacity="0.65" strokeWidth="0.45" />
            <Path d={WAVES_FINE[3]} fill="none" stroke="#d8f4ec" strokeOpacity="0.55" strokeWidth="0.7" />
          </>
        )}

        {/* gold arc on the right */}
        <Path d={GOLD_D} fill="none" stroke={url("gold")} strokeOpacity="0.05" strokeWidth="24" strokeLinecap="round" />
        <Path d={GOLD_D} fill="none" stroke={url("gold")} strokeOpacity="0.07" strokeWidth="17" strokeLinecap="round" />
        <Path d={GOLD_D} fill="none" stroke={url("gold")} strokeOpacity="0.12" strokeWidth="11" strokeLinecap="round" />
        <Path d={GOLD_D} fill="none" stroke={url("gold")} strokeOpacity="0.22" strokeWidth="6" strokeLinecap="round" />
        <Path d={GOLD_D} fill="none" stroke="#fff3b0" strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" />
        <Path d={GOLD_SHAPE} fill={url("gold")} />

        {/* bright streak and sparkle (black and emerald) */}
        {t.ribbon && (
          <>
            <Path d={STREAK_D} fill="none" stroke={url("streak")} strokeOpacity="0.11" strokeWidth="11" strokeLinecap="round" />
            <Path d={STREAK_D} fill="none" stroke={url("streak")} strokeOpacity="0.22" strokeWidth="5" strokeLinecap="round" />
            <Path d={STREAK_SHAPE} fill={url("streak")} />
            <Circle cx="310" cy="88" r="7" fill={url("spark")} />
            <Path d="M303,88H317M310,81V95" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="0.5" />
          </>
        )}

        {/* the loop: stacked strokes make the glow */}
        <Path d={TAIL_D} fill="none" stroke={url("tail")} strokeOpacity="0.5" strokeWidth="5" strokeLinecap="round" />
        <Path d={TAIL_D} fill="none" stroke={url("tail")} strokeWidth="1.1" strokeLinecap="round" />
        <Path d={LOOP_D} fill="none" stroke={url("loopStroke")} strokeOpacity="0.045" strokeWidth="32" strokeLinecap="round" />
        <Path d={LOOP_D} fill="none" stroke={url("loopStroke")} strokeOpacity="0.075" strokeWidth="21" strokeLinecap="round" />
        <Path d={LOOP_D} fill="none" stroke={url("loopStroke")} strokeOpacity="0.26" strokeWidth="13" strokeLinecap="round" />
        <Path d={LOOP_D} fill="none" stroke={url("loopStroke")} strokeOpacity="0.5" strokeWidth="7" strokeLinecap="round" />
        <Path d={LOOP_SHAPE} fill={url("loopFill")} />
        <Path d={LOOP_D} fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="2.2" strokeLinecap="round" />
        <Path d={LOOP_D} fill="none" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="0.9" strokeLinecap="round" />
        <Circle cx="207" cy="208.5" r="6" fill={url("spark")} />

        {/* chip */}
        <Rect x="37.5" y="101" width="59.5" height="46" rx="4.4" fill={url("chip")} />
        <Path
          d={CHIP_LINES}
          fill="none"
          stroke="#2c2f26"
          strokeOpacity="0.8"
          strokeWidth="0.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Rect
          x="37.5"
          y="101"
          width="59.5"
          height="46"
          rx="4.4"
          fill="none"
          stroke="#2c2f26"
          strokeOpacity="0.75"
          strokeWidth="0.7"
        />
        <Rect
          x="38.3"
          y="101.8"
          width="57.9"
          height="44.4"
          rx="3.8"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.28"
          strokeWidth="0.5"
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

        {/* the card is a little domed */}
        <Rect x="0" y="0" width="400" height="280" fill={url("hot")} />
        <Rect x="0" y="0" width="400" height="280" fill={url("dome")} />

        {/* raised edge: a bevelled ring, a dark outer line and a bright inner line */}
        <Path d={RING} fill={url("rimBody")} fillRule="evenodd" />
        <Rect
          x="0.4"
          y="0.4"
          width="399.2"
          height="279.2"
          rx={R - 0.4}
          fill="none"
          stroke="#000000"
          strokeOpacity={t.rim === "glow" ? 0.25 : 0.7}
          strokeWidth="0.9"
        />
        {t.rim === "glow" && (
          <>
            <Rect x="1" y="1" width="398" height="278" rx={R - 1} fill="none" stroke={url("rimHi")} strokeOpacity="0.16" strokeWidth="7" />
            <Rect x="1.2" y="1.2" width="397.6" height="277.6" rx={R - 1.2} fill="none" stroke={url("rimHi")} strokeOpacity="0.32" strokeWidth="3.2" />
          </>
        )}
        <Rect
          x={t.rim === "glow" ? 1.2 : 2.4}
          y={t.rim === "glow" ? 1.2 : 2.4}
          width={t.rim === "glow" ? 397.6 : 395.2}
          height={t.rim === "glow" ? 277.6 : 275.2}
          rx={t.rim === "glow" ? R - 1.2 : R - 2.4}
          fill="none"
          stroke={url("rimHi")}
          strokeWidth={t.rim === "glow" ? 1.4 : 1.1}
        />
      </G>
    </Svg>
  );
}