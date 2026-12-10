import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn } from "react-native-reanimated";

import GlassBackground from "../../components/GlassBackground";
import LogoLoader from "../../components/LogoLoader";
import Skeleton from "../../components/Skeleton";
import BankCard from "../../components/cards/BankCard";
import StatusBadge from "../../components/cards/StatusBadge";
import CardDetailsSheet from "../../components/cards/CardDetailsSheet";
import SpendingLimitsSheet from "../../components/cards/SpendingLimitsSheet";
import CardSettingsSheet from "../../components/cards/CardSettingsSheet";
import RemoveCardSheet from "../../components/cards/RemoveCardSheet";
import api, { errorMessage } from "../../lib/api";
import { clearSession } from "../../lib/session";

const MINT = "#34e6a0";
const H_PAD = 20; // space at the sides of the page
const GAP = 12; // space between two cards
const PEEK = 16; // how much of the next card shows at the right
const TAB_BAR_SPACE = 100; // keep this the same as the bottom space on your Home and More screens
const SHEET_DELAY = 350; // let a sheet close before the next thing opens

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const ROWS = [
  { key: "details", icon: "eye-outline", label: "Card Details & PIN" },
  { key: "limits", icon: "tune", label: "Spending Limits" },
  { key: "settings", icon: "cog-outline", label: "Card Settings" },
];

/* ---------- loading skeleton (same shape as the page) ---------- */

function CardsSkeleton({ width }) {
  return (
    <View>
      <View className="px-5">
        <View style={{ width: width - H_PAD * 2, aspectRatio: 400 / 280 }}>
          <Skeleton className="h-full w-full rounded-[24px]" />
        </View>
      </View>

      <View className="mt-5 flex-row items-center justify-center">
        <Skeleton className="h-[38px] w-[110px] rounded-full" />
        <Skeleton className="ml-3 h-[38px] w-[130px] rounded-full" />
      </View>

      <View className="mx-5 mt-8 rounded-[26px] border border-white/10 bg-white/5 px-4 pb-2 pt-4">
        <Skeleton className="mb-3 h-6 w-44 rounded-md" />
        {[0, 1, 2].map((i) => (
          <View key={i} className="flex-row items-center py-4">
            <Skeleton className="h-[26px] w-[26px] rounded-md" />
            <Skeleton className="ml-4 h-5 w-48 rounded-md" />
          </View>
        ))}
      </View>
    </View>
  );
}

/* ---------- screen ---------- */

