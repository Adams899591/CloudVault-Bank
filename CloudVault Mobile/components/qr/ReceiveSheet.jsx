import React from "react";
import { Pressable, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import CardSheet from "../cards/CardSheet";
import { MINT, mmss, money } from "../transfer/transferUtils";

/*
  Shown after a QR code is scanned, before any money moves.
  - qr: { amount, payer_name, note, seconds_left }
  - onConfirm: the user accepts the money
*/
export default function ReceiveSheet({ visible, qr, onConfirm, onClose }) {
  const rows = [
    { label: "From", value: qr?.payer_name || "" },
    { label: "Bank", value: qr?.bank_name || "CloudVault" },
    ...(qr?.note ? [{ label: "Note", value: qr.note }] : []),
    { label: "Valid for", value: mmss(qr?.seconds_left || 0) },
  ];

  return (
    <CardSheet
      visible={visible}
      title="Receive Money"
      subtitle="Check the details. The money goes to your main account."
      onClose={onClose}
      footer={
        <Pressable onPress={onConfirm} className="h-[50px] flex-row items-center justify-center rounded-xl bg-[#14d878] active:opacity-85">
          <Text className="text-[16px] font-bold text-white">Receive {money(qr?.amount)}</Text>
          <Feather name="arrow-right" size={18} color="#fff" style={{ marginLeft: 8 }} />
        </Pressable>
      }
    >
      <View className="items-center rounded-2xl border border-[rgba(52,230,160,0.35)] bg-white/5 px-4 py-4">
        <Text className="text-[13px] text-white/60">You will receive</Text>
        <Text className="mt-1 text-[34px] font-extrabold" style={{ color: MINT }}>
          {money(qr?.amount)}
        </Text>
      </View>

      <View className="mt-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-1">
        {rows.map((r, i) => (
          <View key={r.label} className={`flex-row items-center justify-between py-3 ${i === rows.length - 1 ? "" : "border-b border-white/10"}`}>
            <Text className="text-[13.5px] text-white/55">{r.label}</Text>
            <Text className="ml-3 flex-1 text-right text-[14px] font-semibold text-white" numberOfLines={2}>
              {r.value}
            </Text>
          </View>
        ))}
      </View>
    </CardSheet>
  );
}