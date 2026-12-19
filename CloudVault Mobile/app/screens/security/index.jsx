import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import GlassBackground from "../../../components/GlassBackground";

/* ---------- CHANGE THESE: the screens each row opens ---------- */
const BACK_FALLBACK = "/more";

const LOGIN_ITEMS = [
  { label: "Change Password", icon: "key-outline", route: "/screens/security/Password" },
  { label: "Transaction PIN", icon: "keypad-outline", route: "/screens/security/Pin" },
];

const BIOMETRIC_ITEMS = [
  { label: "Fingerprint Login", icon: "fingerprint", mci: true, route: "/screens/security/Fingerprint" },
  // { label: "Face Unlock", icon: "face-recognition", mci: true, route: "/screens/security/face" },
];

// const IDENTITY_ITEMS = [
//   { label: "BVN Verification", icon: "shield-checkmark-outline", route: "/screens/security/bvn" },
// ];

function MenuRow({ item, last, onPress }) {
  return (
    <Pressable
      onPress={() => onPress(item.route)}
      className={`flex-row items-center py-3.5 active:opacity-70 ${last ? "" : "border-b border-white/10"}`}
    >
      {item.mci ? (
        <MaterialCommunityIcons name={item.icon} size={22} color="#fff" />
      ) : (
        <Ionicons name={item.icon} size={22} color="#fff" />
      )}
      <Text className="ml-3 flex-1 text-base text-white">{item.label}</Text>
      <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.6)" />
    </Pressable>
  );
}

function Section({ title, items, onPress }) {
  return (
    <View className="mt-5 rounded-3xl border border-white/20 bg-[rgba(46,60,78,0.8)] px-4 pb-1 pt-4 shadow-lg">
      <Text className="mb-1 text-[17px] font-bold text-white">{title}</Text>
      {items.map((item, i) => (
        <MenuRow key={item.label} item={item} last={i === items.length - 1} onPress={onPress} />
      ))}
    </View>
  );
}

export default function Security() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(BACK_FALLBACK);
  };

  return (
    <GlassBackground dim={0.3}>
      <StatusBar style="light" />
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 24, // no tab bar on this screen
          paddingLeft: insets.left + 18,
          paddingRight: insets.right + 18,
        }}
      >
        {/* Back arrow + title */}
        <View className="flex-row items-center justify-between">
          <Pressable onPress={goBack} hitSlop={10} className="h-10 w-10 justify-center active:opacity-70">
            <Ionicons name="chevron-back" size={26} color="#fff" />
          </Pressable>
          <Text className="text-[20px] font-extrabold text-white">Security & Biometrics</Text>
          <View className="h-10 w-10" />
        </View>

        <Section title="Password & PIN" items={LOGIN_ITEMS} onPress={(r) => router.push(r)} />
        <Section title="Biometrics" items={BIOMETRIC_ITEMS} onPress={(r) => router.push(r)} />
        {/* <Section title="Identity" items={IDENTITY_ITEMS} onPress={(r) => router.push(r)} /> */}
      </ScrollView>
    </GlassBackground>
  );
}