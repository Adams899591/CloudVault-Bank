import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

/*
  Two-option switch (Buy Airtime / Buy Data) with a green pill that slides.
  - options: [{ key, label }, { key, label }]
*/
export default function SegmentToggle({ options, value, onChange }) {
  const [w, setW] = useState(0);
  const x = useSharedValue(0);

  const index = Math.max(0, options.findIndex((o) => o.key === value));
  const half = (w - 6) / 2;

  useEffect(() => {
    x.value = withTiming(index * half, { duration: 220 });
  }, [index, half]);

  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      className="h-[46px] flex-row rounded-full border border-white/15 bg-[rgba(8,24,34,0.78)] p-[3px]"
    >
      {w > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            { position: "absolute", left: 3, top: 3, bottom: 3, width: half, borderRadius: 999, overflow: "hidden" },
            pillStyle,
          ]}
        >
          <LinearGradient
            colors={["#22d98a", "#0fa968"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1 }}
          />
        </Animated.View>
      )}

      {options.map((o) => (
        <Pressable
          key={o.key}
          onPress={() => {
            if (o.key === value) return;
            Haptics.selectionAsync();
            onChange(o.key);
          }}
          className="flex-1 items-center justify-center"
        >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          className={`text-[15px] ${
            o.key === value ? "font-extrabold text-white" : "font-semibold text-white/65"
          }`}
        >
          {o.label}
        </Text>





        </Pressable>
      ))}
    </View>
  );
}