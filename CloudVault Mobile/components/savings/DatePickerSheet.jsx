import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import CardSheet from "../cards/CardSheet";
import { MONTH_NAMES, startOfDay } from "./savingsUtils";

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

/*
  A small calendar in a bottom sheet. Nothing to install.
  - value: the picked Date (or null)
  - min: the first day that can be picked
  - onPick(date): called when a day is tapped
*/
export default function DatePickerSheet({ visible, title, value, min, onPick, onClose }) {
  const base = value || min || new Date();
  const [view, setView] = useState({ y: base.getFullYear(), m: base.getMonth() });

  // open on the picked month each time
  useEffect(() => {
    if (visible) {
      const b = value || min || new Date();
      setView({ y: b.getFullYear(), m: b.getMonth() });
    }
  }, [visible]);

  const first = new Date(view.y, view.m, 1);
  const lead = (first.getDay() + 6) % 7; // Monday first
  const total = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  const minTime = min ? startOfDay(min) : -Infinity;
  const picked = value ? startOfDay(value) : null;
  const today = startOfDay(new Date());

  // do not go back to a month where every day is before "min"
  const canGoBack = !min || new Date(view.y, view.m, 0).getTime() >= minTime;

  const shift = (n) => {
    Haptics.selectionAsync();
    setView((v) => {
      const d = new Date(v.y, v.m + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  };

  return (
    <CardSheet visible={visible} title={title || "Pick a date"} onClose={onClose}>
      <View className="mb-2 flex-row items-center justify-between">
        <Pressable
          disabled={!canGoBack}
          onPress={() => shift(-1)}
          hitSlop={8}
          className={`h-9 w-9 items-center justify-center rounded-full bg-white/10 active:opacity-70 ${canGoBack ? "" : "opacity-30"}`}
        >
          <Feather name="chevron-left" size={20} color="#fff" />
        </Pressable>
        <Text className="text-[16px] font-bold text-white">
          {MONTH_NAMES[view.m]} {view.y}
        </Text>
        <Pressable
          onPress={() => shift(1)}
          hitSlop={8}
          className="h-9 w-9 items-center justify-center rounded-full bg-white/10 active:opacity-70"
        >
          <Feather name="chevron-right" size={20} color="#fff" />
        </Pressable>
      </View>

      <View className="mb-1 flex-row">
        {DAYS.map((d, i) => (
          <Text key={i} className="flex-1 text-center text-[12px] font-semibold text-white/45">
            {d}
          </Text>
        ))}
      </View>

      <View className="flex-row flex-wrap pb-2">
        {cells.map((day, i) => {
          if (!day) return <View key={i} style={{ width: "14.2857%", height: 42 }} />;

          const time = new Date(view.y, view.m, day).getTime();
          const disabled = time < minTime;
          const selected = picked === time;
          const isToday = time === today;

          return (
            <View key={i} style={{ width: "14.2857%", height: 42 }} className="items-center justify-center">
              <Pressable
                disabled={disabled}
                onPress={() => {
                  Haptics.selectionAsync();
                  onPick(new Date(view.y, view.m, day));
                }}
                className={`h-[38px] w-[38px] items-center justify-center rounded-full ${
                  selected ? "bg-[#14d878]" : isToday ? "border border-[#34e6a0]" : ""
                }`}
              >
                <Text
                  className={`text-[15px] ${
                    selected ? "font-extrabold text-white" : disabled ? "text-white/25" : "font-medium text-white"
                  }`}
                >
                  {day}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </CardSheet>
  );
}