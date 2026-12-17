import React from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";

import { SuccessArt } from "../airtime/PurchaseSuccessModal";
import { dateLabel, money } from "./savingsUtils";

/*
  "Plan created" pop-up. Uses the same success picture as the purchase pop-up.
  - plan: the new plan from the server
*/
export default function PlanCreatedModal({ visible, plan, onView, onDone }) {
  const insets = useSafeAreaInsets();
  const sameDay = plan?.start_date && plan.start_date <= new Date().toISOString().slice(0, 10);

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
            <Text className="mt-4 text-center text-[21px] font-extrabold text-white">Plan Created!</Text>
            <Text className="mt-2 text-center text-[24px] font-extrabold text-[#34e6a0]" numberOfLines={1}>
              {plan?.title}
            </Text>
            <Text className="mt-2 px-2 text-center text-[14px] leading-[21px] text-white/70">
              {sameDay
                ? `Your first deposit of ${money(plan?.amount)} will be taken within a minute or two.`
                : `Your first deposit of ${money(plan?.amount)} will be taken on ${dateLabel(plan?.start_date)}.`}
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(500).duration(400)} style={{ alignSelf: "stretch" }}>
            <Pressable onPress={onView} className="mt-6 h-[52px] items-center justify-center rounded-xl bg-[#14d878] active:opacity-85">
              <Text className="text-[16px] font-bold text-white">View Plan</Text>
            </Pressable>
            <Pressable onPress={onDone} className="mt-3 h-[50px] items-center justify-center rounded-xl border border-white/30 active:opacity-70">
              <Text className="text-[15.5px] font-semibold text-white">Done</Text>
            </Pressable>
          </Animated.View>
        </Animated.View>
      </View>
    </Modal>
  );
}