import React from "react";
import { Image, Pressable, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

/* One chat bubble. Customer = right (green), assistant = left (glass).
   `time` is already formatted by the page. */
export default function MessageBubble({ item, time, onRetry }) {
  const mine = item.role === "user";

  return (
    <View className={`mb-3 flex-row ${mine ? "justify-end" : "justify-start"}`}>
      {!mine && (
        <View className="mr-2 mt-0.5 h-8 w-8 items-center justify-center rounded-full border border-[rgba(52,230,160,0.4)] bg-[rgba(8,44,40,0.85)]">
          <MaterialCommunityIcons name="headset" size={16} color="#34e6a0" />
        </View>
      )}

      <View className={`max-w-[78%] ${mine ? "items-end" : "items-start"}`}>
        <View
          className={`overflow-hidden rounded-[18px] ${
            mine
              ? "rounded-br-[6px] bg-[#14b86a]"
              : "rounded-bl-[6px] border border-white/15 bg-[rgba(8,24,34,0.82)]"
          }`}
          style={item.pending ? { opacity: 0.7 } : undefined}
        >
          {!!item.image_url && (
            <Image
              source={{ uri: item.image_url }}
              resizeMode="cover"
              className="h-[190px] w-[220px]"
            />
          )}
          {!!item.message && (
            <Text className="px-3.5 py-2.5 text-[15px] leading-[21px] text-white">{item.message}</Text>
          )}
        </View>

        {item.failed ? (
          <Pressable onPress={() => onRetry && onRetry(item)} hitSlop={8} className="mt-1 flex-row items-center">
            <MaterialCommunityIcons name="alert-circle-outline" size={14} color="#ff8a8a" />
            <Text className="ml-1 text-[12px] font-semibold text-[#ff9a9a]">
              {item.error || "Not sent."} Tap to retry
            </Text>
          </Pressable>
        ) : (
          !!time && <Text className="mt-1 text-[11px] text-white/45">{item.pending ? "Sending..." : time}</Text>
        )}
      </View>
    </View>
  );
}