import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

/*
  One grey block that pulses softly.
  Give it the shape with Tailwind classes, for example:
  <Skeleton className="h-4 w-40 rounded-md" />
*/
export default function Skeleton({ className = "" }) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(withTiming(1, { duration: 800 }), withTiming(0, { duration: 800 })),
      -1
    );
  }, []);

  const style = useAnimatedStyle(() => ({ opacity: 0.35 + 0.65 * pulse.value }));

  return (
    <View className={`overflow-hidden ${className}`}>
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(255,255,255,0.16)" }, style]}
      />
    </View>
  );
}