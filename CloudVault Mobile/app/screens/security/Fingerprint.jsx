import React, { useCallback, useRef, useState } from "react";
import { Pressable, ScrollView, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as LocalAuthentication from "expo-local-authentication";

import GlassBackground from "../../../components/GlassBackground";
import AppModal from "../../../components/AppModal";
import LogoLoader from "../../../components/LogoLoader";
import Skeleton from "../../../components/Skeleton";
import FingerprintScanner from "../../../app/screens/security/FingerprintScanner";
import api, { errorMessage } from "../../../lib/api";
import {
  clearBiometricToken,
  clearSession,
  getBiometricToken,
  saveBiometricToken,
} from "../../../lib/session";

const MINT = "#34e6a0";
const SUCCESS_IMAGE = require("../../../assets/images/success.png"); // put your "good" image here
const HOLD_MS = 4000;
const MODAL_DELAY = 400; // wait for one modal to close before opening the next

/* ---------- small pieces ---------- */

function Panel({ children, className = "" }) {
  return (
    <View className={`rounded-2xl border border-white/10 bg-white/5 ${className}`}>{children}</View>
  );
}

function ToggleRow({ title, subtitle, value, onChange, disabled }) {
  return (
    <View className="flex-row items-center px-4 py-4">
      <View className="flex-1 pr-3">
        <Text className="text-[15.5px] font-bold text-white">{title}</Text>
        <Text className="mt-1 text-[12.5px] leading-[18px] text-white/60">{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: "rgba(255,255,255,0.2)", true: "rgba(52,230,160,0.55)" }}
        thumbColor={value ? MINT : "#d7dde2"}
        ios_backgroundColor="rgba(255,255,255,0.2)"
      />
    </View>
  );
}

function FingerprintSkeleton() {
  return (
    <View className="items-center">
      <Skeleton className="h-[180px] w-[180px] rounded-full" />
      <Skeleton className="mt-6 h-6 w-48 rounded-md" />
      <Skeleton className="mt-3 h-4 w-64 rounded-md" />
      <Skeleton className="mt-2 h-4 w-52 rounded-md" />
      <Skeleton className="mt-8 h-24 w-full rounded-2xl" />
      <Skeleton className="mt-4 h-24 w-full rounded-2xl" />
    </View>
  );
}

/* ---------- screen ---------- */

