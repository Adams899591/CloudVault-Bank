import React from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";

import GlassBackground from "../../../components/GlassBackground";

export default function BillsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  return (
    <GlassBackground dim={0.3}>
      <View
        className="flex-1"
        style={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 24,
          paddingLeft: insets.left + 20,
          paddingRight: insets.right + 20,
        }}
      >
        {/* header */}
        <View className="flex-row items-center">
          <Pressable onPress={goBack} hitSlop={10} className="h-10 w-10 items-center justify-center rounded-full active:opacity-70">
            <Feather name="arrow-left" size={24} color="#fff" />
          </Pressable>
          <Text className="flex-1 text-center text-[19px] font-bold text-white">Pay Bills</Text>
          <View className="h-10 w-10" />
        </View>

        {/* message */}
        <View className="flex-1 items-center justify-center">
          <View className="w-full items-center rounded-[26px] border border-white/15 bg-[rgba(8,24,34,0.78)] px-6 py-10">
            <View className="h-[84px] w-[84px] items-center justify-center rounded-full border border-[rgba(52,230,160,0.4)] bg-[rgba(8,44,40,0.85)]">
              <MaterialCommunityIcons name="receipt-text-clock-outline" size={40} color="#34e6a0" />
            </View>

            <View className="mt-5 rounded-full border border-[rgba(255,179,107,0.45)] bg-[rgba(255,179,107,0.12)] px-3.5 py-1">
              <Text className="text-[12px] font-bold text-[#ffb36b]">COMING SOON</Text>
            </View>

            <Text className="mt-4 text-center text-[20px] font-extrabold text-white">Bills Payment</Text>
            <Text className="mt-2 text-center text-[14px] leading-[21px] text-white/65">
              This feature is yet to be worked on. We will let you know as soon as you can pay your bills here.
            </Text>
          </View>
        </View>

        {/* button */}
        <Pressable onPress={goBack} className="h-[54px] items-center justify-center rounded-xl bg-[#14d878] active:opacity-85">
          <Text className="text-[16.5px] font-bold text-white">Go Back</Text>
        </Pressable>
      </View>
    </GlassBackground>
  );
}