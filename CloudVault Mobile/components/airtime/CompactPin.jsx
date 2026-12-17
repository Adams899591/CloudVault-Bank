import React, { useEffect } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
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

  return <Animated.View style={[{ width: 2, height: 20, borderRadius: 1, backgroundColor: MINT }, style]} />;
}

/*
  Small PIN boxes for the confirm sheet (digits always show as dots).
  - value: digits typed so far
  - error: turns the boxes red
  - shakeKey: change it to shake the row
*/
export function CompactPinBoxes({ length = 4, value = "", error = false, shakeKey = 0 }) {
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
            className={`mx-1.5 h-[46px] w-[46px] items-center justify-center rounded-xl border ${look}`}
          >
            {filled ? (
              <View className="h-[11px] w-[11px] rounded-full bg-[#34e6a0]" />
            ) : active && !error ? (
              <Cursor />
            ) : null}
          </View>
        );
      })}
    </Animated.View>
  );
}

const ROWS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["", "0", "back"],
];

/*
  Small number pad. The key height adapts to the phone's screen so
  everything fits without scrolling (between 38 and 50).
*/


export function CompactPinPad({ onPress, onDelete, disabled = false, reserve = 410 }) {
  const { height } = useWindowDimensions();

  // "reserve" is the height of everything else in the sheet (heading, summary, PIN boxes, button)
  const room = height * 0.9 - reserve;
  const keyH = Math.max(38, Math.min(50, Math.floor(room / 4) - 8));
  
// export function CompactPinPad({ onPress, onDelete, disabled = false }) {
//   const { height } = useWindowDimensions();

//   // about 410 of the sheet is the heading, summary, PIN boxes and button
//   const room = height * 0.9 - 410;
//   const keyH = Math.max(38, Math.min(50, Math.floor(room / 4) - 8));


  const tap = (k) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (k === "back") onDelete();
    else onPress(k);
  };

  return (
    <View>
      {ROWS.map((row, ri) => (
        <View key={ri} className="mb-2 flex-row">
          {row.map((k, ci) =>
            k === "" ? (
              <View key={ci} className="mx-1 flex-1" style={{ height: keyH }} />
            ) : (
              <Pressable
                key={ci}
                disabled={disabled}
                onPressIn={() => tap(k)}
                accessibilityLabel={k === "back" ? "Delete" : k}
                className="mx-1 flex-1 items-center justify-center rounded-xl border border-white/15 bg-white/10 active:bg-white/25"
                style={{ height: keyH }}
              >
                {k === "back" ? (
                  <Feather name="delete" size={21} color="#fff" />
                ) : (
                  <Text className="text-[22px] font-semibold text-white">{k}</Text>
                )}
              </Pressable>
            )
          )}
        </View>
      ))}
    </View>
  );
}