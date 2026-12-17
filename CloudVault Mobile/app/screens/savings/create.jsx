import React, { useRef, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInRight } from "react-native-reanimated";

import GlassBackground from "../../../components/GlassBackground";
import LogoLoader from "../../../components/LogoLoader";
import DatePickerSheet from "../../../components/savings/DatePickerSheet";
import PlanCreatedModal from "../../../components/savings/PlanCreatedModal";
import PlanIcon from "../../../components/savings/PlanIcon";
import SavingsPinSheet from "../../../components/savings/SavingsPinSheet";
import {
  AMBER,
  FREQUENCIES,
  ICONS,
  MINT,
  SUGGESTIONS,
  addDays,
  countDeposits,
  dateLabel,
  freqAdverb,
  freqUnit,
  groupDigits,
  iconColor,
  money,
  ymd,
} from "../../../components/savings/savingsUtils";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

const SHEET_DELAY = 350;
const QUICK = [1000, 2000, 5000, 10000];
const GLASS = "rounded-[22px] border border-white/15 bg-[rgba(8,24,34,0.78)]";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const today = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

function Label({ children }) {
  return <Text className="text-[13.5px] text-white/60">{children}</Text>;
}

function FieldError({ children }) {
  if (!children) return null;
  return (
    <Animated.View entering={FadeIn.duration(150)} className="mt-1.5 flex-row items-center">
      <Feather name="alert-circle" size={13} color="#ff8a8a" />
      <Text className="ml-1.5 text-[12.5px] font-semibold text-[#ff8a8a]">{children}</Text>
    </Animated.View>
  );
}

