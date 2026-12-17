import React, { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { MINT, money, whenLabel } from "./savingsUtils";

/* The big "Total Savings" card. The number counts up when it changes. */
export default function TotalCard({ total = 0, openCount = 0, next }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    const start = from.current;
    const end = Number(total) || 0;
    const t0 = Date.now();
    const dur = 700;

    const id = setInterval(() => {
      const p = Math.min(1, (Date.now() - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(start + (end - start) * eased);
      if (p >= 1) {
        clearInterval(id);
        from.current = end;
      }
    }, 16);

    return () => clearInterval(id);
  }, [total]);

  return (
    <LinearGradient
      colors={["rgba(52,230,160,0.75)", "rgba(47,140,255,0.6)"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderRadius: 24, padding: 1.5 }}
    >
      <View className="rounded-[23px] bg-[#0b2a2c] px-5 pb-4 pt-4">
        <View className="flex-row items-center">
          <View className="h-8 w-8 items-center justify-center rounded-full bg-[rgba(52,230,160,0.15)]">
            <MaterialCommunityIcons name="piggy-bank-outline" size={19} color={MINT} />
          </View>
          <Text className="ml-2.5 text-[15px] text-white/80">Total Savings</Text>
        </View>

        <Text className="mt-3 text-[34px] font-extrabold text-white" numberOfLines={1} adjustsFontSizeToFit>
          {money(shown)}
        </Text>

        <Text className="mt-1 text-[13.5px] text-white/60">
          {openCount > 0
            ? `Across ${openCount} ${openCount === 1 ? "plan" : "plans"}`
            : "Start a plan to begin saving"}
        </Text>

        {!!next && (
          <View className="mt-3 flex-row items-center self-start rounded-full bg-white/10 px-3 py-1.5">
            <MaterialCommunityIcons name="calendar-clock-outline" size={15} color={MINT} />
            <Text className="ml-1.5 text-[12.5px] text-white/85">
              Next deposit: {whenLabel(next.at)} · {money(next.amount)}
            </Text>
          </View>
        )}
      </View>
    </LinearGradient>
  );
}