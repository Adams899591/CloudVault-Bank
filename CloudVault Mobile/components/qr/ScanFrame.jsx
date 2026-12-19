import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

const GREEN = "#34e6a0";

/* Four green corner brackets. Place it over a square or a camera. */
export function Corners({ size = 28, thickness = 4, radius = 14, color = GREEN, inset = 0 }) {
  const edge = { position: "absolute", width: size, height: size, borderColor: color };

  return (
    <View pointerEvents="none" style={{ position: "absolute", top: inset, left: inset, right: inset, bottom: inset }}>
      <View style={[edge, { top: 0, left: 0, borderTopWidth: thickness, borderLeftWidth: thickness, borderTopLeftRadius: radius }]} />
      <View style={[edge, { top: 0, right: 0, borderTopWidth: thickness, borderRightWidth: thickness, borderTopRightRadius: radius }]} />
      <View style={[edge, { bottom: 0, left: 0, borderBottomWidth: thickness, borderLeftWidth: thickness, borderBottomLeftRadius: radius }]} />
      <View style={[edge, { bottom: 0, right: 0, borderBottomWidth: thickness, borderRightWidth: thickness, borderBottomRightRadius: radius }]} />
    </View>
  );
}

/*
  A thin glowing green light that sweeps up and down. It sits ON TOP of the picture and
  never touches the QR code itself, so it cannot stop a phone from scanning it.
*/
export function ScanLine({ width, height, inset = 8, duration = 2200, color = GREEN }) {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withRepeat(
      withSequence(
        withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration, easing: Easing.inOut(Easing.quad) })
      ),
      -1
    );
    return () => cancelAnimation(t);
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: t.value * (height - inset * 2 - 3) }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", left: inset, top: inset, width: width - inset * 2, height: 3 }, style]}
    >
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: -8,
          height: 19,
          borderRadius: 10,
          backgroundColor: color,
          opacity: 0.14,
        }}
      />
      <View
        style={{
          height: 3,
          borderRadius: 2,
          backgroundColor: color,
          shadowColor: color,
          shadowOpacity: 0.9,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 0 },
          elevation: 6,
        }}
      />
    </Animated.View>
  );
}