import React from "react";
import { Pressable, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { MINT } from "./savingsUtils";

const TILES = [
  { key: "goal", icon: "target", kind: "Goal Savings", title: "Save for a goal", sub: "Pick a target and a date" },
  { key: "regular", icon: "calendar-sync-outline", kind: "Regular Saving", title: "Save regularly", sub: "Daily, weekly or monthly", popular: true },
];

/* Two quick starts under the total card. */
export default function StartTiles({ onPick, disabled }) {
  return (
    <View className="mt-4 flex-row">
      {TILES.map((t, i) => (
        <Pressable
          key={t.key}
          disabled={disabled}
          onPress={() => {
            Haptics.selectionAsync();
            onPick(t.key);
          }}
          className={`flex-1 rounded-[20px] border border-white/15 bg-[rgba(8,24,34,0.78)] p-3.5 active:opacity-75 ${
            i === 0 ? "mr-3" : ""
          } ${disabled ? "opacity-50" : ""}`}
        >
          <View className="flex-row items-center">
            <MaterialCommunityIcons name={t.icon} size={18} color="rgba(255,255,255,0.7)" />
            <Text className="ml-1.5 flex-1 text-[12.5px] text-white/60" numberOfLines={1}>
              {t.kind}
            </Text>
            {t.popular && (
              <View className="rounded-full bg-[#14d878] px-2 py-0.5">
                <Text className="text-[10.5px] font-bold text-white">Popular</Text>
              </View>
            )}
          </View>
          <Text className="mt-2.5 text-[16px] font-extrabold text-white">{t.title}</Text>
          <Text className="mt-0.5 text-[12.5px] text-white/55">{t.sub}</Text>
          <View className="mt-2 h-[2px] w-8 rounded-full" style={{ backgroundColor: MINT }} />
        </Pressable>
      ))}
    </View>
  );
}