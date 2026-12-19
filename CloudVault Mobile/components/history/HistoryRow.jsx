import React from "react";
import { Pressable, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { money } from "../transfer/transferUtils";

const MINT = "#34e6a0";

const STATUS = {
  completed: { label: "Completed", color: "#34e6a0" },
  pending: { label: "Pending", color: "#f5c84c" },
  failed: { label: "Failed", color: "#ff6b6b" },
};

// "2026-11-28T14:15:00+00:00" -> "02:15 PM" (the phone's own time)
const timeLabel = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${String(h % 12 || 12).padStart(2, "0")}:${m} ${h >= 12 ? "PM" : "AM"}`;
};

const iconFor = (item) => {
  if (item.category === "airtime") return "cellphone";
  if (item.category === "data") return "wifi";
  if (item.category === "qr_transfer") return "qrcode";
  return item.direction === "credit" ? "arrow-bottom-left" : "arrow-top-right";
};

/*
  One transaction line.
  - item: { id, direction: "debit" | "credit", category, title, subtitle, amount, status, created_at }
  - onPress(item): opens the receipt
*/
export default function HistoryRow({ item, onPress }) {
  const credit = item.direction === "credit";
  const st = STATUS[item.status] || STATUS.completed;
  const sub = [timeLabel(item.created_at), item.subtitle].filter(Boolean).join(" • ");

  return (
    <Pressable
      onPress={() => onPress(item)}
      className="mb-2.5 flex-row items-center rounded-2xl border border-white/15 bg-[rgba(8,24,34,0.78)] px-3.5 py-3 active:opacity-75"
    >
      <View
        className="h-[44px] w-[44px] items-center justify-center rounded-full"
        style={{ backgroundColor: credit ? "rgba(52,230,160,0.16)" : "rgba(255,255,255,0.1)" }}
      >
        <MaterialCommunityIcons name={iconFor(item)} size={22} color={credit ? MINT : "#fff"} />
      </View>

      <View className="ml-3 flex-1">
        <Text className="text-[15px] font-bold text-white" numberOfLines={1}>
          {item.title}
        </Text>
        <Text className="mt-0.5 text-[12px] text-white/55" numberOfLines={1}>
          {sub}
        </Text>
      </View>

      <View className="ml-2 items-end">
        <Text className="text-[15px] font-extrabold" style={{ color: credit ? MINT : "#fff" }}>
          {credit ? "+" : "-"}
          {money(item.amount)}
        </Text>
        <View className="mt-1 rounded-full px-2 py-0.5" style={{ backgroundColor: st.color + "26" }}>
          <Text className="text-[10.5px] font-bold" style={{ color: st.color }}>
            {st.label}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}