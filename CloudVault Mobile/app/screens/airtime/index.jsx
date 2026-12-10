import React, { useCallback, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn } from "react-native-reanimated";

import GlassBackground from "../../../components/GlassBackground";
import AppModal from "../../../components/AppModal";
import LogoLoader from "../../../components/LogoLoader";
import AirtimeSkeleton from "../../../components/airtime/AirtimeSkeleton";
import BeneficiarySheet from "../../../components/airtime/BeneficiarySheet";
import ConfirmPurchaseSheet from "../../../components/airtime/ConfirmPurchaseSheet";
import DataPlanList from "../../../components/airtime/DataPlanList";
import FromAccountCard from "../../../components/airtime/FromAccountCard";
import NetworkChips from "../../../components/airtime/NetworkChips";
import PurchaseSuccessModal from "../../../components/airtime/PurchaseSuccessModal";
import SegmentToggle from "../../../components/airtime/SegmentToggle";
import { cleanPhone, formatPhone, groupDigits, makeKey, money } from "../../../components/airtime/airtimeUtils";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

const MINT = "#34e6a0";
const SHEET_DELAY = 350; // let a pop-up close before the next thing opens
const QUICK = [500, 1000, 2000, 5000];
const MODES = [
  { key: "airtime", label: "Buy Airtime" },
  { key: "data", label: "Buy Data" },
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const GLASS = "rounded-[22px] border border-white/15 bg-[rgba(8,24,34,0.78)]";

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

export default function AirtimeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [data, setData] = useState(null); // everything the server sends for this page

  const [mode, setMode] = useState("airtime"); // airtime | data
  const [networkId, setNetworkId] = useState(null);
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [planId, setPlanId] = useState(null);
  const [saveBen, setSaveBen] = useState(false);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [payError, setPayError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [result, setResult] = useState(null);
  const [benOpen, setBenOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const loaded = useRef(false);
  const attemptKey = useRef(makeKey());

  /* ----- load: top loader + skeleton the first time, quiet refresh after ----- */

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
      const res = await api.get("/user/airtime/options", first ? undefined : { silent: true });
      setData(res.data);
      if (first) setNetworkId(res.data.networks?.[0]?.id ?? null);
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

  /* ----- values worked out from the form ----- */

  const networks = data?.networks || [];
  const network = networks.find((n) => n.id === networkId) || null;
  const limits = data?.limits || { min: 50, max: 50000 };
  const balance = Number(data?.balance || 0);

  const plans = useMemo(
    () => (data?.plans || []).filter((p) => p.network_id === networkId),
    [data, networkId]
  );
  const plan = plans.find((p) => p.id === planId) || null;

  const isData = mode === "data";
  const payAmount = isData ? Number(plan?.price || 0) : Number(amount || 0);

  const summary = {
    amount: payAmount,
    title: isData ? "Data Bundle" : "Airtime",
    networkName: network?.name,
    phone,
    planLabel: isData && plan ? `${plan.name} · ${plan.validity}` : "",
  };

  /* ----- form actions ----- */

  const clearError = (key) => setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));

  const changeMode = (key) => {
    setMode(key);
    setErrors({});
    setNotice("");
  };

  const changeNetwork = (id) => {
    setNetworkId(id);
    setPlanId(null);
    clearError("network");
  };

  const addAmount = (v) => {
    Haptics.selectionAsync();
    setAmount(String(Math.min(limits.max, Number(amount || 0) + v)));
    clearError("amount");
  };

  const pickBeneficiary = (b) => {
    setBenOpen(false);
    setPhone(cleanPhone(b.phone));
    if (b.network_id) changeNetwork(b.network_id);
    clearError("phone");
  };

  const validate = () => {
    const e = {};

    if (!networkId) e.network = "Choose a network.";
    if (!/^0\d{10}$/.test(phone)) e.phone = "Enter a valid 11-digit phone number.";

    if (isData) {
      if (!plan) e.plan = "Choose a data plan.";
      else if (plan.price > balance) e.plan = "Your balance is not enough for this plan.";
    } else {
      const n = Number(amount || 0);
      if (!n) e.amount = "Enter an amount.";
      else if (n < limits.min) e.amount = `The smallest amount is ${money(limits.min)}.`;
      else if (n > limits.max) e.amount = `The most you can buy at once is ${money(limits.max)}.`;
      else if (n > balance) e.amount = "Your balance is not enough.";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onContinue = () => {
    setNotice("");
    if (!validate()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    if (!data?.has_pin) {
      setNotice("Set your transaction PIN first. You need it to buy airtime or data.");
      return;
    }
    setPayError("");
    setConfirmOpen(true);
  };

  /* ----- pay: close the sheet, show the logo loader, then success or back to the sheet ----- */

  const pay = async (auth) => {
    setConfirmOpen(false);
    setPayError("");
    await wait(SHEET_DELAY);
    setBusy(true);

    const body = {
      type: mode,
      network_id: networkId,
      phone,
      save_beneficiary: saveBen,
      idempotency_key: attemptKey.current,
      ...(isData ? { plan_id: planId } : { amount: Number(amount) }),
      ...(auth.biometric ? { auth: "biometric" } : { pin: auth.pin }),
    };

    try {
      const res = await api.post("/user/airtime/purchase", body, { silent: true });
      setData((d) => ({
        ...d,
        balance: res.data.balance,
        beneficiaries: res.data.beneficiaries ?? d.beneficiaries,
      }));
      setResult(res.data.transaction);
      setBusy(false);
      await wait(200);
      setSuccessOpen(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      if (await handleAuthError(e)) return;
      setBusy(false);

      const code = e?.response?.data?.code;
      if (code === "pin_not_set") {
        setData((d) => ({ ...d, has_pin: false }));
        setNotice("Set your transaction PIN first. You need it to buy airtime or data.");
        return;
      }

      // a different key for the next try, unless the server already did this one
      if (code !== "duplicate") attemptKey.current = makeKey();

      await wait(SHEET_DELAY);
      setPayError(errorMessage(e));
      setShakeKey((k) => k + 1);
      setConfirmOpen(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setBusy(false);
    }
  };

  const resetForm = () => {
    setSuccessOpen(false);
    setPhone("");
    setAmount("");
    setPlanId(null);
    setSaveBen(false);
    setErrors({});
    setNotice("");
    attemptKey.current = makeKey();
  };

  const openReceipt = () => {
    const id = result?.id;
    resetForm();
    if (id) router.push(`/screens/receipt/${id}`);
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  /* ----- pieces ----- */

  const header = (
    <View className="mb-5 flex-row items-center">
      <Pressable
        onPress={goBack}
        hitSlop={10}
        className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
      >
        <Feather name="arrow-left" size={24} color="#fff" />
      </Pressable>
      <Text className="flex-1 text-center text-[19px] font-bold text-white">Airtime & Data</Text>
      <Pressable
        onPress={() => setHelpOpen(true)}
        hitSlop={10}
        className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
      >
        <Feather name="help-circle" size={23} color="#fff" />
      </Pressable>
    </View>
  );

  const renderForm = () => (
    <View>
      <SegmentToggle options={MODES} value={mode} onChange={changeMode} />

      <View className="mt-5">
        <FromAccountCard
          balance={balance}
          accountNumber={data?.account?.number}
          bankName={data?.account?.bank}
        />
      </View>

      <View className={`mt-4 p-4 ${GLASS}`}>
        {/* network */}
        <Label>Select Network</Label>
        <NetworkChips networks={networks} value={networkId} onChange={changeNetwork} />
        <FieldError>{errors.network}</FieldError>

        {/* phone */}
        <View className="mt-5">
          <Label>Phone Number</Label>
          <View
            className={`mt-2 h-[54px] flex-row items-center rounded-xl border bg-white/10 pl-4 pr-2 ${
              errors.phone ? "border-[#ff8a8a]" : "border-white/15"
            }`}
          >
            <TextInput
              value={formatPhone(phone)}
              onChangeText={(t) => {
                setPhone(cleanPhone(t));
                clearError("phone");
              }}
              placeholder="0810 123 4567"
              placeholderTextColor="rgba(255,255,255,0.35)"
              keyboardType="phone-pad"
              maxLength={13}
              className="flex-1 text-[17px] font-medium text-white"
            />
            <Pressable
              onPress={() => setBenOpen(true)}
              hitSlop={8}
              className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
              accessibilityLabel="Saved numbers"
            >
              <MaterialCommunityIcons name="card-account-phone-outline" size={24} color="rgba(255,255,255,0.8)" />
            </Pressable>
          </View>
          <FieldError>{errors.phone}</FieldError>

          <Pressable
            onPress={() => setSaveBen((v) => !v)}
            className="mt-3 flex-row items-center self-start active:opacity-70"
          >
            <View
              className={`h-[20px] w-[20px] items-center justify-center rounded-[5px] border ${
                saveBen ? "border-[#14d878] bg-[#14d878]" : "border-white/40"
              }`}
            >
              {saveBen && <Feather name="check" size={14} color="#fff" />}
            </View>
            <Text className="ml-2.5 text-[14px] text-white/75">Save as Beneficiary</Text>
          </Pressable>
        </View>

        {/* amount (airtime) or plans (data) */}
        {isData ? (
          <View className="mt-5">
            <Label>Select Data Plan</Label>
            <DataPlanList
              plans={plans}
              value={planId}
              onChange={(id) => {
                setPlanId(id);
                clearError("plan");
              }}
            />
            <FieldError>{errors.plan}</FieldError>
          </View>
        ) : (
          <View className="mt-5">
            <Label>Enter Amount</Label>
            <View
              className={`mt-2 h-[58px] flex-row items-center rounded-xl border bg-white/10 px-4 ${
                errors.amount ? "border-[#ff8a8a]" : "border-white/15"
              }`}
            >
              <Text className="mr-1 text-[22px] font-extrabold text-white">₦</Text>
              <TextInput
                value={groupDigits(amount)}
                onChangeText={(t) => {
                  setAmount(t.replace(/\D/g, "").slice(0, 6));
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
                  onPress={() => addAmount(v)}
                  className={`h-[36px] flex-1 items-center justify-center rounded-full border border-white/15 bg-white/10 active:opacity-70 ${
                    i === QUICK.length - 1 ? "" : "mr-2"
                  }`}
                >
                  <Text className="text-[13px] font-semibold text-white/85">+₦{groupDigits(String(v))}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>

      {!!notice && (
        <Animated.View
          entering={FadeIn.duration(150)}
          className="mt-4 rounded-xl border border-[rgba(255,179,107,0.4)] bg-[rgba(255,179,107,0.1)] p-3.5"
        >
          <View className="flex-row items-start">
            <MaterialCommunityIcons name="lock-alert-outline" size={20} color="#ffb36b" />
            <Text className="ml-2.5 flex-1 text-[13.5px] leading-[19px] text-[#ffd1a1]">{notice}</Text>
          </View>
          <Pressable
            onPress={() => router.push("/screens/security/pin")}
            className="mt-3 h-[44px] items-center justify-center rounded-lg bg-[#14d878] active:opacity-85"
          >
            <Text className="text-[14.5px] font-bold text-white">Set Transaction PIN</Text>
          </Pressable>
        </Animated.View>
      )}

      <Pressable
        onPress={onContinue}
        className="mt-5 h-[56px] flex-row items-center justify-center rounded-xl bg-[#14d878] active:opacity-85"
      >
        <Text className="text-[17px] font-bold text-white">{isData ? "Purchase Data" : "Purchase Airtime"}</Text>
        <Feather name="arrow-right" size={20} color="#fff" style={{ marginLeft: 8 }} />
      </Pressable>
    </View>
  );

  const renderError = () => (
    <View className={`items-center px-6 py-10 ${GLASS}`}>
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
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 28,
          paddingLeft: insets.left + 20,
          paddingRight: insets.right + 20,
        }}
      >
        {header}
        {loading ? <AirtimeSkeleton /> : loadError ? renderError() : renderForm()}
      </ScrollView>

      <BeneficiarySheet
        visible={benOpen}
        beneficiaries={data?.beneficiaries || []}
        networks={networks}
        onPick={pickBeneficiary}
        onClose={() => setBenOpen(false)}
      />

      <ConfirmPurchaseSheet
        visible={confirmOpen}
        summary={summary}
        biometricReady={!!data?.biometric_ready}
        error={payError}
        shakeKey={shakeKey}
        onConfirm={pay}
        onSetupBiometric={() => {
          setConfirmOpen(false);
          router.push("/screens/security/fingerprint");
        }}
        onClose={() => setConfirmOpen(false)}
      />

      <PurchaseSuccessModal
        visible={successOpen}
        kind={mode}
        amount={result?.amount}
        phone={result?.phone}
        networkName={result?.network}
        planLabel={result?.plan}
        onReceipt={openReceipt}
        onDone={resetForm}
      />

      <AppModal
        visible={helpOpen}
        icon="help-circle-outline"
        title="Airtime & Data"
        message="Choose a network, enter the number and confirm with your transaction PIN. If a purchase fails, you are not charged. You can see every purchase in your notifications."
        primaryLabel="Got it"
        onClose={() => setHelpOpen(false)}
      />

      <LogoLoader visible={busy} />
    </GlassBackground>
  );
}