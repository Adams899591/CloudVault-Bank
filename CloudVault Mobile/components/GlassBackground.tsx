import React, { ReactNode } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, LinearGradient as SvgLinearGradient, Path, Stop } from "react-native-svg";

type Props = { children?: ReactNode };

/* A glowing ring made of 3 lines (wide faint, medium, thin bright) to fake a neon glow */
function Ring({ d, gradientId }: { d: string; gradientId: string }) {
  const stroke = `url(#${gradientId})`;
  return (
    <>
      <Path d={d} stroke={stroke} strokeWidth={18} strokeOpacity={0.1} fill="none" strokeLinecap="round" />
      <Path d={d} stroke={stroke} strokeWidth={9} strokeOpacity={0.22} fill="none" strokeLinecap="round" />
      <Path d={d} stroke={stroke} strokeWidth={3} strokeOpacity={1} fill="none" strokeLinecap="round" />
    </>
  );
}

/**
 * Shared background for every screen: green, gold and blue shapes with neon rings.
 * Usage:  <GlassBackground> ...your screen... </GlassBackground>
 */
export default function GlassBackground({ children }: Props) {
  const { width: W, height: H } = useWindowDimensions();

  // p(0.5, 0.5) = point in the middle of the screen
  const p = (x: number, y: number) => `${(x * W).toFixed(1)} ${(y * H).toFixed(1)}`;

  const goldShape = `M ${p(0.5, 0)} L ${p(1, 0)} L ${p(1, 0.5)} C ${p(0.96, 0.3)}, ${p(0.78, 0.1)}, ${p(0.5, 0)} Z`;
  const goldEdge = `M ${p(1, 0.5)} C ${p(0.96, 0.3)}, ${p(0.78, 0.1)}, ${p(0.5, 0)}`;
  const blueShape = `M ${p(1, 0.46)} C ${p(0.9, 0.47)}, ${p(0.72, 0.5)}, ${p(0.6, 0.57)} C ${p(0.76, 0.62)}, ${p(0.9, 0.72)}, ${p(1, 0.86)} Z`;
  const greenShape = `M ${p(0, 0.62)} C ${p(0.2, 0.55)}, ${p(0.45, 0.7)}, ${p(0.62, 1)} L ${p(0, 1)} Z`;
  const ringLeft = `M ${p(-0.1, 0.8)} C ${p(0.1, 0.55)}, ${p(0.3, 0.62)}, ${p(0.55, 0.9)}`;
  const ringRight = `M ${p(1.1, 0.62)} C ${p(0.9, 0.7)}, ${p(0.75, 0.7)}, ${p(0.6, 0.95)}`;

  return (
    <View style={styles.root}>
      {/* Base colour */}
      <LinearGradient
        colors={["#01301a", "#03182b", "#020a1a"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Shapes and rings */}
      <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <SvgLinearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#ffd83a" />
            <Stop offset="1" stopColor="#d98a00" />
          </SvgLinearGradient>
          <SvgLinearGradient id="blue" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#2f9bff" />
            <Stop offset="1" stopColor="#0a3d9c" />
          </SvgLinearGradient>
          <SvgLinearGradient id="green" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#12a043" />
            <Stop offset="1" stopColor="#02401c" />
          </SvgLinearGradient>
          <SvgLinearGradient id="neonLeft" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#22e55a" />
            <Stop offset="1" stopColor="#d4ff1f" />
          </SvgLinearGradient>
          <SvgLinearGradient id="neonRight" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#3aa8ff" />
            <Stop offset="1" stopColor="#1456ff" />
          </SvgLinearGradient>
        </Defs>

        <Path d={greenShape} fill="url(#green)" opacity={0.9} />
        <Path d={goldShape} fill="url(#gold)" opacity={0.9} />
        <Path d={goldEdge} stroke="rgba(255,235,140,0.7)" strokeWidth={2} fill="none" />
        <Path d={blueShape} fill="url(#blue)" opacity={0.9} />

        <Ring d={ringLeft} gradientId="neonLeft" />
        <Ring d={ringRight} gradientId="neonRight" />
      </Svg>

      {/* Dark layer on top so text is easy to read */}
      <LinearGradient
        colors={["rgba(2,8,20,0.35)", "rgba(2,8,20,0.55)", "rgba(2,8,20,0.78)"]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Your screen goes here */}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#020a1a",
  },
});




