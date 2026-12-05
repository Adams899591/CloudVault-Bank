import React from "react";
import { StyleSheet } from "react-native";
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";

export default function BalanceCardBackground({ width, height }) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 400 204"
      preserveAspectRatio="none"
      style={StyleSheet.absoluteFill}
    >
      <Defs>
        {/* base: bright green top-left -> teal -> deep navy top-right */}
        <LinearGradient id="base" x1="0" y1="0.3" x2="1" y2="0">
          <Stop offset="0" stopColor="#1a9347" />
          <Stop offset="0.3" stopColor="#0c6643" />
          <Stop offset="0.6" stopColor="#093c5c" />
          <Stop offset="1" stopColor="#06244a" />
        </LinearGradient>
        {/* darken towards the bottom so the swoosh pops */}
        <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.4" stopColor="#001a14" stopOpacity="0" />
          <Stop offset="1" stopColor="#001a14" stopOpacity="0.5" />
        </LinearGradient>
        {/* soft glass lobe on the left/top */}
        <LinearGradient id="lobe" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#7dffb8" stopOpacity="0.17" />
          <Stop offset="1" stopColor="#7dffb8" stopOpacity="0" />
        </LinearGradient>
        {/* darker band under the lobe edge (gives the big diagonal curve) */}
        <LinearGradient id="deepArc" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#02281c" stopOpacity="0" />
          <Stop offset="0.5" stopColor="#02281c" stopOpacity="0.28" />
          <Stop offset="1" stopColor="#02281c" stopOpacity="0" />
        </LinearGradient>
        {/* blue region */}
        <LinearGradient id="blueFill" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#1b86c8" stopOpacity="0" />
          <Stop offset="0.5" stopColor="#1670c0" stopOpacity="0.26" />
          <Stop offset="1" stopColor="#2088e0" stopOpacity="0.5" />
        </LinearGradient>
        <LinearGradient id="blueDepth" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#58ccff" stopOpacity="0.45" />
          <Stop offset="0.45" stopColor="#0d5fc0" stopOpacity="0" />
          <Stop offset="1" stopColor="#02183e" stopOpacity="0.7" />
        </LinearGradient>
        {/* blue edge that continues from the swoosh tail up to the top-right */}
        <LinearGradient id="blueEdge" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#bff6ff" stopOpacity="0" />
          <Stop offset="0.22" stopColor="#bff6ff" stopOpacity="0.9" />
          <Stop offset="0.45" stopColor="#5fd6ff" stopOpacity="0.9" />
          <Stop offset="1" stopColor="#58b4ff" stopOpacity="1" />
        </LinearGradient>
        <LinearGradient id="goldLine" x1="0" y1="1" x2="1" y2="0">
          <Stop offset="0" stopColor="#ffd23a" stopOpacity="0" />
          <Stop offset="0.5" stopColor="#ffd23a" stopOpacity="0.9" />
          <Stop offset="1" stopColor="#ffb800" stopOpacity="1" />
        </LinearGradient>
        {/* swoosh ribbon: yellow-green at the hook -> lime -> cyan tail */}
        <LinearGradient id="neon" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#8dff35" />
          <Stop offset="0.3" stopColor="#d9f72c" />
          <Stop offset="0.65" stopColor="#7dfbc4" />
          <Stop offset="1" stopColor="#5fe6ff" stopOpacity="0" />
        </LinearGradient>
        <LinearGradient id="bandFill" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#3ab4ff" stopOpacity="0" />
          <Stop offset="0.6" stopColor="#2a9cf0" stopOpacity="0.4" />
          <Stop offset="1" stopColor="#3aa8ff" stopOpacity="0.7" />
        </LinearGradient>
        {/* glow + tail along the full swoosh path */}
        <LinearGradient id="neonGlow" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#86ff38" />
          <Stop offset="0.2" stopColor="#d4f72c" />
          <Stop offset="0.4" stopColor="#8ffbd0" />
          <Stop offset="0.55" stopColor="#5fe6ff" />
          <Stop offset="0.8" stopColor="#3aa8ff" stopOpacity="0.8" />
          <Stop offset="1" stopColor="#3a9aff" stopOpacity="0.5" />
        </LinearGradient>
        <LinearGradient id="border" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="400" y2="204">
          <Stop offset="0" stopColor="#6bffae" />
          <Stop offset="0.35" stopColor="#3fe0b8" stopOpacity="0.9" />
          <Stop offset="0.7" stopColor="#3ea9ff" />
          <Stop offset="1" stopColor="#2f86e8" />
        </LinearGradient>
        <LinearGradient id="topSheen" gradientUnits="userSpaceOnUse" x1="14" y1="0" x2="260" y2="0">
          <Stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
          <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </LinearGradient>
        <ClipPath id="cardClip">
          <Rect x="1" y="1" width="398" height="202" rx="22" />
        </ClipPath>
      </Defs>

      <G clipPath="url(#cardClip)">
        <Rect width="400" height="204" fill="url(#base)" />
        <Path d="M0 0H232C196 48 100 98 0 154Z" fill="url(#lobe)" />
        <Path d="M0 154C100 98 196 48 232 0H318C282 72 190 132 104 204H0Z" fill="url(#deepArc)" />
        <Rect width="400" height="204" fill="url(#shade)" />

        {/* blue region */}
        <Path d="M96 204C146 186 204 162 252 142C316 118 366 90 400 40V204Z" fill="url(#blueFill)" />
        <Path d="M96 204C146 186 204 162 252 142C316 118 366 90 400 40V204Z" fill="url(#blueDepth)" />

        {/* bright blue band above the tail */}
        <Path d="M212 150C258 128 330 110 394 44C374 90 332 116 296 130C262 142 232 148 212 150Z" fill="url(#bandFill)" />

        {/* gold line (above the blue edge, fades to the lower-left) */}
        <Path d="M262 138C320 118 372 84 398 36" stroke="url(#goldLine)" strokeOpacity="0.32" strokeWidth="6" fill="none" />
        <Path d="M262 138C320 118 372 84 398 36" stroke="url(#goldLine)" strokeWidth="1.8" fill="none" strokeLinecap="round" />

        {/* fine light streaks following the curve */}
        <Path d="M70 197C150 196 266 170 380 116" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="0.9" fill="none" />
        <Path d="M104 202C190 198 304 168 392 112" stroke="#ffffff" strokeOpacity="0.17" strokeWidth="0.9" fill="none" />
        <Path d="M120 204C204 198 316 168 396 112" stroke="#9fd8ff" strokeOpacity="0.2" strokeWidth="0.8" fill="none" />

        {/* swoosh glow (hook -> long cyan/blue tail) */}
        <Path d="M34 141C14 150 14 177 62 182C116 187 172 171 212 150C258 128 330 110 394 44" stroke="url(#neonGlow)" strokeOpacity="0.05" strokeWidth="24" fill="none" strokeLinecap="round" />
        <Path d="M34 141C14 150 14 177 62 182C116 187 172 171 212 150C258 128 330 110 394 44" stroke="url(#neonGlow)" strokeOpacity="0.08" strokeWidth="16" fill="none" strokeLinecap="round" />
        <Path d="M34 141C14 150 14 177 62 182C116 187 172 171 212 150C258 128 330 110 394 44" stroke="url(#neonGlow)" strokeOpacity="0.14" strokeWidth="10" fill="none" strokeLinecap="round" />
        <Path d="M34 141C14 150 14 177 62 182C116 187 172 171 212 150C258 128 330 110 394 44" stroke="url(#neonGlow)" strokeOpacity="0.28" strokeWidth="5" fill="none" strokeLinecap="round" />

        <Path d="M40 168C60 182 100 184 140 176" stroke="#d4f72c" strokeOpacity="0.1" strokeWidth="14" fill="none" strokeLinecap="round" />
        {/* tail core: thin bright cyan line running up to the top-right */}
        <Path d="M150 168C176 160 196 155 212 150C258 128 330 110 394 44" stroke="url(#blueEdge)" strokeOpacity="0.2" strokeWidth="8" fill="none" strokeLinecap="round" />
        <Path d="M188 156C200 152 206 151 214 149C260 127 332 110 396 44" stroke="url(#blueEdge)" strokeWidth="1.4" fill="none" strokeLinecap="round" />

        {/* tapered neon ribbon */}
        <Path d="M35 138C15 148 13 178 62 183C120 188 178 172 222 148C180 166 122 177 66 178C34 175 24 156 35 138Z" fill="url(#neon)" />
        <Path d="M34 141C14 150 14 177 62 182C116 187 172 171 212 150" stroke="#f4ffc8" strokeOpacity="0.8" strokeWidth="1" fill="none" strokeLinecap="round" />

        {/* glass sheen along the top edge */}
        <Path d="M22 2.5H260" stroke="url(#topSheen)" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      </G>

      <Rect x="5" y="5" width="390" height="194" rx="18" fill="none" stroke="#ffffff" strokeOpacity="0.07" strokeWidth="1" />
      <Rect x="1" y="1" width="398" height="202" rx="22" fill="none" stroke="url(#border)" strokeOpacity="0.2" strokeWidth="5" />
      <Rect x="1" y="1" width="398" height="202" rx="22" fill="none" stroke="url(#border)" strokeWidth="1.4" />
    </Svg>
  );
}