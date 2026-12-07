import React, { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";

import GlassBackground from "../../../components/GlassBackground";
import LogoLoader from "../../../components/LogoLoader";
import Skeleton from "../../../components/Skeleton";
// import StatusBadge from "../../../components/cards/StatusBadge";
import BankCard from "../../../components/cards/BankCard";
import { BRAND_LABELS } from "../../../components/cards/cardAssets";
import PinBoxes from "../../../components/security/PinBoxes";
import PinKeypad from "../../../components/security/PinKeypad";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

const MINT = "#34e6a0";
const BRANDS = ["verve", "mastercard", "visa"];

/* ---------- loading skeleton (same shape as the page) ---------- */

function AddCardSkeleton({ width }) {
  return (
    <View className="flex-1 px-5 pt-6">
      <View style={{ width, aspectRatio: 400 / 280 }}>
        <Skeleton className="h-full w-full rounded-[24px]" />
      </View>
      <Skeleton className="mt-6 h-5 w-28 rounded-md" />
      <View className="mt-3 flex-row">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="mr-2 h-[48px] flex-1 rounded-xl" />
        ))}
      </View>
      <Skeleton className="mt-6 h-[60px] w-full rounded-2xl" />
      <View className="flex-1" />
      <Skeleton className="mb-4 h-[52px] w-full rounded-xl" />
    </View>
  );
}

/* ---------- screen ---------- */

