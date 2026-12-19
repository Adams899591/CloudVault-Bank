import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as MediaLibrary from "expo-media-library";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import Animated, { FadeIn } from "react-native-reanimated";

import AppModal from "../../../components/AppModal";
import GlassBackground from "../../../components/GlassBackground";
import LogoLoader from "../../../components/LogoLoader";
import Skeleton from "../../../components/Skeleton";
import QrTile, { TILE_PAD } from "../../../components/qr/QrTile";
import { Corners, ScanLine } from "../../../components/qr/ScanFrame";
import { AMBER, MINT, mmss, money } from "../../../components/transfer/transferUtils";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

const GLASS = "rounded-[22px] border border-white/15 bg-[rgba(8,24,34,0.78)]";
const QR_SIZE = 180;
const BOX = QR_SIZE + TILE_PAD * 2;

export default function QrCodeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [qr, setQr] = useState(null);
  const [remaining, setRemaining] = useState(0);
  const [hideLine, setHideLine] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [receivedOpen, setReceivedOpen] = useState(false);
  const [notice, setNotice] = useState(null); // { type: "success" | "error", text }

  const cardRef = useRef(null);
  const deadline = useRef(0);
  const noticeTimer = useRef(null);
  const announced = useRef(false);
  const code = useRef(String(params.code || ""));

  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  const showNotice = (type, text) => {
    clearTimeout(noticeTimer.current);
    setNotice({ type, text });
    noticeTimer.current = setTimeout(() => setNotice(null), 3500);
  };

  const handleAuthError = async (e) => {
    if (e?.response?.status === 401) {
      await clearSession();
      router.replace("/auth/login");
      return true;
    }
    return false;
  };

  /* take a code from the server: the countdown starts from the seconds left (not the phone's clock) */
  const apply = (next) => {
    code.current = next.code;
    deadline.current = Date.now() + next.seconds_left * 1000;
    setRemaining(next.seconds_left);
    setQr(next);
    if (next.status === "used" && !announced.current) {
      announced.current = true;
      setReceivedOpen(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  /* ----- load: top loader + skeleton (this is a whole page) ----- */

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.get(`/user/qr/${code.current}`);
      apply(res.data.qr);
    } catch (e) {
      if (await handleAuthError(e)) return;
      setLoadError(e?.response?.status === 404 ? "We could not find this code." : errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /* ----- the countdown, and a quiet check every 3 seconds to see if it was scanned ----- */

  const active = qr?.status === "active" && remaining > 0;

  useEffect(() => {
    if (!qr || qr.status !== "active") return undefined;
    const id = setInterval(() => {
      setRemaining(Math.max(0, Math.round((deadline.current - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(id);
  }, [qr?.code, qr?.status]);

  useEffect(() => {
    if (!qr || qr.status !== "active") return undefined;
    const id = setInterval(async () => {
      try {
        const res = await api.get(`/user/qr/${code.current}`, { silent: true });
        if (res.data.qr.status !== "active") apply(res.data.qr);
      } catch (e) {
        // a missed check is fine, the next one will run
      }
    }, 3000);
    return () => clearInterval(id);
  }, [qr?.code, qr?.status]);

  /* ----- actions ----- */

  const refresh = async () => {
    if (refreshing || !qr || qr.status === "used") return;
    setRefreshing(true);
    try {
      const res = await api.post(`/user/qr/${code.current}/refresh`, null, { silent: true });
      announced.current = false;
      apply(res.data.qr);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showNotice("success", "New code ready. The old one no longer works.");
    } catch (e) {
      if (await handleAuthError(e)) return;
      showNotice("error", e?.response ? errorMessage(e) : "Could not make a new code. Check your connection.");
    } finally {
      setRefreshing(false);
    }
  };

  const cancelCode = async () => {
    setCancelOpen(false);
    setBusy(true);
    try {
      await api.post(`/user/qr/${code.current}/cancel`, null, { silent: true });
      setBusy(false);
      router.back();
    } catch (e) {
      if (await handleAuthError(e)) return;
      setBusy(false);
      showNotice("error", e?.response ? errorMessage(e) : "Could not cancel the code. Check your connection.");
    }
  };

  /* a picture of the code card, without the moving light */
  const takePicture = async () => {
    setHideLine(true);
    await new Promise((r) => setTimeout(r, 80));
    try {
      return await captureRef(cardRef, { format: "png", quality: 1 });
    } finally {
      setHideLine(false);
    }
  };

  const share = async () => {
    if (sharing || !qr) return;
    setSharing(true);
    try {
      if (!(await Sharing.isAvailableAsync())) {
        showNotice("error", "Sharing is not available on this phone.");
        return;
      }
      const uri = await takePicture();
      await Sharing.shareAsync(uri, { mimeType: "image/png", UTI: "public.png", dialogTitle: "Share QR code" });
    } catch (e) {
      showNotice("error", "Could not share the code. Please try again.");
    } finally {
      setSharing(false);
    }
  };

  const saveToGallery = async () => {
    if (sharing || !qr) return;
    setSharing(true);
    try {
      const perm = await MediaLibrary.requestPermissionsAsync(true);
      if (!perm.granted) {
        showNotice("error", "Allow photo access to save the code to your gallery.");
        return;
      }
      const uri = await takePicture();
      await MediaLibrary.saveToLibraryAsync(uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showNotice("success", "Saved to your gallery.");
    } catch (e) {
      showNotice("error", "Could not save the code. Please try again.");
    } finally {
      setSharing(false);
    }
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/screens/qr");
  };

  /* ----- pieces ----- */

  const inactive = qr && qr.status !== "active" ? qr.status : remaining <= 0 && qr ? "expired" : null;

  const renderCode = () => (
    <View>
      <View className="items-center">
        <View className="flex-row items-center rounded-full border border-white/15 bg-white/10 px-4 py-1.5">
          <MaterialCommunityIcons name={active ? "lock" : "lock-open-variant"} size={15} color={active ? "#f5c84c" : "rgba(255,255,255,0.6)"} />
          <Text className="ml-2 text-[13px] text-white/85">
            <Text className="font-bold text-white">{money(qr.amount)}</Text> {active ? "Locked for Transfer" : "Unlocked"}
          </Text>
        </View>
      </View>

      <Animated.View entering={FadeIn.duration(300)} className={`mt-4 ${GLASS}`}>
        {/* collapsable={false} lets the phone take a picture of exactly this view */}
        <View ref={cardRef} collapsable={false} className="items-center rounded-[22px] bg-[#0a1a24] px-5 pb-5 pt-6">
          <View style={{ width: BOX + 24, height: BOX + 24, alignItems: "center", justifyContent: "center" }}>
            <Corners size={30} thickness={4} radius={14} />
            <QrTile value={qr.payload} size={QR_SIZE} dim={!!inactive && inactive !== "used"} />
            {active && !hideLine && <ScanLine width={BOX + 24} height={BOX + 24} inset={14} />}

            {!!inactive && inactive !== "used" && (
              <View className="absolute items-center">
                <MaterialCommunityIcons name="timer-off-outline" size={34} color="#fff" />
                <Text className="mt-1 text-[15px] font-extrabold text-white">
                  {inactive === "cancelled" ? "Code cancelled" : "Code expired"}
                </Text>
              </View>
            )}
          </View>

          <Text className="mt-4 text-center text-[15px] font-semibold text-white">
            Scan this code to receive {money(qr.amount)}
          </Text>
          <Text className="mt-1 text-[30px] font-extrabold" style={{ color: MINT }}>
            {money(qr.amount)}
          </Text>
          <Text className="mt-1 text-center text-[12.5px] text-white/60" numberOfLines={1}>
            From: {qr.payer_name} • Account: {qr.payer_account}
          </Text>
        </View>

        <View className="flex-row items-center justify-center px-4 pb-4">
          <Text className="text-[13px] text-white/65">
            {active ? `Valid for ${mmss(remaining)} minutes` : inactive === "used" ? "Code used" : "Code is no longer valid"}
          </Text>
          {inactive !== "used" && (
            <Pressable onPress={refresh} disabled={refreshing} hitSlop={8} className="ml-3 flex-row items-center active:opacity-70">
              {refreshing ? (
                <ActivityIndicator size="small" color={MINT} />
              ) : (
                <Feather name="refresh-cw" size={14} color={MINT} />
              )}
              <Text className="ml-1.5 text-[13px] font-bold" style={{ color: MINT }}>
                Refresh
              </Text>
            </Pressable>
          )}
        </View>
      </Animated.View>

      {!!qr.note && (
        <View className={`mt-4 flex-row items-start p-3.5 ${GLASS}`}>
          <Feather name="info" size={18} color="rgba(255,255,255,0.7)" style={{ marginTop: 1 }} />
          <View className="ml-3 flex-1">
            <Text className="text-[14px] font-bold text-white">Note: {qr.note}</Text>
            <Text className="mt-0.5 text-[12.5px] leading-[18px] text-white/60">
              Secured payment voucher. Funds will be debited once scanned.
            </Text>
          </View>
        </View>
      )}

      {!!notice && (
        <Animated.View entering={FadeIn.duration(150)} className="mt-4 flex-row items-center justify-center">
          <Feather
            name={notice.type === "success" ? "check-circle" : "alert-circle"}
            size={15}
            color={notice.type === "success" ? MINT : "#ff8a8a"}
          />
          <Text className={`ml-1.5 text-[13px] font-semibold ${notice.type === "success" ? "text-[#34e6a0]" : "text-[#ff8a8a]"}`}>
            {notice.text}
          </Text>
        </Animated.View>
      )}

      <Pressable
        onPress={share}
        disabled={sharing}
        className="mt-5 h-[52px] flex-row items-center justify-center rounded-xl bg-[#14d878] active:opacity-85"
      >
        {sharing ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <>
            <Feather name="share-2" size={18} color="#fff" />
            <Text className="ml-2 text-[16px] font-bold text-white">Share QR Code</Text>
          </>
        )}
      </Pressable>

      <Pressable
        onPress={saveToGallery}
        disabled={sharing}
        className="mt-3 h-[50px] items-center justify-center rounded-xl border border-white/25 bg-white/5 active:opacity-70"
      >
        <Text className="text-[15.5px] font-semibold text-white">Save to Gallery</Text>
      </Pressable>

      {active && (
        <Pressable onPress={() => setCancelOpen(true)} className="mt-4 items-center py-2 active:opacity-70">
          <Text className="text-[13.5px] font-semibold" style={{ color: AMBER }}>
            Cancel Code & Unlock Money
          </Text>
        </Pressable>
      )}
    </View>
  );

  const renderSkeleton = () => (
    <View>
      <View className="items-center">
        <Skeleton className="h-[34px] w-56 rounded-full" />
      </View>
      <View className="mt-4 items-center rounded-[22px] border border-white/10 bg-white/5 p-6">
        <Skeleton className="h-[232px] w-[232px] rounded-[22px]" />
        <Skeleton className="mt-4 h-5 w-56 rounded-md" />
        <Skeleton className="mt-2 h-8 w-40 rounded-md" />
        <Skeleton className="mt-2 h-4 w-52 rounded-md" />
      </View>
      <Skeleton className="mt-5 h-[52px] w-full rounded-xl" />
      <Skeleton className="mt-3 h-[50px] w-full rounded-xl" />
    </View>
  );

  /* ----- render ----- */

  return (
    <GlassBackground dim={0.3}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 28,
          paddingLeft: insets.left + 20,
          paddingRight: insets.right + 20,
        }}
      >
        <View className="mb-4 flex-row items-center">
          <Pressable onPress={goBack} hitSlop={10} className="h-10 w-10 items-center justify-center rounded-full active:opacity-70">
            <Feather name="arrow-left" size={24} color="#fff" />
          </Pressable>
          <Text className="flex-1 text-center text-[19px] font-bold text-white">QR Code Generated</Text>
          <View className="h-10 w-10" />
        </View>

        {loading ? (
          renderSkeleton()
        ) : loadError || !qr ? (
          <View className={`items-center px-6 py-10 ${GLASS}`}>
            <MaterialCommunityIcons name="qrcode-remove" size={46} color="#ff8a5c" />
            <Text className="mt-4 text-center text-[15px] text-white/80">{loadError}</Text>
            <Pressable onPress={load} className="mt-6 h-12 items-center justify-center rounded-xl bg-[#14d878] px-8 active:opacity-85">
              <Text className="text-[15px] font-bold text-white">Try again</Text>
            </Pressable>
          </View>
        ) : (
          renderCode()
        )}
      </ScrollView>

      <AppModal
        visible={cancelOpen}
        icon="lock-open-variant-outline"
        iconColor={AMBER}
        title="Cancel this code?"
        message={`The code will stop working and ${money(qr?.amount)} will be unlocked in your account.`}
        primaryLabel="Cancel Code"
        onPrimary={cancelCode}
        secondaryLabel="Keep Code"
        onSecondary={() => setCancelOpen(false)}
        onClose={() => setCancelOpen(false)}
      />

      <AppModal
        visible={receivedOpen}
        icon="check-circle-outline"
        title="Payment received"
        message={`${qr?.received_by || "Someone"} scanned your code and received ${money(qr?.amount)}.`}
        primaryLabel="View Receipt"
        onPrimary={() => {
          setReceivedOpen(false);
          if (qr?.transaction_id) router.replace(`/screens/receipt/${qr.transaction_id}`);
        }}
        secondaryLabel="Done"
        onSecondary={() => {
          setReceivedOpen(false);
          router.replace("/");
        }}
        onClose={() => setReceivedOpen(false)}
      />

      <LogoLoader visible={busy} />
    </GlassBackground>
  );
}