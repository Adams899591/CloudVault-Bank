import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import Animated, { FadeIn } from "react-native-reanimated";

import GlassBackground from "../../../components/GlassBackground";
import ReceiptCard from "../../../components/receipt/ReceiptCard";
import ReceiptSkeleton from "../../../components/receipt/ReceiptSkeleton";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

export default function ReceiptScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [sharing, setSharing] = useState(false);
  const [notice, setNotice] = useState(null); // { type: "success" | "error", text }

  const cardRef = useRef(null);
  const noticeTimer = useRef(null);

  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  const showNotice = (type, text) => {
    clearTimeout(noticeTimer.current);
    setNotice({ type, text });
    noticeTimer.current = setTimeout(() => setNotice(null), 3500);
  };

  /* ----- load (top loader + skeleton: this is a whole page) ----- */

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.get(`/user/transactions/${id}/receipt`);
      setReceipt(res.data.receipt);
    } catch (e) {
      if (e?.response?.status === 401) {
        await clearSession();
        router.replace("/auth/login");
        return;
      }
      setLoadError(
        e?.response?.status === 404 ? "We could not find this receipt." : errorMessage(e)
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  /* ----- share the receipt as a picture (WhatsApp, email, gallery...) ----- */

  const share = async () => {
    if (!receipt || sharing) return;
    setSharing(true);
    setNotice(null);

    try {
      if (!(await Sharing.isAvailableAsync())) {
        showNotice("error", "Sharing is not available on this phone.");
        return;
      }
      const uri = await captureRef(cardRef, { format: "png", quality: 1 });
      await Sharing.shareAsync(uri, {
        mimeType: "image/png",
        UTI: "public.png",
        dialogTitle: "Share receipt",
      });
      Haptics.selectionAsync();
    } catch (e) {
      showNotice("error", "Could not share the receipt. Please try again.");
    } finally {
      setSharing(false);
    }
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  /* ----- render ----- */

  return (
    <GlassBackground dim={0.3}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          // paddingTop: insets.top + 8,
          // paddingBottom: insets.bottom + 28,
          paddingTop: insets.top + 4,
          paddingBottom: insets.bottom + 16,
          paddingLeft: insets.left + 20,
          paddingRight: insets.right + 20,
        }}
      >
        {/* header */}
        {/* <View className="mb-5 flex-row items-center"> */}
        <View className="mb-2 flex-row items-center">
          <Pressable
            onPress={goBack}
            hitSlop={10}
            className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
          >
            <Feather name="x" size={24} color="#fff" />
          </Pressable>
          <Text className="flex-1 text-center text-[19px] font-bold text-white">Transaction Receipt</Text>
          <Pressable
            onPress={share}
            disabled={!receipt}
            hitSlop={10}
            className={`h-10 w-10 items-center justify-center rounded-full active:opacity-70 ${receipt ? "" : "opacity-35"}`}
            accessibilityLabel="Share receipt"
          >
            <Feather name="share-2" size={22} color="#fff" />
          </Pressable>
        </View>

        {loading ? (
          <ReceiptSkeleton />
        ) : loadError ? (
          <View className="items-center rounded-[26px] border border-white/15 bg-[rgba(8,24,34,0.78)] px-6 py-10">
            <MaterialCommunityIcons name="receipt-text-remove-outline" size={46} color="#ff8a5c" />
            <Text className="mt-4 text-center text-[15px] text-white/80">{loadError}</Text>
            <Pressable
              onPress={load}
              className="mt-6 h-12 items-center justify-center rounded-xl bg-[#14d878] px-8 active:opacity-85"
            >
              <Text className="text-[15px] font-bold text-white">Try again</Text>
            </Pressable>
          </View>
        ) : (
          <View>
            {/* collapsable={false} lets the phone take a picture of exactly this view */}
            <View ref={cardRef} collapsable={false}>
              <ReceiptCard receipt={receipt} />
            </View>

            <View className="mt-3 min-h-[22px] items-center justify-center">
              {/* {notice && (
                <Animated.View entering={FadeIn.duration(150)} className="flex-row items-center">
                  <Feather
                    name={notice.type === "success" ? "check-circle" : "alert-circle"}
                    size={15}
                    color={notice.type === "success" ? "#34e6a0" : "#ff8a8a"}
                  />
                  <Text
                    className={`ml-1.5 text-[13px] font-semibold ${
                      notice.type === "success" ? "text-[#34e6a0]" : "text-[#ff8a8a]"
                    }`}
                  >
                    {notice.text}
                  </Text>
                </Animated.View>
              )} */}

             {notice && (
              <View className="mt-2 items-center justify-center">
                <Animated.View entering={FadeIn.duration(150)} className="flex-row items-center">
                  <Feather
                    name={notice.type === "success" ? "check-circle" : "alert-circle"}
                    size={15}
                    color={notice.type === "success" ? "#34e6a0" : "#ff8a8a"}
                  />
                  <Text
                    className={`ml-1.5 text-[13px] font-semibold ${
                      notice.type === "success" ? "text-[#34e6a0]" : "text-[#ff8a8a]"
                    }`}
                  >
                    {notice.text}
                  </Text>
                </Animated.View>
              </View>
            )}
            </View>

            {/* <Pressable
              onPress={share}
              disabled={sharing}
              className="mt-2 h-[54px] flex-row items-center justify-center rounded-xl bg-[#14d878] active:opacity-85"
            >
              {sharing ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Feather name="share-2" size={19} color="#fff" />
                  <Text className="ml-2.5 text-[16.5px] font-bold text-white">Share Receipt</Text>
                </>
              )}
            </Pressable> */}

            <Pressable
              onPress={share}
              disabled={sharing}
              className="mt-3 h-[46px] flex-row items-center justify-center rounded-xl bg-[#14d878] active:opacity-85"
            >
              {sharing ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Feather name="share-2" size={18} color="#fff" />
                  <Text className="ml-2 text-[15.5px] font-bold text-white">Share Receipt</Text>
                </>
              )}
            </Pressable>

            <Pressable
              onPress={goBack}
              className="mt-2 h-[44px] items-center justify-center rounded-xl border border-white/30 active:opacity-70"
            >
              <Text className="text-[15px] font-semibold text-white">Done</Text>
            </Pressable>

            {/* <Pressable
              onPress={goBack}
              className="mt-3 h-[52px] items-center justify-center rounded-xl border border-white/30 active:opacity-70"
            >
              <Text className="text-[16px] font-semibold text-white">Done</Text>
            </Pressable> */}
          </View>
        )}
      </ScrollView>
    </GlassBackground>
  );
}