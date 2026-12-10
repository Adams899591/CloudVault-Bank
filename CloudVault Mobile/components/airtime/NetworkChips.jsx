import React from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { NETWORK_COLORS, NETWORK_LOGOS } from "./airtimeAssets";

export function NetworkBadge({ code, name, size = 30 }) {
  const logo = NETWORK_LOGOS[code];
  if (logo) {
    return <Image source={logo} style={{ width: size, height: size }} resizeMode="contain" />;
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: NETWORK_COLORS[code] || "#2a6f9e",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontSize: size * 0.46, fontWeight: "900", color: code === "mtn" ? "#111" : "#fff" }}>
        {String(name || "?").charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

/*
  Row of networks. The chosen one gets a green border and a check.
  - networks: [{ id, code, name }]
*/
export default function NetworkChips({ networks, value, onChange }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingRight: 8, paddingTop: 8 }}
    >
      {networks.map((n) => {
        const on = n.id === value;
        return (
          <Pressable
            key={n.id}
            onPress={() => {
              Haptics.selectionAsync();
              onChange(n.id);
            }}
            className={`mr-2.5 h-[56px] flex-row items-center rounded-xl border px-3.5 active:opacity-80 ${
              on ? "border-[#34e6a0] bg-[rgba(52,230,160,0.1)]" : "border-white/15 bg-white/10"
            }`}
          >
            <NetworkBadge code={n.code} name={n.name} />
            <Text className={`ml-2.5 text-[15px] ${on ? "font-extrabold text-white" : "font-semibold text-white/80"}`}>
              {n.name}
            </Text>

            {on && (
              <View className="absolute -right-1.5 -top-2 h-[20px] w-[20px] items-center justify-center rounded-full bg-[#14d878]">
                <Feather name="check" size={13} color="#fff" />
              </View>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}