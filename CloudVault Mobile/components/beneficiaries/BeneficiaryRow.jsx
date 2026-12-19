import React from "react";
import { Pressable, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import BankLogo from "../transfer/BankLogo";

/*
  One saved account.
  - item: { id, name, account_number, bank_name, logo_url }
  - onPick: the row was tapped (use this account)
  - onDelete: the bin was tapped
*/
export default function BeneficiaryRow({ item, onPick, onDelete }) {
  return (
    <View className="mb-2.5 flex-row items-center rounded-2xl border border-white/15 bg-[rgba(8,24,34,0.78)]">
      <Pressable onPress={() => onPick(item)} className="flex-1 flex-row items-center py-3 pl-4 active:opacity-70">
        <BankLogo bank={{ name: item.bank_name, logo_url: item.logo_url }} size={40} />
        <View className="ml-3 flex-1">
          <Text className="text-[15px] font-bold text-white" numberOfLines={1}>
            {item.name}
          </Text>
          <Text className="mt-0.5 text-[12.5px] text-white/55" numberOfLines={1}>
            {item.bank_name} • {item.account_number}
          </Text>
        </View>
      </Pressable>

      <Pressable
        onPress={() => onDelete(item)}
        hitSlop={6}
        className="h-[52px] w-[52px] items-center justify-center active:opacity-60"
        accessibilityLabel="Remove beneficiary"
      >
        <Feather name="trash-2" size={18} color="rgba(255,255,255,0.6)" />
      </Pressable>
    </View>
  );
}