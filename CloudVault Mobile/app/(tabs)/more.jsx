import React, { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import GlassBackground from "../../components/GlassBackground";
import AppModal from "../../components/AppModal";
import api from "../../lib/api";
import { clearSession } from "../../lib/session";
// import { usePushNotifications } from "../../firebase/pushNotification";
// import { removePushToken } from "../firebase/pushNotification";

/* ---------- CHANGE THESE: the screens each row opens ---------- */
const LOGIN_ROUTE = "/auth/login";

const ACCOUNT_ITEMS = [
  { label: "Personal Information", icon: "person-outline", route: "/screens/profile" },
  { label: "Security & Biometrics", icon: "shield-checkmark-outline", route: "/screens/security" },
  { label: "Account Limits & Tier", icon: "card-outline", route: "/limits" },
];

const SUPPORT_ITEMS = [
  { label: "Notifications", icon: "notifications-outline", route: "/notifications" },
  { label: "Help & Support", icon: "help-circle-outline", route: "/screens/support" },
  { label: "Privacy & Legal", icon: "document-text-outline", route: "/screens/legal" },
];

function MenuRow({ item, last, onPress }) {
  return (
    <Pressable
      onPress={() => onPress(item.route)}
      className={`flex-row items-center py-3.5 active:opacity-70 ${last ? "" : "border-b border-white/10"}`}
    >
      <Ionicons name={item.icon} size={22} color="#fff" />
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

export default function More() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [confirmLogout, setConfirmLogout] = useState(false);

    // inside the layout component:
    // usePushNotifications();

  const version = Constants.expoConfig?.version ?? "1.0.0";

  const doLogout = async () => {
    setConfirmLogout(false);
    try {
      // await removePushToken();
      await api.post("/auth/logout"); // revokes the login token on the server
    } catch (e) {
      // even if the request fails, still log out on this phone
    }
    await clearSession();
    router.replace(LOGIN_ROUTE);
  };

  return (
    <GlassBackground dim={0.3}>
      <StatusBar style="light" />
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: 24, // the tab bar already handles the bottom safe area
          paddingLeft: insets.left + 18,
          paddingRight: insets.right + 18,
        }}
      >
        {/* Title only: no back arrow, because More is a tab */}
        <View className="items-center">
          <Text className="text-[22px] font-extrabold text-white">More</Text>
        </View>

        <Section title="Account Information" items={ACCOUNT_ITEMS} onPress={(r) => router.push(r)} />
        <Section title="Preferences & Support" items={SUPPORT_ITEMS} onPress={(r) => router.push(r)} />

        <Pressable
          onPress={() => setConfirmLogout(true)}
          className="mt-5 flex-row items-center justify-center rounded-2xl border border-white/20 bg-[rgba(46,60,78,0.8)] py-3.5 active:opacity-70"
        >
          <Ionicons name="log-out-outline" size={22} color="#ff6b5e" />
          <Text className="ml-2 text-base font-medium text-[#ff6b5e]">Log Out</Text>
        </Pressable>

        <Text className="mt-4 text-center text-[13px] text-white/50">App Version {version}</Text>
      </ScrollView>

      <AppModal
        visible={confirmLogout}
        icon="logout"
        iconColor="#ff6b5e"
        title="Log out?"
        message="You will need to log in again to access your account."
        primaryLabel="Log Out"
        onPrimary={doLogout}
        secondaryLabel="Cancel"
        onSecondary={() => setConfirmLogout(false)}
        onClose={() => setConfirmLogout(false)}
      />
    </GlassBackground>
  );
}