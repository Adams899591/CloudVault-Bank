import React from "react";
import { Image, Pressable, TextInput, View } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";

/* The bottom bar: "+" (attach picture), the text box and the green send button.
   A picked picture shows as a small thumbnail above the bar. */
export default function Composer({ value, onChange, onSend, onAttach, image, onRemoveImage, busy, bottomPad, sidePad }) {
  const canSend = (value.trim().length > 0 || !!image) && !busy;

  return (
    <View style={{ paddingBottom: bottomPad, paddingLeft: sidePad, paddingRight: sidePad }} className="pt-2">
      {!!image && (
        <View className="mb-2 flex-row">
          <View>
            <Image source={{ uri: image.uri }} className="h-[68px] w-[68px] rounded-xl border border-white/20" />
            <Pressable
              onPress={onRemoveImage}
              hitSlop={8}
              className="absolute -right-2 -top-2 h-6 w-6 items-center justify-center rounded-full bg-[#1b2a34] border border-white/25"
            >
              <Feather name="x" size={14} color="#fff" />
            </Pressable>
          </View>
        </View>
      )}

      <View className="flex-row items-end">
        <Pressable
          onPress={onAttach}
          disabled={busy}
          className="mb-[2px] h-[46px] w-[46px] items-center justify-center rounded-full border border-white/15 bg-white/10 active:opacity-70"
          style={busy ? { opacity: 0.5 } : undefined}
        >
          <Feather name="plus" size={22} color="#fff" />
        </Pressable>

        <View className="mx-2 min-h-[50px] flex-1 justify-center rounded-[25px] border border-white/15 bg-white/10 px-4">
          <TextInput
            value={value}
            onChangeText={onChange}
            placeholder="Type a message..."
            placeholderTextColor="rgba(255,255,255,0.45)"
            multiline
            maxLength={2000}
            style={{ maxHeight: 120, paddingTop: 12, paddingBottom: 12 }}
            className="text-[15px] text-white"
          />
        </View>

        <Pressable
          onPress={onSend}
          disabled={!canSend}
          className="mb-[2px] h-[46px] w-[46px] items-center justify-center rounded-full bg-[#14d878] active:opacity-85"
          style={!canSend ? { opacity: 0.45 } : undefined}
        >
          <MaterialCommunityIcons name="send" size={21} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}