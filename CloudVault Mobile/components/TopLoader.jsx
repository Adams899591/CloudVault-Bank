import React, { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { loader } from "../lib/loader";

export default function TopLoader() {
  const insets = useSafeAreaInsets();
  const [active, setActive] = useState(false);
  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => loader.subscribe(setActive), []);

  useEffect(() => {
    if (active) {
      opacity.value = 1;
      progress.value = 0;
      progress.value = withTiming(0.85, { duration: 8000, easing: Easing.out(Easing.cubic) });
    } else {
      progress.value = withTiming(1, { duration: 200 });
      opacity.value = withDelay(250, withTiming(0, { duration: 250 }));
    }
  }, [active]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.bar, { top: insets.top }, barStyle]}
    />
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 0,
    height: 3,
    zIndex: 999,
    backgroundColor: "#14d878",
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
    shadowColor: "#14d878",
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
});