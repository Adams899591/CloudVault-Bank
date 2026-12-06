import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

const MINT = "#34e6a0";

function Cursor() {
  const o = useSharedValue(1);

  useEffect(() => {
    o.value = withRepeat(
      withSequence(withTiming(0, { duration: 450 }), withTiming(1, { duration: 450 })),
      -1
    );
    return () => cancelAnimation(o);
  }, []);

  const style = useAnimatedStyle(() => ({ opacity: o.value }));

  return (
    <Animated.View
      style={[{ width: 2, height: 26, borderRadius: 1, backgroundColor: MINT }, style]}
    />
  );
}

/*
  The row of PIN boxes (digits are always hidden as dots).
  - value: the digits typed so far
  - error: turns the boxes red
  - shakeKey: change it (any new number) to shake the row
*/
export default function PinBoxes({ length = 4, value = "", error = false, shakeKey = 0 }) {
  const x = useSharedValue(0);

  useEffect(() => {
    if (!shakeKey) return;
    x.value = withSequence(
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 80 }),
      withTiming(-8, { duration: 80 }),
      withTiming(8, { duration: 80 }),
      withTiming(0, { duration: 50 })
    );
  }, [shakeKey]);

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <Animated.View style={[{ flexDirection: "row", justifyContent: "center" }, rowStyle]}>
      {Array.from({ length }).map((_, i) => {
        const filled = i < value.length;
        const active = i === value.length;

        const look = error
          ? "border-[#ff6b6b] bg-[rgba(255,107,107,0.12)]"
          : active
          ? "border-[#34e6a0] bg-[rgba(52,230,160,0.08)]"
          : "border-white/15 bg-white/10";

        return (
          <View
            key={i}
            className={`mx-2 h-[64px] w-[64px] items-center justify-center rounded-2xl border ${look}`}
          >
            {filled ? (
              <View className="h-[14px] w-[14px] rounded-full bg-[#34e6a0]" />
            ) : active && !error ? (
              <Cursor />
            ) : null}
          </View>
        );
      })}
    </Animated.View>
  );
}