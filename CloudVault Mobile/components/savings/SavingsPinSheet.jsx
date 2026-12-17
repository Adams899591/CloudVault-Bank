import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import CardSheet from "../cards/CardSheet";
import { CompactPinBoxes, CompactPinPad } from "../airtime/CompactPin";

/* PIN boxes + error line + keypad. Used by the sheets below. */
export function PinEntry({ value, error, shakeKey, onPress, onDelete, reserve }) {
  return (
    <View>
      <Text className="mb-2 mt-3 text-center text-[13px] text-white/75">Enter 4-Digit Transaction PIN</Text>
      <View className="items-center">
        <CompactPinBoxes value={value} error={!!error} shakeKey={shakeKey} />
      </View>

      <View className="mb-1 mt-2 min-h-[18px] items-center justify-center">
        {!!error && <Text className="px-4 text-center text-[12.5px] font-semibold text-[#ff8a8a]">{error}</Text>}
      </View>

      <CompactPinPad onPress={onPress} onDelete={onDelete} reserve={reserve} />
    </View>
  );
}

/* The big green (or red) confirm button at the bottom of a sheet. */
export function SheetButton({ label, disabled, danger, onPress }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      className={`h-[50px] flex-row items-center justify-center rounded-xl active:opacity-85 ${
        danger ? "bg-[#ff5a5f]" : "bg-[#14d878]"
      } ${disabled ? "opacity-40" : ""}`}
    >
      <Text className="text-[16px] font-bold text-white">{label}</Text>
      <Feather name="arrow-right" size={18} color="#fff" style={{ marginLeft: 8 }} />
    </Pressable>
  );
}

/* A glass card with label / value rows. */
export function SummaryRows({ rows }) {
  return (
    <View className="rounded-2xl border border-[rgba(52,230,160,0.35)] bg-white/5 px-4 py-2">
      {rows.map((r, i) => (
        <View key={i} className="flex-row items-center justify-between py-[5px]">
          <Text className="text-[13px] text-white/60">{r.label}</Text>
          <Text className="ml-3 flex-shrink text-right text-[13.5px] font-bold" style={{ color: r.color || "#fff" }}>
            {r.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

/*
  "Confirm with PIN" sheet for savings actions (create a plan, cancel a plan).
  - rows: [{ label, value, color? }]
  - onConfirm(pin)
  - danger: red button
*/
export default function SavingsPinSheet({
  visible,
  title,
  subtitle,
  rows = [],
  confirmLabel = "Confirm",
  danger = false,
  error,
  shakeKey,
  onConfirm,
  onClose,
}) {
  const [value, setValue] = useState("");

  useEffect(() => {
    setValue("");
  }, [visible]);

  const ready = value.length === 4;

  return (
    <CardSheet
      visible={visible}
      title={title}
      subtitle={subtitle}
      onClose={onClose}
      footer={
        <SheetButton
          label={confirmLabel}
          danger={danger}
          disabled={!ready}
          onPress={() => ready && onConfirm(value)}
        />
      }
    >
      <SummaryRows rows={rows} />
      <PinEntry
        value={value}
        error={error}
        shakeKey={shakeKey}
        reserve={340 + rows.length * 26}
        onPress={(d) => setValue((v) => (v.length >= 4 ? v : v + d))}
        onDelete={() => setValue((v) => v.slice(0, -1))}
      />
    </CardSheet>
  );
}