export default function CardsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [cards, setCards] = useState([]);
  const [options, setOptions] = useState({ daily: [], monthly: [] });
  const [index, setIndex] = useState(0);

  const [sheet, setSheet] = useState(null); // null | "details" | "limits" | "settings"
  const [sheetError, setSheetError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null); // { type: "success" | "error", text }

  const loaded = useRef(false);
  const noticeTimer = useRef(null);
  const listRef = useRef(null);

  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  /* ----- sizes of the swipe list ----- */

  const usable = width - insets.left - insets.right;
  const many = cards.length > 1;
  const cardW = many ? usable - H_PAD - GAP - PEEK : usable - H_PAD * 2;
  const step = cardW + GAP;
  const padRight = many ? usable - H_PAD - cardW : H_PAD;

  const card = cards[index] || null;

  /* ----- helpers ----- */

  const handleAuthError = async (e) => {
    if (e?.response?.status === 401) {
      await clearSession();
      router.replace("/auth/login");
      return true;
    }
    return false;
  };

  const showNotice = (type, text) => {
    clearTimeout(noticeTimer.current);
    setNotice({ type, text });
    noticeTimer.current = setTimeout(() => setNotice(null), 3500);
  };

  const applyCard = (updated) =>
    setCards((list) => list.map((c) => (c.id === updated.id ? updated : c)));

  /* ----- load: top loader + skeleton the first time, quiet refresh after ----- */

  const load = useCallback(async () => {
    const first = !loaded.current;
    if (first) {
      setLoading(true);
      setLoadError("");
    }

    try {
      const res = await api.get("/user/cards", first ? undefined : { silent: true });
      setCards(res.data.cards);
      setOptions(res.data.limit_options);
      loaded.current = true;
    } catch (e) {
      if (await handleAuthError(e)) return;
      if (first) setLoadError(errorMessage(e));
    } finally {
      if (first) setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  useEffect(() => {
    if (index > cards.length - 1) setIndex(Math.max(0, cards.length - 1));
  }, [cards.length]);

  /* ----- actions ----- */

  // close the sheet, show the logo loader, then report. If it fails, the sheet comes back with the message.
  const runAction = async (kind, request, successText) => {
    setSheetError("");
    setSheet(null);
    await wait(SHEET_DELAY);
    setBusy(true);

    try {
      const res = await request();
      applyCard(res.data.card);
      showNotice("success", successText);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      if (await handleAuthError(e)) return;
      setBusy(false);
      await wait(SHEET_DELAY);
      setSheetError(errorMessage(e));
      setSheet(kind);
    } finally {
      setBusy(false);
    }
  };

  const saveLimits = (values) =>
    runAction(
      "limits",
      () => api.post(`/user/cards/${card.id}/limits`, values, { silent: true }),
      "Spending limits updated"
    );

  const saveSettings = (values) =>
    runAction(
      "settings",
      () => api.post(`/user/cards/${card.id}/settings`, values, { silent: true }),
      "Card settings updated"
    );

  const toggleFreeze = async (frozen) => {
    if (!card || busy) return;
    setBusy(true);
    setNotice(null);

    try {
      const res = await api.post(`/user/cards/${card.id}/freeze`, { frozen }, { silent: true });
      applyCard(res.data.card);
      showNotice("success", frozen ? "Card frozen" : "Card is active again");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      if (await handleAuthError(e)) return;
      showNotice("error", errorMessage(e));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setBusy(false);
    }
  };

  const openSheet = (key) => {
    setSheetError("");
    setSheet(key);
  };

  const onRemoved = (id) => {
    const next = cards.filter((c) => c.id !== id);
    const newIndex = Math.min(index, Math.max(0, next.length - 1));
    setSheet(null);
    setCards(next);
    setIndex(newIndex);
    requestAnimationFrame(() =>
      listRef.current?.scrollToOffset({ offset: step * newIndex, animated: false })
    );
    showNotice("success", "Card removed");
  };

  const onAuthError = async () => {
    setSheet(null);
    await clearSession();
    router.replace("/auth/login");
  };


  const canFreeze = card && (card.status === "active" || card.status === "frozen");

  /* ----- pieces ----- */

  const header = (
    <View className="mb-5 flex-row items-center px-5">
      <View className="w-[112px]" />
      <Text className="flex-1 text-center text-[20px] font-bold text-white">My Cards</Text>
      <View className="w-[112px] items-end">
        <Pressable
          onPress={() => router.push("/screens/card")}
          className="h-[38px] flex-row items-center rounded-full border border-[rgba(52,230,160,0.6)] px-3.5 active:opacity-70"
        >
          <Feather name="plus" size={16} color={MINT} />
          <Text className="ml-1.5 text-[14px] font-semibold text-[#34e6a0]">Add Card</Text>
        </Pressable>
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View className="mx-5 items-center rounded-[26px] border border-white/15 bg-[rgba(30,42,58,0.7)] px-6 py-10">
      <View className="h-[84px] w-[84px] items-center justify-center rounded-full border border-[rgba(52,230,160,0.45)] bg-[rgba(8,44,40,0.85)]">
        <MaterialCommunityIcons name="credit-card-plus-outline" size={42} color={MINT} />
      </View>
      <Text className="mt-5 text-center text-[20px] font-extrabold text-white">No cards yet</Text>
      <Text className="mt-2 text-center text-[14px] leading-[21px] text-white/65">
        Create a virtual card and use it to pay online.
      </Text>
      <Pressable
        onPress={() => router.push("/screens/card")}
        className="mt-6 h-[50px] items-center justify-center rounded-xl bg-[#14d878] px-8 active:opacity-85"
      >
        <Text className="text-[16px] font-bold text-white">Add Card</Text>
      </Pressable>
    </View>
  );

  const renderCards = () => (
    <View>
      {/* swipe through the cards */}
      <FlatList
        data={cards}
        ref={listRef}
        data={cards}
        horizontal
        keyExtractor={(c) => String(c.id)}
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        snapToAlignment="start"
        decelerationRate="fast"
        disableIntervalMomentum
        nestedScrollEnabled
        extraData={cardW}
        contentContainerStyle={{ paddingLeft: H_PAD, paddingRight: padRight }}
        ItemSeparatorComponent={() => <View style={{ width: GAP }} />}
        getItemLayout={(_, i) => ({ length: step, offset: step * i, index: i })}
        onMomentumScrollEnd={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / step);
          setIndex(Math.max(0, Math.min(cards.length - 1, i)));
        }}
        renderItem={({ item, index: i }) => (
          <BankCard
            width={cardW}
            holder={item.holder}
            number={item.masked_number}
            expiry={item.expiry}
            brand={item.brand}
            theme={i % 3}
            frozen={item.status === "frozen"}
          />
        )}
      />

      {/* status of the card on screen + freeze switch */}
      <View className="mt-5 flex-row items-center justify-center px-5">
        <StatusBadge key={card?.id + ":" + card?.status} status={card?.status} />

        <View className="ml-3 h-[38px] flex-row items-center rounded-full border border-white/15 bg-white/10 pl-3.5 pr-2">
          <MaterialCommunityIcons name="snowflake" size={16} color="#8fd0ff" />
          <Text className="ml-1.5 mr-1 text-[14.5px] font-semibold text-white">Freeze</Text>
          <Switch
            value={card?.status === "frozen"}
            onValueChange={toggleFreeze}
            disabled={!canFreeze || busy}
            trackColor={{ false: "rgba(255,255,255,0.2)", true: "rgba(47,140,255,0.6)" }}
            thumbColor={card?.status === "frozen" ? "#8fd0ff" : "#d7dde2"}
            ios_backgroundColor="rgba(255,255,255,0.2)"
          />
        </View>
      </View>

      {/* result of the last action */}
      <View className="mt-3 min-h-[24px] items-center justify-center px-5">
        {notice && (
          <Animated.View entering={FadeIn.duration(150)} className="flex-row items-center">
            <Feather
              name={notice.type === "success" ? "check-circle" : "alert-circle"}
              size={15}
              color={notice.type === "success" ? MINT : "#ff8a8a"}
            />
            <Text
              className={`ml-1.5 text-[13px] font-semibold ${
                notice.type === "success" ? "text-[#34e6a0]" : "text-[#ff8a8a]"
              }`}
            >
              {notice.text}
            </Text>
          </Animated.View>
        )}
      </View>

      {/* card management */}
      <View className="mx-5 mt-4 rounded-[26px] border border-white/15 bg-[rgba(30,42,58,0.7)] px-4 pb-1 pt-4">
        <Text className="mb-1 text-[20px] font-extrabold text-white">Card Management</Text>

        {ROWS.map((r, i) => (
          <Pressable
            key={r.key}
            onPress={() => openSheet(r.key)}
            className={`flex-row items-center py-4 active:opacity-70 ${
              i === ROWS.length - 1 ? "" : "border-b border-white/10"
            }`}
          >
            <MaterialCommunityIcons name={r.icon} size={26} color="#fff" />
            <Text className="ml-4 flex-1 text-[17px] font-semibold text-white">{r.label}</Text>
            <Feather name="chevron-right" size={22} color="rgba(255,255,255,0.65)" />
          </Pressable>
        ))}


              {/* remove card */}
      <Pressable
        onPress={() => openSheet("remove")}
        className="mx-5 mt-4 h-[52px] flex-row items-center justify-center rounded-2xl border border-[rgba(255,107,107,0.45)] bg-[rgba(255,107,107,0.08)] active:opacity-70"
      >
        <MaterialCommunityIcons name="trash-can-outline" size={20} color="#ff6b6b" />
        <Text className="ml-2 text-[15.5px] font-bold text-[#ff6b6b]">Remove Card</Text>
      </Pressable>



      </View>
    </View>
  );

  const renderError = () => (
    <View className="mx-5 items-center rounded-[26px] border border-white/15 bg-[rgba(30,42,58,0.7)] px-6 py-10">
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
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + TAB_BAR_SPACE,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        }}
      >
        {header}

        {loading ? (
          <CardsSkeleton width={usable} />
        ) : loadError ? (
          renderError()
        ) : cards.length === 0 ? (
          renderEmpty()
        ) : (
          renderCards()
        )}
      </ScrollView>

      <CardDetailsSheet
        visible={sheet === "details"}
        card={card}
        onClose={() => setSheet(null)}
        onSetPin={() => {
          setSheet(null);
          router.push("/screens/security");
        }}
        onAuthError={async () => {
          setSheet(null);
          await clearSession();
          router.replace("/auth/login");
        }}
      />

      <SpendingLimitsSheet
        visible={sheet === "limits"}
        card={card}
        options={options}
        error={sheetError}
        onSave={saveLimits}
        onClose={() => setSheet(null)}
      />

      <CardSettingsSheet
        visible={sheet === "settings"}
        card={card}
        error={sheetError}
        onSave={saveSettings}
        onClose={() => setSheet(null)}
      />

      <RemoveCardSheet
        visible={sheet === "remove"}
        card={card}
        onClose={() => setSheet(null)}
        onRemoved={onRemoved}
        onAuthError={onAuthError}
      />

      <LogoLoader visible={busy} />
    </GlassBackground>
  );
}