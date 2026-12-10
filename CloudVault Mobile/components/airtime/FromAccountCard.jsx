import React from "react";
import { Text, View } from "react-native";

import { money } from "./airtimeUtils";

/* The "From Account" glass card at the top of the page. */
export default function FromAccountCard({ balance, accountNumber, bankName = "CloudVault" }) {
  return (
    <View className="rounded-[22px] border border-white/15 bg-[rgba(8,24,34,0.78)] p-4">
      <View className="self-start rounded-full bg-white/10 px-3 py-1">
        <Text className="text-[12.5px] font-semibold text-white/80">From Account</Text>
      </View>

      <View className="mt-3 flex-row items-center justify-between">
        <Text className="text-[16px] font-semibold text-white">Available Balance</Text>
        <Text className="text-[20px] font-extrabold text-white">{money(balance)}</Text>
      </View>

      <Text className="mt-1 text-[13px] text-white/55">
        {accountNumber} • {bankName}
      </Text>
    </View>
  );
}