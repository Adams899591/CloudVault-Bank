import React, { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";

import GlassBackground from "../../components/GlassBackground";

// ----- put the demo login details here -----
const DEMO_EMAIL = "usmanadams530@gmail.com";
const DEMO_PASSWORD = "password";
const DEMO_ACCOUNT = "3010000004";

export default function SignUpScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/auth/login");
  };

  return (
    <GlassBackground dim={0.3}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 24,
          paddingLeft: insets.left + 20,
          paddingRight: insets.right + 20,
        }}
      >
        {/* header */}
        <View className="mb-2 flex-row items-center">
          <Pressable onPress={goBack} hitSlop={10} className="h-10 w-10 items-center justify-center rounded-full active:opacity-70">
            <Feather name="arrow-left" size={24} color="#fff" />
          </Pressable>
          <Text className="flex-1 text-center text-[19px] font-bold text-white">Sign Up</Text>
          <View className="h-10 w-10" />
        </View>

        <View className="flex-1 justify-center">
          <Animated.View entering={FadeInDown.duration(450)}>
            {/* icon */}
            <View className="items-center">
              <View className="h-[96px] w-[96px] items-center justify-center rounded-full border border-[rgba(255,179,107,0.45)] bg-[rgba(60,36,8,0.7)]">
                <MaterialCommunityIcons name="account-lock-outline" size={46} color="#ffb36b" />
              </View>

              <View className="mt-5 rounded-full border border-[rgba(255,179,107,0.5)] bg-[rgba(255,179,107,0.14)] px-4 py-1.5">
                <Text className="text-[12px] font-bold tracking-[1.4px] text-[#ffb36b]">SIGN UP UNAVAILABLE</Text>
              </View>

              <Text className="mt-4 text-center text-[24px] font-bold text-white">
                Sign up isn't available yet
              </Text>
              <Text className="mt-2 px-2 text-center text-[14.5px] leading-[22px] text-white/65">
                New accounts can't be created right now. You can still explore CloudVault Bank by logging in with
                the demo account below.
              </Text>
            </View>

            {/* login details card */}
            <View className="mt-7 rounded-[22px] border border-white/15 bg-[rgba(8,24,34,0.78)] p-5">
              <View className="mb-4 flex-row items-center">
                <MaterialCommunityIcons name="key-variant" size={18} color="#34e6a0" />
                <Text className="ml-2 text-[14px] font-bold text-white">Use these details to log in</Text>
              </View>

              {/* email */}
              <Text className="mb-1.5 text-[12px] font-semibold uppercase tracking-[1px] text-white/50">Email</Text>
              <View className="mb-4 h-[50px] flex-row items-center rounded-xl border border-white/15 bg-white/10 px-3.5">
                <Feather name="mail" size={18} color="rgba(255,255,255,0.65)" />
                <Text selectable className="ml-3 flex-1 text-[15px] font-semibold text-white" numberOfLines={1}>
                  {DEMO_EMAIL}
                </Text>
              </View>


            {/* password */}
            <Text className="mb-1.5 text-[12px] font-semibold uppercase tracking-[1px] text-white/50">Password</Text>
            <View className="mb-4 h-[50px] flex-row items-center rounded-xl border border-white/15 bg-white/10 px-3.5">
              <Feather name="lock" size={18} color="rgba(255,255,255,0.65)" />
              <Text selectable={showPassword} className="ml-3 flex-1 text-[15px] font-semibold text-white" numberOfLines={1}>
                {showPassword ? DEMO_PASSWORD : "•".repeat(Math.max(DEMO_PASSWORD.length, 8))}
              </Text>
              <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={10} className="active:opacity-70">
                <Feather name={showPassword ? "eye-off" : "eye"} size={19} color="rgba(255,255,255,0.75)" />
              </Pressable>
            </View>

            {/* account number */}
            <Text className="mb-1.5 text-[12px] font-semibold uppercase tracking-[1px] text-white/50">Account Number</Text>
            <View className="h-[50px] flex-row items-center rounded-xl border border-white/15 bg-white/10 px-3.5">
              <Feather name="hash" size={18} color="rgba(255,255,255,0.65)" />
              <Text selectable className="ml-3 flex-1 text-[15px] font-semibold tracking-[1px] text-white" numberOfLines={1}>
                {DEMO_ACCOUNT}
              </Text>
            </View>
            </View>

            {/* button */}
            <Pressable
              onPress={() => router.replace("/auth/login")}
              className="mt-6 h-[54px] flex-row items-center justify-center rounded-2xl bg-[#14d878] active:opacity-85"
            >
              <Text className="text-[16px] font-bold text-white">Go to Login</Text>
              <Feather name="arrow-right" size={19} color="#fff" style={{ marginLeft: 8 }} />
            </Pressable>

            <Text className="mt-4 text-center text-[12.5px] text-white/45">Registration will open soon.</Text>
          </Animated.View>
        </View>
      </ScrollView>
    </GlassBackground>
  );
}