import React, { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";

import GlassBackground from "../../../components/GlassBackground";
import LogoLoader from "../../../components/LogoLoader";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

const MINT = "#34e6a0";

const RULES = [
  { key: "len", label: "At least 8 characters", test: (p) => p.length >= 8 },
  { key: "upper", label: "One uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { key: "lower", label: "One lowercase letter", test: (p) => /[a-z]/.test(p) },
  { key: "num", label: "One number", test: (p) => /\d/.test(p) },
];

const STRENGTH = [
  { label: "", color: "rgba(255,255,255,0.15)" },
  { label: "Weak", color: "#ff6b6b" },
  { label: "Fair", color: "#ff9f43" },
  { label: "Good", color: "#f5d04c" },
  { label: "Strong", color: "#14d878" },
];

/* ---------- small pieces ---------- */

function PasswordField({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  autoComplete = "password",
  returnKeyType = "next",
  onSubmitEditing,
  inputRef,
}) {
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);

  const border = error
    ? "border-[#ff6b6b]"
    : focused
    ? "border-[#34e6a0]"
    : "border-white/15";

  return (
    <View className="mb-4">
      <Text className="mb-2 text-[14px] font-semibold text-white">{label}</Text>

      <View
        className={`h-[56px] flex-row items-center rounded-2xl border bg-white/10 px-4 ${border}`}
      >
        <MaterialCommunityIcons name="lock-outline" size={21} color="rgba(255,255,255,0.7)" />
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="rgba(255,255,255,0.4)"
          secureTextEntry={!show}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={autoComplete}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="ml-3 flex-1 text-[16px] text-white"
        />
        <Pressable onPress={() => setShow((s) => !s)} hitSlop={10} className="pl-2">
          <Feather name={show ? "eye-off" : "eye"} size={21} color="rgba(255,255,255,0.7)" />
        </Pressable>
      </View>

      {!!error && <Text className="mt-1.5 text-[12.5px] font-medium text-[#ff8a8a]">{error}</Text>}
    </View>
  );
}

function Strength({ password }) {
  const met = RULES.filter((r) => r.test(password)).length;
  const level = password ? STRENGTH[met] : STRENGTH[0];

  return (
    <View className="mb-4 -mt-1">
      <View className="flex-row items-center">
        <View className="flex-1 flex-row">
          {[1, 2, 3, 4].map((i) => (
            <View
              key={i}
              className="mr-1.5 h-[5px] flex-1 rounded-full"
              style={{ backgroundColor: i <= met && password ? level.color : "rgba(255,255,255,0.15)" }}
            />
          ))}
        </View>
        <Text className="ml-2 w-[52px] text-right text-[12.5px] font-bold" style={{ color: level.color }}>
          {password ? level.label : ""}
        </Text>
      </View>

      <View className="mt-3 flex-row flex-wrap">
        {RULES.map((r) => {
          const ok = r.test(password);
          return (
            <View key={r.key} className="mb-1.5 w-1/2 flex-row items-center pr-2">
              <Feather
                name={ok ? "check-circle" : "circle"}
                size={14}
                color={ok ? MINT : "rgba(255,255,255,0.4)"}
              />
              <Text className={`ml-1.5 text-[12px] ${ok ? "text-white/90" : "text-white/50"}`}>
                {r.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/* ---------- screen ---------- */

export default function ChangePasswordScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [currentError, setCurrentError] = useState("");
  const [formError, setFormError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [done, setDone] = useState(false);

  const nextRef = useRef(null);
  const confirmRef = useRef(null);

  const rulesOk = RULES.every((r) => r.test(next));
  const matches = next === confirm;
  const sameAsOld = !!current && next === current;
  const canSubmit = !!current && rulesOk && !!confirm && matches && !sameAsOld && !processing;

  const confirmError = !!confirm && !matches ? "Passwords do not match." : "";
  const nextError = sameAsOld ? "New password must be different from the current one." : "";

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/screens/security");
  };

  const submit = async () => {
    if (!canSubmit) return;

    setCurrentError("");
    setFormError("");
    setProcessing(true);

    try {
      await api.post(
        "/user/security/password",
        { current_password: current, password: next, password_confirmation: confirm },
        { silent: true }
      );
      setCurrent("");
      setNext("");
      setConfirm("");
      setDone(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      const status = e?.response?.status;

      if (status === 401) {
        await clearSession();
        router.replace("/auth/login");
        return;
      }

      const fieldError = e?.response?.data?.errors?.current_password?.[0];
      if (fieldError) setCurrentError(fieldError);
      else setFormError(errorMessage(e));

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setProcessing(false);
    }
  };

  /* ----- pieces ----- */

  const renderForm = () => (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ flexGrow: 1, padding: 20, paddingTop: 24 }}
    >
      <View className="mb-6 items-center">
        <View className="h-[72px] w-[72px] items-center justify-center rounded-full border border-[rgba(52,230,160,0.45)] bg-[rgba(8,44,40,0.85)]">
          <MaterialCommunityIcons name="shield-key-outline" size={38} color={MINT} />
        </View>
        <Text className="mt-4 text-center text-[22px] font-extrabold text-white">
          Change Password
        </Text>
        <Text className="mt-2 px-2 text-center text-[14px] leading-[21px] text-white/70">
          Enter your current password, then choose a new one.
        </Text>
      </View>

      <PasswordField
        label="Current Password"
        value={current}
        onChangeText={(t) => {
          setCurrent(t);
          setCurrentError("");
          setFormError("");
        }}
        placeholder="Enter current password"
        error={currentError}
        onSubmitEditing={() => nextRef.current?.focus()}
      />

      <PasswordField
        label="New Password"
        value={next}
        onChangeText={(t) => {
          setNext(t);
          setFormError("");
        }}
        placeholder="Enter new password"
        error={nextError}
        autoComplete="new-password"
        inputRef={nextRef}
        onSubmitEditing={() => confirmRef.current?.focus()}
      />

      <Strength password={next} />

      <PasswordField
        label="Confirm New Password"
        value={confirm}
        onChangeText={(t) => {
          setConfirm(t);
          setFormError("");
        }}
        placeholder="Re-enter new password"
        error={confirmError}
        autoComplete="new-password"
        returnKeyType="done"
        inputRef={confirmRef}
        onSubmitEditing={submit}
      />

      {!!formError && (
        <Animated.View entering={FadeIn.duration(150)} className="mb-3">
          <Text className="text-center text-[13.5px] font-semibold text-[#ff8a8a]">{formError}</Text>
        </Animated.View>
      )}

      <View className="flex-1" />

      <Pressable
        onPress={submit}
        disabled={!canSubmit}
        className={`mt-4 h-[54px] items-center justify-center rounded-xl bg-[#14d878] active:opacity-85 ${
          canSubmit ? "" : "opacity-40"
        }`}
      >
        <Text className="text-[16.5px] font-bold text-white">Change Password</Text>
      </Pressable>
    </ScrollView>
  );

  const renderDone = () => (
    <View className="flex-1 px-5 pb-6 pt-10">
      <View className="flex-1 items-center justify-center">
        <Animated.View entering={ZoomIn.springify().damping(14)}>
          <View className="h-[120px] w-[120px] items-center justify-center rounded-full border border-[rgba(52,230,160,0.5)] bg-[rgba(8,44,40,0.85)]">
            <View className="h-[72px] w-[72px] items-center justify-center rounded-full bg-[#14d878]">
              <Feather name="check" size={42} color="#fff" />
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(250).duration(350)} style={{ alignItems: "center" }}>
          <Text className="mt-7 text-center text-[24px] font-extrabold text-white">
            Password changed
          </Text>
          <Text className="mt-2 px-4 text-center text-[14px] leading-[21px] text-white/70">
            Your password has been updated. Any other device signed in to your account has been logged out.
          </Text>
        </Animated.View>
      </View>

      <Pressable
        onPress={goBack}
        className="h-[52px] items-center justify-center rounded-xl bg-[#14d878] active:opacity-85"
      >
        <Text className="text-[16px] font-bold text-white">Done</Text>
      </Pressable>
    </View>
  );

  /* ----- render ----- */

  return (
    <GlassBackground dim={0.3}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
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
              Change Password
            </Text>
            <View className="h-10 w-10" />
          </View>

          {/* full-height glass card */}
          <View className="flex-1 overflow-hidden rounded-[28px] border border-white/15 bg-[rgba(6,20,28,0.72)]">
            {done ? renderDone() : renderForm()}
          </View>
        </View>
      </KeyboardAvoidingView>

      <LogoLoader visible={processing} />
    </GlassBackground>
  );
}