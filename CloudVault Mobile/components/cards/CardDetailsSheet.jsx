import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";

import api, { errorMessage } from "../../lib/api";
import PinBoxes from "../security/PinBoxes";
import PinKeypad from "../security/PinKeypad";
import CardSheet from "./CardSheet";
import { BRAND_LABELS } from "./cardAssets";
import { groupNumber } from "./cardUtils";

const HIDE_AFTER = 30; // seconds the details stay visible

function DetailRow({ label, value, onCopy, copied, last }) {
  return (
    <View className={`flex-row items-center py-3.5 ${last ? "" : "border-b border-white/10"}`}>
      <View className="flex-1">
        <Text className="text-[12px] text-white/55">{label}</Text>
        <Text className="mt-0.5 text-[17px] font-semibold text-white" selectable>
          {value}
        </Text>
      </View>
      {!!onCopy && (
        <Pressable
          onPress={onCopy}
          hitSlop={10}
          className="h-9 w-9 items-center justify-center rounded-full bg-white/10 active:opacity-70"
        >
          <Feather name={copied ? "check" : "copy"} size={17} color={copied ? "#34e6a0" : "#fff"} />
        </Pressable>
      )}
    </View>
  );
}

/*
  Card details are hidden until the user types their transaction PIN.
  They hide again by themselves after 30 seconds.
*/
export default function CardDetailsSheet({ visible, card, onClose, onSetPin, onAuthError }) {
  const [phase, setPhase] = useState("pin"); // pin | loading | shown | nopin
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [details, setDetails] = useState(null);
  const [seconds, setSeconds] = useState(HIDE_AFTER);
  const [copied, setCopied] = useState(null); // "number" | "cvv" | null

  const locked = useRef(false);
  const copyTimer = useRef(null);

  const reset = () => {
    setPhase("pin");
    setValue("");
    setError("");
    setDetails(null);
    setSeconds(HIDE_AFTER);
    setCopied(null);
    locked.current = false;
  };

  // start clean every time the sheet opens or a different card is chosen
  useEffect(() => {
    reset();
  }, [visible, card?.id]);

  // count down, then hide the details again
  useEffect(() => {
    if (phase !== "shown") return;
    const t = setInterval(() => {
      setSeconds((n) => {
        if (n <= 1) {
          clearInterval(t);
          reset();
          return HIDE_AFTER;
        }
        return n - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const submit = async (pin) => {
    locked.current = true;
    setPhase("loading");
    setError("");

    try {
      const res = await api.post(`/user/cards/${card.id}/details`, { pin }, { silent: true });
      setDetails(res.data.details);
      setSeconds(HIDE_AFTER);
      setPhase("shown");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      if (e?.response?.status === 401) {
        onAuthError?.();
        return;
      }
      if (e?.response?.data?.code === "pin_not_set") {
        setPhase("nopin");
        return;
      }
      setPhase("pin");
      setValue("");
      setError(errorMessage(e));
      setShakeKey((k) => k + 1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      locked.current = false;
    }
  };

  const onPress = (digit) => {
    if (locked.current || phase !== "pin" || value.length >= 4) return;
    setError("");
    const next = value + digit;
    setValue(next);
    if (next.length === 4) submit(next);
  };

  const onDelete = () => {
    if (locked.current || phase !== "pin" || !value.length) return;
    setError("");
    setValue((v) => v.slice(0, -1));
  };

  const copy = async (key, text) => {
    try {
      await Clipboard.setStringAsync(String(text));
      Haptics.selectionAsync();
      setCopied(key);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(null), 1600);
    } catch (e) {}
  };

  /* ----- views ----- */

  const renderPin = () => (
    <View>
      <View className="mt-1 items-center">
        <PinBoxes value={value} error={!!error} shakeKey={shakeKey} />
        <View className="mb-4 mt-4 min-h-[22px] items-center justify-center">
          {phase === "loading" ? (
            <View className="flex-row items-center">
              <ActivityIndicator size="small" color="#34e6a0" />
              <Text className="ml-2 text-[13.5px] text-white/70">Checking PIN…</Text>
            </View>
          ) : !!error ? (
            <Text className="px-4 text-center text-[13.5px] font-semibold text-[#ff8a8a]">{error}</Text>
          ) : (
            <Text className="text-[13px] text-white/55">Enter your 4-digit transaction PIN</Text>
          )}
        </View>
      </View>
      <PinKeypad onPress={onPress} onDelete={onDelete} disabled={phase === "loading"} />
    </View>
  );

  const renderShown = () => (
    <View>
      <View className="rounded-2xl border border-white/10 bg-white/5 px-4">
        <DetailRow
          label="Card number"
          value={groupNumber(details?.card_number)}
          copied={copied === "number"}
          onCopy={() => copy("number", details?.card_number)}
        />
        <View className="flex-row">
          <View className="flex-1">
            <DetailRow label="Expiry date" value={details?.expiry} />
          </View>
          <View className="w-4" />
          <View className="flex-1">
            <DetailRow
              label="CVV"
              value={details?.cvv}
              copied={copied === "cvv"}
              onCopy={() => copy("cvv", details?.cvv)}
            />
          </View>
        </View>
        <DetailRow label="Name on card" value={details?.holder} />
        <DetailRow
          label="Card type"
          value={`${BRAND_LABELS[details?.brand] || ""} · ${
            details?.type === "physical" ? "Physical" : "Virtual"
          }`}
          last
        />
      </View>

      <View className="mt-4 flex-row items-center justify-center">
        <MaterialCommunityIcons name="timer-sand" size={15} color="rgba(255,255,255,0.55)" />
        <Text className="ml-1.5 text-[12.5px] text-white/55">
          Hides automatically in {seconds}s
        </Text>
      </View>
    </View>
  );

  const renderNoPin = () => (
    <View className="items-center py-4">
      <View className="h-[72px] w-[72px] items-center justify-center rounded-full border border-[rgba(255,179,107,0.5)] bg-[rgba(255,179,107,0.12)]">
        <MaterialCommunityIcons name="lock-alert-outline" size={36} color="#ffb36b" />
      </View>
      <Text className="mt-4 text-center text-[17px] font-bold text-white">Set your PIN first</Text>
      <Text className="mt-2 px-3 text-center text-[14px] leading-[21px] text-white/65">
        You need a transaction PIN to view card details.
      </Text>
    </View>
  );

  let footer = null;
  if (phase === "shown") {
    footer = (
      <Pressable
        onPress={reset}
        className="h-[52px] items-center justify-center rounded-xl border border-white/30 active:opacity-70"
      >
        <Text className="text-[16px] font-semibold text-white">Hide details</Text>
      </Pressable>
    );
  } else if (phase === "nopin") {
    footer = (
      <Pressable
        onPress={onSetPin}
        className="h-[52px] items-center justify-center rounded-xl bg-[#14d878] active:opacity-85"
      >
        <Text className="text-[16px] font-bold text-white">Set Transaction PIN</Text>
      </Pressable>
    );
  }

  return (
    <CardSheet
      visible={visible}
      title="Card Details & PIN"
      subtitle={
        phase === "shown"
          ? "Keep these details private."
          : "For your safety, enter your transaction PIN to see the full card details."
      }
      onClose={onClose}
      footer={footer}
    >
      {phase === "shown" ? renderShown() : phase === "nopin" ? renderNoPin() : renderPin()}
    </CardSheet>
  );
}