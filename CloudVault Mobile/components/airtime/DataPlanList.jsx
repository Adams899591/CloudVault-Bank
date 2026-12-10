import React, { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as Haptics from "expo-haptics";

import { money } from "./airtimeUtils";

// plans are grouped by how long they last
const bucket = (days) => (days <= 1 ? "daily" : days <= 7 ? "weekly" : "monthly");
const LABELS = { daily: "Daily", weekly: "Weekly", monthly: "Monthly" };

/*
  The data plans of the chosen network, in two columns.
  - plans: [{ id, name, validity, validity_days, price }]
  - value: id of the chosen plan
*/
export default function DataPlanList({ plans, value, onChange }) {
  const groups = useMemo(
    () => ["daily", "weekly", "monthly"].filter((g) => plans.some((p) => bucket(p.validity_days) === g)),
    [plans]
  );
  const [group, setGroup] = useState(groups[0] || "daily");

  // when the network changes, jump to the first group that has plans
  useEffect(() => {
    if (!groups.includes(group)) setGroup(groups[0] || "daily");
  }, [groups]);

  const shown = plans.filter((p) => bucket(p.validity_days) === group);

  if (!plans.length) {
    return (
      <View className="mt-2 items-center rounded-xl border border-white/10 bg-white/5 px-4 py-6">
        <Text className="text-center text-[13.5px] text-white/65">No data plans for this network yet.</Text>
      </View>
    );
  }

  return (
    <View className="mt-2">
      {/* group tabs */}
      <View className="mb-3 flex-row">
        {groups.map((g) => (
          <Pressable
            key={g}
            onPress={() => {
              Haptics.selectionAsync();
              setGroup(g);
            }}
            className={`mr-2 rounded-full border px-4 py-1.5 ${
              g === group ? "border-[#34e6a0] bg-[rgba(52,230,160,0.12)]" : "border-white/15 bg-white/5"
            }`}
          >
            <Text className={`text-[13px] ${g === group ? "font-bold text-white" : "font-medium text-white/70"}`}>
              {LABELS[g]}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* plans */}
      <View className="flex-row flex-wrap justify-between">
        {shown.map((p) => {
          const on = p.id === value;
          return (
            <Pressable
              key={p.id}
              onPress={() => {
                Haptics.selectionAsync();
                onChange(p.id);
              }}
              className="mb-2.5 w-[48.5%] rounded-xl border px-3.5 py-3 active:opacity-80"
              style={{
                borderColor: on ? "#34e6a0" : "rgba(255,255,255,0.12)",
                backgroundColor: on ? "rgba(52,230,160,0.1)" : "rgba(255,255,255,0.07)",
              }}
            >
              <Text className="text-[18px] font-extrabold text-white">{p.name}</Text>
              <Text className="mt-0.5 text-[12.5px] text-white/60">{p.validity}</Text>
              <Text className="mt-2 text-[14.5px] font-bold text-[#34e6a0]">{money(p.price)}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}