import React, { useEffect } from "react";
import { Image, Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Animated, {
  Easing,
  FadeInDown,
  ZoomIn,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { SUCCESS_IMAGE } from "./airtimeAssets";
import { formatPhone, money } from "./airtimeUtils";

const GREEN = "#14d878";
const SIZE = 110; // the picture

/* your image: pops in, then floats gently. Without an image, a green check is drawn. */
export function SuccessArt() {
  const pop = useSharedValue(0);
  const float = useSharedValue(0);

  useEffect(() => {
    pop.value = withDelay(100, withSpring(1, { damping: 8, stiffness: 120 }));
    float.value = withDelay(
      800,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.quad) })
        ),
        -1
      )
    );
    return () => {
      cancelAnimation(pop);
      cancelAnimation(float);
    };
  }, []);

  const artStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, pop.value * 1.5),
    transform: [{ scale: 0.2 + 0.8 * pop.value }, { translateY: -5 * float.value }],
  }));

  return (
    <Animated.View style={[{ width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" }, artStyle]}>
      {SUCCESS_IMAGE ? (
        <Image source={SUCCESS_IMAGE} style={{ width: SIZE, height: SIZE }} resizeMode="contain" />
      ) : (
        <View
          style={{
            width: SIZE * 0.78,
            height: SIZE * 0.78,
            borderRadius: SIZE * 0.39,
            backgroundColor: GREEN,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Feather name="check" size={SIZE * 0.42} color="#fff" />
        </View>
      )}
    </Animated.View>
  );
}


/*
  "Purchase successful" pop-up.
  - kind: "airtime" | "data"
  - onReceipt(): opens the receipt screen
  - onDone(): closes the pop-up
*/
export default function PurchaseSuccessModal({
  visible,
  kind = "airtime",
  amount,
  phone,
  networkName,
  planLabel,
  onReceipt,
  onDone,
}) {
  const insets = useSafeAreaInsets();
  const isData = kind === "data";

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onDone}>
      <View
        className="flex-1 items-center justify-center bg-[rgba(0,6,16,0.82)]"
        style={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 16,
          paddingLeft: insets.left + 24,
          paddingRight: insets.right + 24,
        }}
      >
        <Animated.View
          entering={ZoomIn.springify().damping(15)}
          style={{
            width: "100%",
            maxWidth: 380,
            alignItems: "center",
            paddingHorizontal: 22,
            paddingTop: 26,
            paddingBottom: 22,
            borderRadius: 26,
            backgroundColor: "#0a1a24",
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.14)",
          }}
        >
          {visible && <SuccessArt />}

          <Animated.View entering={FadeInDown.delay(300).duration(400)} style={{ alignItems: "center" }}>
            <Text className="mt-4 text-center text-[21px] font-extrabold text-white">
              {isData ? "Data Purchased!" : "Airtime Purchased!"}
            </Text>
            <Text className="mt-2 text-center text-[28px] font-extrabold text-[#34e6a0]">{money(amount)}</Text>
            <Text className="mt-2 px-2 text-center text-[14px] leading-[21px] text-white/70">
              {isData
                ? `${planLabel || "Data"} was sent to ${formatPhone(phone)}${networkName ? ` on ${networkName}` : ""}.`
                : `${networkName ? networkName + " airtime" : "Airtime"} was sent to ${formatPhone(phone)}.`}
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(500).duration(400)} style={{ alignSelf: "stretch" }}>
            <Pressable
              onPress={onReceipt}
              className="mt-6 h-[52px] items-center justify-center rounded-xl bg-[#14d878] active:opacity-85"
            >
              <Text className="text-[16px] font-bold text-white">View Receipt</Text>
            </Pressable>
            <Pressable
              onPress={onDone}
              className="mt-3 h-[50px] items-center justify-center rounded-xl border border-white/30 active:opacity-70"
            >
              <Text className="text-[15.5px] font-semibold text-white">Done</Text>
            </Pressable>
          </Animated.View>
        </Animated.View>
      </View>
    </Modal>
  );
}