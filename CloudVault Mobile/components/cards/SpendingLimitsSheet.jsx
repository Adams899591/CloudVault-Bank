import React, { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import CardSheet from "./CardSheet";
import { naira } from "./cardUtils";

function RadioRow({ label, selected, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      className={`mb-2 flex-row items-center rounded-xl border px-4 py-3.5 active:opacity-80 ${
        selected ? "border-[#34e6a0] bg-[rgba(52,230,160,0.08)]" : "border-white/10 bg-white/5"
      }`}
    >
      <View
        className={`h-[22px] w-[22px] items-center justify-center rounded-full border-2 ${
          selected ? "border-[#34e6a0]" : "border-white/40"
        }`}
      >
        {selected && <View className="h-[10px] w-[10px] rounded-full bg-[#34e6a0]" />}
      </View>
      <Text className={`ml-3 text-[16px] ${selected ? "font-bold text-white" : "font-medium text-white/85"}`}>
        {label}
      </Text>
    </Pressable>
  );
}

// the server's choices, plus the value the card has now (if it is not one of them)
const withCurrent = (options, current) => {
  const list = [...options];
  if (current && !list.includes(Number(current))) list.push(Number(current));
  return list.sort((a, b) => a - b);
};

/*
  Daily and monthly spending limits, picked with radio buttons.
  - options: { daily: [..], monthly: [..] } from the server
  - onSave({ daily_limit, monthly_limit })
  - error: a message to show (for example after a failed save)
*/
export default function SpendingLimitsSheet({ visible, card, options, error, onSave, onClose }) {
  const [daily, setDaily] = useState(null);
  const [monthly, setMonthly] = useState(null);

  useEffect(() => {
    if (visible && card) {
      setDaily(Number(card.daily_limit));
      setMonthly(Number(card.monthly_limit));
    }
  }, [visible, card?.id]);

  const dailyOptions = useMemo(
    () => withCurrent(options?.daily || [], card?.daily_limit),
    [options, card?.daily_limit]
  );
  const monthlyOptions = useMemo(
    () => withCurrent(options?.monthly || [], card?.monthly_limit),
    [options, card?.monthly_limit]
  );

  const tooHigh = daily !== null && monthly !== null && daily > monthly;
  const unchanged =
    card && daily === Number(card.daily_limit) && monthly === Number(card.monthly_limit);
  const canSave = !tooHigh && !unchanged;

  return (
    <CardSheet
      visible={visible}
      title="Spending Limits"
      subtitle="Choose the most this card can spend each day and each month."
      onClose={onClose}
      footer={
        <View>
          {tooHigh && (
            <Text className="mb-3 text-center text-[13px] font-semibold text-[#ff8a8a]">
              The daily limit can't be higher than the monthly limit.
            </Text>
          )}
          {!!error && !tooHigh && (
            <Text className="mb-3 text-center text-[13px] font-semibold text-[#ff8a8a]">{error}</Text>
          )}
          <Pressable
            disabled={!canSave}
            onPress={() => onSave({ daily_limit: daily, monthly_limit: monthly })}
            className={`h-[52px] items-center justify-center rounded-xl bg-[#14d878] active:opacity-85 ${
              canSave ? "" : "opacity-40"
            }`}
          >
            <Text className="text-[16px] font-bold text-white">Save Limits</Text>
          </Pressable>
        </View>
      }
    >
      <Text className="mb-2 mt-1 text-[15px] font-bold text-white">Daily limit</Text>
      {dailyOptions.map((n) => (
        <RadioRow key={`d${n}`} label={naira(n)} selected={daily === n} onPress={() => setDaily(n)} />
      ))}

      <Text className="mb-2 mt-4 text-[15px] font-bold text-white">Monthly limit</Text>
      {monthlyOptions.map((n) => (
        <RadioRow key={`m${n}`} label={naira(n)} selected={monthly === n} onPress={() => setMonthly(n)} />
      ))}
    </CardSheet>
  );
}