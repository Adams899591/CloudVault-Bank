import React, { useCallback, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import GlassBackground from "../../../components/GlassBackground";
import PlanCard from "../../../components/savings/PlanCard";
import StartTiles from "../../../components/savings/StartTiles";
import TotalCard from "../../../components/savings/TotalCard";
import { SavingsSkeleton } from "../../../components/savings/SavingsSkeleton";
import { AMBER, MINT } from "../../../components/savings/savingsUtils";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

const GLASS = "rounded-[22px] border border-white/15 bg-[rgba(8,24,34,0.78)]";

export default function SavingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState("");

  const loaded = useRef(false);

  /* ----- load: top loader + skeleton the first time, quiet after ----- */

  const load = useCallback(async (pull = false) => {
    const first = !loaded.current;
    if (first) {
      setLoading(true);
      setLoadError("");
    }
    if (pull) setRefreshing(true);

    try {
      const res = await api.get("/user/savings", first ? undefined : { silent: true });
      setData(res.data);
      // console.log(JSON.stringify(res.data, null, 2));
      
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

  /* ----- actions ----- */

  const startPlan = (preset) => {
    if (data && !data.can_create) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setNotice(`You already have ${data.max_plans} plans. Finish or cancel one to start a new plan.`);
      return;
    }
    setNotice("");
    router.push({ pathname: "/screens/savings/create", params: preset ? { preset } : {} });
  };

  const openPlan = (plan) => router.push(`/screens/savings/${plan.id}`);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  /* ----- pieces ----- */

  const header = (
    <View className="mb-5 flex-row items-center">
      <Pressable onPress={goBack} hitSlop={10} className="h-10 w-10 items-center justify-center rounded-full active:opacity-70">
        <Feather name="arrow-left" size={24} color="#fff" />
      </Pressable>
      <Text className="flex-1 text-center text-[19px] font-bold text-white">Savings</Text>
      <Pressable
        onPress={() => startPlan()}
        hitSlop={8}
        className="h-[36px] flex-row items-center rounded-full border border-white/25 bg-white/10 px-3 active:opacity-70"
      >
        <Feather name="plus" size={16} color="#fff" />
        <Text className="ml-1 text-[13.5px] font-semibold text-white">New Plan</Text>
      </Pressable>
    </View>
  );

  const renderError = () => (
    <View className={`items-center px-6 py-10 ${GLASS}`}>
      <MaterialCommunityIcons name="wifi-alert" size={44} color="#ff8a5c" />
      <Text className="mt-4 text-center text-[15px] text-white/80">{loadError}</Text>
      <Pressable onPress={() => load()} className="mt-6 h-12 items-center justify-center rounded-xl bg-[#14d878] px-8 active:opacity-85">
        <Text className="text-[15px] font-bold text-white">Try again</Text>
      </Pressable>
    </View>
  );

  const plans = data?.plans || [];

  const renderContent = () => (
    <View>
      <Animated.View entering={FadeIn.duration(350)}>
        <TotalCard total={data.total_saved} openCount={data.open_count} next={data.next_deposit} />
      </Animated.View>

      <StartTiles onPick={startPlan} />

      {!!notice && (
        <Animated.View
          entering={FadeIn.duration(150)}
          className="mt-4 flex-row items-start rounded-xl border border-[rgba(255,179,107,0.4)] bg-[rgba(255,179,107,0.1)] p-3.5"
        >
          <MaterialCommunityIcons name="information-outline" size={20} color={AMBER} />
          <Text className="ml-2.5 flex-1 text-[13.5px] leading-[19px] text-[#ffd1a1]">{notice}</Text>
        </Animated.View>
      )}

      <Text className="mb-3 mt-6 text-[18px] font-bold text-white">Your Plans</Text>

      {plans.length === 0 ? (
        <Animated.View entering={FadeInDown.duration(350)} className={`items-center px-6 py-9 ${GLASS}`}>
          <View className="h-[76px] w-[76px] items-center justify-center rounded-full border border-[rgba(52,230,160,0.45)] bg-[rgba(8,44,40,0.85)]">
            <MaterialCommunityIcons name="piggy-bank-outline" size={38} color={MINT} />
          </View>
          <Text className="mt-4 text-center text-[18px] font-extrabold text-white">No savings plans yet</Text>
          <Text className="mt-1.5 text-center text-[13.5px] leading-[20px] text-white/60">
            Save a little at a time. We move the money from your main account for you.
          </Text>
        </Animated.View>
      ) : (
        plans.map((p, i) => <PlanCard key={p.id} plan={p} index={i} onPress={openPlan} />)
      )}

      {/* past plans live on their own screen */}
      <Pressable
        onPress={() => router.push("/screens/savings/history")}
        className={`mb-1 mt-1 flex-row items-center px-4 py-3.5 active:opacity-75 ${GLASS}`}
      >
        <View className="h-9 w-9 items-center justify-center rounded-full bg-white/10">
          <MaterialCommunityIcons name="history" size={20} color="rgba(255,255,255,0.85)" />
        </View>
        <Text className="ml-3 flex-1 text-[15px] font-semibold text-white">Past Plans</Text>
        {data.past_count > 0 && (
          <View className="mr-2 rounded-full bg-white/10 px-2.5 py-0.5">
            <Text className="text-[12.5px] font-semibold text-white/80">{data.past_count}</Text>
          </View>
        )}
        <Feather name="chevron-right" size={19} color="rgba(255,255,255,0.45)" />
      </Pressable>

      <View className={`mt-4 p-4 ${GLASS}`}>
        <Text className="text-center text-[17px] font-extrabold text-white">Start a New Plan</Text>
        <Pressable
          onPress={() => startPlan()}
          className={`mt-3 h-[52px] flex-row items-center justify-center rounded-xl bg-[#14d878] active:opacity-85 ${
            data.can_create ? "" : "opacity-45"
          }`}
        >
          <Feather name="plus" size={19} color="#fff" />
          <Text className="ml-2 text-[16px] font-bold text-white">Create a Savings Plan</Text>
        </Pressable>
        <Text className="mt-3 text-center text-[12.5px] leading-[18px] text-white/55">
          {data.can_create
            ? `You can have up to ${data.max_plans} plans. Withdraw any time. Taking money out of a running plan costs ${Math.round(
                data.fee_rate * 100
              )}% of the amount.`
            : `You have ${data.max_plans} plans, the most allowed at one time.`}
        </Text>
      </View>
    </View>
  );

  /* ----- render ----- */

  return (
    <GlassBackground dim={0.3}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={MINT} colors={[MINT]} />
        }
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 28,
          paddingLeft: insets.left + 20,
          paddingRight: insets.right + 20,
        }}
      >
        {header}
        {loading ? <SavingsSkeleton /> : loadError || !data ? renderError() : renderContent()}
      </ScrollView>
    </GlassBackground>
  );
}