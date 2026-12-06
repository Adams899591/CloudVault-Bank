import React from "react";
import { Pressable, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

const ROWS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["", "0", "back"],
];

/*
  Our own number pad (nothing from the phone's keyboard, so nothing can read or save the PIN).
  - onPress(digit) is called with "0" to "9"
  - onDelete() is called by the backspace key
*/
export default function PinKeypad({ onPress, onDelete, disabled = false }) {
  const tap = (k) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (k === "back") onDelete();
    else onPress(k);
  };

  return (
    <View>
      {ROWS.map((row, ri) => (
        <View key={ri} className="mb-3 flex-row">
          {row.map((k, ci) =>
            k === "" ? (
              <View key={ci} className="mx-1.5 h-[60px] flex-1" />
            ) : (
              <Pressable
                key={ci}
                disabled={disabled}
                onPressIn={() => tap(k)}
                accessibilityLabel={k === "back" ? "Delete" : k}
                className="mx-1.5 h-[60px] flex-1 items-center justify-center rounded-2xl border border-white/15 bg-white/10 active:bg-white/25"
              >
                {k === "back" ? (
                  <Feather name="delete" size={24} color="#fff" />
                ) : (
                  <Text className="text-[26px] font-semibold text-white">{k}</Text>
                )}
              </Pressable>
            )
          )}
        </View>
      ))}
    </View>
  );
}