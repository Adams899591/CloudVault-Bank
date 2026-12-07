import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";

import GlassBackground from "../../../components/GlassBackground";
import { LEGAL_DOCS, LEGAL_ORDER } from "../../../components/legal/legalContent";

export default function LegalScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/more");
  };

  return (
    <GlassBackground dim={0.3}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 28,
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
        }}
      >
        {/* header */}
        <View className="mb-5 flex-row items-center">
          <Pressable
            onPress={goBack}
            hitSlop={10}
            className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
          >
            <Feather name="arrow-left" size={24} color="#fff" />
          </Pressable>
          <Text className="flex-1 text-center text-[18px] font-bold text-white">Privacy & Legal</Text>
          <View className="h-10 w-10" />
        </View>

        <View className="rounded-[26px] border border-white/15 bg-[rgba(30,42,58,0.7)] px-4 pb-1 pt-4">
          <Text className="mb-1 text-[20px] font-extrabold text-white">Legal documents</Text>

          {LEGAL_ORDER.map((slug, i) => {
            const doc = LEGAL_DOCS[slug];
            const last = i === LEGAL_ORDER.length - 1;

            return (
              <Pressable
                key={slug}
                onPress={() => router.push(`/screens/legal/${slug}`)}
                className={`flex-row items-center py-4 active:opacity-70 ${
                  last ? "" : "border-b border-white/10"
                }`}
              >
                <MaterialCommunityIcons name={doc.icon} size={26} color="#fff" />
                <View className="ml-4 flex-1">
                  <Text className="text-[17px] font-semibold text-white">{doc.title}</Text>
                  <Text className="mt-0.5 text-[12.5px] text-white/55">{doc.subtitle}</Text>
                </View>
                <Feather name="chevron-right" size={22} color="rgba(255,255,255,0.65)" />
              </Pressable>
            );
          })}
        </View>

        <View className="mt-5 flex-row items-start px-2">
          <MaterialCommunityIcons name="information-outline" size={16} color="rgba(255,255,255,0.5)" />
          <Text className="ml-2 flex-1 text-[12.5px] leading-[18px] text-white/50">
            These documents explain your rights and ours. If anything is unclear, please contact support.
          </Text>
        </View>
      </ScrollView>
    </GlassBackground>
  );
}