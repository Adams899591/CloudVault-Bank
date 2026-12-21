import React, { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { MaterialCommunityIcons } from "@expo/vector-icons";

function Dot({ delay }) {
  const o = useSharedValue(0.25);

  useEffect(() => {
    o.value = withDelay(
      delay,
      withRepeat(withSequence(withTiming(1, { duration: 380 }), withTiming(0.25, { duration: 380 })), -1)
    );
  }, [delay, o]);

  const style = useAnimatedStyle(() => ({ opacity: o.value }));

  // no className on Animated components, so styles are inline
  return (
    <Animated.View
      style={[{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#34e6a0", marginLeft: 4 }, style]}
    />
  );
}

/* "Agent is typing..." bubble shown while the reply is on its way. */
export default function TypingBubble() {
  return (
    <View className="mb-3 flex-row items-center">
      <View className="mr-2 h-8 w-8 items-center justify-center rounded-full border border-[rgba(52,230,160,0.4)] bg-[rgba(8,44,40,0.85)]">
        <MaterialCommunityIcons name="headset" size={16} color="#34e6a0" />
      </View>
      <View className="flex-row items-center rounded-[18px] rounded-bl-[6px] border border-white/15 bg-[rgba(8,24,34,0.82)] px-3.5 py-3">
        <Text className="text-[13.5px] text-white/70">Agent is typing</Text>
        <Dot delay={0} />
        <Dot delay={150} />
        <Dot delay={300} />
      </View>
    </View>
  );
}