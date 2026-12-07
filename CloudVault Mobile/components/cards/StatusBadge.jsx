import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, {
  Easing,
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

// the three brand colours: green, gold, blue
const GREEN = "#14d878";
const GOLD = "#f5c84c";
const BLUE = "#2f8cff";
const TINT = [GREEN, GOLD, BLUE, GREEN];
  // const TINT = [GREEN, GOLD, BLUE, GREEN];

/*
  "Active" chip that is alive:
  - the border is a light that travels round the chip (green, gold, blue)
  - the dot sends out soft rings that change colour
*/
function ActiveBadge() {
  const [box, setBox] = useState(null);

  const spin = useSharedValue(0);
  const tint = useSharedValue(0);
  const ring1 = useSharedValue(0);
  const ring2 = useSharedValue(0);

  useEffect(() => {
    spin.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.linear }), -1, false);
    tint.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.linear }), -1, false);
    ring1.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1, false);
    ring2.value = withDelay(
      900,
      withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1, false)
    );

    return () => {
      cancelAnimation(spin);
      cancelAnimation(tint);
      cancelAnimation(ring1);
      cancelAnimation(ring2);
    };
  }, []);



  // runs on the UI thread, so it must be marked as a worklet
  function color(v) {
    "worklet";
    return interpolateColor(v, [0, 0.33, 0.66, 1], TINT);
  }
  // const color = (v) => interpolateColor(v, [0, 0.33, 0.66, 1], TINT);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value * 360}deg` }],
  }));

  const dotStyle = useAnimatedStyle(() => ({ backgroundColor: color(tint.value) }));

  const ringStyle1 = useAnimatedStyle(() => ({
    backgroundColor: color(tint.value),
    opacity: 0.5 * (1 - ring1.value),
    transform: [{ scale: 1 + ring1.value * 2.4 }],
  }));

  const ringStyle2 = useAnimatedStyle(() => ({
    backgroundColor: color(tint.value),
    opacity: 0.5 * (1 - ring2.value),
    transform: [{ scale: 1 + ring2.value * 2.4 }],
  }));

  const side = box ? Math.hypot(box.w, box.h) + 6 : 0;

  return (
    <View
      className="overflow-hidden rounded-full bg-white/15"
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {box && (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              width: side,
              height: side,
              left: (box.w - side) / 2,
              top: (box.h - side) / 2,
            },
            spinStyle,
          ]}
        >
          <LinearGradient
            colors={[GREEN, GOLD, BLUE, GREEN]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1 }}
          />
        </Animated.View>
      )}

      <View className="m-[1.5px] h-[35px] flex-row items-center rounded-full bg-[#0b1d27] pl-4 pr-5">
        <View className="h-[8px] w-[8px] items-center justify-center">
          <Animated.View
            pointerEvents="none"
            style={[{ position: "absolute", width: 8, height: 8, borderRadius: 4 }, ringStyle1]}
          />
          <Animated.View
            pointerEvents="none"
            style={[{ position: "absolute", width: 8, height: 8, borderRadius: 4 }, ringStyle2]}
          />
          <Animated.View style={[{ width: 8, height: 8, borderRadius: 4 }, dotStyle]} />
        </View>
        <Text className="ml-2.5 text-[15px] font-semibold text-white">Active</Text>
      </View>
    </View>
  );
}

const OTHER = {
  frozen: { label: "Frozen", icon: "snowflake", color: "#8fd0ff" },
  blocked: { label: "Blocked", icon: "block-helper", color: "#ff8a8a" },
  expired: { label: "Expired", icon: "clock-alert-outline", color: "#ffb36b" },
};

export default function StatusBadge({ status = "active" }) {
  if (status === "active") return <ActiveBadge />;

  const o = OTHER[status] || {
    label: String(status).charAt(0).toUpperCase() + String(status).slice(1),
    icon: "information-outline",
    color: "#ffffff",
  };

  return (
    <View className="h-[38px] flex-row items-center rounded-full border border-white/15 bg-white/10 px-4">
      <MaterialCommunityIcons name={o.icon} size={16} color={o.color} />
      <Text className="ml-2 text-[15px] font-semibold" style={{ color: o.color }}>
        {o.label}
      </Text>
    </View>
  );
}