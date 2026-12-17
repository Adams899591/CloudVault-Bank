import React from "react";
import { Pressable, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";

import PlanIcon from "./PlanIcon";
import { AMBER, MINT, STATUS_LOOK, dateLabel, everyLabel, money, whenLabel } from "./savingsUtils";

/*
  One plan in a list.
  - plan: what the server sends for a plan
  - index: used so the cards come in one after another
  - past: true on the Past Plans screen (shows how it ended)
*/
export default function PlanCard({ plan, onPress, index = 0, past = false }) {
  const look = STATUS_LOOK[plan.status] || STATUS_LOOK.active;
  const pct = plan.progress == null ? null : Math.round(plan.progress * 100);

  let chip = null;
  if (past) {
    chip = { text: `${look.label} · ${dateLabel(plan.ended_at)}`, color: look.color };
  } else if (plan.status === "active" && plan.next_run_at) {
    chip = { text: `Next deposit: ${whenLabel(plan.next_run_at)}`, color: "rgba(255,255,255,0.75)" };
  } else if (plan.status === "paused") {
    chip = { text: "Paused", color: AMBER };
  } else if (plan.status === "completed") {
    chip = { text: "Completed · Withdraw anytime", color: MINT };
  }

  return (
    <Animated.View entering={FadeInDown.delay(index * 70).duration(320)}>
      <Pressable
        onPress={() => onPress(plan)}
        className="mb-3 rounded-[20px] border border-white/15 bg-[rgba(8,24,34,0.82)] p-3.5 active:opacity-75"
      >
        <View className="flex-row items-center">
          <PlanIcon icon={plan.icon} color={plan.color} />

          <View className="ml-3 flex-1">
            <View className="flex-row items-center">
              <Text className="flex-1 text-[16px] font-bold text-white" numberOfLines={1}>
                {plan.title}
              </Text>
              <Text className="ml-2 text-[16px] font-extrabold text-white">
                {money(past ? plan.deposited : plan.saved)}
              </Text>
            </View>

            <View className="mt-0.5 flex-row items-center">
              <Text className="flex-1 text-[13px] text-white/55" numberOfLines={1}>
                {everyLabel(plan.amount, plan.frequency, money)}
              </Text>
              <Text className="ml-2 text-[12px] text-white/45">
                {past ? "Total saved" : plan.target_amount ? `of ${money(plan.target_amount)}` : "Saved"}
              </Text>
            </View>
          </View>

          {!past && <Feather name="chevron-right" size={19} color="rgba(255,255,255,0.45)" style={{ marginLeft: 6 }} />}
        </View>

        {pct !== null && !past && (
          <View className="mt-3 flex-row items-center">
            <View className="h-[6px] flex-1 overflow-hidden rounded-full bg-white/10">
              <View
                style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: plan.status === "paused" ? AMBER : MINT }}
                className="h-full rounded-full"
              />
            </View>
            <Text className="ml-2.5 w-9 text-right text-[12px] font-semibold text-white/70">{pct}%</Text>
          </View>
        )}

        {!!chip && (
          <View className="mt-3 self-start rounded-lg bg-white/10 px-2.5 py-1">
            <Text className="text-[12px] font-medium" style={{ color: chip.color }}>
              {chip.text}
            </Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}