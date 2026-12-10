import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as LocalAuthentication from "expo-local-authentication";

import AppModal from "../AppModal";
import CardSheet from "../cards/CardSheet";
// import PinBoxes from "../security/PinBoxes";
// import PinKeypad from "../security/PinKeypad";
import { CompactPinBoxes, CompactPinPad } from "./CompactPin";
import { formatPhone, money } from "./airtimeUtils";

/*
  "Confirm Transaction" bottom sheet.
  - summary: { amount, title, networkName, phone, planLabel }
  - biometricReady: fingerprint approval for transactions is switched on
  - error / shakeKey: shown after a failed attempt (the page sends them back)
  - onConfirm({ pin }) or onConfirm({ biometric: true })
  - onSetupBiometric(): opens the fingerprint set-up screen
*/
export default function ConfirmPurchaseSheet({
  visible,
  summary,
  biometricReady,
  error,
  shakeKey,
  onConfirm,
  onSetupBiometric,
  onClose,
}) {
  const [value, setValue] = useState("");
  const [notSet, setNotSet] = useState(null); // null | "app" | "phone"

  // start clean every time the sheet opens
  useEffect(() => {
    setValue("");
    setNotSet(null);
  }, [visible]);

  const onPress = (digit) => {
    if (value.length >= 4) return;
    setValue((v) => v + digit);
  };

  const onDelete = () => setValue((v) => v.slice(0, -1));

  const confirmWithPin = () => {
    if (value.length === 4) onConfirm({ pin: value });
  };

  const useFingerprint = async () => {
    Haptics.selectionAsync();

    // not switched on inside the app
    if (!biometricReady) {
      setNotSet("app");
      return;
    }

    // switched on, but this phone has no fingerprint saved
    const [hasHardware, enrolled] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]);
    if (!hasHardware || !enrolled) {
      setNotSet("phone");
      return;
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: `Approve ${money(summary?.amount)} payment`,
      cancelLabel: "Use PIN",
      disableDeviceFallback: true,
    });

    if (result.success) onConfirm({ biometric: true });
  };

  const ready = value.length === 4;

  return (
    <CardSheet
      visible={visible}
      title="Confirm Transaction"
      subtitle={
        summary
          ? `You're about to send ${money(summary.amount)} ${summary.title} to ${formatPhone(summary.phone)}.`
          : ""
      }
      onClose={onClose}
      
      footer={
        <Pressable
          disabled={!ready}
          onPress={confirmWithPin}
          className={`h-[50px] flex-row items-center justify-center rounded-xl bg-[#14d878] active:opacity-85 ${
            ready ? "" : "opacity-40"
          }`}
        >
          <Text className="text-[16px] font-bold text-white">
            Confirm & Pay {money(summary?.amount)}
          </Text>
          <Feather name="arrow-right" size={18} color="#fff" style={{ marginLeft: 8 }} />
        </Pressable>
      }
    >
      {/* what the user is paying for */}
      <View className="items-center rounded-2xl border border-[rgba(52,230,160,0.35)] bg-white/5 px-4 py-3">
        <Text className="text-[26px] font-extrabold text-white">{money(summary?.amount)}</Text>
        <Text className="mt-0.5 text-[14.5px] font-bold text-white">{summary?.title}</Text>
        <Text className="mt-0.5 text-[12.5px] text-white/65">
          {[summary?.networkName, formatPhone(summary?.phone)].filter(Boolean).join(" • ")}
        </Text>
        <Text className="mt-1 text-[12.5px] text-white/55">
          {!!summary?.planLabel && `${summary.planLabel}  ·  `}
          <Text className="font-semibold text-[#34e6a0]">Fee: {money(0)}</Text>
        </Text>
      </View>

      {/* PIN */}
      <Text className="mb-2 mt-3 text-center text-[13px] text-white/75">Enter 4-Digit Transaction PIN</Text>
      <View className="items-center">
        <CompactPinBoxes value={value} error={!!error} shakeKey={shakeKey} />
      </View>

      <View className="mb-1 mt-2 min-h-[18px] items-center justify-center">
        {!!error && (
          <Text className="px-4 text-center text-[12.5px] font-semibold text-[#ff8a8a]">{error}</Text>
        )}
      </View>

      {/* fingerprint */}
      <Pressable
        onPress={useFingerprint}
        className="mb-2 flex-row items-center justify-center self-center rounded-full px-3 py-1 active:opacity-70"
      >
        <MaterialCommunityIcons name="fingerprint" size={24} color="#34e6a0" />
        <Text className="ml-2 text-[13px] text-white/75">Or tap to approve with Biometrics</Text>
      </Pressable>

      <CompactPinPad onPress={onPress} onDelete={onDelete} />
      {/* "fingerprint not set" pop-up */}
       <AppModal
        visible={!!notSet}
        icon="fingerprint-off"
        iconColor="#ffb36b"
        title={notSet === "phone" ? "No fingerprint on this phone" : "Fingerprint not set"}
        message={
          notSet === "phone"
            ? "Save a fingerprint in your phone's settings first, then try again. You can still pay with your PIN."
            : "Fingerprint for transactions has not been set. Set it up to approve payments with your fingerprint, or pay with your PIN."
        }
        primaryLabel={notSet === "phone" ? "Got it" : "Set Up Fingerprint"}
        onPrimary={() => {
          const goSetup = notSet === "app";
          setNotSet(null);
          if (goSetup) onSetupBiometric?.();
        }}
        secondaryLabel={notSet === "phone" ? undefined : "Use PIN instead"}
        onSecondary={() => setNotSet(null)}
        onClose={() => setNotSet(null)}
      />
    </CardSheet>
  );
}