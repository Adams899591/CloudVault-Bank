import React, { useEffect } from "react";
import { Modal, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

const DEFAULT_LOGO = require("../assets/images/logo-loader.png");

/*
  visible: show or hide
  size:    logo size in pixels (default 96)
  label:   optional text under the logo, e.g. "Processing..."
  source:  optional different image
*/
export default function LogoLoader({ visible, size = 96, label, source = DEFAULT_LOGO }) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 700, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 700, easing: Easing.inOut(Easing.ease) })
        ),
        -1
      );
    } else {
      pulse.value = 0;
    }
  }, [visible]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: 0.45 + 0.55 * pulse.value,
    transform: [{ scale: 0.92 + 0.16 * pulse.value }],
  }));

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={() => {}}>
      <View className="flex-1 items-center justify-center bg-[rgba(2,12,20,0.8)]">
        <Animated.Image source={source} resizeMode="contain" style={[{ width: size, height: size }, logoStyle]} />
        {!!label && <Text className="mt-4 text-[15px] font-semibold text-white">{label}</Text>}
      </View>
    </Modal>
  );
}