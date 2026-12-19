import React, { useEffect, useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import CardSheet from "../cards/CardSheet";
import BankLogo from "./BankLogo";
import { MINT } from "./transferUtils";

/*
  The list of banks, in a bottom sheet, with a search box.
  - banks: [{ id, name, logo_url }]
  - selectedId: the bank picked now
  - onSelect(bank)
*/
export default function BankSheet({ visible, banks = [], selectedId, onSelect, onClose }) {
  const [q, setQ] = useState("");

  useEffect(() => {
    if (visible) setQ("");
  }, [visible]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? banks.filter((b) => b.name.toLowerCase().includes(t)) : banks;
  }, [banks, q]);

  return (
    <CardSheet visible={visible} title="Select Bank" subtitle="Choose the bank of the person you are paying." onClose={onClose}>
      <View className="mb-3 h-[46px] flex-row items-center rounded-xl border border-white/15 bg-white/10 px-3">
        <Feather name="search" size={18} color="rgba(255,255,255,0.6)" />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search bank"
          placeholderTextColor="rgba(255,255,255,0.4)"
          autoCorrect={false}
          className="ml-2 flex-1 text-[15px] text-white"
        />
        {!!q && (
          <Pressable onPress={() => setQ("")} hitSlop={8}>
            <Feather name="x" size={17} color="rgba(255,255,255,0.7)" />
          </Pressable>
        )}
      </View>

      {list.length === 0 ? (
        <Text className="py-8 text-center text-[14px] text-white/55">No bank found.</Text>
      ) : (
        list.map((b, i) => {
          const on = b.id === selectedId;
          return (
            <Pressable
              key={b.id}
              onPress={() => {
                Haptics.selectionAsync();
                onSelect(b);
              }}
              className={`flex-row items-center py-3 active:opacity-70 ${i === list.length - 1 ? "" : "border-b border-white/10"}`}
            >
              <BankLogo bank={b} size={36} />
              <Text className={`ml-3 flex-1 text-[15.5px] ${on ? "font-extrabold text-white" : "font-medium text-white/90"}`}>
                {b.name}
              </Text>
              {on && <Feather name="check-circle" size={20} color={MINT} />}
            </Pressable>
          );
        })
      )}
    </CardSheet>
  );
}