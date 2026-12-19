import React, { useCallback, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn } from "react-native-reanimated";

import AppModal from "../../../components/AppModal";
import GlassBackground from "../../../components/GlassBackground";
import LogoLoader from "../../../components/LogoLoader";
import SegmentToggle from "../../../components/airtime/SegmentToggle";
import GenerateForm from "../../../components/qr/GenerateForm";
import ScanView from "../../../components/qr/ScanView";
import ConfirmSheet from "../../../components/transfer/ConfirmSheet";
import TransferSkeleton from "../../../components/transfer/TransferSkeleton";
import { AMBER, makeKey, money } from "../../../components/transfer/transferUtils";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

const SHEET_DELAY = 350;
const GLASS = "rounded-[22px] border border-white/15 bg-[rgba(8,24,34,0.78)]";
const MODES = [
  { key: "generate", label: "Generate Code to Pay" },
  { key: "scan", label: "Scan Code" },
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function QrScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams();

  const [mode, setMode] = useState(params.mode === "scan" ? "scan" : "generate");
  const [torch, setTorch] = useState(false);
  const [focused, setFocused] = useState(true);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [data, setData] = useState(null);

  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [payError, setPayError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(null);

  const loaded = useRef(false);
  const attemptKey = useRef(makeKey());

  const handleAuthError = async (e) => {
    if (e?.response?.status === 401) {
      await clearSession();
      router.replace("/auth/login");
      return true;
    }
    return false;
  };

  const load = useCallback(async () => {
    const first = !loaded.current;
    if (first) {
      setLoading(true);
      setLoadError("");
    }
    try {
      const res = await api.get("/user/transfer/options", first ? undefined : { silent: true });
      setData(res.data);
      loaded.current = true;
    } catch (e) {
      if (await handleAuthError(e)) return;
      if (first) setLoadError(errorMessage(e));
    } finally {
      if (first) setLoading(false);
    }
  }, []);

  // the camera is only on while this screen is showing
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      load();
      return () => {
        setFocused(false);
        setTorch(false);
      };
    }, [load])
  );

  /* ----- generate ----- */

  const amountNum = Number(amount || 0);
  const min = data?.qr?.min ?? 100;
  const max = data?.qr?.max ?? 1000000;
  const canGenerate = !!data && amountNum >= min && amountNum <= max && amountNum <= Number(data.balance || 0) && !busy;

  const openConfirm = () => {
    if (!canGenerate) return;
    if (!data.has_pin) {
      setNotice("Set your transaction PIN first. You need it to make a QR code.");
      return;
    }
    setNotice("");
    setPayError("");
    setConfirmOpen(true);
  };

  const generate = async (auth) => {
    setConfirmOpen(false);
    setPayError("");
    setFailed(null);
    await wait(SHEET_DELAY);
    setBusy(true);

    try {
      const res = await api.post(
        "/user/qr/generate",
        {
          amount: amountNum,
          note: note.trim() || null,
          idempotency_key: attemptKey.current,
          ...(auth.biometric ? { auth: "biometric" } : { pin: auth.pin }),
        },
        { silent: true }
      );

      setData((d) => ({ ...d, balance: res.data.balance }));
      setBusy(false);
      setAmount("");
      setNote("");
      attemptKey.current = makeKey();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.push({ pathname: "/screens/qr/code", params: { code: res.data.qr.code } });
    } catch (e) {
      if (await handleAuthError(e)) return;
      setBusy(false);

      const code = e?.response?.data?.code;

      if (code === "pin_not_set") {
        setData((d) => ({ ...d, has_pin: false }));
        setNotice("Set your transaction PIN first. You need it to make a QR code.");
        return;
      }

      if (e?.response && code !== "duplicate") attemptKey.current = makeKey();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      await wait(SHEET_DELAY);

      if (code === "pin_wrong" || code === "pin_locked") {
        setPayError(errorMessage(e));
        setShakeKey((k) => k + 1);
        setConfirmOpen(true);
        return;
      }

      setFailed({
        message: e?.response
          ? errorMessage(e)
          : "Could not reach the server. Check your internet connection and try again.",
        code: e?.response ? (code ? code.toUpperCase() : `ERR_${e.response.status}`) : "ERR_NET_TIMEOUT",
        retry: !e?.response,
      });
    } finally {
      setBusy(false);
    }
  };

  /* ----- scan: money received ----- */

  const onClaimed = (res) => {
    load();
    router.push(`/screens/receipt/${res.transaction_id}`);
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
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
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
          <Text className="flex-1 text-center text-[19px] font-bold text-white">
            {mode === "scan" ? "Scan QR Code" : "Transfer via QR Code"}
          </Text>
          {mode === "scan" ? (
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setTorch((t) => !t);
              }}
              hitSlop={10}
              className={`h-10 w-10 items-center justify-center rounded-full ${torch ? "bg-[#14d878]" : "bg-white/10"} active:opacity-70`}
              accessibilityLabel="Flashlight"
            >
              <MaterialCommunityIcons name={torch ? "flashlight" : "flashlight-off"} size={20} color="#fff" />
            </Pressable>
          ) : (
            <View className="h-10 w-10" />
          )}
        </View>

        <SegmentToggle
          options={MODES}
          value={mode}
          onChange={(m) => {
            setMode(m);
            setTorch(false);
            setNotice("");
          }}
        />

        <View className="mt-5">
          {loading ? (
            <TransferSkeleton />
          ) : loadError || !data ? (
            <View className={`items-center px-6 py-10 ${GLASS}`}>
              <MaterialCommunityIcons name="wifi-alert" size={44} color="#ff8a5c" />
              <Text className="mt-4 text-center text-[15px] text-white/80">{loadError}</Text>
              <Pressable onPress={load} className="mt-6 h-12 items-center justify-center rounded-xl bg-[#14d878] px-8 active:opacity-85">
                <Text className="text-[15px] font-bold text-white">Try again</Text>
              </Pressable>
            </View>
          ) : mode === "generate" ? (
            <View>
              <GenerateForm
                data={data}
                amount={amount}
                setAmount={setAmount}
                note={note}
                setNote={setNote}
                canGenerate={canGenerate}
                onGenerate={openConfirm}
              />

              {!!notice && (
                <Animated.View
                  entering={FadeIn.duration(150)}
                  className="mt-4 rounded-xl border border-[rgba(255,179,107,0.4)] bg-[rgba(255,179,107,0.1)] p-3.5"
                >
                  <View className="flex-row items-start">
                    <MaterialCommunityIcons name="lock-alert-outline" size={20} color={AMBER} />
                    <Text className="ml-2.5 flex-1 text-[13.5px] leading-[19px] text-[#ffd1a1]">{notice}</Text>
                  </View>
                  {!data.has_pin && (
                    <Pressable
                      onPress={() => router.push("/screens/security/pin")}
                      className="mt-3 h-[44px] items-center justify-center rounded-lg bg-[#14d878] active:opacity-85"
                    >
                      <Text className="text-[14.5px] font-bold text-white">Set Transaction PIN</Text>
                    </Pressable>
                  )}
                </Animated.View>
              )}
            </View>
          ) : (
            <ScanView active={mode === "scan" && focused} torch={torch} onClaimed={onClaimed} onAuthError={handleAuthError} />
          )}
        </View>
      </ScrollView>

      <ConfirmSheet
        visible={confirmOpen}
        amount={amountNum}
        heading="QR payment"
        lines={[note.trim() ? `"${note.trim()}"` : "", `Locked for ${data?.qr?.minutes ?? 10} minutes until scanned`].filter(Boolean)}
        subtitle={`${money(amountNum)} will be locked in your account until the code is scanned.`}
        confirmLabel={`Generate Code ${money(amountNum)}`}
        biometricReady={!!data?.biometric_ready}
        biometricLimit={data?.biometric_limit}
        error={payError}
        shakeKey={shakeKey}
        onConfirm={generate}
        onSetupBiometric={() => router.push("/screens/security/Fingerprint")}
        onClose={() => setConfirmOpen(false)}
      />

      <AppModal
        visible={!!failed}
        icon="wifi-off"
        iconColor="#ff6b6b"
        title="Could not make the code"
        message={`${failed?.message || ""}\n\nError Code: ${failed?.code || ""}`}
        primaryLabel={failed?.retry ? "Try Again" : "Got it"}
        onPrimary={() => {
          const retry = failed?.retry;
          setFailed(null);
          if (retry) setConfirmOpen(true);
        }}
        secondaryLabel={failed?.retry ? "Cancel" : undefined}
        onSecondary={() => setFailed(null)}
        onClose={() => setFailed(null)}
      />

      <LogoLoader visible={busy} />
    </GlassBackground>
  );
}