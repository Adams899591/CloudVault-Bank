import React, { useCallback, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";

import GlassBackground from "../../../components/GlassBackground";
import PlanCard from "../../../components/savings/PlanCard";
import { HistorySkeleton } from "../../../components/savings/SavingsSkeleton";
import { MINT } from "../../../components/savings/savingsUtils";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

const GLASS = "rounded-[22px] border border-white/15 bg-[rgba(8,24,34,0.78)]";

export default function SavingsHistoryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [plans, setPlans] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loaded = useRef(false);

  const load = useCallback(async (pull = false) => {
    const first = !loaded.current;
    if (first) {
      setLoading(true);
      setLoadError("");
    }
    if (pull) setRefreshing(true);

    try {
      const res = await api.get("/user/savings/history", first ? undefined : { silent: true });
      setPlans(res.data.plans);
      loaded.current = true;
    } catch (e) {
      if (e?.response?.status === 401) {
        await clearSession();
        router.replace("/auth/login");
        return;
      }
      if (first) setLoadError(errorMessage(e));
    } finally {
      if (first) setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/screens/savings");
  };

  return (
    <GlassBackground dim={0.3}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={MINT} colors={[MINT]} />}
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 28,
          paddingLeft: insets.left + 20,
          paddingRight: insets.right + 20,
        }}
      >
        <View className="mb-5 flex-row items-center">
          <Pressable onPress={goBack} hitSlop={10} className="h-10 w-10 items-center justify-center rounded-full active:opacity-70">
            <Feather name="arrow-left" size={24} color="#fff" />
          </Pressable>
          <Text className="flex-1 text-center text-[19px] font-bold text-white">Past Plans</Text>
          <View className="h-10 w-10" />
        </View>

        {loading ? (
          <HistorySkeleton />
        ) : loadError ? (
          <View className={`items-center px-6 py-10 ${GLASS}`}>
            <MaterialCommunityIcons name="wifi-alert" size={44} color="#ff8a5c" />
            <Text className="mt-4 text-center text-[15px] text-white/80">{loadError}</Text>
            <Pressable onPress={() => load()} className="mt-6 h-12 items-center justify-center rounded-xl bg-[#14d878] px-8 active:opacity-85">
              <Text className="text-[15px] font-bold text-white">Try again</Text>
            </Pressable>
          </View>
        ) : plans.length === 0 ? (
          <View className={`mt-6 items-center px-6 py-12 ${GLASS}`}>
            <View className="h-[76px] w-[76px] items-center justify-center rounded-full border border-white/20 bg-white/5">
              <MaterialCommunityIcons name="history" size={38} color="rgba(255,255,255,0.7)" />
            </View>
            <Text className="mt-4 text-center text-[18px] font-extrabold text-white">No past plans</Text>
            <Text className="mt-1.5 text-center text-[13.5px] leading-[20px] text-white/60">
              Plans you finish or cancel will show here.
            </Text>
          </View>
        ) : (
          plans.map((p, i) => (
            <PlanCard key={p.id} plan={p} index={i} past onPress={() => router.push(`/screens/savings/${p.id}`)} />
          ))
        )}
      </ScrollView>
    </GlassBackground>
  );
}