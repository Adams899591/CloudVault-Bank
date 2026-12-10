import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import api, { errorMessage } from "../../lib/api";
import PinBoxes from "../security/PinBoxes";
import PinKeypad from "../security/PinKeypad";
import CardSheet from "./CardSheet";
import { BRAND_LABELS } from "./cardAssets";

const RED = "#ff6b6b";

/*
  Removing a card takes two steps:
  1. a warning (this cannot be undone)
  2. the transaction PIN
  - onRemoved(cardId): called when the server has removed the card
*/
export default function RemoveCardSheet({ visible, card, onClose, onRemoved, onAuthError }) {
  const [phase, setPhase] = useState("warn"); // warn | pin | loading
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const locked = useRef(false);

  // start clean every time the sheet opens or a different card is chosen
  useEffect(() => {
    setPhase("warn");
    setValue("");
    setError("");
    locked.current = false;
  }, [visible, card?.id]);

  const submit = async (pin) => {
    locked.current = true;
    setPhase("loading");
    setError("");

    try {
      await api.delete(`/user/cards/${card.id}`, { data: { pin }, silent: true });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onRemoved?.(card.id);
    } catch (e) {
      if (e?.response?.status === 401) {
        onAuthError?.();
        return;
      }
      setPhase("pin");
      setValue("");
      setError(errorMessage(e));
      setShakeKey((k) => k + 1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      locked.current = false;
    }
  };

  const onPress = (digit) => {
    if (locked.current || phase !== "pin" || value.length >= 4) return;
    setError("");
    const next = value + digit;
    setValue(next);
    if (next.length === 4) submit(next);
  };

  const onDelete = () => {
    if (locked.current || phase !== "pin" || !value.length) return;
    setError("");
    setValue((v) => v.slice(0, -1));
  };

  const renderWarn = () => (
    <View>
      {/* which card */}
      <View className="flex-row items-center rounded-2xl border border-white/10 bg-white/5 p-4">
        <View className="h-11 w-11 items-center justify-center rounded-full bg-white/10">
          <MaterialCommunityIcons name="credit-card-outline" size={22} color="#fff" />
        </View>
        <View className="ml-3 flex-1">
          <Text className="text-[15px] font-bold text-white">
            {BRAND_LABELS[card?.brand] || "Card"} •••• {card?.last_four}
          </Text>
          <Text className="mt-0.5 text-[12.5px] text-white/60" numberOfLines={1}>
            {card?.holder} · Expires {card?.expiry}
          </Text>
        </View>
      </View>

      {/* warning */}
      <View className="mt-4 flex-row items-start rounded-2xl border border-[rgba(255,107,107,0.4)] bg-[rgba(255,107,107,0.1)] p-4">
        <MaterialCommunityIcons name="alert-outline" size={22} color={RED} />
        <View className="ml-3 flex-1">
          <Text className="text-[15px] font-bold text-[#ff9a9a]">This cannot be undone</Text>
          <Text className="mt-1 text-[13.5px] leading-[20px] text-white/75">
            Once this card is removed it stops working straight away and you can't get it back. You can
            create a new card afterwards.
          </Text>
        </View>
      </View>
    </View>
  );

  const renderPin = () => (
    <View>
      <View className="mt-1 items-center">
        <PinBoxes value={value} error={!!error} shakeKey={shakeKey} />
        <View className="mb-4 mt-4 min-h-[22px] items-center justify-center">
          {phase === "loading" ? (
            <View className="flex-row items-center">
              <ActivityIndicator size="small" color={RED} />
              <Text className="ml-2 text-[13.5px] text-white/70">Removing card…</Text>
            </View>
          ) : !!error ? (
            <Text className="px-4 text-center text-[13.5px] font-semibold text-[#ff8a8a]">{error}</Text>
          ) : (
            <Text className="text-[13px] text-white/55">Enter your 4-digit transaction PIN</Text>
          )}
        </View>
      </View>
      <PinKeypad onPress={onPress} onDelete={onDelete} disabled={phase === "loading"} />
    </View>
  );

  const footer =
    phase === "warn" ? (
      <View>
        <Pressable
          onPress={() => setPhase("pin")}
          className="h-[52px] items-center justify-center rounded-xl bg-[#e5484d] active:opacity-85"
        >
          <Text className="text-[16px] font-bold text-white">Remove Card</Text>
        </Pressable>
        <Pressable
          onPress={onClose}
          className="mt-3 h-[52px] items-center justify-center rounded-xl border border-white/30 active:opacity-70"
        >
          <Text className="text-[16px] font-semibold text-white">Cancel</Text>
        </Pressable>
      </View>
    ) : (
      <Pressable
        disabled={phase === "loading"}
        onPress={() => {
          setValue("");
          setError("");
          setPhase("warn");
        }}
        className={`h-[52px] items-center justify-center rounded-xl border border-white/30 active:opacity-70 ${
          phase === "loading" ? "opacity-40" : ""
        }`}
      >
        <Text className="text-[16px] font-semibold text-white">Back</Text>
      </Pressable>
    );

  return (
    <CardSheet
      visible={visible}
      title="Remove Card"
      subtitle={
        phase === "warn"
          ? "Please read this before you continue."
          : "Confirm with your transaction PIN to remove this card."
      }
      onClose={onClose}
      footer={footer}
    >
      {phase === "warn" ? renderWarn() : renderPin()}
    </CardSheet>
  );
}