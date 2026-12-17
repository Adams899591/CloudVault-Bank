import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import CardSheet from "../cards/CardSheet";
import { CompactPinPad } from "../airtime/CompactPin";
import { PinEntry, SheetButton, SummaryRows } from "./SavingsPinSheet";
import { AMBER, MINT, groupDigits, money } from "./savingsUtils";

const MIN = 100;

/*
  Withdraw money from a plan to the main account, in two steps in one sheet:
  1) the amount, typed on our own number pad (nothing from the phone's keyboard)
  2) the transaction PIN
  - plan: { title, saved, early }
  - feeRate: 0.1 means 10%
  - onConfirm({ amount, pin })
*/
export default function WithdrawSheet({ visible, plan, feeRate = 0.1, error, shakeKey, onConfirm, onClose }) {
  const [stage, setStage] = useState("amount"); // amount | pin
  const [digits, setDigits] = useState("");
  const [pin, setPin] = useState("");
  const [problem, setProblem] = useState("");

  const saved = Number(plan?.saved || 0);
  const amount = Number(digits || 0);
  const early = !!plan?.early;
  const fee = early ? Math.round(amount * feeRate * 100) / 100 : 0;
  const receive = Math.max(0, amount - fee);

  // a new start each time the sheet opens. When it comes back after a wrong PIN it stays on the PIN step.
  useEffect(() => {
    if (visible) {
      setPin("");
      if (!error) {
        setStage("amount");
        setDigits("");
        setProblem("");
      }
    }
  }, [visible]);

  const tapDigit = (d) => {
    setProblem("");
    setDigits((v) => (v.length >= 9 ? v : v === "" && d === "0" ? v : v + d));
  };

  const next = () => {
    if (!amount) return setProblem("Enter an amount.");
    if (amount < MIN) return setProblem(`The smallest withdrawal is ${money(MIN)}.`);
    if (amount > saved) return setProblem("You do not have that much saved in this plan.");
    Haptics.selectionAsync();
    setStage("pin");
  };

  const rows = [
    { label: "Withdraw from", value: plan?.title || "" },
    { label: "Amount", value: money(amount) },
    { label: early ? `Fee (${Math.round(feeRate * 100)}%)` : "Fee", value: early ? `-${money(fee)}` : money(0), color: early ? AMBER : MINT },
    { label: "You receive", value: money(receive), color: MINT },
  ];

  if (stage === "pin") {
    const ready = pin.length === 4;

    return (
      <CardSheet
        visible={visible}
        title="Confirm Withdrawal"
        subtitle="The money goes to your main account."
        onClose={onClose}
        footer={<SheetButton label={`Withdraw ${money(amount)}`} disabled={!ready} onPress={() => ready && onConfirm({ amount, pin })} />}
      >
        <SummaryRows rows={rows} />
        <PinEntry
          value={pin}
          error={error}
          shakeKey={shakeKey}
          reserve={340 + rows.length * 26}
          onPress={(d) => setPin((v) => (v.length >= 4 ? v : v + d))}
          onDelete={() => setPin((v) => v.slice(0, -1))}
        />
        <Pressable onPress={() => setStage("amount")} className="mb-1 self-center px-3 py-1 active:opacity-70">
          <Text className="text-[13px] font-semibold text-[#34e6a0]">Change amount</Text>
        </Pressable>
      </CardSheet>
    );
  }

  return (
    <CardSheet
      visible={visible}
      title="Withdraw"
      subtitle={`${money(saved)} saved in ${plan?.title || "this plan"}.`}
      onClose={onClose}
      footer={<SheetButton label="Continue" onPress={next} />}
    >
      <View className="items-center rounded-2xl border border-[rgba(52,230,160,0.35)] bg-white/5 px-4 py-3">
        <Text className="text-[12.5px] text-white/55">Amount to withdraw</Text>
        <Text className="mt-1 text-[32px] font-extrabold text-white" numberOfLines={1} adjustsFontSizeToFit>
          ₦{digits ? groupDigits(digits) : "0"}
        </Text>
        <Pressable
          onPress={() => {
            Haptics.selectionAsync();
            setProblem("");
            setDigits(String(Math.floor(saved)));
          }}
          className="mt-1 rounded-full bg-white/10 px-3 py-1 active:opacity-70"
        >
          <Text className="text-[12px] font-semibold text-white/80">Withdraw all</Text>
        </Pressable>
      </View>

      <View className="mb-1 mt-2 flex-row items-center justify-center">
        <Feather name={early ? "alert-circle" : "check-circle"} size={13} color={early ? AMBER : MINT} />
        <Text className="ml-1.5 text-[12.5px]" style={{ color: early ? AMBER : MINT }}>
          {early
            ? `Fee ${money(fee)} (${Math.round(feeRate * 100)}%) · You receive ${money(receive)}`
            : "No fee. This plan is finished."}
        </Text>
      </View>

      <View className="mb-1 min-h-[18px] items-center justify-center">
        {!!problem && <Text className="text-center text-[12.5px] font-semibold text-[#ff8a8a]">{problem}</Text>}
      </View>

      <CompactPinPad onPress={tapDigit} onDelete={() => setDigits((v) => v.slice(0, -1))} reserve={430} />
    </CardSheet>
  );
}