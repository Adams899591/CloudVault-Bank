import React from "react";
import { Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { money } from "../transfer/transferUtils";

/*
  "Total Inflow / Total Outflow" glass card.
  - totals: { label: "December 2026", inflow, outflow } (completed money this month)
*/
export default function HistorySummary({ totals }) {
  if (!totals) return null;

  return (
    <View className="mb-4 rounded-[22px] border border-white/15 bg-[rgba(8,24,34,0.78)] p-4">
      <Text className="mb-3 text-[12px] text-white/50">This month • {totals.label}</Text>
      <View className="flex-row">
        <View className="flex-1">
          <View className="flex-row items-center">
            <MaterialCommunityIcons name="arrow-bottom-left" size={16} color="#34e6a0" />
            <Text className="ml-1 text-[12.5px] text-white/60">Total Inflow</Text>
          </View>
          <Text className="mt-1 text-[19px] font-extrabold text-[#34e6a0]" numberOfLines={1} adjustsFontSizeToFit>
            {money(totals.inflow)}
          </Text>
        </View>

        <View className="mx-3 w-px bg-white/10" />

        <View className="flex-1">
          <View className="flex-row items-center">
            <MaterialCommunityIcons name="arrow-top-right" size={16} color="#ffb36b" />
            <Text className="ml-1 text-[12.5px] text-white/60">Total Outflow</Text>
          </View>
          <Text className="mt-1 text-[19px] font-extrabold text-white" numberOfLines={1} adjustsFontSizeToFit>
            {money(totals.outflow)}
          </Text>
        </View>
      </View>
    </View>
  );
}