export default function CreateSavingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { preset } = useLocalSearchParams();
  const goalMode = preset === "goal";

  const [step, setStep] = useState(0); // 0 what for, 1 how much, 2 goal
  const [title, setTitle] = useState("");
  const [icon, setIcon] = useState(ICONS[0].key);
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState("monthly");
  const [startDate, setStartDate] = useState(today());
  const [target, setTarget] = useState("");
  const [endDate, setEndDate] = useState(null);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null); // { text, pin }

  const [picker, setPicker] = useState(null); // "start" | "end" | null
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [payError, setPayError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);

  const clearError = (k) => setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e));

  /* ----- numbers worked out from the form ----- */

  const amountNum = Number(amount || 0);
  const targetNum = Number(target || 0);
  const deposits = endDate ? countDeposits(startDate, endDate, frequency) : 0;

  let tip = "";
  if (amountNum && targetNum && endDate) {
    const need = Math.ceil(targetNum / Math.max(1, deposits));
    tip =
      amountNum * deposits >= targetNum
        ? `At ${money(amountNum)} ${freqAdverb(frequency)} you will reach ${money(targetNum)} by ${dateLabel(endDate)}.`
        : `At ${money(amountNum)} ${freqAdverb(frequency)} you will have about ${money(amountNum * deposits)} by ${dateLabel(
            endDate
          )}. To reach your goal, save about ${money(need)} ${freqAdverb(frequency)}.`;
  } else if (amountNum && targetNum) {
    const n = Math.ceil(targetNum / amountNum);
    tip = `At ${money(amountNum)} ${freqAdverb(frequency)} you will reach ${money(targetNum)} in about ${n} ${freqUnit(
      frequency
    )}${n === 1 ? "" : "s"}.`;
  } else if (amountNum && endDate) {
    tip = `You will save about ${money(amountNum * deposits)} by ${dateLabel(endDate)}.`;
  }

  /* ----- steps ----- */

  const validate = (s) => {
    const e = {};

    if (s === 0) {
      if (title.trim().length < 2) e.title = "Give your plan a name.";
    }

    if (s === 1) {
      if (!amountNum) e.amount = "Enter how much to save each time.";
      else if (amountNum < 100) e.amount = `The smallest deposit is ${money(100)}.`;
      else if (amountNum > 1000000) e.amount = `The most for one deposit is ${money(1000000)}.`;
      if (startDate < today()) e.start = "Pick today or a later day.";
    }

    if (s === 2) {
      if (goalMode && !targetNum) e.target = "Enter the amount you want to reach.";
      else if (targetNum && targetNum < amountNum) e.target = "Your goal must be at least one deposit.";
      if (endDate && endDate <= startDate) e.end = "The end date must be after the start date.";
    }

    setErrors(e);
    if (Object.keys(e).length) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    return Object.keys(e).length === 0;
  };

  const next = () => {
    setNotice(null);
    if (!validate(step)) return;
    if (step < 2) setStep(step + 1);
    else {
      setPayError("");
      setConfirmOpen(true);
    }
  };

  const back = () => {
    if (step > 0) setStep(step - 1);
    else if (router.canGoBack()) router.back();
    else router.replace("/screens/savings");
  };

  const pickDate = (d) => {
    if (picker === "start") {
      setStartDate(d);
      clearError("start");
      if (endDate && endDate <= d) setEndDate(null);
    } else {
      setEndDate(d);
      clearError("end");
    }
    setPicker(null);
  };

  /* ----- create: close the sheet, logo loader, then success or back to the sheet ----- */

  const create = async (pin) => {
    setConfirmOpen(false);
    setPayError("");
    await wait(SHEET_DELAY);
    setBusy(true);

    try {
      const res = await api.post(
        "/user/savings",
        {
          title: title.trim(),
          icon,
          color: iconColor(icon),
          amount: amountNum,
          frequency,
          start_date: ymd(startDate),
          target_amount: targetNum || null,
          end_date: endDate ? ymd(endDate) : null,
          pin,
        },
        { silent: true }
      );
      setBusy(false);
      await wait(200);
      setCreated(res.data.plan);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      if (e?.response?.status === 401) {
        await clearSession();
        router.replace("/auth/login");
        return;
      }
      setBusy(false);

      const code = e?.response?.data?.code;
      if (code === "pin_not_set") {
        setNotice({ text: "Set your transaction PIN first. You need it to start a savings plan.", pin: true });
        return;
      }
      if (code === "plan_limit" || code === "invalid_goal") {
        setNotice({ text: errorMessage(e) });
        return;
      }

      await wait(SHEET_DELAY);
      setPayError(errorMessage(e));
      setShakeKey((k) => k + 1);
      setConfirmOpen(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setBusy(false);
    }
  };

  /* ----- pieces ----- */

  const stepTitles = ["What are you saving for?", "How much, and how often?", goalMode ? "Set your goal" : "Add a goal (optional)"];

  const renderStep = () => {
    if (step === 0) {
      return (
        <View>
          <Label>Plan name</Label>
          <TextInput
            value={title}
            onChangeText={(t) => {
              setTitle(t.slice(0, 40));
              clearError("title");
            }}
            placeholder="e.g. December money"
            placeholderTextColor="rgba(255,255,255,0.35)"
            className={`mt-2 h-[54px] rounded-xl border bg-white/10 px-4 text-[17px] font-medium text-white ${
              errors.title ? "border-[#ff8a8a]" : "border-white/15"
            }`}
          />
          <FieldError>{errors.title}</FieldError>

          <View className="mt-3 flex-row flex-wrap">
            {SUGGESTIONS.map((s) => (
              <Pressable
                key={s}
                onPress={() => {
                  Haptics.selectionAsync();
                  setTitle(s);
                  clearError("title");
                }}
                className="mb-2 mr-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 active:opacity-70"
              >
                <Text className="text-[12.5px] font-semibold text-white/80">{s}</Text>
              </Pressable>
            ))}
          </View>

          <View className="mt-4">
            <Label>Choose a picture</Label>
            <View className="mt-3 flex-row flex-wrap">
              {ICONS.map((i) => {
                const on = i.key === icon;
                return (
                  <Pressable
                    key={i.key}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setIcon(i.key);
                    }}
                    style={{ width: "25%" }}
                    className="mb-3 items-center active:opacity-70"
                  >
                    <View
                      className="items-center justify-center rounded-full"
                      style={{
                        width: 62,
                        height: 62,
                        borderWidth: 2,
                        borderColor: on ? i.color : "transparent",
                      }}
                    >
                      <PlanIcon icon={i.key} color={i.color} size={52} />
                    </View>
                    <Text className={`mt-1 text-[11.5px] ${on ? "font-bold text-white" : "text-white/55"}`}>{i.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      );
    }

    if (step === 1) {
      return (
        <View>
          <Label>Amount to save each time</Label>
          <View
            className={`mt-2 h-[58px] flex-row items-center rounded-xl border bg-white/10 px-4 ${
              errors.amount ? "border-[#ff8a8a]" : "border-white/15"
            }`}
          >
            <Text className="mr-1 text-[22px] font-extrabold text-white">₦</Text>
            <TextInput
              value={groupDigits(amount)}
              onChangeText={(t) => {
                setAmount(t.replace(/\D/g, "").slice(0, 7));
                clearError("amount");
              }}
              placeholder="0"
              placeholderTextColor="rgba(255,255,255,0.35)"
              keyboardType="number-pad"
              className="flex-1 text-[22px] font-extrabold text-white"
            />
          </View>
          <FieldError>{errors.amount}</FieldError>

          <View className="mt-3 flex-row">
            {QUICK.map((v, i) => (
              <Pressable
                key={v}
                onPress={() => {
                  Haptics.selectionAsync();
                  setAmount(String(Math.min(1000000, amountNum + v)));
                  clearError("amount");
                }}
                className={`h-[36px] flex-1 items-center justify-center rounded-full border border-white/15 bg-white/10 active:opacity-70 ${
                  i === QUICK.length - 1 ? "" : "mr-2"
                }`}
              >
                <Text className="text-[12.5px] font-semibold text-white/85">+₦{groupDigits(String(v))}</Text>
              </Pressable>
            ))}
          </View>

          <View className="mt-5">
            <Label>How often</Label>
            <View className="mt-2 h-[46px] flex-row rounded-full border border-white/15 bg-[rgba(8,24,34,0.78)] p-[3px]">
              {FREQUENCIES.map((f) => {
                const on = f.key === frequency;
                return (
                  <Pressable
                    key={f.key}
                    onPress={() => {
                      if (on) return;
                      Haptics.selectionAsync();
                      setFrequency(f.key);
                    }}
                    className={`flex-1 items-center justify-center rounded-full ${on ? "bg-[#14d878]" : ""}`}
                  >
                    <Text className={`text-[14.5px] ${on ? "font-extrabold text-white" : "font-semibold text-white/65"}`}>
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="mt-5">
            <Label>First deposit</Label>
            <Pressable
              onPress={() => setPicker("start")}
              className={`mt-2 h-[54px] flex-row items-center rounded-xl border bg-white/10 px-4 active:opacity-75 ${
                errors.start ? "border-[#ff8a8a]" : "border-white/15"
              }`}
            >
              <MaterialCommunityIcons name="calendar-month-outline" size={21} color="rgba(255,255,255,0.8)" />
              <Text className="ml-3 flex-1 text-[16px] font-medium text-white">{dateLabel(startDate)}</Text>
              <Feather name="chevron-down" size={18} color="rgba(255,255,255,0.5)" />
            </Pressable>
            <FieldError>{errors.start}</FieldError>
            <Text className="mt-2 text-[12.5px] leading-[18px] text-white/50">
              Deposits are taken from your main account at 8:00 AM.
            </Text>
          </View>
        </View>
      );
    }

    return (
      <View>
        <Label>{goalMode ? "Goal amount" : "Goal amount (optional)"}</Label>
        <View
          className={`mt-2 h-[58px] flex-row items-center rounded-xl border bg-white/10 px-4 ${
            errors.target ? "border-[#ff8a8a]" : "border-white/15"
          }`}
        >
          <Text className="mr-1 text-[22px] font-extrabold text-white">₦</Text>
          <TextInput
            value={groupDigits(target)}
            onChangeText={(t) => {
              setTarget(t.replace(/\D/g, "").slice(0, 10));
              clearError("target");
            }}
            placeholder="0"
            placeholderTextColor="rgba(255,255,255,0.35)"
            keyboardType="number-pad"
            className="flex-1 text-[22px] font-extrabold text-white"
          />
        </View>
        <FieldError>{errors.target}</FieldError>

        <View className="mt-5">
          <Label>End date (optional)</Label>
          <View className="mt-2 flex-row items-center">
            <Pressable
              onPress={() => setPicker("end")}
              className={`h-[54px] flex-1 flex-row items-center rounded-xl border bg-white/10 px-4 active:opacity-75 ${
                errors.end ? "border-[#ff8a8a]" : "border-white/15"
              }`}
            >
              <MaterialCommunityIcons name="flag-checkered" size={21} color="rgba(255,255,255,0.8)" />
              <Text className={`ml-3 flex-1 text-[16px] font-medium ${endDate ? "text-white" : "text-white/40"}`}>
                {endDate ? dateLabel(endDate) : "No end date"}
              </Text>
            </Pressable>
            {!!endDate && (
              <Pressable
                onPress={() => setEndDate(null)}
                hitSlop={8}
                className="ml-2 h-[54px] w-[44px] items-center justify-center rounded-xl bg-white/10 active:opacity-70"
              >
                <Feather name="x" size={18} color="#fff" />
              </Pressable>
            )}
          </View>
          <FieldError>{errors.end}</FieldError>
        </View>

        {!!tip && (
          <Animated.View
            entering={FadeIn.duration(200)}
            className="mt-5 flex-row items-start rounded-xl border border-[rgba(52,230,160,0.35)] bg-[rgba(52,230,160,0.08)] p-3.5"
          >
            <MaterialCommunityIcons name="lightbulb-on-outline" size={20} color={MINT} />
            <Text className="ml-2.5 flex-1 text-[13.5px] leading-[20px] text-white/85">{tip}</Text>
          </Animated.View>
        )}

        <Text className="mt-4 text-[12.5px] leading-[18px] text-white/50">
          When your goal is reached or the end date passes, the plan finishes and you can withdraw without a fee.
        </Text>
      </View>
    );
  };

  const reviewRows = [
    { label: "Plan", value: title.trim() },
    { label: "Deposit", value: `${money(amountNum)} ${freqAdverb(frequency)}` },
    { label: "First deposit", value: dateLabel(startDate) },
    ...(targetNum ? [{ label: "Goal", value: money(targetNum) }] : []),
    ...(endDate ? [{ label: "Ends", value: dateLabel(endDate) }] : []),
  ];

  /* ----- render ----- */

  return (
    <GlassBackground dim={0.3}>
      <View className="flex-1" style={{ paddingTop: insets.top + 8, paddingLeft: insets.left + 20, paddingRight: insets.right + 20 }}>
        <View className="mb-3 flex-row items-center">
          <Pressable onPress={back} hitSlop={10} className="h-10 w-10 items-center justify-center rounded-full active:opacity-70">
            <Feather name="arrow-left" size={24} color="#fff" />
          </Pressable>
          <Text className="flex-1 text-center text-[19px] font-bold text-white">New Savings Plan</Text>
          <Text className="w-10 text-right text-[13px] text-white/55">{step + 1}/3</Text>
        </View>

        <View className="mb-5 flex-row">
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              className={`h-[4px] flex-1 rounded-full ${i === 2 ? "" : "mr-2"}`}
              style={{ backgroundColor: i <= step ? MINT : "rgba(255,255,255,0.15)" }}
            />
          ))}
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{ paddingBottom: 16 }}
        >
          <Animated.View key={step} entering={FadeInRight.duration(260)}>
            <Text className="mb-4 text-[22px] font-extrabold text-white">{stepTitles[step]}</Text>
            <View className={`p-4 ${GLASS}`}>{renderStep()}</View>

            {!!notice && (
              <View className="mt-4 rounded-xl border border-[rgba(255,179,107,0.4)] bg-[rgba(255,179,107,0.1)] p-3.5">
                <View className="flex-row items-start">
                  <MaterialCommunityIcons name="lock-alert-outline" size={20} color={AMBER} />
                  <Text className="ml-2.5 flex-1 text-[13.5px] leading-[19px] text-[#ffd1a1]">{notice.text}</Text>
                </View>
                {notice.pin && (
                  <Pressable
                    onPress={() => router.push("/screens/security/pin")}
                    className="mt-3 h-[44px] items-center justify-center rounded-lg bg-[#14d878] active:opacity-85"
                  >
                    <Text className="text-[14.5px] font-bold text-white">Set Transaction PIN</Text>
                  </Pressable>
                )}
              </View>
            )}
          </Animated.View>
        </ScrollView>

        <View style={{ paddingBottom: insets.bottom + 12, paddingTop: 8 }}>
          <Pressable onPress={next} className="h-[54px] flex-row items-center justify-center rounded-xl bg-[#14d878] active:opacity-85">
            <Text className="text-[16.5px] font-bold text-white">{step === 2 ? "Review Plan" : "Continue"}</Text>
            <Feather name="arrow-right" size={19} color="#fff" style={{ marginLeft: 8 }} />
          </Pressable>
        </View>
      </View>

      <DatePickerSheet
        visible={picker !== null}
        title={picker === "end" ? "Pick the end date" : "Pick the first deposit day"}
        value={picker === "end" ? endDate : startDate}
        min={picker === "end" ? addDays(startDate, 1) : today()}
        onPick={pickDate}
        onClose={() => setPicker(null)}
      />

      <SavingsPinSheet
        visible={confirmOpen}
        title="Confirm Savings Plan"
        subtitle="Money is taken from your main account. You can withdraw any time."
        rows={reviewRows}
        confirmLabel="Create Plan"
        error={payError}
        shakeKey={shakeKey}
        onConfirm={create}
        onClose={() => setConfirmOpen(false)}
      />

      <PlanCreatedModal
        visible={!!created}
        plan={created}
        onView={() => {
          const id = created?.id;
          setCreated(null);
          router.replace(`/screens/savings/${id}`);
        }}
        onDone={() => {
          setCreated(null);
          router.replace("/screens/savings");
        }}
      />

      <LogoLoader visible={busy} />
    </GlassBackground>
  );
}