import React, { useEffect, useState } from "react";
import { Pressable, Switch, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import CardSheet from "./CardSheet";

const MINT = "#34e6a0";

function SettingRow({ icon, title, subtitle, value, onChange, last }) {
  return (
    <View className={`flex-row items-center py-4 ${last ? "" : "border-b border-white/10"}`}>
      <View className="h-11 w-11 items-center justify-center rounded-full bg-white/10">
        <MaterialCommunityIcons name={icon} size={22} color="#fff" />
      </View>
      <View className="ml-3 flex-1 pr-3">
        <Text className="text-[16px] font-bold text-white">{title}</Text>
        <Text className="mt-0.5 text-[12.5px] leading-[18px] text-white/60">{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: "rgba(255,255,255,0.2)", true: "rgba(52,230,160,0.55)" }}
        thumbColor={value ? MINT : "#d7dde2"}
        ios_backgroundColor="rgba(255,255,255,0.2)"
      />
    </View>
  );
}

/*
  Online and international use of the card.
  - onSave({ online_enabled, international_enabled })
*/
export default function CardSettingsSheet({ visible, card, error, onSave, onClose }) {
  const [online, setOnline] = useState(true);
  const [international, setInternational] = useState(false);

  useEffect(() => {
    if (visible && card) {
      setOnline(!!card.online_enabled);
      setInternational(!!card.international_enabled);
    }
  }, [visible, card?.id]);

  const unchanged =
    card && online === !!card.online_enabled && international === !!card.international_enabled;

  return (
    <CardSheet
      visible={visible}
      title="Card Settings"
      subtitle="Decide where this card can be used."
      onClose={onClose}
      footer={
        <View>
          {!!error && (
            <Text className="mb-3 text-center text-[13px] font-semibold text-[#ff8a8a]">{error}</Text>
          )}
          <Pressable
            disabled={unchanged}
            onPress={() => onSave({ online_enabled: online, international_enabled: international })}
            className={`h-[52px] items-center justify-center rounded-xl bg-[#14d878] active:opacity-85 ${
              unchanged ? "opacity-40" : ""
            }`}
          >
            <Text className="text-[16px] font-bold text-white">Save Settings</Text>
          </Pressable>
        </View>
      }
    >
      <View className="rounded-2xl border border-white/10 bg-white/5 px-4">
        <SettingRow
          icon="web"
          title="Online payments"
          subtitle="Pay on websites and inside apps."
          value={online}
          onChange={setOnline}
        />
        <SettingRow
          icon="earth"
          title="International transactions"
          subtitle="Use this card outside Nigeria."
          value={international}
          onChange={setInternational}
          last
        />
      </View>
    </CardSheet>
  );
}