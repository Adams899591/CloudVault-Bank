import React from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";

import GlassBackground from "../../../components/GlassBackground";
import { LEGAL_DOCS, LEGAL_ORDER , SUPPORT_EMAIL} from "../../../components/legal/legalContent";

const MINT = "#34e6a0";

export default function LegalDocumentScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { doc: slug } = useLocalSearchParams();
  const doc = LEGAL_DOCS[slug];

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/screens/legal");
  };

  const emailSupport = async () => {
    try {
      await Linking.openURL(`mailto:${SUPPORT_EMAIL}`);
    } catch (e) {}
  };

  return (
    <GlassBackground dim={0.3}>
      <View
        className="flex-1"
        style={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 16,
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
        }}
      >
        {/* header */}
        <View className="mb-4 flex-row items-center">
          <Pressable
            onPress={goBack}
            hitSlop={10}
            className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
          >
            <Feather name="arrow-left" size={24} color="#fff" />
          </Pressable>
          <Text className="flex-1 text-center text-[18px] font-bold text-white" numberOfLines={1}>
            {doc ? doc.title : "Document"}
          </Text>
          <View className="h-10 w-10" />
        </View>

        {/* full-height glass card */}
        <View className="flex-1 overflow-hidden rounded-[28px] border border-white/15 bg-[rgba(6,20,28,0.72)]">
          {!doc ? (
            <View className="flex-1 items-center justify-center px-6">
              <MaterialCommunityIcons name="file-question-outline" size={46} color="rgba(255,255,255,0.6)" />
              <Text className="mt-4 text-center text-[15px] text-white/80">
                This document could not be found.
              </Text>
              <Pressable
                onPress={goBack}
                className="mt-6 h-12 items-center justify-center rounded-xl bg-[#14d878] px-8 active:opacity-85"
              >
                <Text className="text-[15px] font-bold text-white">Go back</Text>
              </Pressable>
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: 20, paddingTop: 24, paddingBottom: 28 }}
            >
              <View className="flex-row items-center">
                <View className="h-12 w-12 items-center justify-center rounded-full border border-[rgba(52,230,160,0.45)] bg-[rgba(8,44,40,0.85)]">
                  <MaterialCommunityIcons name={doc.icon} size={26} color={MINT} />
                </View>
                <View className="ml-3 flex-1">
                  <Text className="text-[20px] font-extrabold text-white">{doc.title}</Text>
                  <Text className="mt-0.5 text-[12.5px] text-white/55">Last updated {doc.updated}</Text>
                </View>
              </View>

              <Text className="mt-5 text-[14.5px] leading-[22px] text-white/80">{doc.intro}</Text>

              {doc.sections.map((s) => (
                <View key={s.heading} className="mt-6">
                  <Text className="text-[16.5px] font-bold text-white">{s.heading}</Text>

                  {s.paragraphs?.map((p, i) => (
                    <Text key={i} className="mt-2 text-[14.5px] leading-[22px] text-white/75">
                      {p}
                    </Text>
                  ))}

                  {s.bullets?.map((b, i) => (
                    <View key={i} className="mt-2 flex-row pr-2">
                      <View className="mr-3 mt-[9px] h-[6px] w-[6px] rounded-full bg-[#34e6a0]" />
                      <Text className="flex-1 text-[14.5px] leading-[22px] text-white/75">{b}</Text>
                    </View>
                  ))}

                  {s.after?.map((p, i) => (
                    <Text key={i} className="mt-3 text-[14.5px] leading-[22px] text-white/75">
                      {p}
                    </Text>
                  ))}
                </View>
              ))}

              {/* contact */}
              <View className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-4">
                <Text className="text-[14px] font-bold text-white">Questions about this document?</Text>
                <Pressable onPress={emailSupport} hitSlop={8} className="mt-1.5 active:opacity-70">
                  <Text className="text-[14px] font-semibold text-[#34e6a0]">{SUPPORT_EMAIL}</Text>
                </Pressable>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </GlassBackground>
  );
}