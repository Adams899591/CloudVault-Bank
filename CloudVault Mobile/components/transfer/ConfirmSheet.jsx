import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as LocalAuthentication from "expo-local-authentication";

import AppModal from "../AppModal";
import CardSheet from "../cards/CardSheet";
import { CompactPinBoxes, CompactPinPad } from "../airtime/CompactPin";
import { money } from "./transferUtils";

/*
  "Confirm Transaction" bottom sheet for transfers and QR codes.
  - amount, heading (big name line), lines (small lines under it), subtitle, confirmLabel
  - biometricReady: fingerprint approval is switched on in the app
  - biometricLimit: the most the fingerprint can approve (above it the PIN is needed)
  - error / shakeKey: shown after a failed attempt (the page sends them back)
  - onConfirm({ pin }) or onConfirm({ biometric: true })
*/
export default function ConfirmSheet({
  visible,
  amount,
  heading,
  lines = [],
  subtitle,
  confirmLabel,
  biometricReady,
  biometricLimit = 20000,
  error,
  shakeKey,
  onConfirm,
  onSetupBiometric,
  onClose,
}) {
  const [value, setValue] = useState("");
  const [notice, setNotice] = useState(null); // null | "app" | "phone" | "limit"

  useEffect(() => {
    setValue("");
    setNotice(null);
  }, [visible]);

  const ready = value.length === 4;

  const useFingerprint = async () => {
    Haptics.selectionAsync();

    if (!biometricReady) return setNotice("app");
    if (Number(amount) > biometricLimit) return setNotice("limit");

    const [hasHardware, enrolled] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]);
    if (!hasHardware || !enrolled) return setNotice("phone");

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: `Approve ${money(amount)}`,
      cancelLabel: "Use PIN",
      disableDeviceFallback: true,
    });

    if (result.success) onConfirm({ biometric: true });
  };

  const modal = {
    app: {
      icon: "fingerprint-off",
      title: "Fingerprint not set",
      message:
        "Fingerprint for transactions has not been set. Set it up to approve payments with your fingerprint, or use your PIN.",
      primary: "Set Up Fingerprint",
    },
    phone: {
      icon: "fingerprint-off",
      title: "No fingerprint on this phone",
      message: "Save a fingerprint in your phone's settings first, then try again. You can still use your PIN.",
      primary: "Got it",
    },
    limit: {
      icon: "shield-lock-outline",
      title: "Use your PIN",
      message: `Fingerprint can approve up to ${money(biometricLimit)}. For this amount, please enter your PIN.`,
      primary: "Got it",
    },
  }[notice || "phone"];

  return (
    <CardSheet
      visible={visible}
      title="Confirm Transaction"
      subtitle={subtitle}
      onClose={onClose}
      footer={
        <Pressable
          disabled={!ready}
          onPress={() => ready && onConfirm({ pin: value })}
          className={`h-[50px] flex-row items-center justify-center rounded-xl bg-[#14d878] active:opacity-85 ${
            ready ? "" : "opacity-40"
          }`}
        >
          <Text className="text-[16px] font-bold text-white">{confirmLabel || `Confirm ${money(amount)}`}</Text>
          <Feather name="arrow-right" size={18} color="#fff" style={{ marginLeft: 8 }} />
        </Pressable>
      }
    >
      <View className="items-center rounded-2xl border border-[rgba(52,230,160,0.35)] bg-white/5 px-4 py-3">
        <Text className="text-[26px] font-extrabold text-white">{money(amount)}</Text>
        {!!heading && (
          <Text className="mt-0.5 text-center text-[15px] font-bold text-white" numberOfLines={1}>
            {heading}
          </Text>
        )}
        {lines.map((l, i) => (
          <Text key={i} className="mt-0.5 text-center text-[12.5px] text-white/60" numberOfLines={1}>
            {l}
          </Text>
        ))}
        <Text className="mt-1 text-[12.5px] font-semibold text-[#34e6a0]">Fee: {money(0)}</Text>
      </View>

      <Text className="mb-2 mt-3 text-center text-[13px] text-white/75">Enter 4-Digit Transaction PIN</Text>
      <View className="items-center">
        <CompactPinBoxes value={value} error={!!error} shakeKey={shakeKey} />
      </View>

      <View className="mb-1 mt-2 min-h-[18px] items-center justify-center">
        {!!error && <Text className="px-4 text-center text-[12.5px] font-semibold text-[#ff8a8a]">{error}</Text>}
      </View>

      <Pressable
        onPress={useFingerprint}
        className="mb-2 flex-row items-center justify-center self-center rounded-full px-3 py-1 active:opacity-70"
      >
        <MaterialCommunityIcons name="fingerprint" size={24} color="#34e6a0" />
        <Text className="ml-2 text-[13px] text-white/75">Or tap to approve with Biometrics</Text>
      </Pressable>

      <CompactPinPad
        onPress={(d) => setValue((v) => (v.length >= 4 ? v : v + d))}
        onDelete={() => setValue((v) => v.slice(0, -1))}
        reserve={440 + lines.length * 18}
      />

      <AppModal
        visible={!!notice}
        icon={modal.icon}
        iconColor="#ffb36b"
        title={modal.title}
        message={modal.message}
        primaryLabel={modal.primary}
        onPrimary={() => {
          const goSetup = notice === "app";
          setNotice(null);
          if (goSetup) onSetupBiometric?.();
        }}
        secondaryLabel={notice === "app" ? "Use PIN instead" : undefined}
        onSecondary={() => setNotice(null)}
        onClose={() => setNotice(null)}
      />
    </CardSheet>
  );
}