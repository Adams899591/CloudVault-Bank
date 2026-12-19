import React, { useCallback, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn } from "react-native-reanimated";

import AppModal from "../../../components/AppModal";
import GlassBackground from "../../../components/GlassBackground";
import LogoLoader from "../../../components/LogoLoader";
import BeneficiaryRow from "../../../components/beneficiaries/BeneficiaryRow";
import BeneficiarySkeleton from "../../../components/beneficiaries/BeneficiarySkeleton";
import { pickBeneficiary } from "../../../components/transfer/beneficiaryPick";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

const GLASS = "rounded-[22px] border border-white/15 bg-[rgba(8,24,34,0.78)]";

export default function BeneficiariesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [list, setList] = useState([]);
  const [q, setQ] = useState("");
  const [removing, setRemoving] = useState(null); // the beneficiary the user wants to remove
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const loaded = useRef(false);

  const handleAuthError = async (e) => {
    if (e?.response?.status === 401) {
      await clearSession();
      router.replace("/auth/login");
      return true;
    }
    return false;
  };

  /* ----- load: top loader + skeleton the first time, quiet after ----- */

  const load = useCallback(async () => {
    const first = !loaded.current;
    if (first) {
      setLoading(true);
      setLoadError("");
    }
    try {
      const res = await api.get("/user/transfer/beneficiaries", first ? undefined : { silent: true });
      setList(res.data.beneficiaries || []);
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

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return list;
    return list.filter((b) =>
      [b.name, b.nickname, b.bank_name, b.account_number].some((v) => String(v || "").toLowerCase().includes(t))
    );
  }, [list, q]);

  /* ----- actions ----- */

  // hand the account to the Transfer tab and go back to it
  const pick = (b) => {
    Haptics.selectionAsync();
    pickBeneficiary(b);
    goBack();
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  const remove = async () => {
    const target = removing;
    setRemoving(null);
    if (!target) return;
    setNotice("");
    setBusy(true);
    try {
      await api.delete(`/user/transfer/beneficiaries/${target.id}`, { silent: true });
      setList((l) => l.filter((b) => b.id !== target.id));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      if (await handleAuthError(e)) return;
      setNotice(e?.response ? errorMessage(e) : "Could not remove it. Check your internet connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  /* ----- pieces ----- */

  const renderEmpty = () => (
    <View className={`items-center px-6 py-12 ${GLASS}`}>
      <View className="h-[72px] w-[72px] items-center justify-center rounded-full border border-[rgba(52,230,160,0.4)] bg-[rgba(8,44,40,0.85)]">
        <MaterialCommunityIcons name="account-multiple-outline" size={34} color="#34e6a0" />
      </View>
      <Text className="mt-4 text-center text-[16px] font-bold text-white">
        {q.trim() ? "No match found" : "No saved beneficiaries yet"}
      </Text>
      <Text className="mt-1.5 text-center text-[13.5px] leading-[20px] text-white/60">
        {q.trim()
          ? "Try a different name, bank or account number."
          : 'Tick "Save as Beneficiary" when you send money, and the account will show here next time.'}
      </Text>
    </View>
  );

  const renderError = () => (
    <View className={`items-center px-6 py-10 ${GLASS}`}>
      <MaterialCommunityIcons name="wifi-alert" size={44} color="#ff8a5c" />
      <Text className="mt-4 text-center text-[15px] text-white/80">{loadError}</Text>
      <Pressable onPress={load} className="mt-6 h-12 items-center justify-center rounded-xl bg-[#14d878] px-8 active:opacity-85">
        <Text className="text-[15px] font-bold text-white">Try again</Text>
      </Pressable>
    </View>
  );

  /* ----- render ----- */

  return (
    <GlassBackground dim={0.3}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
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
          <Text className="flex-1 text-center text-[19px] font-bold text-white">Beneficiaries</Text>
          <View className="h-10 w-10" />
        </View>

        <Text className="mb-3 text-center text-[13.5px] text-white/60">Choose a saved account to fill the transfer form.</Text>

        <View className="mb-4 h-[48px] flex-row items-center rounded-xl border border-white/15 bg-white/10 px-3">
          <Feather name="search" size={18} color="rgba(255,255,255,0.6)" />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search name, bank or account number"
            placeholderTextColor="rgba(255,255,255,0.4)"
            autoCorrect={false}
            className="ml-2 flex-1 text-[15px] text-white"
          />
          {!!q && (
            <Pressable onPress={() => setQ("")} hitSlop={8}>
              <Feather name="x" size={17} color="rgba(255,255,255,0.7)" />
            </Pressable>
          )}
        </View>

        {!!notice && (
          <Animated.View
            entering={FadeIn.duration(150)}
            className="mb-3 flex-row items-center rounded-xl border border-[rgba(255,107,107,0.45)] bg-[rgba(255,107,107,0.12)] px-3 py-2.5"
          >
            <Feather name="alert-circle" size={17} color="#ff8a8a" />
            <Text className="ml-2 flex-1 text-[13px] font-semibold text-[#ff9a9a]">{notice}</Text>
          </Animated.View>
        )}

        {loading ? (
          <BeneficiarySkeleton />
        ) : loadError ? (
          renderError()
        ) : shown.length === 0 ? (
          renderEmpty()
        ) : (
          shown.map((b) => <BeneficiaryRow key={b.id} item={b} onPick={pick} onDelete={setRemoving} />)
        )}
      </ScrollView>

      <AppModal
        visible={!!removing}
        icon="trash-can-outline"
        iconColor="#ffb36b"
        title="Remove beneficiary?"
        message={`${removing?.name || "This account"} will be removed from your saved beneficiaries.`}
        primaryLabel="Remove"
        onPrimary={remove}
        secondaryLabel="Keep"
        onSecondary={() => setRemoving(null)}
        onClose={() => setRemoving(null)}
      />

      <LogoLoader visible={busy} />
    </GlassBackground>
  );
}