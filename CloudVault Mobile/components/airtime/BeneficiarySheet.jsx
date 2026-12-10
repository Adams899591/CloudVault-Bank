import React from "react";
import { Pressable, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import CardSheet from "../cards/CardSheet";
import { NetworkBadge } from "./NetworkChips";
import { formatPhone } from "./airtimeUtils";

/*
  Saved numbers. Tapping one fills the phone number and the network.
  - beneficiaries: [{ id, name, phone, network_id }]
  - networks: [{ id, code, name }]
*/
export default function BeneficiarySheet({ visible, beneficiaries, networks, onPick, onClose }) {
  const byId = Object.fromEntries(networks.map((n) => [n.id, n]));

  return (
    <CardSheet
      visible={visible}
      title="Saved Numbers"
      subtitle="Choose a number you saved before."
      onClose={onClose}
    >
      {beneficiaries.length === 0 ? (
        <View className="items-center py-8">
          <View className="h-[72px] w-[72px] items-center justify-center rounded-full border border-[rgba(52,230,160,0.4)] bg-[rgba(8,44,40,0.85)]">
            <MaterialCommunityIcons name="account-multiple-outline" size={34} color="#34e6a0" />
          </View>
          <Text className="mt-4 text-center text-[16px] font-bold text-white">No saved numbers yet</Text>
          <Text className="mt-1.5 px-4 text-center text-[13.5px] leading-[20px] text-white/60">
            Tick "Save as Beneficiary" when you buy, and the number will show here next time.
          </Text>
        </View>
      ) : (
        beneficiaries.map((b) => {
          const net = byId[b.network_id];
          return (
            <Pressable
              key={b.id}
              onPress={() => onPick(b)}
              className="mb-2 flex-row items-center rounded-xl border border-white/10 bg-white/5 px-4 py-3 active:opacity-70"
            >
              <NetworkBadge code={net?.code} name={net?.name} size={34} />
              <View className="ml-3 flex-1">
                <Text className="text-[15.5px] font-bold text-white">{formatPhone(b.phone)}</Text>
                <Text className="mt-0.5 text-[12.5px] text-white/55" numberOfLines={1}>
                  {[b.name, net?.name].filter(Boolean).join(" · ")}
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={22} color="rgba(255,255,255,0.55)" />
            </Pressable>
          );
        })
      )}
    </CardSheet>
  );
}