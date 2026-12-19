import React from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import FromAccountCard from "../airtime/FromAccountCard";
import { MINT, groupDigits, money } from "../transfer/transferUtils";

const QUICK = [2000, 5000, 10000, 20000];

/*
  The "Generate Code to Pay" form.
  - data: the options from /user/transfer/options (balance, account_number, qr limits)
  - amount: digits only, as text
*/
export default function GenerateForm({ data, amount, setAmount, note, setNote, canGenerate, onGenerate }) {
  const amountNum = Number(amount || 0);
  const min = data.qr?.min ?? 100;
  const max = data.qr?.max ?? 1000000;
  const tooMuch = amountNum > Number(data.balance || 0);

  return (
    <View>
      <Text className="mb-4 text-center text-[13.5px] leading-[20px] text-white/60">
        Enter an amount to generate a payment QR code. The person who scans it receives the money instantly.
      </Text>

      <FromAccountCard balance={data.balance} accountNumber={data.account_number} bankName={data.bank_name || "CloudVault"} />

      <View
        className={`mt-4 rounded-[22px] border bg-[rgba(8,24,34,0.78)] p-4 ${
          tooMuch ? "border-[#ff8a8a]" : "border-[rgba(52,230,160,0.45)]"
        }`}
      >
        <Text className="text-[13.5px] text-white/60">Enter Amount to Transfer</Text>
        <View className="mt-2 flex-row items-center">
          <Text className="mr-1 text-[28px] font-extrabold text-white">₦</Text>
          <TextInput
            value={groupDigits(amount)}
            onChangeText={(t) => setAmount(t.replace(/\D/g, "").slice(0, 7))}
            placeholder="0"
            placeholderTextColor="rgba(255,255,255,0.3)"
            keyboardType="number-pad"
            className="flex-1 text-[28px] font-extrabold text-white"
          />
        </View>

        <View className="mt-3 flex-row">
          {QUICK.map((v, i) => (
            <Pressable
              key={v}
              onPress={() => {
                Haptics.selectionAsync();
                setAmount(String(Math.min(max, amountNum + v)));
              }}
              className={`h-[34px] flex-1 items-center justify-center rounded-full border border-white/15 bg-white/10 active:opacity-70 ${
                i === QUICK.length - 1 ? "" : "mr-2"
              }`}
            >
              <Text className="text-[12px] font-semibold text-white/85" numberOfLines={1}>
                +₦{groupDigits(String(v))}
              </Text>
            </Pressable>
          ))}
        </View>

        {tooMuch ? (
          <Text className="mt-2.5 text-[12.5px] font-semibold text-[#ff8a8a]">That is more than your available balance.</Text>
        ) : (
          <Text className="mt-2.5 text-[12px] text-white/45">
            From {money(min)} to {money(max)}
          </Text>
        )}

        <TextInput
          value={note}
          onChangeText={(t) => setNote(t.slice(0, 60))}
          placeholder="Add Note / Description (Optional)"
          placeholderTextColor="rgba(255,255,255,0.35)"
          className="mt-3 h-[50px] rounded-xl border border-white/15 bg-white/10 px-4 text-[15px] text-white"
        />
      </View>

      <View className="mt-4 flex-row items-start rounded-2xl border border-white/15 bg-[rgba(8,24,34,0.78)] p-3.5">
        <MaterialCommunityIcons name="shield-lock-outline" size={22} color={MINT} />
        <View className="ml-3 flex-1">
          <Text className="text-[14px] font-bold text-white">Secured QR Transfer</Text>
          <Text className="mt-0.5 text-[12.5px] leading-[18px] text-white/60">
            Generating this code locks {amountNum ? money(amountNum) : "the amount"} for {data.qr?.minutes ?? 10} minutes, until it is
            scanned. If nobody scans it, the money is unlocked.
          </Text>
        </View>
      </View>

      <Pressable
        disabled={!canGenerate}
        onPress={onGenerate}
        className={`mt-5 h-[54px] flex-row items-center justify-center rounded-xl bg-[#14d878] active:opacity-85 ${
          canGenerate ? "" : "opacity-40"
        }`}
      >
        <Text className="text-[16.5px] font-bold text-white">Generate QR Code</Text>
        <Feather name="arrow-right" size={19} color="#fff" style={{ marginLeft: 8 }} />
      </Pressable>
    </View>
  );
}