export default function FingerprintScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState(null);
  const [hasToken, setHasToken] = useState(false);
  const [capability, setCapability] = useState("ok"); // ok | no_hardware | not_enrolled
  const [rescan, setRescan] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [modal, setModal] = useState(null); // { kind, title?, message? }
  const [resetKey, setResetKey] = useState(0);
  const [holding, setHolding] = useState(false);
  const busy = useRef(false);

  /* ----- helpers ----- */

  const openModal = (next, delay = 0) => {
    if (delay) setTimeout(() => setModal(next), delay);
    else setModal(next);
  };

  const closeModal = () => setModal(null);

  const handleAuthError = async (e) => {
    if (e?.response?.status === 401) {
      await clearSession();
      router.replace("/auth/login");
      return true;
    }
    return false;
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/screens/security");
  };

  /* ----- load ----- */

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, token, hardware, enrolled, types] = await Promise.all([
        api.get("/user/security/biometrics"),
        getBiometricToken(),
        LocalAuthentication.hasHardwareAsync(),
        LocalAuthentication.isEnrolledAsync(),
        LocalAuthentication.supportedAuthenticationTypesAsync(),
      ]);

      const hasFingerprint = types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);

      setSettings(res.data.settings);
      setHasToken(!!token);
      setCapability(!hardware || !hasFingerprint ? "no_hardware" : !enrolled ? "not_enrolled" : "ok");
      setRescan(false);
    } catch (e) {
      if (await handleAuthError(e)) return;
      openModal({ kind: "error", message: errorMessage(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  /* ----- derived ----- */

  // A fingerprint counts as "set up" only if the server flag is on AND this phone holds the token.
  const isSetup = !!settings?.fingerprint_login && hasToken;
  const setupMode = !isSetup || rescan;
  const needsRestore = !!settings?.fingerprint_login && !hasToken; // set up before, but on another phone

  /* ----- setup flow ----- */

  const blockedReason = () => {
    if (capability === "no_hardware")
      return {
        kind: "info",
        title: "Fingerprint not available",
        message: "This phone does not have a fingerprint sensor.",
      };
    if (capability === "not_enrolled")
      return {
        kind: "info",
        title: "No fingerprint on this phone",
        message:
          "Add a fingerprint in your phone's Settings first, then come back to set it up here.",
      };
    return null;
  };

  const showBlocked = () => {
    const reason = blockedReason();
    if (reason) openModal(reason);
  };

  const onHoldComplete = async () => {
    if (busy.current) return;
    busy.current = true;

    try {
      // the real system fingerprint prompt
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Confirm your fingerprint",
        cancelLabel: "Cancel",
        disableDeviceFallback: true,
      });

      if (!result.success) {
        setResetKey((k) => k + 1);
        if (result.error !== "user_cancel" && result.error !== "system_cancel" && result.error !== "app_cancel") {
          openModal({
            kind: "info",
            title: "Fingerprint not recognised",
            message: "We could not confirm your fingerprint. Please try again.",
          });
        }
        return;
      }

      // tell Laravel
      setProcessing(true);
      const res = await api.post("/user/security/fingerprint/enable", {}, { silent: true });
      await saveBiometricToken(res.data.biometric_token);

      setSettings(res.data.settings);
      setHasToken(true);
      setRescan(false);
      setProcessing(false);
      setResetKey((k) => k + 1);
      openModal({ kind: "success" }, MODAL_DELAY);
    } catch (e) {
      setProcessing(false);
      setResetKey((k) => k + 1);
      if (await handleAuthError(e)) return;
      openModal({ kind: "info", title: "Something went wrong", message: errorMessage(e) }, MODAL_DELAY);
    } finally {
      busy.current = false;
    }
  };

  /* ----- manage mode ----- */

  const turnOffLogin = async () => {
    closeModal();
    setProcessing(true);
    try {
      const res = await api.post("/user/security/fingerprint/disable", {}, { silent: true });
      await clearBiometricToken();
      setSettings(res.data.settings);
      setHasToken(false);
      setRescan(false);
    } catch (e) {
      if (await handleAuthError(e)) return;
      openModal({ kind: "info", title: "Something went wrong", message: errorMessage(e) }, MODAL_DELAY);
    } finally {
      setProcessing(false);
    }
  };

  const saveTransactions = async (enabled) => {
    closeModal();
    setProcessing(true);
    try {
      const res = await api.post(
        "/user/security/biometric-transactions",
        { enabled },
        { silent: true }
      );
      setSettings(res.data.settings);
    } catch (e) {
      if (await handleAuthError(e)) return;
      openModal({ kind: "info", title: "Something went wrong", message: errorMessage(e) }, MODAL_DELAY);
    } finally {
      setProcessing(false);
    }
  };

  const onToggleTransactions = (value) => {
    if (value) openModal({ kind: "confirmTx" });
    else saveTransactions(false);
  };

  const onToggleLogin = (value) => {
    if (!value) openModal({ kind: "confirmOff" });
  };

  /* ----- modals ----- */

  const renderModal = () => {
    const kind = modal?.kind;

    return (
      <>
        <AppModal
          visible={kind === "success"}
          image={SUCCESS_IMAGE}
          title="Fingerprint set up"
          message="Fingerprint has been set successfully."
          primaryLabel="Done"
          onPrimary={closeModal}
          onClose={closeModal}
        />

        <AppModal
          visible={kind === "confirmTx"}
          icon="shield-lock-outline"
          title="Approve transactions?"
          message="You will confirm your fingerprint each time you approve a transaction on this phone."
          primaryLabel="Enable"
          onPrimary={() => saveTransactions(true)}
          secondaryLabel="Cancel"
          onSecondary={closeModal}
          onClose={closeModal}
        />

        <AppModal
          visible={kind === "confirmOff"}
          icon="fingerprint-off"
          iconColor="#ff8a5c"
          title="Turn off fingerprint login?"
          message="You will need your password to log in. Fingerprint approval for transactions will also be turned off if face unlock is not on."
          primaryLabel="Turn off"
          onPrimary={turnOffLogin}
          secondaryLabel="Keep it on"
          onSecondary={closeModal}
          onClose={closeModal}
        />

        <AppModal
          visible={kind === "help"}
          icon="help-circle-outline"
          title="How it works"
          message="Press and hold the fingerprint until the ring is full, then confirm with your phone's fingerprint sensor. Your fingerprint never leaves your phone."
          onClose={closeModal}
        />

        <AppModal
          visible={kind === "info" || kind === "error"}
          icon="alert-circle-outline"
          iconColor="#ff8a5c"
          title={modal?.title || "Something went wrong"}
          message={modal?.message}
          primaryLabel={kind === "error" ? "Try again" : "Got it"}
          onPrimary={kind === "error" ? () => { closeModal(); load(); } : closeModal}
          onClose={closeModal}
        />
      </>
    );
  };

  /* ----- render ----- */

  return (
    <GlassBackground dim={0.2}>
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
          <Text className="flex-1 text-center text-[18px] font-bold text-white">
            Security & Biometrics
          </Text>
          <Pressable
            onPress={() => openModal({ kind: "help" })}
            hitSlop={10}
            className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
          >
            <Feather name="help-circle" size={22} color="#fff" />
          </Pressable>
        </View>

        {/* full-height glass card, same look as the login card */}
         <View className="flex-1 overflow-hidden rounded-[28px] border border-white/15 bg-[rgba(6,20,28,0.72)]">
          {loading ? (
            <View className="flex-1 p-5">
              <FingerprintSkeleton />
            </View>
          ) : setupMode ? (
            /* ---------- SET UP ---------- */
            <View className="flex-1 px-5 pb-6 pt-8">
              {/* all the text sits at the top */}
              <View className="items-center">
                <Text className="text-center text-[24px] font-extrabold text-white">
                  {rescan ? "Scan Fingerprint Again" : "Set Up Fingerprint"}
                </Text>
                <Text className="mt-2 px-2 text-center text-[14px] leading-[21px] text-white/70">
                  {needsRestore
                    ? "Fingerprint login was turned on from another phone. Scan your fingerprint to use it on this phone."
                    : "Place your finger on the sensor and keep holding until the scan completes."}
                </Text>
                <Text
                  className={`mt-4 text-center text-[13.5px] font-semibold ${
                    holding ? "text-[#34e6a0]" : "text-white/60"
                  }`}
                >
                  {capability === "no_hardware"
                    ? "This phone has no fingerprint sensor."
                    : capability === "not_enrolled"
                    ? "Add a fingerprint in your phone's Settings first."
                    : holding
                    ? "Keep holding… don't lift your finger"
                    : "Press and hold the fingerprint to scan"}
                </Text>
              </View>

              {/* the fingerprint stays low in the card */}
              <View className="flex-1 items-center justify-center">
                <FingerprintScanner
                  size={190}
                  holdMs={HOLD_MS}
                  resetKey={resetKey}
                  disabled={capability !== "ok" || processing}
                  onDisabledPress={showBlocked}
                  onHoldingChange={setHolding}
                  onComplete={onHoldComplete}
                />
              </View>

              {rescan && (
                <Pressable
                  onPress={() => setRescan(false)}
                  className="h-12 items-center justify-center rounded-xl border border-white/30 active:opacity-70"
                >
                  <Text className="text-[15px] font-semibold text-white">Cancel</Text>
                </Pressable>
              )}
            </View>
          ) : (
            /* ---------- MANAGE ---------- */
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ flexGrow: 1, padding: 20, paddingTop: 28 }}
            >
              <View className="items-center">
                <View className="h-[110px] w-[110px] items-center justify-center rounded-full border border-[rgba(52,230,160,0.45)] bg-[rgba(8,44,40,0.85)]">
                  <MaterialCommunityIcons name="fingerprint" size={68} color={MINT} />
                  <View className="absolute bottom-1 right-1 h-8 w-8 items-center justify-center rounded-full border-2 border-[#0a1a24] bg-[#14d878]">
                    <Feather name="check" size={17} color="#fff" />
                  </View>
                </View>
                <Text className="mt-5 text-center text-[22px] font-extrabold text-white">
                  Fingerprint is on
                </Text>
                <Text className="mt-2 px-4 text-center text-[14px] leading-[21px] text-white/70">
                  Use your fingerprint to log in quickly and securely.
                </Text>
              </View>

              <Panel className="mt-8">
                <ToggleRow
                  title="Enable Fingerprint Login"
                  subtitle="Log in to CloudVault with your fingerprint."
                  value={!!settings?.fingerprint_login}
                  onChange={onToggleLogin}
                  disabled={processing}
                />
                <View className="mx-4 h-px bg-white/10" />
                <ToggleRow
                  title="Approve Transactions with Biometrics"
                  subtitle="Confirm your fingerprint before money leaves your account."
                  value={!!settings?.biometric_approve_transactions}
                  onChange={onToggleTransactions}
                  disabled={processing}
                />
              </Panel>

              <Panel className="mt-4">
                <Pressable
                  onPress={() => router.push("/screens/security/pin")}
                  className="flex-row items-center px-4 py-4 active:opacity-70"
                >
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-white/10">
                    <MaterialCommunityIcons name="lock-outline" size={21} color="#fff" />
                  </View>
                  <Text className="ml-3 flex-1 text-[15.5px] font-semibold text-white">
                    Change App PIN
                  </Text>
                  <Feather name="chevron-right" size={20} color="rgba(255,255,255,0.6)" />
                </Pressable>
              </Panel>

              <View className="flex-1" />

              <Pressable
                onPress={() => {
                  setResetKey((k) => k + 1);
                  setRescan(true);
                }}
                className="mt-6 h-[52px] items-center justify-center rounded-xl border-[1.5px] border-[rgba(52,230,160,0.6)] active:opacity-70"
              >
                <Text className="text-[15.5px] font-bold text-[#34e6a0]">Scan Fingerprint Again</Text>
              </Pressable>
            </ScrollView>
          )}
        </View>

      </View>

      {renderModal()}
      <LogoLoader visible={processing} />
    </GlassBackground>
  );
}