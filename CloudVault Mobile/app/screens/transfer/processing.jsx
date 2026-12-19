import React, { useCallback, useEffect, useRef, useState } from "react";
// import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Svg, { Circle } from "react-native-svg";
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import GlassBackground from "../../../components/GlassBackground";
import PrinterReceipt from "../../../components/transfer/PrinterReceipt";

const DURATION = 7000; // how long the paper takes to print ==> default 4200
const RING = 30; // radius of the percentage ring

/*
  Shown ONLY after a transfer has really succeeded. The printer prints the receipt,
  the percentage counts up, then the receipt screen opens.
*/
export default function ProcessingScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // const { width } = useWindowDimensions();
  const [area, setArea] = useState({ w: 0, h: 0 }); // free space inside the card
  const p = useLocalSearchParams();

  const progress = useSharedValue(0);
  const [pct, setPct] = useState(0);
  const [done, setDone] = useState(false);

  const leaving = useRef(false);
  const timer = useRef(null);

  const goReceipt = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    router.replace(`/screens/receipt/${p.id}`);
  }, [p.id]);

  const finish = useCallback(() => {
    setDone(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    timer.current = setTimeout(goReceipt, 2500); // wait a bit before opening the receipt so the user can see the "Done" state
  }, [goReceipt]);

  useEffect(() => {
    progress.value = withTiming(1, { duration: DURATION, easing: Easing.inOut(Easing.cubic) }, (ok) => {
      if (ok) runOnJS(finish)();
    });
    return () => {
      cancelAnimation(progress);
      clearTimeout(timer.current);
    };
  }, []);

  // the percentage text follows the animation
  useAnimatedReaction(
    () => Math.round(progress.value * 100),
    (v, prev) => {
      if (v !== prev) runOnJS(setPct)(v);
    }
  );

  const barStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  const circumference = 2 * Math.PI * RING;
  // const printerW = Math.min(230, (width - 40) * 0.6);
  // as big as the space allows: full width, but never taller than the card
  const printerW = area.w ? Math.min(area.w, area.h / 1.56, 400) : 0;
  // const printerW = area.w ? Math.min(area.w, area.h / 1.7, 400) : 0;

  const receipt = {
    amount: Number(p.amount || 0),
    fee: Number(p.fee || 0),
    name: String(p.name || ""),
    account: String(p.account || ""),
    bank: String(p.bank || ""),
    sender: String(p.sender || ""),
    senderAccount: String(p.senderAccount || ""),
    narration: String(p.narration || ""),
    date: String(p.date || ""),
    ref: String(p.ref || ""),
  };

  return (
    <GlassBackground dim={0.3}>
      <View
        className="flex-1"
        style={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 16,
          paddingLeft: insets.left + 20,
          paddingRight: insets.right + 20,
        }}
      >
        {/* header */}
        <View className="flex-row items-center">
          <Pressable onPress={goReceipt} hitSlop={10} className="h-10 w-10 items-center justify-center rounded-full active:opacity-70">
            <Feather name="x" size={24} color="#fff" />
          </Pressable>
          <Text className="flex-1 text-center text-[19px] font-bold text-white">
            {done ? "Transaction Successful" : "Processing Transaction"}
          </Text>
          <View className="h-10 w-10 items-center justify-center">
            {done ? <Feather name="check-circle" size={22} color="#34e6a0" /> : null}
          </View>
        </View>
        <Text className="mb-3 text-center text-[13.5px] text-white/60">
          {done ? "Your digital receipt is ready." : "Generating and printing your digital receipt..."}
        </Text>

        {/* glass card with the printer */}
        <View className="flex-1 overflow-hidden rounded-[26px] border border-white/15 bg-[rgba(8,24,34,0.78)] px-4 pb-4 pt-5">

        <View
          className="flex-1"
          onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        >
          {printerW > 0 && (
            <View className="flex-1 items-center justify-start">
              <PrinterReceipt progress={progress} width={printerW} done={done} receipt={receipt} />
            </View>
          )}

          {/* percentage ring: sits in the corner, over the card, not beside the printer */}
          <View pointerEvents="none" style={{ position: "absolute", top: 0, right: 0 }} className="items-center">
            <View style={{ width: 66, height: 66 }} className="items-center justify-center">
              <Svg width={66} height={66}>
                <Circle cx={33} cy={33} r={RING} stroke="rgba(255,255,255,0.12)" strokeWidth={5} fill="none" />
                <Circle
                  cx={33}
                  cy={33}
                  r={RING}
                  stroke="#34e6a0"
                  strokeWidth={5}
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={circumference * (1 - pct / 100)}
                  rotation="-90"
                  origin="33, 33"
                />
              </Svg>
              <Text className="absolute text-[14px] font-extrabold text-white">{pct}%</Text>
            </View>
            <Text className="mt-1 text-[11.5px] text-white/65">{done ? "Done" : "Processing..."}</Text>
          </View>
        </View>

          <Text className="mb-2 text-center text-[16px] font-extrabold text-white">
            {done ? "Transfer Successful" : "Processing Transfer..."}
          </Text>
          <View className="h-[6px] overflow-hidden rounded-full bg-white/10">
            <Animated.View style={[{ height: "100%", borderRadius: 999, backgroundColor: "#34e6a0" }, barStyle]} />
          </View>
          <Text className="mt-2.5 text-center text-[12.5px] text-white/55">
            {done ? "Opening your receipt..." : "Please do not close the app or lock your screen"}
          </Text>
        </View>

        <Text className="mt-3 text-center text-[12px] text-white/45">Secured by CloudVault Bank Core</Text>
      </View>
    </GlassBackground>
  );
}