export default function AddCardScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [info, setInfo] = useState(null); // answer of the server about adding a card
  const [step, setStep] = useState("choose"); // choose | pin | done | blocked
  const [brand, setBrand] = useState("verve");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [created, setCreated] = useState(null);

  const locked = useRef(false);

  const previewW = width - insets.left - insets.right - 32 - 40;

  /* ----- helpers ----- */

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/cards");
  };

  const handleAuthError = async (e) => {
    if (e?.response?.status === 401) {
      await clearSession();
      router.replace("/auth/login");
      return true;
    }
    return false;
  };

  const fail = (message) => {
    setError(message);
    setValue("");
    setShakeKey((k) => k + 1);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  };

  /* ----- load: ask the server if another card is allowed (top loader + skeleton) ----- */

  const load = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/user/cards/eligibility");
      setInfo(res.data);
      setStep(res.data.can_add ? "choose" : "blocked");
    } catch (e) {
      if (await handleAuthError(e)) return;
      setLoadError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  /* ----- create the card ----- */

  const submit = async (pin) => {
    locked.current = true;
    setProcessing(true);
    setError("");

    try {
      const res = await api.post("/user/cards", { brand, pin }, { silent: true });
      setCreated(res.data.card);
      setStep("done");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      if (await handleAuthError(e)) return;

      const code = e?.response?.data?.code;
      if (code === "card_limit") {
        setInfo((i) => ({ ...i, message: errorMessage(e) }));
        setStep("blocked");
      } else if (code === "pin_not_set") {
        setInfo((i) => ({ ...i, has_pin: false }));
        setValue("");
        setStep("choose");
      } else {
        fail(errorMessage(e));
      }
    } finally {
      setProcessing(false);
      locked.current = false;
    }
  };

  const onPress = (digit) => {
    if (locked.current || processing || value.length >= 4) return;
    setError("");
    const next = value + digit;
    setValue(next);
    if (next.length === 4) submit(next);
  };

  const onDelete = () => {
    if (locked.current || processing || !value.length) return;
    setError("");
    setValue((v) => v.slice(0, -1));
  };

  /* ----- steps ----- */

  const renderChoose = () => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ flexGrow: 1, padding: 20, paddingTop: 22 }}
    >
      <View className="items-center">
        <BankCard
          width={previewW}
          holder={info.holder}
          number="•••• •••• •••• ••••"
          expiry={info.expiry}
          brand={brand}
          theme={info.count % 3}
        />
      </View>

      <Text className="mb-3 mt-6 text-[15px] font-bold text-white">Choose card type</Text>
      <View className="flex-row">
        {BRANDS.map((b, i) => {
          const on = brand === b;
          return (
            <Pressable
              key={b}
              onPress={() => {
                Haptics.selectionAsync();
                setBrand(b);
              }}
              className={`h-[48px] flex-1 items-center justify-center rounded-xl border active:opacity-80 ${
                i === BRANDS.length - 1 ? "" : "mr-2"
              } ${on ? "border-[#34e6a0] bg-[rgba(52,230,160,0.1)]" : "border-white/15 bg-white/10"}`}
            >
              <Text className={`text-[14.5px] ${on ? "font-extrabold text-white" : "font-semibold text-white/75"}`}>
                {BRAND_LABELS[b]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View className="mt-5 flex-row items-center rounded-2xl border border-white/10 bg-white/5 p-4">
        <View className="h-11 w-11 items-center justify-center rounded-full bg-white/10">
          <MaterialCommunityIcons name="lightning-bolt-outline" size={22} color={MINT} />
        </View>
        <View className="ml-3 flex-1">
          <Text className="text-[15px] font-bold text-white">Virtual card</Text>
          <Text className="mt-0.5 text-[12.5px] leading-[18px] text-white/60">
            Created instantly and linked to your main account. You have {info.count} of {info.max} cards.
          </Text>
        </View>
      </View>

      <View className="flex-1" />

      {info.has_pin ? (
        <Pressable
          onPress={() => {
            setValue("");
            setError("");
            setStep("pin");
          }}
          className="mt-6 h-[54px] flex-row items-center justify-center rounded-xl bg-[#14d878] active:opacity-85"
        >
          <Text className="text-[16.5px] font-bold text-white">Continue</Text>
          <Feather name="arrow-right" size={19} color="#fff" style={{ marginLeft: 8 }} />
        </Pressable>
      ) : (
        <View className="mt-6">
          <View className="mb-3 flex-row items-start rounded-xl border border-[rgba(255,179,107,0.4)] bg-[rgba(255,179,107,0.1)] p-3.5">
            <MaterialCommunityIcons name="lock-alert-outline" size={20} color="#ffb36b" />
            <Text className="ml-2.5 flex-1 text-[13.5px] leading-[19px] text-[#ffd1a1]">
              Set your transaction PIN first. You need it to create a card.
            </Text>
          </View>
          <Pressable
            onPress={() => router.push("/screens/security/pin")}
            className="h-[54px] items-center justify-center rounded-xl bg-[#14d878] active:opacity-85"
          >
            <Text className="text-[16.5px] font-bold text-white">Set Transaction PIN</Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );

  const renderPin = () => (
    <View className="flex-1 px-5 pb-4 pt-7">
      <View className="items-center">
        <Text className="text-center text-[24px] font-extrabold text-white">Confirm with your PIN</Text>
        <Text className="mt-2 px-3 text-center text-[14px] leading-[21px] text-white/70">
          Enter your transaction PIN to create your {BRAND_LABELS[brand]} virtual card.
        </Text>

        <View className="mt-8">
          <PinBoxes value={value} error={!!error} shakeKey={shakeKey} />
        </View>

        <View className="mt-4 min-h-[22px] items-center justify-center">
          {!!error ? (
            <Animated.View entering={FadeIn.duration(150)}>
              <Text className="px-4 text-center text-[13.5px] font-semibold text-[#ff8a8a]">{error}</Text>
            </Animated.View>
          ) : (
            <Pressable onPress={() => setStep("choose")} hitSlop={10} className="active:opacity-70">
              <Text className="text-[13.5px] font-semibold text-[#34e6a0]">Change card type</Text>
            </Pressable>
          )}
        </View>
      </View>

      <View className="flex-1" />

      <PinKeypad onPress={onPress} onDelete={onDelete} disabled={processing} />
    </View>
  );

  const renderDone = () => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ flexGrow: 1, padding: 20, paddingTop: 28 }}
    >
      <View className="flex-1 items-center justify-center">
        <Animated.View entering={ZoomIn.springify().damping(14)}>
          <BankCard
            width={previewW}
            holder={created?.holder}
            number={created?.masked_number}
            expiry={created?.expiry}
            brand={created?.brand}
            theme={info.count % 3}
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(250).duration(350)} style={{ alignItems: "center" }}>
          <View className="mt-7 h-[56px] w-[56px] items-center justify-center rounded-full bg-[#14d878]">
            <Feather name="check" size={30} color="#fff" />
          </View>
          <Text className="mt-4 text-center text-[24px] font-extrabold text-white">Card created</Text>
          <Text className="mt-2 px-4 text-center text-[14px] leading-[21px] text-white/70">
            Your new card is ready. Open it in My Cards to see the full details.
          </Text>
        </Animated.View>
      </View>

      <Pressable
        onPress={goBack}
        className="mt-6 h-[52px] items-center justify-center rounded-xl bg-[#14d878] active:opacity-85"
      >
        <Text className="text-[16px] font-bold text-white">Done</Text>
      </Pressable>
    </ScrollView>
  );

  const renderBlocked = () => (
    <View className="flex-1 px-5 pb-6 pt-10">
      <View className="flex-1 items-center justify-center">
        <View className="h-[110px] w-[110px] items-center justify-center rounded-full border border-[rgba(255,179,107,0.5)] bg-[rgba(255,179,107,0.12)]">
          <MaterialCommunityIcons name="credit-card-off-outline" size={54} color="#ffb36b" />
        </View>
        <Text className="mt-6 text-center text-[22px] font-extrabold text-white">Card limit reached</Text>
        <Text className="mt-2 px-4 text-center text-[14.5px] leading-[22px] text-white/70">
          {info?.message || "You can't add more cards."}
        </Text>
      </View>

      <Pressable
        onPress={goBack}
        className="h-[52px] items-center justify-center rounded-xl bg-[#14d878] active:opacity-85"
      >
        <Text className="text-[16px] font-bold text-white">Back to My Cards</Text>
      </Pressable>
    </View>
  );

  const renderLoadError = () => (
    <View className="flex-1 items-center justify-center px-6">
      <MaterialCommunityIcons name="wifi-alert" size={44} color="#ff8a5c" />
      <Text className="mt-4 text-center text-[15px] text-white/80">{loadError}</Text>
      <Pressable
        onPress={load}
        className="mt-6 h-12 items-center justify-center rounded-xl bg-[#14d878] px-8 active:opacity-85"
      >
        <Text className="text-[15px] font-bold text-white">Try again</Text>
      </Pressable>
    </View>
  );

  /* ----- render ----- */

  return (
    <GlassBackground dim={0.3}>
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
          <Text className="flex-1 text-center text-[18px] font-bold text-white">Add Card</Text>
          <View className="h-10 w-10" />
        </View>

        {/* full-height glass card */}
        <View className="flex-1 overflow-hidden rounded-[28px] border border-white/15 bg-[rgba(6,20,28,0.72)]">
          {loading ? (
            <AddCardSkeleton width={previewW} />
          ) : loadError ? (
            renderLoadError()
          ) : step === "blocked" ? (
            renderBlocked()
          ) : step === "pin" ? (
            renderPin()
          ) : step === "done" ? (
            renderDone()
          ) : (
            renderChoose()
          )}
        </View>
      </View>

      <LogoLoader visible={processing} />
    </GlassBackground>
  );
}